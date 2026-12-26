// All network access lives here: versioned Smart Plants commands, public HA
// registry/state APIs, registry subscriptions, and authenticated image HTTP.
// Backend error codes survive normalization; incompatible public data fails closed.

import type {
  HomeAssistantLike,
  PlantRecord,
  RoleMetadata,
  SpeciesPreview,
  SpeciesSearchResult,
  PanelCapabilities, WizardDraft, WizardPreview, WizardCreateInput,
  MoistureInput, HAArea, HAEntity, HADevice, HAState, Evaluation,
  HealthEvaluation, PlantPlacement, PlantSpecies, SensorSource,
  CareHistory, CareEvent, CareTaskInput, CareTaskChanges, CareTaskCompletion, RestPeriod,
  ArchivedPlantSummary, ArchivedPlantView, RestoreCheck, PhotoMeta, PhotoSize,
  CarePhotos, CarePhotoSize, CareTimelinePage, CareTimelineQuery, TimelineEvent,
} from "./types.js";
import { validCareEvent, validPlant, validPlantList, validResponse, validState } from "./validation.js";
import { parseOverview } from "./overview-model.js";
import type { PlantOverview } from "./overview-model.js";
import { validPlantRise, validWaterDay, validWaterSource } from "./water-model.js";
import type { IrrigationCheck, PlantRise, RainCheck, WaterAnswer, WaterHistory, WaterKind, WaterSource } from "./water-model.js";
import { parseStatistics } from "./history-model.js";
import type { HistoryPoint, StatisticsPeriod } from "./history-model.js";

export class ApiError extends Error {
  public readonly code: string;
  // Extra fields of the error reply, such as the `scope` and `max` of a
  // photo limit or the `free_bytes` of a low disk.
  public readonly details: Record<string, unknown>;
  constructor(code: string, message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.code = code;
    this.details = details;
    this.name = "ApiError";
  }
}

interface WsError {
  error?: { code?: string; message?: string };
  code?: string;
  message?: string;
}

function isWsError(value: unknown): value is WsError {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  return typeof v["code"] === "string" || typeof v["error"] === "object";
}

async function send<T>(
  hass: HomeAssistantLike,
  msg: Record<string, unknown>,
): Promise<T> {
  try {
    const result = await hass.connection.sendMessagePromise<T>(msg);
    if (!validResponse(msg, result)) throw new ApiError("invalid_response", "The response is incompatible. Refresh and retry.");
    return result;
  } catch (err: unknown) {
    if (err instanceof ApiError) throw err;
    if (isWsError(err)) {
      const code =
        (err.error?.code as string | undefined) ??
        (err.code as string | undefined) ??
        "unknown_error";
      throw new ApiError(typeof code === "string" ? code : "unknown_error", "Request failed. Review your input, refresh and retry.");
    }
    throw new ApiError("unknown_error", "Request failed. Refresh and retry when connected.");
  }
}

export interface CreatePlantInput {
  name: string;
  acquired_at?: string | null;
  category?: string | null;
  tags?: string[];
  area_id?: string | null;
}

export interface UpdatePlantInput {
  plant_id: string;
  expected_revision: number;
  name?: string;
  acquired_at?: string | null;
  category?: string | null;
  tags?: string[];
  placement?: PlantPlacement | null;
  species?: PlantSpecies | null;
  watering_detection?: boolean | null;
  // ``area_id`` intentionally omitted; use ``api.setArea`` to change or
  // clear the device area so the intent is applied exactly once and
  // survives restart.
}

export const api = {
  async careHistory(hass: HomeAssistantLike, plantId: string): Promise<CareHistory> {
    const history = await send<CareHistory>(hass, { type: "smart_plants/care/list", plant_id: plantId });
    return { ...history, care_photos: parseCarePhotos(history.care_photos) };
  },
  // One page of the care entries of all plants, live and retired, newest
  // first. `cursor` is the previous page's `nextCursor`; `facets` come with
  // the first page only.
  async careTimeline(hass: HomeAssistantLike, query: CareTimelineQuery, cursor?: string | null): Promise<CareTimelinePage> {
    const result = await send<{ events?: unknown; water?: unknown; care_photos?: unknown; next_cursor?: unknown; facets?: unknown }>(hass, {
      type: "smart_plants/care/timeline",
      ...query.plantId ? { plant_id: query.plantId } : {},
      ...query.kinds?.length ? { kinds: [...query.kinds] } : {},
      ...query.withPhotos ? { with_photos: true } : {},
      ...query.photoKinds?.length ? { photo_kinds: [...query.photoKinds] } : {},
      ...query.water?.length ? { water: [...query.water] } : {},
      ...query.care === false ? { care: false } : {},
      ...query.limit ? { limit: query.limit } : {},
      ...cursor ? { cursor } : {},
    });
    if (!Array.isArray(result?.events)) throw new ApiError("invalid_response", "Invalid care timeline response.");
    const events = (result.events as unknown[]).flatMap(item => {
      if (typeof item !== "object" || item === null) return [];
      const { plant_id: plantId, retired, ...event } = item as Record<string, unknown>;
      return typeof plantId === "string" && plantId && validCareEvent(event) ? [{ ...event as unknown as CareEvent, plant_id: plantId, retired: retired === true } satisfies TimelineEvent] : [];
    });
    const facets = result.facets as { kinds?: unknown; has_photos?: unknown; water?: unknown } | null | undefined;
    return {
      events, water: Array.isArray(result.water) ? result.water.filter(validWaterDay) : [], carePhotos: parseCarePhotos(result.care_photos),
      nextCursor: typeof result.next_cursor === "string" && result.next_cursor ? result.next_cursor : null,
      facets: facets && typeof facets === "object" ? { kinds: Array.isArray(facets.kinds) ? facets.kinds.filter((kind): kind is CareEvent["kind"] => typeof kind === "string") : [], hasPhotos: facets.has_photos === true, water: Array.isArray(facets.water) ? facets.water.filter((kind): kind is WaterKind => kind === "rain" || kind === "irrigation") : [] } : null,
    };
  },
  async addWatering(hass: HomeAssistantLike, plantId: string, revision: number, occurredAt: string, note: string | null): Promise<{ plant: PlantRecord; event: CareEvent }> {
    return send(hass, { type: "smart_plants/care/add_watering", plant_id: plantId, expected_revision: revision, occurred_at: occurredAt, note });
  },
  async addCareEvent(hass: HomeAssistantLike, plantId: string, revision: number, kind: CareEvent["kind"], occurredAt: string, payload: CareEvent["payload"]): Promise<{ plant: PlantRecord; event: CareEvent }> {
    return send(hass, { type: "smart_plants/care/add", plant_id: plantId, expected_revision: revision, kind, occurred_at: occurredAt, payload });
  },
  async editCareEvent(hass: HomeAssistantLike, plantId: string, revision: number, eventId: string, kind: CareEvent["kind"], occurredAt: string, payload: CareEvent["payload"]): Promise<{ plant: PlantRecord; event: CareEvent }> {
    return send(hass, { type: "smart_plants/care/edit", plant_id: plantId, expected_revision: revision, event_id: eventId, kind, occurred_at: occurredAt, payload });
  },
  async deleteCareEvent(hass: HomeAssistantLike, plantId: string, revision: number, eventId: string): Promise<{ plant: PlantRecord; summary: CareHistory["summary"] }> {
    return send(hass, { type: "smart_plants/care/delete", plant_id: plantId, expected_revision: revision, event_id: eventId });
  },
  // Care task commands return the updated plant; the extra fields let the
  // panel undo: delete the logged event, or restore the previous skip date.
  async createCareTask(hass: HomeAssistantLike, plantId: string, revision: number, input: CareTaskInput): Promise<{ plant: PlantRecord; task_id: string }> {
    return send(hass, { type: "smart_plants/care_tasks/create", plant_id: plantId, expected_revision: revision, ...input });
  },
  async updateCareTask(hass: HomeAssistantLike, plantId: string, taskId: string, revision: number, changes: CareTaskChanges): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, { type: "smart_plants/care_tasks/update", plant_id: plantId, task_id: taskId, expected_revision: revision, ...changes })).plant;
  },
  async deleteCareTask(hass: HomeAssistantLike, plantId: string, taskId: string, revision: number): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, { type: "smart_plants/care_tasks/delete", plant_id: plantId, task_id: taskId, expected_revision: revision })).plant;
  },
  async completeCareTask(hass: HomeAssistantLike, plantId: string, taskId: string, revision: number, completion: CareTaskCompletion = {}): Promise<{ plant: PlantRecord; event_id: string }> {
    return send(hass, { type: "smart_plants/care_tasks/complete", plant_id: plantId, task_id: taskId, expected_revision: revision, ...completion });
  },
  async skipCareTask(hass: HomeAssistantLike, plantId: string, taskId: string, revision: number): Promise<{ plant: PlantRecord; previous_skipped_on: string | null }> {
    return send(hass, { type: "smart_plants/care_tasks/skip", plant_id: plantId, task_id: taskId, expected_revision: revision });
  },
  async undoSkipCareTask(hass: HomeAssistantLike, plantId: string, taskId: string, revision: number, previousSkippedOn: string | null): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, { type: "smart_plants/care_tasks/undo_skip", plant_id: plantId, task_id: taskId, expected_revision: revision, previous_skipped_on: previousSkippedOn })).plant;
  },
  async setRestPeriod(hass: HomeAssistantLike, plantId: string, revision: number, restPeriod: RestPeriod | null): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, { type: "smart_plants/plants/set_rest_period", plant_id: plantId, expected_revision: revision, rest_period: restPeriod })).plant;
  },
  // Replaces the plant's winter values; null removes them.
  async setWinterThresholds(hass: HomeAssistantLike, plantId: string, revision: number, winterThresholds: Record<string, Record<string, number>> | null): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, { type: "smart_plants/plants/set_winter_thresholds", plant_id: plantId, expected_revision: revision, winter_thresholds: winterThresholds })).plant;
  },
  async info(hass: HomeAssistantLike): Promise<PanelCapabilities> {
    const result = await send<PanelCapabilities>(hass, { type: "smart_plants/panel/info" });
    if (!result || result.api_version !== 1 || result.schema_version !== 1 || !Array.isArray(result.providers) ||
        !result.providers.every(p => p && typeof p.provider === "string" && typeof p.available === "boolean" && typeof p.search_supported === "boolean") ||
        (result.bundle_version !== undefined && (typeof result.bundle_version !== "string" || result.bundle_version.length > 100))) {
      throw new ApiError("version_mismatch", "Panel/API version mismatch. Restart Home Assistant and fully reload the frontend after upgrading.");
    }
    return result;
  },
  startWizard(hass: HomeAssistantLike): Promise<WizardDraft> {
    return send(hass, { type: "smart_plants/wizard/start" });
  },
  previewWizard(hass: HomeAssistantLike, draft: WizardDraft, provider: string, providerRef: string, locale: string): Promise<WizardPreview> {
    return send(hass, { type: "smart_plants/wizard/preview", draft_id: draft.draft_id, draft_token: draft.draft_token, expected_revision: 0, provider, provider_ref: providerRef, locale });
  },
  async createWizard(hass: HomeAssistantLike, input: WizardCreateInput): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, { type: "smart_plants/wizard/create", ...input })).plant;
  },
  async configureMoisture(hass: HomeAssistantLike, plantId: string, revision: number, moisture: MoistureInput): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, { type: "smart_plants/moisture/configure", plant_id: plantId, expected_revision: revision, moisture })).plant;
  },
  async evaluation(hass: HomeAssistantLike, plantId: string): Promise<Evaluation> {
    return (await send<{ evaluation: Evaluation }>(hass, { type: "smart_plants/moisture/evaluation", plant_id: plantId })).evaluation;
  },
  async plantHealth(hass: HomeAssistantLike, plantId: string): Promise<HealthEvaluation> {
    return (await send<{ evaluation: HealthEvaluation }>(hass, { type: "smart_plants/plants/health", plant_id: plantId })).evaluation;
  },
  async areas(hass: HomeAssistantLike): Promise<HAArea[]> {
    return registryList(await send<unknown>(hass, { type: "config/area_registry/list" }), v => typeof v.area_id === "string" && typeof v.name === "string");
  },
  async entities(hass: HomeAssistantLike): Promise<HAEntity[]> {
    return registryList(await send<unknown>(hass, { type: "config/entity_registry/list" }), v => typeof v.id === "string" && typeof v.entity_id === "string" && typeof v.unique_id === "string" && typeof v.platform === "string" && (v.device_id === null || typeof v.device_id === "string") && (v.area_id === undefined || v.area_id === null || typeof v.area_id === "string"));
  },
  async devices(hass: HomeAssistantLike): Promise<HADevice[]> {
    return registryList(await send<unknown>(hass, { type: "config/device_registry/list" }), v => typeof v.id === "string" && (v.area_id === null || typeof v.area_id === "string") && Array.isArray(v.identifiers) && v.identifiers.every(i => Array.isArray(i) && i.length === 2 && i.every(x => typeof x === "string")));
  },
  async states(hass: HomeAssistantLike): Promise<HAState[]> {
    return registryList(await send<unknown>(hass, { type: "get_states" }), validState);
  },
  // Automations Home Assistant's search finds for a device, including those on
  // the device's own entities.
  async related(hass: HomeAssistantLike, deviceId: string): Promise<string[]> {
    return automationIds(await send<unknown>(hass, { type: "search/related", item_type: "device", item_id: deviceId }));
  },
  // Automations that use the entity itself, such as the All plants entity.
  async relatedToEntity(hass: HomeAssistantLike, entityId: string): Promise<string[]> {
    return automationIds(await send<unknown>(hass, { type: "search/related", item_type: "entity", item_id: entityId }));
  },
  // Mean, lowest and highest value per period from Home Assistant's recorder.
  // `units` pins a unit class (for example temperature to °C) so the values
  // match the plant's thresholds whatever unit system the user displays.
  async statistics(hass: HomeAssistantLike, entityId: string, start: Date, period: StatisticsPeriod, units?: Record<string, string>): Promise<HistoryPoint[]> {
    const result = await send<unknown>(hass, { type: "recorder/statistics_during_period", start_time: start.toISOString(), statistic_ids: [entityId], period, types: ["mean", "min", "max"], ...(units ? { units } : {}) });
    const points = parseStatistics(result, entityId);
    if (!points) throw new ApiError("invalid_response", "The statistics response is incompatible. Refresh and retry.");
    return points;
  },
  async subscribeRegistry(hass: HomeAssistantLike, callback: () => void): Promise<() => void> {
    const unsubscribers: (() => void)[] = [];
    try {
      // Deleting a retired plant for good touches no registry, so the
      // integration announces it with its own event.
      if (hass.connection.subscribeEvents) for (const event of ["area_registry_updated", "device_registry_updated", "entity_registry_updated", "smart_plants_archive_updated"]) {
        unsubscribers.push(await hass.connection.subscribeEvents(callback, event));
      }
    } catch (error) { unsubscribers.forEach(fn => fn()); throw error; }
    return () => unsubscribers.forEach(fn => fn());
  },
  async searchSpecies(
    hass: HomeAssistantLike,
    provider: string,
    query: string,
    locale: string,
    limit = 20,
  ): Promise<SpeciesSearchResult[]> {
    const result = await send<{ results: SpeciesSearchResult[] }>(hass, {
      type: "smart_plants/species/search",
      provider,
      query,
      locale,
      limit,
    });
    return result.results;
  },

  async previewSpecies(
    hass: HomeAssistantLike,
    provider: string,
    providerRef: string,
    locale: string,
    plantId: string,
  ): Promise<SpeciesPreview> {
    return send<SpeciesPreview>(hass, {
      type: "smart_plants/species/preview",
      provider,
      provider_ref: providerRef,
      locale,
      plant_id: plantId,
    });
  },

  async previewSpeciesRefresh(
    hass: HomeAssistantLike,
    plantId: string,
    locale: string,
  ): Promise<SpeciesPreview> {
    return send<SpeciesPreview>(hass, {
      type: "smart_plants/species/refresh_preview",
      plant_id: plantId,
      locale,
    });
  },

  async applySpecies(
    hass: HomeAssistantLike,
    plantId: string,
    expectedRevision: number,
    previewToken: string,
    provider: string,
    operation: "select" | "refresh",
  ): Promise<PlantRecord> {
    const result = await send<{ plant: PlantRecord }>(hass, {
      type: "smart_plants/species/apply",
      plant_id: plantId,
      expected_revision: expectedRevision,
      preview_token: previewToken,
      provider,
      operation,
      confirmed: true,
    });
    return result.plant;
  },

  async roles(hass: HomeAssistantLike): Promise<RoleMetadata[]> {
    const result = await send<{ roles: RoleMetadata[] }>(hass, {
      type: "smart_plants/roles/list",
    });
    return result.roles;
  },

  async setThresholdOverrides(
    hass: HomeAssistantLike,
    plantId: string,
    expectedRevision: number,
    role: string,
    values: Record<string, number | null> | { expected_state: string | null },
  ): Promise<PlantRecord> {
    const result = await send<{ plant: PlantRecord }>(hass, {
      type: "smart_plants/roles/set_threshold_overrides",
      plant_id: plantId,
      expected_revision: expectedRevision,
      role,
      values,
    });
    return result.plant;
  },

  async setRoleSources(hass: HomeAssistantLike, plantId: string, expectedRevision: number, role: string, sources: SensorSource[]): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, { type: "smart_plants/roles/set_sources", plant_id: plantId, expected_revision: expectedRevision, role, sources })).plant;
  },
  async setRolePrimary(hass: HomeAssistantLike, plantId: string, expectedRevision: number, role: string, primaryEntityId: string | null): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, { type: "smart_plants/roles/set_primary", plant_id: plantId, expected_revision: expectedRevision, role, primary_entity_id: primaryEntityId })).plant;
  },
  async setRoleAggregation(hass: HomeAssistantLike, plantId: string, expectedRevision: number, role: string, aggregation: string): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, { type: "smart_plants/roles/set_aggregation", plant_id: plantId, expected_revision: expectedRevision, role, aggregation })).plant;
  },
  async setRoleStaleAfter(hass: HomeAssistantLike, plantId: string, expectedRevision: number, role: string, staleAfterSeconds: number): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, { type: "smart_plants/roles/set_stale_after", plant_id: plantId, expected_revision: expectedRevision, role, stale_after_seconds: staleAfterSeconds })).plant;
  },

  // Where rain is measured and which irrigations there are. Sources of a kind this panel doesn't know stay out.
  async waterSources(hass: HomeAssistantLike): Promise<WaterSource[]> {
    const result = await send<{ sources: unknown[] }>(hass, { type: "smart_plants/water/sources" });
    return result.sources.filter(validWaterSource);
  },
  async checkRainSensor(hass: HomeAssistantLike, entityId: string, answer: string | null): Promise<RainCheck> {
    return await send<RainCheck>(hass, { type: "smart_plants/water/check_rain_sensor", entity_id: entityId, ...(answer ? { answer } : {}) });
  },
  async setRainSensor(hass: HomeAssistantLike, input: { entity_id: string; excluded_plant_ids: string[]; answer?: string; source_id?: string }): Promise<void> {
    await send(hass, { type: "smart_plants/water/set_rain_sensor", ...input });
  },
  async checkIrrigation(hass: HomeAssistantLike, entityId: string): Promise<IrrigationCheck> {
    return await send<IrrigationCheck>(hass, { type: "smart_plants/water/check_irrigation", entity_id: entityId });
  },
  async setIrrigation(hass: HomeAssistantLike, input: { entity_id: string; name: string; plant_ids: string[]; source_id?: string }): Promise<void> {
    await send(hass, { type: "smart_plants/water/set_irrigation", ...input });
  },
  // Wet soil of the last days nobody can explain, of all plants.
  async unclearRises(hass: HomeAssistantLike): Promise<PlantRise[]> {
    const result = await send<{ rises: unknown[] }>(hass, { type: "smart_plants/water/unclear" });
    return result.rises.filter(validPlantRise);
  },
  async removeWaterSource(hass: HomeAssistantLike, sourceId: string): Promise<void> {
    await send(hass, { type: "smart_plants/water/remove_source", source_id: sourceId });
  },
  async waterHistory(hass: HomeAssistantLike, plantId: string): Promise<WaterHistory> {
    return await send<WaterHistory>(hass, { type: "smart_plants/water/history", plant_id: plantId });
  },
  async answerWater(hass: HomeAssistantLike, plantId: string, recordId: string, answer: WaterAnswer | null): Promise<void> {
    await send(hass, { type: "smart_plants/water/answer", plant_id: plantId, record_id: recordId, answer });
  },
  async hideWater(hass: HomeAssistantLike, plantId: string, recordIds: string[], hidden: boolean): Promise<void> {
    await send(hass, { type: "smart_plants/water/hide", plant_id: plantId, record_ids: recordIds, hidden });
  },

  // Status, readings, last watering and care task states for every plant in one call. Malformed
  // entries are dropped so the overview never renders guessed values.
  async overview(hass: HomeAssistantLike): Promise<PlantOverview[]> {
    const result = await send<{ plants?: unknown }>(hass, { type: "smart_plants/plants/overview" });
    if (!Array.isArray(result?.plants)) throw new ApiError("invalid_response", "Invalid plant overview response.");
    return result.plants.map(parseOverview).filter((entry): entry is PlantOverview => entry !== null);
  },

  async list(hass: HomeAssistantLike): Promise<PlantRecord[]> {
    return (await api.listWithArchive(hass)).plants;
  },

  // The live plants, how many plants are retired, the photo previews and
  // whether any care entry of a live or retired plant has a photo.
  // `rejected` names the records the panel could not read.
  async listWithArchive(hass: HomeAssistantLike): Promise<{ plants: PlantRecord[]; rejected: string[]; archivedCount: number; photoMeta: PhotoMeta; hasCarePhotos: boolean }> {
    const result = await send<{ plants: PlantRecord[]; archived_count?: unknown; photo_meta?: unknown; has_care_photos?: unknown }>(hass, {
      type: "smart_plants/plants/list",
    });
    const count = result.archived_count;
    const { plants, rejected } = validPlantList(result.plants);
    return {
      plants: plants as PlantRecord[], rejected,
      archivedCount: typeof count === "number" && Number.isInteger(count) && count > 0 ? count : 0,
      photoMeta: parsePhotoMeta(result.photo_meta),
      hasCarePhotos: result.has_care_photos === true,
    };
  },

  async archive(hass: HomeAssistantLike, plantId: string, expectedRevision: number): Promise<ArchivedPlantSummary> {
    return (await send<{ archived: ArchivedPlantSummary }>(hass, { type: "smart_plants/plants/archive", plant_id: plantId, expected_revision: expectedRevision })).archived;
  },

  async archiveList(hass: HomeAssistantLike): Promise<{ plants: ArchivedPlantSummary[]; photoMeta: PhotoMeta }> {
    const result = await send<{ plants?: unknown; photo_meta?: unknown }>(hass, { type: "smart_plants/archive/list" });
    if (!Array.isArray(result?.plants)) throw new ApiError("invalid_response", "Invalid archive response.");
    return { plants: result.plants as ArchivedPlantSummary[], photoMeta: parsePhotoMeta(result.photo_meta) };
  },

  async archiveGet(hass: HomeAssistantLike, plantId: string): Promise<ArchivedPlantView> {
    const result = await send<{ plant: ArchivedPlantView; care_photos?: unknown }>(hass, { type: "smart_plants/archive/get", plant_id: plantId });
    return { ...result.plant, care_photos: parseCarePhotos(result.care_photos) };
  },

  async restoreCheck(hass: HomeAssistantLike, plantId: string): Promise<RestoreCheck> {
    return send<RestoreCheck>(hass, { type: "smart_plants/archive/restore_check", plant_id: plantId });
  },

  // The check the user saw goes along; the backend refuses with "conflict"
  // when its answer is different now.
  async restore(hass: HomeAssistantLike, plantId: string, expectedRevision: number, name: string, includeSourcesInUse: boolean, check: Pick<RestoreCheck, "name_taken" | "sources_in_use">): Promise<PlantRecord> {
    return (await send<{ plant: PlantRecord }>(hass, {
      type: "smart_plants/archive/restore", plant_id: plantId, expected_revision: expectedRevision, name, include_sources_in_use: includeSourcesInUse,
      expected_name_taken: check.name_taken, expected_sources_in_use: check.sources_in_use.map(item => item.entity_id),
    })).plant;
  },

  async deleteArchived(hass: HomeAssistantLike, plantId: string, expectedRevision: number): Promise<void> {
    await send<Record<string, never>>(hass, { type: "smart_plants/archive/delete", plant_id: plantId, expected_revision: expectedRevision });
  },

  async create(
    hass: HomeAssistantLike,
    input: CreatePlantInput,
  ): Promise<PlantRecord> {
    const result = await send<{ plant: PlantRecord }>(hass, {
      type: "smart_plants/plants/create",
      ...input,
    });
    return result.plant;
  },

  async update(
    hass: HomeAssistantLike,
    input: UpdatePlantInput,
  ): Promise<PlantRecord> {
    const result = await send<{ plant: PlantRecord }>(hass, {
      type: "smart_plants/plants/update",
      ...input,
    });
    return result.plant;
  },

  async disable(
    hass: HomeAssistantLike,
    plantId: string,
    expectedRevision: number,
  ): Promise<PlantRecord> {
    const result = await send<{ plant: PlantRecord }>(hass, {
      type: "smart_plants/plants/disable",
      plant_id: plantId,
      expected_revision: expectedRevision,
    });
    return result.plant;
  },

  async reenable(
    hass: HomeAssistantLike,
    plantId: string,
    expectedRevision: number,
  ): Promise<PlantRecord> {
    const result = await send<{ plant: PlantRecord }>(hass, {
      type: "smart_plants/plants/reenable",
      plant_id: plantId,
      expected_revision: expectedRevision,
    });
    return result.plant;
  },

  // Snoozes the plant's alerts until `until` (ISO timestamp with offset), or
  // resumes them with null.
  async snooze(
    hass: HomeAssistantLike,
    plantId: string,
    expectedRevision: number,
    until: string | null,
  ): Promise<PlantRecord> {
    const result = await send<{ plant: PlantRecord }>(hass, {
      type: "smart_plants/plants/snooze",
      plant_id: plantId,
      expected_revision: expectedRevision,
      until,
    });
    return result.plant;
  },

  // Snoozes every active plant until `until`, or resumes them all with null,
  // in one save. A plant snoozed longer keeps its end. Returns the changed
  // plants and their previous ends for `restoreSnoozes`.
  async snoozeMany(
    hass: HomeAssistantLike,
    until: string | null,
  ): Promise<{ plants: PlantRecord[]; previous: Record<string, string | null> }> {
    return send(hass, { type: "smart_plants/plants/snooze_many", until });
  },

  // Puts back the snooze ends `snoozeMany` replaced. `expected` holds the
  // ends it set: a plant whose end changed since keeps it and is listed in
  // `skipped`.
  async restoreSnoozes(
    hass: HomeAssistantLike,
    snoozes: Record<string, string | null>,
    expected: Record<string, string | null>,
  ): Promise<{ plants: PlantRecord[]; skipped: string[] }> {
    const result = await send<{ plants: PlantRecord[]; skipped?: string[] }>(hass, {
      type: "smart_plants/plants/restore_snoozes",
      snoozes,
      expected,
    });
    return { plants: result.plants, skipped: result.skipped ?? [] };
  },

  async setArea(
    hass: HomeAssistantLike,
    plantId: string,
    expectedRevision: number,
    areaId: string | null,
  ): Promise<PlantRecord> {
    const result = await send<{ plant: PlantRecord }>(hass, {
      type: "smart_plants/plants/set_area",
      plant_id: plantId,
      expected_revision: expectedRevision,
      area_id: areaId,
    });
    return result.plant;
  },

  async delete(
    hass: HomeAssistantLike,
    plantId: string,
    expectedRevision: number,
  ): Promise<void> {
    await send<Record<string, never>>(hass, {
      type: "smart_plants/plants/delete",
      plant_id: plantId,
      expected_revision: expectedRevision,
    });
  },

  // `imageId` names the photo the caller expects. The server lets the browser
  // cache the photo only when it matches the current one, and a new photo gets
  // a new id, so a replaced photo is never served from the cache. `size` asks
  // for a smaller copy; without it the stored photo comes.
  async fetchImage(
    hass: HomeAssistantLike,
    plantId: string,
    imageId: string,
    signal?: AbortSignal,
    size?: PhotoSize,
  ): Promise<Blob> {
    const url = `/api/smart_plants/plants/${encodeURIComponent(plantId)}/image?v=${encodeURIComponent(imageId)}${size ? `&size=${size}` : ""}`;
    let response: Response;
    const init: PhotoRequest = { method: "GET" };
    if (signal) {
      init.signal = signal;
    }
    try {
      response = await fetchWithToken(hass, url, init);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw err;
      }
      throw new ApiError("unknown_error", "Image request failed. Retry when connected.");
    }
    if (!response.ok) {
      throw new ApiError("unknown_error", `HTTP ${response.status}`);
    }
    const blob = await response.blob();
    if (blob.type !== "image/webp" || blob.size === 0) throw new ApiError("invalid_response", "The image response is incompatible. Refresh and retry.");
    return blob;
  },

  // One photo of a care entry, as WebP: a thumbnail for the lists or the
  // large copy for the viewer. `version` is the photo's content hash; with it
  // the browser may keep the photo for good.
  async fetchCarePhoto(
    hass: HomeAssistantLike,
    plantId: string,
    eventId: string,
    photoId: string,
    version: string,
    size: CarePhotoSize,
    signal?: AbortSignal,
  ): Promise<Blob> {
    const init: PhotoRequest = { method: "GET" };
    if (signal) init.signal = signal;
    let response: Response;
    try { response = await fetchWithToken(hass, `${carePhotosPath(plantId, eventId)}/${encodeURIComponent(photoId)}?size=${size}&v=${encodeURIComponent(version)}`, init); }
    catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      throw new ApiError("unknown_error", "Photo request failed. Retry when connected.");
    }
    if (!response.ok) throw new ApiError(response.status === 404 ? "not_found" : "unknown_error", `HTTP ${response.status}`);
    const blob = await response.blob();
    if (blob.type !== "image/webp" || blob.size === 0) throw new ApiError("invalid_response", "The photo response is incompatible. Refresh and retry.");
    return blob;
  },

  // Adds a photo to a care entry. Reports the upload's progress as a fraction,
  // gives up after `timeoutMs` without progress or answer, and stops when
  // `signal` aborts. With `allowLowDisk` the photo is saved even though the
  // disk has little free space left.
  uploadCarePhoto(
    hass: HomeAssistantLike,
    plantId: string,
    eventId: string,
    expectedRevision: number,
    file: Blob,
    options: CarePhotoUploadOptions = {},
  ): Promise<CarePhotoResult> {
    // With a photo key the photo is stored under it, and a repeat of an
    // upload that was stored already answers with the entry as it is.
    const url = `${carePhotosPath(plantId, eventId)}?expected_revision=${expectedRevision}${options.allowLowDisk ? "&allow_low_disk=1" : ""}${options.photoKey ? `&photo_key=${options.photoKey}` : ""}`;
    return uploadWithProgress(hass, url, file, file.type, options, (status, text) => carePhotoReply(status, text, plantId, eventId));
  },

  // Logs a note together with its first photo, in one step: a note may then
  // have no text, and a failed upload creates nothing. Further photos go to
  // the new note with uploadCarePhoto.
  uploadPhotoNote(
    hass: HomeAssistantLike,
    plantId: string,
    expectedRevision: number,
    occurredAt: string,
    text: string,
    file: File,
    options: CarePhotoUploadOptions = {},
  ): Promise<CarePhotoResult> {
    const form = new FormData();
    form.append("photo", file, file.name || "photo");
    form.append("expected_revision", String(expectedRevision));
    form.append("occurred_at", occurredAt);
    form.append("text", text);
    if (options.allowLowDisk) form.append("allow_low_disk", "1");
    const url = `/api/smart_plants/plants/${encodeURIComponent(plantId)}/care/photos${options.photoKey ? `?photo_key=${options.photoKey}` : ""}`;
    return uploadWithProgress(hass, url, form, null, options, (status, body) => {
      const result = carePhotoReply(status, body, plantId, null);
      // The server may move a time a little ahead of its clock back to now.
      if (result.event.kind !== "note") throw new ApiError("invalid_response", "The photo response is incompatible. Refresh before retrying.");
      return result;
    });
  },

  // Asks whether a note holds the photo with `photoKey`, without storing
  // anything: the note, or not_found.
  async findPhotoNote(hass: HomeAssistantLike, plantId: string, photoKey: string, signal?: AbortSignal): Promise<CarePhotoResult> {
    let response: Response;
    const init: PhotoRequest = { method: "POST" };
    if (signal) init.signal = signal;
    try {
      response = await fetchWithToken(hass, `/api/smart_plants/plants/${encodeURIComponent(plantId)}/care/photos?photo_key=${photoKey}&replay_only=1`, init);
    } catch { throw new ApiError("unknown_error", "Photo request failed. Retry when connected."); }
    const result = carePhotoReply(response.status, await response.text(), plantId, null);
    if (result.event.kind !== "note") throw new ApiError("invalid_response", "The photo response is incompatible. Refresh before retrying.");
    return result;
  },

  async deleteCarePhoto(hass: HomeAssistantLike, plantId: string, eventId: string, photoId: string, expectedRevision: number): Promise<CarePhotoResult> {
    let response: Response;
    try {
      response = await fetchWithToken(hass, `${carePhotosPath(plantId, eventId)}/${encodeURIComponent(photoId)}?expected_revision=${expectedRevision}`, { method: "DELETE" });
    } catch { throw new ApiError("unknown_error", "Photo request failed. Retry when connected."); }
    return carePhotoReply(response.status, await response.text(), plantId, eventId);
  },

  async uploadImage(
    hass: HomeAssistantLike,
    plantId: string,
    expectedRevision: number,
    file: File,
  ): Promise<PlantRecord> {
    const url = `/api/smart_plants/plants/${encodeURIComponent(
      plantId,
    )}/image?expected_revision=${expectedRevision}`;
    return sendHttp<PlantRecord>(hass, url, {
      method: "POST",
      plantId,
      body: file,
      contentType: file.type,
    });
  },

  async deleteImage(
    hass: HomeAssistantLike,
    plantId: string,
    expectedRevision: number,
  ): Promise<PlantRecord> {
    const url = `/api/smart_plants/plants/${encodeURIComponent(
      plantId,
    )}/image?expected_revision=${expectedRevision}`;
    return sendHttp<PlantRecord>(hass, url, { method: "DELETE", plantId });
  },
};

// Real registries carry entries written by older or third-party integrations
// (numeric unique IDs, legacy identifier tuples). Skip entries the panel cannot
// use rather than refusing every sensor and area because of one of them; only
// a response that is not a list at all fails closed.
function registryList<T>(value: unknown, valid: (entry: Record<string, unknown>) => boolean): T[] {
  if (!Array.isArray(value)) {
    throw new ApiError("invalid_response", "Home Assistant registry/state response is incompatible. Reload and retry.");
  }
  return value.filter(v => typeof v === "object" && v !== null && !Array.isArray(v) && valid(v as Record<string, unknown>)) as T[];
}

// The `photo_meta` of a plant list: ThumbHashes by image id. A ThumbHash is
// a few dozen base64 characters; any entry that doesn't look like one is
// left out, and the photo then loads without a preview.
const IMAGE_ID = /^[0-9a-f]{32}$/;
const THUMBHASH = /^[A-Za-z0-9+/]+={0,2}$/;
export function parsePhotoMeta(value: unknown): PhotoMeta {
  const meta: PhotoMeta = {};
  if (typeof value !== "object" || value === null || Array.isArray(value)) return meta;
  for (const [id, entry] of Object.entries(value)) {
    const hash: unknown = typeof entry === "object" && entry !== null ? (entry as { thumbhash?: unknown }).thumbhash : undefined;
    if (IMAGE_ID.test(id) && typeof hash === "string" && hash.length <= 64 && THUMBHASH.test(hash)) meta[id] = { thumbhash: hash };
  }
  return meta;
}

// A care photo upload gives up after this long without progress or answer.
export const CARE_PHOTO_UPLOAD_TIMEOUT_MS = 60_000;
// Once the photo is sent, the server decodes and stores it, which takes a
// while on a small device; the answer is awaited this long. Giving up too
// early would let a retry store the photo twice.
export const CARE_PHOTO_RESPONSE_TIMEOUT_MS = 180_000;

export interface CarePhotoUploadOptions {
  signal?: AbortSignal;
  onProgress?: (fraction: number) => void;
  allowLowDisk?: boolean;
  // Makes the upload safe to repeat: see uploadCarePhoto.
  photoKey?: string;
  timeoutMs?: number;
  responseTimeoutMs?: number;
}
// What adding or removing a care photo returns: the plant one revision later,
// the changed entry and the metadata of its photos.
export interface CarePhotoResult { plant: PlantRecord; event: CareEvent; carePhotos: CarePhotos }

const carePhotosPath = (plantId: string, eventId: string) =>
  `/api/smart_plants/plants/${encodeURIComponent(plantId)}/care/${encodeURIComponent(eventId)}/photos`;

// HA hands the panel an ``auth`` object with ``accessToken``; without one the
// request falls back to same-origin cookie auth (tests, older shells).
function authHeaders(hass: HomeAssistantLike): Record<string, string> {
  return hass.auth?.accessToken ? { Authorization: `Bearer ${hass.auth.accessToken}` } : {};
}

// Gets a new access token in place of `used`; false when there is none. Photos
// load side by side, so requests that need one at the same time share it.
const refreshes = new WeakMap<object, Promise<boolean>>();
function refreshToken(hass: HomeAssistantLike, used: string | undefined): Promise<boolean> {
  const auth = hass.auth;
  if (!auth?.refreshAccessToken) return Promise.resolve(false);
  if (auth.accessToken !== used) return Promise.resolve(true);
  let refresh = refreshes.get(auth);
  if (!refresh) {
    refresh = auth.refreshAccessToken().then(() => true, () => false).finally(() => refreshes.delete(auth));
    refreshes.set(auth, refresh);
  }
  return refresh;
}
function unlessAborted<T>(promise: Promise<T>, signal: AbortSignal | undefined): Promise<T> {
  if (!signal) return promise;
  return new Promise<T>((resolve, reject) => {
    const stop = () => reject(new DOMException("The request was cancelled.", "AbortError"));
    if (signal.aborted) { stop(); return; }
    signal.addEventListener("abort", stop, { once: true });
    void promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", stop));
  });
}

// Like fetch, signed in. A token that ran out, as in a tab left open for long,
// is refreshed first. After a 401 the request is sent once more with a new
// token: a request refused that way changed nothing, so repeating it is safe.
interface PhotoRequest { method: string; headers?: Record<string, string>; body?: BodyInit; signal?: AbortSignal }
async function fetchWithToken(hass: HomeAssistantLike, url: string, init: PhotoRequest): Promise<Response> {
  if (hass.auth?.expired) await unlessAborted(refreshToken(hass, hass.auth.accessToken), init.signal);
  const used = hass.auth?.accessToken;
  const request = () => fetch(url, { ...init, headers: { ...init.headers, ...authHeaders(hass) }, credentials: "same-origin" });
  const response = await request();
  if (response.status !== 401 || !await unlessAborted(refreshToken(hass, used), init.signal)) return response;
  return request();
}

// Sends an upload with XMLHttpRequest, which reports its progress as a
// fraction, gives up after `timeoutMs` without progress or answer, and stops
// when `signal` aborts. A FormData body sets its own content type. The access
// token is refreshed as in fetchWithToken; a repeat starts its progress again.
function uploadWithProgress(hass: HomeAssistantLike, url: string, body: Blob | FormData, contentType: string | null, options: CarePhotoUploadOptions, parse: (status: number, text: string) => CarePhotoResult): Promise<CarePhotoResult> {
  const timeoutMs = options.timeoutMs ?? CARE_PHOTO_UPLOAD_TIMEOUT_MS;
  return new Promise<CarePhotoResult>((resolve, reject) => {
    const XHR = globalThis.XMLHttpRequest;
    let request: XMLHttpRequest | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let done = false; let sent = false; let repeated = false;
    const finish = (action: () => void) => {
      if (done) return;
      done = true; clearTimeout(timer); options.signal?.removeEventListener("abort", onAbort);
      action();
    };
    const arm = () => {
      clearTimeout(timer);
      if (done) return;
      timer = setTimeout(() => finish(() => { request?.abort(); reject(new ApiError("upload_timeout", "The upload timed out.", { sent })); }), sent ? options.responseTimeoutMs ?? CARE_PHOTO_RESPONSE_TIMEOUT_MS : timeoutMs);
    };
    const onAbort = () => finish(() => { request?.abort(); reject(new DOMException("The upload was cancelled.", "AbortError")); });
    const start = () => {
      const current = new XHR(); request = current; sent = false;
      const used = hass.auth?.accessToken;
      const answer = () => finish(() => {
        try { resolve(parse(current.status, current.responseText)); }
        catch (err) { reject(err); }
      });
      current.open("POST", url);
      for (const [name, value] of Object.entries(authHeaders(hass))) current.setRequestHeader(name, value);
      if (contentType) current.setRequestHeader("Content-Type", contentType);
      current.upload.onprogress = (event: ProgressEvent) => {
        if (request !== current) return;
        if (event.lengthComputable && event.total > 0 && event.loaded >= event.total) sent = true;
        arm();
        if (event.lengthComputable && event.total > 0) options.onProgress?.(Math.min(1, event.loaded / event.total));
      };
      current.upload.onload = () => { if (request !== current) return; sent = true; arm(); };
      current.onerror = () => { if (request === current) finish(() => reject(new ApiError("unknown_error", "Photo upload failed. Retry when connected."))); };
      current.onload = () => {
        if (current.status !== 401 || repeated) { answer(); return; }
        repeated = true; request = undefined; sent = false; arm();
        void refreshToken(hass, used).then(fresh => {
          if (done) return;
          if (!fresh) { answer(); return; }
          options.onProgress?.(0); start();
        });
      };
      arm();
      current.send(body);
    };
    if (options.signal?.aborted) { reject(new DOMException("The upload was cancelled.", "AbortError")); return; }
    options.signal?.addEventListener("abort", onAbort, { once: true });
    if (!hass.auth?.expired) { start(); return; }
    arm();
    void refreshToken(hass, hass.auth.accessToken).then(() => { if (!done) start(); });
  });
}

// Turns the answer to a care photo upload or removal into its result, or
// throws an ApiError with the code and the details the panel explains.
// `eventId` is the entry the photo went to, null for a new note.
function carePhotoReply(status: number, text: string, plantId: string, eventId: string | null): CarePhotoResult {
  let parsed: unknown = null;
  if (text) { try { parsed = JSON.parse(text); } catch { parsed = null; } }
  if (status < 200 || status >= 300) {
    const error = typeof parsed === "object" && parsed !== null ? (parsed as { error?: unknown }).error : undefined;
    const fields = typeof error === "object" && error !== null ? error as Record<string, unknown> : {};
    const code = typeof fields.code === "string" ? fields.code : "unknown_error";
    // A reverse proxy in front of Home Assistant (such as the NGINX add-on)
    // refuses a large body with its own page; Home Assistant's own refusal
    // carries a JSON error.
    if (status === 413) throw new ApiError(typeof fields.code === "string" ? "photo_too_large" : "upload_too_large", "The photo is too large.");
    const { code: _code, message: _message, ...details } = fields;
    // A refused time (in the future, or not a time) is the form's date, not
    // the photo.
    const message = typeof fields.message === "string" ? fields.message : "";
    const mapped = code !== "invalid_format" ? code : details.field === "occurred_at" || /occurred_at|in the future/.test(message) ? "invalid_date" : "invalid_image";
    throw new ApiError(mapped, "Photo request failed.", details);
  }
  const body = typeof parsed === "object" && parsed !== null ? parsed as Record<string, unknown> : {};
  const plant = body.plant; const event = body.event;
  if (!validPlant(plant) || (plant as PlantRecord).id !== plantId || !validCareEvent(event) || (eventId !== null && (event as CareEvent).id !== eventId) ||
      !(plant as PlantRecord).care_events?.some(item => item.id === (event as CareEvent).id)) {
    throw new ApiError("invalid_response", "The photo response is incompatible. Refresh before retrying.");
  }
  return { plant: plant as PlantRecord, event: event as CareEvent, carePhotos: parseCarePhotos(body.care_photos) };
}

// The `care_photos` of a reply: what is known about each photo, by photo id.
// An entry that doesn't look right is left out; its photo then loads without
// a preview and the viewer without its size.
const CONTENT_HASH = /^[0-9a-f]{8,64}$/;
export function parseCarePhotos(value: unknown): CarePhotos {
  const photos: CarePhotos = {};
  if (typeof value !== "object" || value === null || Array.isArray(value)) return photos;
  for (const [id, entry] of Object.entries(value)) {
    if (!IMAGE_ID.test(id) || typeof entry !== "object" || entry === null) continue;
    const { w, h, thumbhash, added_at: addedAt, v } = entry as Record<string, unknown>;
    if (typeof w !== "number" || typeof h !== "number" || !Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1) continue;
    if (typeof v !== "string" || !CONTENT_HASH.test(v) || typeof addedAt !== "string") continue;
    const hash = typeof thumbhash === "string" && thumbhash.length <= 64 && THUMBHASH.test(thumbhash) ? thumbhash : null;
    photos[id] = { w, h, thumbhash: hash, added_at: addedAt, v };
  }
  return photos;
}

// The automation entity IDs of a `search/related` result; other item types are ignored.
function automationIds(result: unknown): string[] {
  const automations = typeof result === "object" && result !== null ? (result as { automation?: unknown }).automation : undefined;
  return Array.isArray(automations) ? automations.filter((v): v is string => typeof v === "string") : [];
}

interface HttpArgs {
  method: "POST" | "DELETE";
  plantId: string;
  body?: BodyInit;
  contentType?: string;
}

async function sendHttp<T>(
  hass: HomeAssistantLike,
  url: string,
  args: HttpArgs,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (args.contentType) {
    headers["Content-Type"] = args.contentType;
  }
  const init: PhotoRequest = { method: args.method, headers };
  if (args.body !== undefined) {
    init.body = args.body;
  }
  let response: Response;
  try {
    response = await fetchWithToken(hass, url, init);
  } catch {
    throw new ApiError("unknown_error", "Image request failed. Retry when connected.");
  }
  const rawText = await response.text();
  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }
  if (!response.ok) {
    const err = parsed as { error?: { code?: string; message?: string } } | null;
    // A reverse proxy in front of Home Assistant (such as the NGINX add-on)
    // refuses a large body with its own 413 page; Home Assistant's own 413
    // carries a JSON error and keeps its code.
    const code = err?.error?.code ?? (response.status === 413 ? "upload_too_large" : "unknown_error");
    // Only photo requests use this path, so a rejected field is the photo itself.
    const mapped = code === "invalid_format" ? "invalid_image" : code;
    throw new ApiError(typeof mapped === "string" ? mapped : "unknown_error", "Image request failed. Use a valid JPEG, PNG or WebP up to 5 MiB and 2048 × 2048 pixels.");
  }
  const body = parsed as { plant?: T } | null;
  if (!body || !validPlant(body.plant) || (body.plant as PlantRecord).id !== args.plantId) {
    throw new ApiError("invalid_response", "The image response is incompatible. Refresh before retrying.");
  }
  return body.plant as T;
}
