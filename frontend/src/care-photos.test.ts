import { afterEach, describe, expect, it, vi } from "vitest";
import { SmartPlantsPanel } from "./panel.js";
import "./components/sp-care-photo.js";
import type { SpCarePhoto } from "./components/sp-care-photo.js";
import { api, ApiError, parseCarePhotos } from "./api.js";
import { allowsMultiplePick, announcedProgress, carePhotoError, freeMegabytes, parseCarePhotoLimits } from "./care-photos.js";
import { ENGLISH, createLocalizer } from "./localize.js";
import { validCareEvent } from "./validation.js";
import { prepareImage } from "./image.js";
import { browserClose, capabilities, closeWithoutCancel, click, deferred, harness, manualVisibility, sample, settle } from "./test-helpers.js";
import type { CareEvent, PlantRecord } from "./types.js";
import { render } from "lit";
import { renderPhotoPicker, renderThumbGrid } from "./views/care-photos.js";
import type { PickedPhoto, PickerOptions } from "./views/care-photos.js";

// Photos are prepared by the browser's image decoder, which the test DOM
// lacks; the picked file goes up as it is.
vi.mock("./image.js", async original => ({ ...await original<typeof import("./image.js")>(), prepareImage: vi.fn(async (file: File) => file) }));

const hex = (n: number) => n.toString(16).padStart(32, "0");
const THUMBHASH = "b9gVDYT4V2eGeXd7hXeIeQd5hG+4";
const EVENT_ID = "e6e6553a-f34c-4d88-864c-c94a74f97dfa";
const LIMITS = { per_entry: 4, per_plant: 100, total: 2000 };
const meta = (n: number) => ({ w: 1600, h: 1200, thumbhash: THUMBHASH, added_at: "2026-11-12T10:00:00Z", v: `${n}`.padStart(16, "a") });
const careEvent = (patch: Partial<CareEvent> = {}): CareEvent => ({ schema_version: 2, id: EVENT_ID, kind: "repotting", provenance: "manual", task_id: null, occurred_at: "2026-11-12T10:00:00+01:00",
  local_date: "2026-11-12", created_at: "2026-11-12T09:00:00Z", updated_at: "2026-11-12T09:00:00Z", payload: { container: null, medium: null, note: "Fresh soil" }, ...patch });
const webp = () => new File([new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80])], "leaf.webp", { type: "image/webp" });
const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); await new Promise(resolve => setTimeout(resolve, 0)); };

// XMLHttpRequest as the upload uses it: the test answers each request.
class FakeXhr {
  static sent: FakeXhr[] = [];
  static onSend: ((xhr: FakeXhr) => void) | null = null;
  upload: { onprogress: ((event: ProgressEvent) => void) | null; onload: (() => void) | null } = { onprogress: null, onload: null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  status = 0; responseText = ""; method = ""; url = ""; body: unknown = null; aborted = false;
  headers: Record<string, string> = {};
  open(method: string, url: string): void { this.method = method; this.url = url; }
  setRequestHeader(name: string, value: string): void { this.headers[name] = value; }
  send(body: unknown): void { this.body = body; FakeXhr.sent.push(this); const handler = FakeXhr.onSend; if (handler) queueMicrotask(() => handler(this)); }
  abort(): void { this.aborted = true; }
  progress(loaded: number, total: number): void { this.upload.onprogress?.({ lengthComputable: true, loaded, total } as ProgressEvent); }
  respond(status: number, body: unknown): void { this.status = status; this.responseText = typeof body === "string" ? body : JSON.stringify(body); this.onload?.(); }
}
function fakeXhr() { FakeXhr.sent = []; FakeXhr.onSend = null; vi.stubGlobal("XMLHttpRequest", FakeXhr); }

afterEach(async () => {
  vi.useRealTimers();
  document.body.replaceChildren();
  await flush();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  // A test that stopped early must not leave a one-off preparation behind.
  vi.mocked(prepareImage).mockReset().mockImplementation(async (file: File) => file);
});

describe("care photo data", () => {
  it("reads the limits from panel/info and never assumes them", () => {
    expect(parseCarePhotoLimits(LIMITS)).toEqual(LIMITS);
    expect(parseCarePhotoLimits({ per_entry: 6, per_plant: 50, total: 900 })).toEqual({ per_entry: 6, per_plant: 50, total: 900 });
    for (const value of [undefined, null, {}, { per_entry: 0, per_plant: 1, total: 1 }, { per_entry: "4", per_plant: 100, total: 2000 }]) expect(parseCarePhotoLimits(value)).toBeNull();
  });

  it("keeps well-formed photo metadata only", () => {
    expect(parseCarePhotos({ [hex(1)]: meta(1), [hex(2)]: { ...meta(2), w: 0 }, "bad-id": meta(3), [hex(4)]: { ...meta(4), thumbhash: "not base64!" } }))
      .toEqual({ [hex(1)]: meta(1), [hex(4)]: { ...meta(4), thumbhash: null } });
    expect(parseCarePhotos(undefined)).toEqual({});
  });

  it("accepts a note with photos and without text, and checks photo ids", () => {
    const note = careEvent({ kind: "note", payload: { text: null }, photos: [hex(1)] });
    expect(validCareEvent(note)).toBe(true);
    expect(validCareEvent({ ...note, photos: undefined })).toBe(false);
    expect(validCareEvent({ ...note, payload: { text: "" } })).toBe(false);
    expect(validCareEvent(careEvent({ photos: [hex(1), hex(2)] }))).toBe(true);
    expect(validCareEvent(careEvent({ photos: [] }))).toBe(false);
    expect(validCareEvent(careEvent({ photos: [hex(1), hex(1)] }))).toBe(false);
    expect(validCareEvent(careEvent({ photos: ["IMG_1"] }))).toBe(false);
  });

  it("asks for one photo at a time only in the old Android Companion app", () => {
    const app = (version: string) => `Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0 Mobile Safari/537.36 Home Assistant/${version}-full (Android 14; Pixel 8)`;
    expect(allowsMultiplePick(app("2026.10.4"))).toBe(false);
    expect(allowsMultiplePick(app("2025.12.0"))).toBe(false);
    expect(allowsMultiplePick(app("2026.11.1"))).toBe(true);
    expect(allowsMultiplePick(app("2027.1.0"))).toBe(true);
    expect(allowsMultiplePick("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36")).toBe(true);
    expect(allowsMultiplePick("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Home Assistant/2026.10 (io.robbie.HomeAssistant; build:2026.1000; iOS 18.1.0)")).toBe(true);
    expect(allowsMultiplePick("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36")).toBe(true);
  });

  it("announces progress in steps of 25 % and names the free space in MB", () => {
    expect([0, 0.1, 0.24, 0.25, 0.49, 0.6, 0.99, 1].map(announcedProgress)).toEqual([0, 0, 0, 0.25, 0.25, 0.5, 0.75, 1]);
    expect(freeMegabytes(ENGLISH, 640 * 1024 * 1024 + 5)).toBe("640");
    expect(freeMegabytes(createLocalizer({ language: "de" }), 0.5 * 1024 * 1024)).toBe("0");
  });

  it("explains limits by their scope and the proxy refusal", () => {
    const text = (code: string, details: Record<string, unknown> = {}) => carePhotoError(ENGLISH, new ApiError(code, "x", details), () => "fallback");
    expect(text("photo_limit", { scope: "entry", max: 6 })).toBe("Up to 6 photos per entry.");
    expect(text("photo_limit", { scope: "plant", max: 100 })).toContain("Photo limit reached (100)");
    expect(text("photo_limit", { scope: "total", max: 2000 })).toMatch(/^Smart Plants already stores 2,?000 photos/);
    expect(text("upload_too_large")).toBe("The photo is larger than your proxy allows (NGINX add-on: 1 MB by default).");
    expect(text("photo_too_large")).toBe("The photo is larger than Home Assistant accepts.");
    expect(text("upload_timeout")).toBe("Upload timed out.");
    expect(text("disk_low", { override_allowed: false, free_bytes: 1 })).toContain("too little free disk space");
    expect(text("revision_conflict")).toBe("fallback");
  });
});

describe("uploading a care photo", () => {
  const plant = (): PlantRecord => ({ ...structuredClone(sample), revision: 3, care_events: [careEvent({ photos: [hex(1)] })] });
  const reply = () => ({ plant: plant(), event: careEvent({ photos: [hex(1)] }), care_photos: { [hex(1)]: meta(1) } });

  it("posts the photo with its revision and reports the progress", async () => {
    fakeXhr();
    const progress: number[] = [];
    const upload = api.uploadCarePhoto(harness().hass, "plant-1", EVENT_ID, 2, webp(), { onProgress: fraction => progress.push(fraction), allowLowDisk: true });
    const xhr = FakeXhr.sent[0]!;
    expect(xhr.method).toBe("POST");
    expect(xhr.url).toBe(`/api/smart_plants/plants/plant-1/care/${EVENT_ID}/photos?expected_revision=2&allow_low_disk=1`);
    expect(xhr.headers).toEqual({ Authorization: "Bearer test-token", "Content-Type": "image/webp" });
    xhr.progress(40, 100); xhr.progress(100, 100);
    xhr.respond(200, reply());
    const result = await upload;
    expect(progress).toEqual([0.4, 1]);
    expect(result.plant.revision).toBe(3);
    expect(result.event.photos).toEqual([hex(1)]);
    expect(result.carePhotos).toEqual({ [hex(1)]: meta(1) });
  });

  it("gives up after the timeout without progress, which each progress event restarts", async () => {
    fakeXhr(); vi.useFakeTimers();
    const upload = api.uploadCarePhoto(harness().hass, "plant-1", EVENT_ID, 2, webp(), { timeoutMs: 1000 });
    const failed = expect(upload).rejects.toMatchObject({ code: "upload_timeout" });
    const xhr = FakeXhr.sent[0]!;
    await vi.advanceTimersByTimeAsync(900); xhr.progress(10, 100);
    await vi.advanceTimersByTimeAsync(900);
    expect(xhr.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    await failed;
    expect(xhr.aborted).toBe(true);
  });

  it("waits longer for the answer once the photo is sent", async () => {
    fakeXhr(); vi.useFakeTimers();
    const upload = api.uploadCarePhoto(harness().hass, "plant-1", EVENT_ID, 2, webp(), { timeoutMs: 1000, responseTimeoutMs: 5000 });
    const failed = expect(upload).rejects.toMatchObject({ code: "upload_timeout", details: { sent: true } });
    const xhr = FakeXhr.sent[0]!;
    xhr.progress(100, 100);
    await vi.advanceTimersByTimeAsync(4000);
    expect(xhr.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1100);
    await failed;
  });

  it("takes a new note whose time the server moved back to its clock", async () => {
    fakeXhr();
    const upload = api.uploadPhotoNote(harness().hass, "plant-1", 2, "2026-11-12T10:03:00+01:00", "", webp());
    const event = careEvent({ kind: "note", payload: { text: null }, photos: [hex(1)], occurred_at: "2026-11-12T10:00:00+01:00" });
    FakeXhr.sent[0]!.respond(201, { plant: { ...structuredClone(sample), revision: 3, care_events: [event] }, event, care_photos: { [hex(1)]: meta(1) } });
    expect((await upload).event.occurred_at).toBe("2026-11-12T10:00:00+01:00");
  });

  it("names a refused time as a date problem", async () => {
    fakeXhr();
    const upload = api.uploadPhotoNote(harness().hass, "plant-1", 2, "2999-01-01T00:00:00+00:00", "", webp());
    FakeXhr.sent[0]!.respond(400, { error: { code: "invalid_format", message: "care event cannot be in the future" } });
    const error = await upload.then(() => null, (e: unknown) => e as ApiError);
    expect(error!.code).toBe("invalid_date");
    expect(carePhotoError(ENGLISH, error, () => "fallback")).toBe(ENGLISH.t("care.error_date"));
  });

  it("stops when the page lets go of it", async () => {
    fakeXhr();
    const abort = new AbortController();
    const upload = api.uploadCarePhoto(harness().hass, "plant-1", EVENT_ID, 2, webp(), { signal: abort.signal });
    abort.abort();
    await expect(upload).rejects.toMatchObject({ name: "AbortError" });
    expect(FakeXhr.sent[0]!.aborted).toBe(true);
  });

  it("maps a proxy's 413 page, the server's own 413 and the error details", async () => {
    fakeXhr();
    const attempt = async (status: number, body: unknown) => {
      const upload = api.uploadCarePhoto(harness().hass, "plant-1", EVENT_ID, 2, webp());
      FakeXhr.sent.at(-1)!.respond(status, body);
      return upload.catch((error: unknown) => error as ApiError);
    };
    expect((await attempt(413, "<html><h1>413 Request Entity Too Large</h1></html>") as ApiError).code).toBe("upload_too_large");
    expect((await attempt(413, { error: { code: "invalid_format", message: "upload exceeds" } }) as ApiError).code).toBe("photo_too_large");
    const limit = await attempt(400, { error: { code: "photo_limit", message: "care photo limit reached", scope: "plant", max: 100 } }) as ApiError;
    expect([limit.code, limit.details]).toEqual(["photo_limit", { scope: "plant", max: 100 }]);
    const disk = await attempt(507, { error: { code: "disk_low", message: "little free space", free_bytes: 671088640, override_allowed: true } }) as ApiError;
    expect([disk.code, disk.details]).toEqual(["disk_low", { free_bytes: 671088640, override_allowed: true }]);
    expect((await attempt(400, { error: { code: "invalid_format", message: "bad" } }) as ApiError).code).toBe("invalid_image");
    expect((await attempt(200, { plant: { ...plant(), id: "other" }, event: careEvent(), care_photos: {} }) as ApiError).code).toBe("invalid_response");
  });
});

describe("a care photo thumbnail", () => {
  it("downloads its photo once near the screen and never again for the same photo", async () => {
    const visibility = manualVisibility();
    const fetch = vi.fn(async (url: string, init?: RequestInit) => { void url; void init; return new Response(new Blob(["x"], { type: "image/webp" })); });
    vi.stubGlobal("fetch", fetch);
    const revoke = vi.spyOn(URL, "revokeObjectURL");
    const photo = document.createElement("sp-care-photo") as SpCarePhoto;
    Object.assign(photo, { hass: harness().hass, plantId: "plant-1", eventId: EVENT_ID, photoId: hex(1), version: meta(1).v, thumbhash: THUMBHASH, variant: "thumb" });
    document.body.append(photo); await settle(photo);
    expect(fetch).not.toHaveBeenCalled();
    // Until the photo is there, its tile shows the ThumbHash colours.
    expect(photo.shadowRoot!.querySelector<HTMLElement>(".box")!.style.backgroundColor).not.toBe("");
    visibility.showAll(); await flush();
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([`/api/smart_plants/plants/plant-1/care/${EVENT_ID}/photos/${hex(1)}?size=thumb&v=${meta(1).v}`]);
    // Lit renders again with the same photo: nothing new is fetched.
    photo.requestUpdate(); Object.assign(photo, { thumbhash: THUMBHASH, version: meta(1).v }); await settle(photo); await flush();
    expect(fetch).toHaveBeenCalledTimes(1);
    // A new copy of the photo (new content hash) is fetched once.
    photo.version = meta(2).v; await settle(photo); visibility.showAll(); await flush();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(revoke).toHaveBeenCalledTimes(1);
    // Leaving the page frees the object URL.
    photo.remove(); await flush();
    expect(revoke).toHaveBeenCalledTimes(2);
  });

  it("aborts a download still running when it leaves the page", async () => {
    let signal: AbortSignal | undefined;
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) => { signal = init?.signal ?? undefined; return new Promise<Response>(() => undefined); }));
    const photo = document.createElement("sp-care-photo") as SpCarePhoto;
    Object.assign(photo, { hass: harness().hass, plantId: "plant-1", eventId: EVENT_ID, photoId: hex(1), version: meta(1).v, eager: true });
    document.body.append(photo); await settle(photo); await flush();
    expect(signal?.aborted).toBe(false);
    photo.remove(); await flush();
    expect(signal?.aborted).toBe(true);
  });
});

// The plant page with a care history held by the test.
function photoBackend(events: CareEvent[], photos: Record<string, ReturnType<typeof meta>> = {}, overrides: Record<string, (msg: Record<string, unknown>) => unknown> = {}) {
  const plant: PlantRecord = { ...structuredClone(sample), care_events: events };
  const summary = () => { const waterings = plant.care_events!.filter(e => e.kind === "watering"); return { watering_count: waterings.length, last_watered_at: waterings[0]?.occurred_at ?? null, last_watered_local_date: waterings[0]?.local_date ?? null }; };
  const h = harness([plant], msg => {
    const override = overrides[String(msg.type)]?.(msg);
    if (override !== undefined) return override;
    switch (msg.type) {
      case "smart_plants/care/edit": {
        if (msg.expected_revision !== plant.revision) throw { code: "revision_conflict" };
        const index = plant.care_events!.findIndex(e => e.id === msg.event_id);
        const event = { ...plant.care_events![index]!, kind: msg.kind as CareEvent["kind"], occurred_at: msg.occurred_at as string, local_date: String(msg.occurred_at).slice(0, 10), payload: msg.payload as CareEvent["payload"] };
        plant.care_events![index] = event; plant.revision++;
        return { plant: structuredClone(plant), event: structuredClone(event), summary: summary(), care_photos: {} };
      }
      case "smart_plants/panel/info": return { ...capabilities, care_photo_limits: LIMITS };
      case "smart_plants/care/list": return { revision: plant.revision, events: structuredClone(plant.care_events), summary: summary(), care_photos: photos };
      case "smart_plants/care/add": case "smart_plants/care/add_watering": {
        const event = careEvent({ kind: msg.type === "smart_plants/care/add" ? msg.kind as CareEvent["kind"] : "watering", occurred_at: msg.occurred_at as string, local_date: String(msg.occurred_at).slice(0, 10),
          payload: msg.type === "smart_plants/care/add" ? msg.payload as CareEvent["payload"] : { note: msg.note as string | null }, ...msg.type === "smart_plants/care/add_watering" ? { photos: [hex(7), hex(8)] } : {} });
        plant.care_events = [event, ...plant.care_events!.filter(e => e.id !== event.id)]; plant.revision++;
        return { plant: structuredClone(plant), event, summary: summary(), care_photos: {} };
      }
      case "smart_plants/care/delete": {
        plant.care_events = plant.care_events!.filter(e => e.id !== msg.event_id); plant.revision++;
        return { plant: structuredClone(plant), summary: summary() };
      }
      default: return undefined;
    }
  });
  // Each upload adds the photo to the entry, one revision later.
  // Like the server, a photo key names the photo, and a key already on the
  // entry answers with the entry as it is.
  const uploadReply = (xhr: FakeXhr) => {
    const query = new URL(xhr.url, "http://localhost").searchParams;
    const key = query.get("photo_key");
    const event = plant.care_events!.find(item => xhr.url.includes(`/care/${item.id}/photos`)) ?? plant.care_events![0]!;
    if (key && event.photos?.includes(key)) { xhr.respond(200, { plant: structuredClone(plant), event: structuredClone(event), care_photos: { [key]: photos[key] } }); return; }
    if (Number(query.get("expected_revision")) !== plant.revision) { xhr.respond(409, { error: { code: "revision_conflict" } }); return; }
    const id = key ?? hex(100 + FakeXhr.sent.length);
    event.photos = [...event.photos ?? [], id]; plant.revision++;
    photos[id] = meta(100 + FakeXhr.sent.length);
    xhr.progress(50, 100);
    if (lose.has(key ?? "")) { lose.delete(key ?? ""); xhr.onerror?.(); return; }
    xhr.respond(200, { plant: structuredClone(plant), event: structuredClone(event), care_photos: { [id]: photos[id] } });
  };
  // Keys whose upload is stored but whose answer is lost.
  const lose = new Set<string>();
  // A note created with its first photo, from the form the panel sends.
  const noteReply = (xhr: FakeXhr) => {
    const form = xhr.body as FormData;
    const key = new URL(xhr.url, "http://localhost").searchParams.get("photo_key");
    const stored = plant.care_events!.find(item => item.kind === "note" && key && item.photos?.includes(key));
    if (stored) { xhr.respond(200, { plant: structuredClone(plant), event: structuredClone(stored), care_photos: { [key!]: photos[key!] } }); return; }
    if (Number(form.get("expected_revision")) !== plant.revision) { xhr.respond(409, { error: { code: "revision_conflict" } }); return; }
    const id = key ?? hex(100 + FakeXhr.sent.length);
    const occurred = String(form.get("occurred_at"));
    const event = careEvent({ id: "5d0c3c4e-8f7e-4f2a-9d55-0f6b0e2a7c11", kind: "note", occurred_at: occurred, local_date: occurred.slice(0, 10), payload: { text: String(form.get("text")).trim() || null }, photos: [id] });
    plant.care_events = [event, ...plant.care_events!]; plant.revision++;
    photos[id] = meta(100 + FakeXhr.sent.length);
    if (lose.has(key ?? "")) { lose.delete(key ?? ""); xhr.onerror?.(); return; }
    xhr.respond(201, { plant: structuredClone(plant), event: structuredClone(event), care_photos: { [id]: photos[id] } });
  };
  return { h, plant, uploadReply, noteReply, lose };
}
const isNoteUpload = (xhr: FakeXhr) => new URL(xhr.url, "http://localhost").pathname.endsWith("/care/photos");
const mount = async (h: ReturnType<typeof harness>) => { const panel = new SmartPlantsPanel(); panel.hass = h.hass; document.body.append(panel); await settle(panel); return panel; };
const root = (panel: SmartPlantsPanel) => panel.shadowRoot!;
async function pick(panel: SmartPlantsPanel, files: File[]) {
  const input = root(panel).querySelector<HTMLInputElement>("#care-form .photo-add input[type=file]")!;
  Object.defineProperty(input, "files", { configurable: true, value: files });
  input.dispatchEvent(new Event("change")); await flush(); await settle(panel);
}
const status = (panel: SmartPlantsPanel) => root(panel).querySelector("#care-form .photo-status")?.textContent?.trim() ?? "";
// What the care history reads out once the overlay closed after a save.
const announced = (panel: SmartPlantsPanel) => root(panel).querySelector(".care-history .care-announce")?.textContent?.trim() ?? "";
const closeButton = (panel: SmartPlantsPanel) => root(panel).querySelector("sp-care-sheet")!.shadowRoot!.querySelector<HTMLButtonElement>("button.close")!;
// Closes the care form overlay, answering "Discard?" when it asks.
async function discardForm(panel: SmartPlantsPanel) {
  closeButton(panel).click(); await flush(); await settle(panel);
  root(panel).querySelector<HTMLButtonElement>("#care-form .care-ask .go")?.click(); await flush(); await settle(panel);
}

describe("photos in the care form", () => {
  it("uploads picked photos one after another with the revision of the previous reply", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h, plant, uploadReply } = photoBackend([]);
    FakeXhr.onSend = uploadReply;
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    const input = root(panel).querySelector<HTMLInputElement>("#care-form .photo-add input[type=file]")!;
    expect(input.multiple).toBe(true);
    expect(input.hasAttribute("capture")).toBe(false);
    expect(input.closest("label")?.textContent?.trim()).toBe("Add photo");
    await pick(panel, [webp(), webp()]);
    expect([...root(panel).querySelectorAll(".photo-previews [role=img]")].map(item => item.getAttribute("aria-label"))).toEqual(["Photo 1, not uploaded yet", "Photo 2, not uploaded yet"]);
    expect(status(panel)).toBe("2 photos are uploaded on save.");
    root(panel).querySelector<HTMLButtonElement>("button[aria-label='Remove photo 2']")!.click(); await settle(panel);
    await pick(panel, [webp()]);
    await click(panel, "Log care"); await flush(); await settle(panel);
    const added = h.calls.filter(c => c.type === "smart_plants/care/add");
    expect(added).toHaveLength(1);
    expect(FakeXhr.sent.map(xhr => new URL(xhr.url, "http://localhost").searchParams.get("expected_revision"))).toEqual(["2", "3"]);
    expect(plant.care_events![0]!.photos).toHaveLength(2);
    // The overlay closes onto the new entry and says what was saved.
    expect(announced(panel)).toBe("Watering saved with 2 photos.");
    expect(root(panel).querySelector("#care-form")).toBeNull();
    expect(root(panel).querySelector(".photo-previews")).toBeNull();
  });

  it("waits for photos still being prepared before saving, and drops them when the form moves on", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h, uploadReply } = photoBackend([]);
    FakeXhr.onSend = uploadReply;
    const prepare = vi.mocked(prepareImage);
    const slow = deferred<File>(); prepare.mockImplementationOnce(() => slow.promise);
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    const record = () => [...root(panel).querySelectorAll<HTMLButtonElement>("#care-form .actions button")].find(b => b.textContent?.trim() === "Log care")!;
    await pick(panel, [webp()]);
    expect(status(panel)).toBe("Preparing 1 photo…");
    expect(record().disabled).toBe(true);
    // Pressing the button anyway saves nothing yet.
    record().click(); await flush(); await settle(panel);
    expect(h.calls.filter(c => c.type === "smart_plants/care/add")).toHaveLength(0);
    slow.resolve(webp()); await flush(); await settle(panel);
    expect(record().disabled).toBe(false);
    expect(status(panel)).toBe("1 photo is uploaded on save.");
    await click(panel, "Log care"); await flush(); await settle(panel);
    expect(h.calls.filter(c => c.type === "smart_plants/care/add")).toHaveLength(1);
    expect(FakeXhr.sent).toHaveLength(1);
    // A photo still being prepared when the form closes does not join the next form.
    const late = deferred<File>(); prepare.mockImplementationOnce(() => late.promise);
    await click(panel, "Log care");
    await pick(panel, [webp()]);
    await discardForm(panel);
    await click(panel, "Log care");
    expect(record().disabled).toBe(false);
    late.resolve(webp()); await flush(); await settle(panel);
    expect(root(panel).querySelectorAll(".photo-previews [role=img]")).toHaveLength(0);
    expect(status(panel)).toBe("");
  });

  it("lets a new form pick photos at once while a closed form's photos are still being prepared", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([]);
    const prepare = vi.mocked(prepareImage);
    const stale = deferred<File>(); prepare.mockImplementationOnce(() => stale.promise);
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp(), webp()]);
    await discardForm(panel);
    await click(panel, "Log care");
    // The new form doesn't wait for the old batch.
    await pick(panel, [webp()]); await flush(); await settle(panel);
    expect(root(panel).querySelectorAll(".photo-previews [role=img]")).toHaveLength(1);
    expect(status(panel)).toBe("1 photo is uploaded on save.");
    // The old batch's failure is not reported in the new form, and its other photo is not prepared.
    const calls = prepare.mock.calls.length;
    stale.reject(new Error("broken")); await flush(); await settle(panel);
    expect(prepare.mock.calls.length).toBe(calls);
    expect(root(panel).querySelector("#care-form [role=alert]")).toBeNull();
    expect(root(panel).querySelectorAll(".photo-previews [role=img]")).toHaveLength(1);
  });

  it("counts photos picked while earlier ones are still being prepared against the entry's limit", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([]);
    const prepare = vi.mocked(prepareImage);
    const slow = deferred<File>(); prepare.mockImplementationOnce(() => slow.promise);
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp(), webp(), webp()]);
    await pick(panel, [webp(), webp(), webp()]);
    // Only 4 fit, so the form names 4, as many as the placeholders show.
    expect(status(panel)).toBe("Preparing 4 photos…");
    slow.resolve(webp()); await flush(); await settle(panel); await flush(); await settle(panel);
    expect(root(panel).querySelectorAll(".photo-previews [role=img]")).toHaveLength(4);
    expect(root(panel).querySelector("#care-form [role=alert]")?.textContent).toContain("2 photos weren't added");
  });

  it("keeps Log care waiting until every photo of a batch is ready or refused, and frees it when the form closes", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([]);
    const prepare = vi.mocked(prepareImage);
    const first = deferred<File>(), broken = deferred<File>(), late = deferred<File>();
    prepare.mockImplementationOnce(() => first.promise).mockImplementationOnce(() => broken.promise).mockImplementationOnce(() => late.promise);
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    const record = () => [...root(panel).querySelectorAll<HTMLButtonElement>("#care-form .actions button")].find(b => b.textContent?.trim() === "Log care")!;
    const placeholders = () => root(panel).querySelectorAll(".photo-previews li.preparing").length;
    await pick(panel, [webp(), webp(), webp()]);
    expect(status(panel)).toBe("Preparing 3 photos…");
    expect(placeholders()).toBe(3);
    first.resolve(webp()); await flush(); await settle(panel);
    expect(status(panel)).toContain("Preparing 2 photos…");
    expect(placeholders()).toBe(2);
    expect(record().disabled).toBe(true);
    broken.reject(new Error("broken")); await flush(); await settle(panel);
    expect(status(panel)).toContain("Preparing 1 photo…");
    expect(placeholders()).toBe(1);
    expect(record().disabled).toBe(true);
    // The form closes while the last photo is still being prepared.
    await discardForm(panel);
    await click(panel, "Log care");
    expect(record().disabled).toBe(false);
    expect(placeholders()).toBe(0);
    await pick(panel, [webp()]); await flush(); await settle(panel);
    late.resolve(webp()); await flush(); await settle(panel);
    expect(root(panel).querySelectorAll(".photo-previews [role=img]")).toHaveLength(1);
    expect(record().disabled).toBe(false);
    expect(status(panel)).toBe("1 photo is uploaded on save.");
  });

  it("names a failed photo and uploads it again on Retry", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h, uploadReply } = photoBackend([]);
    let failOnce = true;
    FakeXhr.onSend = xhr => { if (FakeXhr.sent.length === 2 && failOnce) { failOnce = false; xhr.respond(413, "<html>Request Entity Too Large</html>"); } else uploadReply(xhr); };
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp(), webp()]);
    await click(panel, "Log care"); await flush(); await settle(panel);
    const alert = [...root(panel).querySelectorAll("#care-form [role=alert]")].map(item => item.textContent?.trim()).join(" ");
    expect(alert).toContain("Watering is saved. Photo 2 of 2 couldn't be uploaded: The photo is larger than your proxy allows (NGINX add-on: 1 MB by default).");
    // The entry is saved: the overlay waits only for the photo.
    expect(root(panel).querySelector("#care-form fieldset")).toBeNull();
    expect(root(panel).querySelector("#care-form .care-saved")?.textContent?.trim()).toBe("Saved");
    await click(panel, "Retry upload"); await flush(); await settle(panel);
    expect(FakeXhr.sent).toHaveLength(3);
    expect(root(panel).querySelector("#care-form")).toBeNull();
    expect(announced(panel)).toBe("Watering saved with 2 photos.");
  });

  it("asks before using a low disk and then uploads with the override", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h, uploadReply } = photoBackend([]);
    FakeXhr.onSend = xhr => { if (!xhr.url.includes("allow_low_disk=1")) xhr.respond(507, { error: { code: "disk_low", message: "little free space", free_bytes: 640 * 1024 * 1024, override_allowed: true } }); else uploadReply(xhr); };
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp(), webp()]);
    await click(panel, "Log care"); await flush(); await settle(panel);
    expect(root(panel).querySelector("#care-form .photo-alert")?.textContent).toContain("Low disk space (640 MB free). Upload anyway?");
    await click(panel, "Upload"); await flush(); await settle(panel);
    // "Upload" covers every photo of this entry: the second goes up without asking.
    expect(FakeXhr.sent.map(xhr => xhr.url.includes("allow_low_disk=1"))).toEqual([false, true, true]);
    expect(announced(panel)).toBe("Watering saved with 2 photos.");
  });

  it("says when the disk is too full even for an override", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([]);
    FakeXhr.onSend = xhr => xhr.respond(507, { error: { code: "disk_low", message: "little free space", free_bytes: 100, override_allowed: false } });
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp(), webp()]);
    await click(panel, "Log care"); await flush(); await settle(panel);
    expect(root(panel).querySelector("#care-form .photo-alert")?.textContent).toContain("2 of 2 photos couldn't be uploaded: There's too little free disk space");
    // The rest are not tried once the disk said no.
    expect(FakeXhr.sent).toHaveLength(1);
  });
});

describe("a note of photos only", () => {
  async function openNote(panel: SmartPlantsPanel) {
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    const select = root(panel).querySelector<HTMLSelectElement>("#care-form select")!;
    select.value = "note"; select.dispatchEvent(new Event("change")); await settle(panel);
  }
  const noteLabel = (panel: SmartPlantsPanel) => [...root(panel).querySelectorAll("#care-form label")].map(label => [...label.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join("").trim()).find(text => text?.startsWith("Note"));

  it("is created with its first photo, and the rest go to it", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h, plant, uploadReply, noteReply } = photoBackend([]);
    FakeXhr.onSend = xhr => isNoteUpload(xhr) ? noteReply(xhr) : uploadReply(xhr);
    const panel = await mount(h);
    await openNote(panel);
    expect(noteLabel(panel)).toBe("Note text");
    await pick(panel, [webp(), webp()]);
    expect(noteLabel(panel)).toBe("Note (optional with a photo)");
    await click(panel, "Log care"); await flush(); await settle(panel);
    expect(h.calls.some(c => c.type === "smart_plants/care/add")).toBe(false);
    const [first, second] = FakeXhr.sent;
    expect(first!.url).toMatch(/^\/api\/smart_plants\/plants\/plant-1\/care\/photos\?photo_key=[0-9a-f]{32}$/);
    const form = first!.body as FormData;
    expect([form.get("expected_revision"), form.get("text"), form.get("allow_low_disk"), (form.get("photo") as File).type]).toEqual(["1", "", null, "image/webp"]);
    expect(first!.headers["Content-Type"]).toBeUndefined();
    expect(second!.url).toMatch(/^\/api\/smart_plants\/plants\/plant-1\/care\/5d0c3c4e-8f7e-4f2a-9d55-0f6b0e2a7c11\/photos\?expected_revision=2&photo_key=[0-9a-f]{32}$/);
    expect(plant.care_events![0]!.payload).toEqual({ text: null });
    expect(plant.care_events![0]!.photos).toHaveLength(2);
    expect(announced(panel)).toBe("Note saved with 2 photos.");
  });

  it("creates nothing when its first photo fails, and keeps the form for Retry", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h, plant, uploadReply, noteReply } = photoBackend([]);
    let fail = true;
    FakeXhr.onSend = xhr => {
      if (isNoteUpload(xhr) && fail) { fail = false; xhr.respond(413, "<html>Request Entity Too Large</html>"); }
      else if (isNoteUpload(xhr)) noteReply(xhr); else uploadReply(xhr);
    };
    const panel = await mount(h);
    await openNote(panel);
    await pick(panel, [webp()]);
    await click(panel, "Log care"); await flush(); await settle(panel);
    expect(plant.care_events).toEqual([]);
    expect(root(panel).querySelector("#care-form .photo-alert")?.textContent).toContain("The photo is larger than your proxy allows");
    expect([...root(panel).querySelectorAll(".photo-previews [role=img]")].map(item => item.getAttribute("aria-label"))).toEqual(["Photo 1, not uploaded yet"]);
    await click(panel, "Retry upload"); await flush(); await settle(panel);
    expect(plant.care_events).toHaveLength(1);
    expect(announced(panel)).toBe("Note saved with 1 photo.");
    expect(root(panel).querySelector(".photo-previews")).toBeNull();
  });

  it("still needs its text without a photo", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([]);
    const panel = await mount(h);
    await openNote(panel);
    await click(panel, "Log care");
    expect(root(panel).querySelector("[role=alert]")?.textContent).toContain("Enter a note (up to 1,000 characters).");
    expect(FakeXhr.sent).toHaveLength(0);
  });
});

describe("photos in the care history", () => {
  const withPhotos = careEvent({ photos: [hex(1), hex(2), hex(3)] });
  const photos = { [hex(1)]: meta(1), [hex(2)]: meta(2), [hex(3)]: meta(3) };

  it("shows thumbnails, the With photos chip and an Add photos item", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([withPhotos, careEvent({ id: "0a3ad4c1-3a3b-4d1c-9fd3-2f3c7c0f4a11", occurred_at: "2026-11-01T10:00:00+01:00", local_date: "2026-11-01" })], photos);
    const panel = await mount(h);
    await click(panel, "Aloe");
    // Recent care: one thumbnail with "+2".
    const recent = root(panel).querySelector<HTMLButtonElement>("button.recent-thumb")!;
    expect(recent.getAttribute("aria-label")).toBe("Open photo 1 of 3: Repotting on Nov 12, 2026");
    expect(recent.textContent?.trim()).toBe("+2");
    await click(panel, "Care");
    expect([...root(panel).querySelectorAll(".care-history button.thumb")].map(b => b.getAttribute("aria-label"))).toEqual([
      "Open photo 1 of 3: Repotting on Nov 12, 2026", "Open photo 2 of 3: Repotting on Nov 12, 2026", "Open photo 3 of 3: Repotting on Nov 12, 2026"]);
    // Only one kind, but photos: the chip row shows, with the photo chip last.
    const chips = [...root(panel).querySelectorAll(".fchip")].map(chip => chip.textContent?.trim());
    expect(chips.at(-1)).toBe("With photos");
    await click(panel, "With photos");
    // The photo filter shows the timeline, with the same options per entry.
    expect(root(panel).querySelectorAll(".care-history .li")).toHaveLength(0);
    expect(root(panel).querySelectorAll(".care-history .tl-entry")).toHaveLength(1);
    const item = [...root(panel).querySelectorAll<HTMLElement>("ha-dropdown-item")].find(i => i.getAttribute("value") === "add_photos")!;
    expect(item.hasAttribute("disabled")).toBe(false);
    expect([...item.parentElement!.querySelectorAll("ha-dropdown-item")][0]).toBe(item);
  });

  it("shows nothing new for entries without photos", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([careEvent()]);
    const panel = await mount(h);
    await click(panel, "Aloe");
    expect(root(panel).querySelector("button.recent-thumb, sp-care-photo")).toBeNull();
    await click(panel, "Care");
    expect(root(panel).querySelector(".fchip, .photo-grid")).toBeNull();
  });

  it("names the photo count before deleting an entry", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const confirm = vi.fn(() => false); vi.stubGlobal("confirm", confirm);
    const { h } = photoBackend([withPhotos], photos);
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care");
    await click(panel, "Delete repotting");
    expect(confirm).toHaveBeenCalledWith("Delete this repotting and its 3 photos? This can't be undone.");
    expect(h.calls.some(c => c.type === "smart_plants/care/delete")).toBe(false);
  });

  it("opens the viewer on a thumbnail and moves between the entry's photos", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([withPhotos], photos);
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care");
    root(panel).querySelectorAll<HTMLButtonElement>(".care-history button.thumb")[1]!.click(); await settle(panel);
    const viewer = root(panel).querySelector("sp-photo-viewer")!;
    await settle(viewer);
    const shadow = viewer.shadowRoot!;
    expect(shadow.querySelector("h2")?.textContent).toBe("Repotting · Nov 12, 2026");
    expect(shadow.querySelector(".position")?.textContent).toBe("Photo 2 of 3");
    expect(shadow.querySelector(".caption")?.textContent).toBe("Fresh soil");
    shadow.querySelector("dialog")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); await settle(viewer);
    expect(shadow.querySelector(".position")?.textContent).toBe("Photo 3 of 3");
    expect(shadow.querySelector<HTMLButtonElement>("button[aria-label='Next photo']")!.disabled).toBe(true);
    expect([...shadow.querySelectorAll("ha-dropdown-item")].map(item => item.textContent?.trim())).toEqual(["Download", "Remove photo"]);
    shadow.querySelector<HTMLButtonElement>("button[aria-label='Close photo']")!.click(); await settle(panel);
    expect(root(panel).querySelector("sp-photo-viewer")).toBeNull();
  });
});

describe("the care timeline", () => {
  const OTHER = "0a3ad4c1-3a3b-4d1c-9fd3-2f3c7c0f4a11";
  const PLAIN = "1b4be5d2-4b4c-4e2d-8fae-3f4d8d1f5b22";
  const events = () => [
    careEvent({ photos: [hex(1), hex(2)] }),
    careEvent({ id: PLAIN, kind: "watering", occurred_at: "2026-11-05T09:00:00+01:00", local_date: "2026-11-05", payload: { note: null } }),
    careEvent({ id: OTHER, kind: "note", occurred_at: "2026-10-20T18:30:00+02:00", local_date: "2026-10-20", payload: { text: "New leaf" }, photos: [hex(3)] }),
  ];
  const photos = { [hex(1)]: meta(1), [hex(2)]: meta(2), [hex(3)]: meta(3) };
  async function openTimeline() {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const backend = photoBackend(events(), photos);
    backend.plant.acquired_at = "2025-08-01T00:00:00.000Z";
    const panel = await mount(backend.h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "With photos");
    return { panel, ...backend };
  }

  it("shows the entries with photos by month and day, with the plant's age and the entry's options", async () => {
    const { panel } = await openTimeline();
    const tl = root(panel).querySelector(".care-history .tl")!;
    expect([...tl.querySelectorAll(".tl-month-h")].map(h => [h.getAttribute("aria-level"), h.textContent?.trim()])).toEqual([["4", "November 2026"], ["4", "October 2026"]]);
    expect([...tl.querySelectorAll(".tl-day-h")].map(h => h.textContent?.replace(/\s+/g, " ").trim())).toEqual(["Thu, Nov 12 · 1 y 3 m, 1 year, 3 months", "Tue, Oct 20 · 1 y 2 m, 1 year, 2 months"]);
    // The short age is shown; screen readers get it in full words instead.
    expect(tl.querySelector(".tl-age")?.getAttribute("aria-hidden")).toBe("true");
    expect(tl.querySelector(".tl-date .sr-only")?.textContent).toBe(", 1 year, 3 months");
    expect([...tl.querySelectorAll(".tl-entry")].map(e => e.querySelector(".tl-title")?.textContent)).toEqual(["Repotting", "Note"]);
    // The plain watering has no photo, so it isn't shown; one row per day, so no times.
    expect(tl.querySelector("time")).toBeNull();
    expect(tl.querySelector(".tl-note")?.textContent).toBe("Fresh soil");
    expect(tl.querySelectorAll(".tl-photos button")).toHaveLength(3);
    expect(tl.querySelector(".tl-photos")!.classList.contains("n2")).toBe(true);
    expect(tl.querySelectorAll(".tl-entry button[aria-label^='Options for']")).toHaveLength(2);
    // Back to All: the list again.
    await click(panel, "All");
    expect(root(panel).querySelector(".care-history .tl")).toBeNull();
    expect(root(panel).querySelectorAll(".care-history .li")).toHaveLength(3);
  });

  it("pages through every photo of the timeline in the viewer, with a strip", async () => {
    const { panel } = await openTimeline();
    root(panel).querySelectorAll<HTMLButtonElement>(".tl-photos button")[1]!.click(); await settle(panel);
    const viewer = root(panel).querySelector("sp-photo-viewer")!;
    await settle(viewer);
    const shadow = viewer.shadowRoot!;
    expect(shadow.querySelector(".position")?.textContent).toBe("Photo 2 of 3");
    expect(shadow.querySelector(".meta [aria-hidden]")?.textContent).toBe("Aloe · 1 y 3 m");
    expect(shadow.querySelector(".meta .sr-only")?.textContent).toBe("Aloe, 1 year, 3 months");
    const strip = [...shadow.querySelectorAll<HTMLButtonElement>(".strip button")];
    expect(strip.map(b => b.getAttribute("aria-current"))).toEqual(["false", "true", "false"]);
    expect(shadow.querySelector(".strip")?.getAttribute("aria-label")).toBe("All photos in this view");
    shadow.querySelector("dialog")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); await settle(viewer);
    expect(shadow.querySelector("h2")?.textContent).toBe("Note · Oct 20, 2026");
    expect(shadow.querySelector(".caption")?.textContent).toBe("New leaf");
    expect([...shadow.querySelectorAll("ha-dropdown-item")].map(item => item.textContent?.trim())).toEqual(["Download", "Remove photo"]);
    // One tab stop in the strip: the shown photo.
    expect(strip.map(b => b.getAttribute("tabindex"))).toEqual(["-1", "-1", "0"]);
    // A page re-render with the same photos leaves a scrolled strip alone.
    const scroll = vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(() => undefined);
    panel.requestUpdate(); await settle(panel); await settle(viewer);
    expect(scroll).not.toHaveBeenCalled();
    scroll.mockRestore();
    strip[0]!.click(); await settle(viewer); await settle(viewer);
    expect(shadow.querySelector(".position")?.textContent).toBe("Photo 1 of 3");
    expect(shadow.activeElement).toBe(strip[0]);
    // Paging by key from the strip takes focus along.
    shadow.querySelector("dialog")!.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true })); await settle(viewer); await settle(viewer);
    expect(shadow.activeElement).toBe(strip[2]);
    strip[0]!.click(); await settle(viewer); await settle(viewer);
    shadow.querySelector<HTMLButtonElement>("button[aria-label='Close photo']")!.click(); await settle(panel); await settle(panel);
    expect(root(panel).querySelector("sp-photo-viewer")).toBeNull();
    // Focus lands on the photo shown last.
    expect(root(panel).activeElement?.getAttribute("data-photo")).toBe(hex(1));
  });

  it("stays open on the next photo when one is removed, and goes back to the list when the last is gone", async () => {
    let remaining = [hex(2)];
    vi.stubGlobal("confirm", vi.fn(() => true));
    const { panel, plant } = await openTimeline();
    const toasts: string[] = []; panel.addEventListener("hass-notification", e => toasts.push((e as CustomEvent<{ message: string }>).detail.message));
    let fail = true;
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) => {
      if (init?.method !== "DELETE") return new Promise<Response>(() => undefined);
      if (fail) { fail = false; return Promise.resolve(Response.json({ error: { code: "storage_failed" } }, { status: 500 })); }
      const event = remaining.length ? careEvent({ photos: remaining }) : careEvent();
      plant.revision++;
      return Promise.resolve(Response.json({ plant: { ...structuredClone(sample), revision: plant.revision, care_events: [event] }, event, care_photos: {} }));
    }));
    root(panel).querySelectorAll<HTMLButtonElement>(".tl-photos button")[0]!.click(); await settle(panel);
    let viewer = root(panel).querySelector("sp-photo-viewer")!; await settle(viewer);
    // A removal that failed says so inside the viewer, which covers the page.
    viewer.dispatchEvent(new CustomEvent("photo-remove", { detail: { eventId: EVENT_ID, photoId: hex(1) }, bubbles: true, composed: true }));
    await flush(); await settle(panel); await settle(viewer);
    expect(viewer.shadowRoot!.querySelector("[role=alert]")?.textContent).toBeTruthy();
    const { photos: _gone, ...note } = events()[2]!;
    plant.care_events = [careEvent({ photos: remaining }), events()[1]!, note];
    viewer.dispatchEvent(new CustomEvent("photo-remove", { detail: { eventId: EVENT_ID, photoId: hex(1) }, bubbles: true, composed: true }));
    await flush(); await settle(panel); await settle(panel);
    viewer = root(panel).querySelector("sp-photo-viewer")!;
    expect(viewer).not.toBeNull(); await settle(viewer);
    expect(viewer.shadowRoot!.querySelector(".position")?.textContent).toBe("Photo 1 of 1");
    // So does the confirmation, not Home Assistant's toast behind it.
    expect(viewer.shadowRoot!.querySelector("[role=status]")?.textContent?.trim()).toBe("Photo removed");
    expect(viewer.shadowRoot!.querySelector("[role=alert]")).toBeNull();
    expect(toasts).toEqual([]);
    // Every photo gone: the list returns and focus goes to the care heading.
    remaining = [];
    plant.care_events = [careEvent(), events()[1]!, note];
    viewer.dispatchEvent(new CustomEvent("photo-remove", { detail: { eventId: EVENT_ID, photoId: hex(2) }, bubbles: true, composed: true }));
    await flush(); await settle(panel); await settle(panel);
    expect(root(panel).querySelector("sp-photo-viewer")).toBeNull();
    expect(root(panel).querySelector(".care-history .tl")).toBeNull();
    expect(root(panel).activeElement?.id).toBe("care-heading");
    // The viewer is gone, so the toast says it.
    expect(toasts).toEqual(["Photo removed"]);
  });
});

describe("the care timeline, more cases", () => {
  const OTHER = "0a3ad4c1-3a3b-4d1c-9fd3-2f3c7c0f4a11";
  const events = () => [
    careEvent({ photos: [hex(1), hex(2)] }),
    careEvent({ id: OTHER, kind: "note", occurred_at: "2026-10-20T18:30:00+02:00", local_date: "2026-10-20", payload: { text: "New leaf" }, photos: [hex(3)] }),
  ];
  const photos = { [hex(1)]: meta(1), [hex(2)]: meta(2), [hex(3)]: meta(3) };
  async function openTimeline() {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const backend = photoBackend(events(), photos);
    const panel = await mount(backend.h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "With photos");
    return { panel, ...backend };
  }

  it("highlights and focuses an entry saved from its options on the timeline, which stays shown", async () => {
    const timers: Array<() => void> = [];
    const setTimer = window.setTimeout.bind(window);
    vi.spyOn(window, "setTimeout").mockImplementation(((handler: () => void, delay?: number) => {
      if (delay === 2000) { timers.push(handler); return 0; }
      return setTimer(handler, delay);
    }) as typeof window.setTimeout);
    const { panel } = await openTimeline();
    const menu = root(panel).querySelector(`.care-history .tl [data-event="${OTHER}"] ha-dropdown`)!;
    menu.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "edit" } } })); await settle(panel); await settle(panel);
    const note = root(panel).querySelector<HTMLTextAreaElement | HTMLInputElement>("#care-form textarea, #care-form input[type=text]")!;
    note.value = "Two new leaves"; note.dispatchEvent(new Event("input", { bubbles: true })); await settle(panel);
    root(panel).querySelector<HTMLButtonElement>("#care-form .care-actions .save")!.click(); await settle(panel); await settle(panel); await settle(panel);
    expect(root(panel).querySelector("#care-form")).toBeNull();
    // Still the timeline: the entry keeps its photo.
    const card = root(panel).querySelector<HTMLElement>(`.care-history .tl [data-event="${OTHER}"]`)!;
    expect(card).not.toBeNull();
    expect(card.textContent).toContain("Two new leaves");
    expect(card.classList.contains("flash")).toBe(true);
    expect(root(panel).activeElement).toBe(card);
    timers.forEach(run => run()); await settle(panel);
    expect(root(panel).querySelector(`.care-history .tl [data-event="${OTHER}"]`)!.classList.contains("flash")).toBe(false);
  });

  it("opened on a later photo, shows the photo after it when that one is removed", async () => {
    vi.stubGlobal("confirm", vi.fn(() => true));
    const { panel, plant } = await openTimeline();
    vi.stubGlobal("fetch", vi.fn((_url: string, init?: RequestInit) => {
      if (init?.method !== "DELETE") return new Promise<Response>(() => undefined);
      const event = careEvent({ photos: [hex(1)] }); plant.revision++;
      return Promise.resolve(Response.json({ plant: { ...structuredClone(sample), revision: plant.revision, care_events: [event] }, event, care_photos: {} }));
    }));
    root(panel).querySelectorAll<HTMLButtonElement>(".tl-photos button")[1]!.click(); await settle(panel);
    let viewer = root(panel).querySelector("sp-photo-viewer")!; await settle(viewer);
    expect(viewer.shadowRoot!.querySelector(".position")?.textContent).toBe("Photo 2 of 3");
    plant.care_events = [careEvent({ photos: [hex(1)] }), events()[1]!];
    viewer.dispatchEvent(new CustomEvent("photo-remove", { detail: { eventId: EVENT_ID, photoId: hex(2) }, bubbles: true, composed: true }));
    await flush(); await settle(panel); await settle(panel);
    viewer = root(panel).querySelector("sp-photo-viewer")!; await settle(viewer);
    // The same place in the list now holds the next photo: the note's.
    expect(viewer.shadowRoot!.querySelector(".position")?.textContent).toBe("Photo 2 of 2");
    expect(viewer.shadowRoot!.querySelector("h2")?.textContent).toBe("Note · Oct 20, 2026");
    viewer.shadowRoot!.querySelector<HTMLButtonElement>("button[aria-label='Close photo']")!.click(); await settle(panel); await settle(panel);
    expect(root(panel).activeElement?.getAttribute("data-photo")).toBe(hex(3));
  });
});

describe("care photo edge cases", () => {
  it("closes the viewer when its entry's last photo is removed", async () => {
    vi.stubGlobal("fetch", vi.fn((url: string, init?: RequestInit) => {
      if (init?.method !== "DELETE") return new Promise<Response>(() => undefined);
      void url;
      return Promise.resolve(Response.json({ plant: { ...structuredClone(sample), revision: 2, care_events: [careEvent()] }, event: careEvent(), care_photos: {} }));
    }));
    vi.stubGlobal("confirm", vi.fn(() => true));
    const { h, plant } = photoBackend([careEvent({ photos: [hex(1)] })], { [hex(1)]: meta(1) });
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care");
    const thumb = root(panel).querySelector<HTMLButtonElement>(".care-history button.thumb")!;
    thumb.click(); await settle(panel);
    const viewer = root(panel).querySelector("sp-photo-viewer")!;
    await settle(viewer);
    plant.care_events = [careEvent()];
    viewer.dispatchEvent(new CustomEvent("photo-remove", { detail: { eventId: EVENT_ID, photoId: hex(1) }, bubbles: true, composed: true }));
    await flush(); await settle(panel); await settle(panel);
    expect(root(panel).querySelector("sp-photo-viewer")).toBeNull();
    // Focus goes back to the page, not lost with the viewer.
    expect(root(panel).activeElement).not.toBeNull();
  });

  it("can't be closed while a photo uploads", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([careEvent({ photos: [hex(1)] })], { [hex(1)]: meta(1) });
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp()]);
    await click(panel, "Log care"); await flush();
    expect(FakeXhr.sent).toHaveLength(1);
    expect(root(panel).querySelector<HTMLButtonElement>(".care-history .li ha-dropdown button")!.disabled).toBe(true);
    // The close button, Cancel, Escape and the backdrop all leave it open.
    expect(closeButton(panel).disabled).toBe(true);
    expect(root(panel).querySelector<HTMLButtonElement>("#care-form .care-actions .cancel")!.disabled).toBe(true);
    const dialog = root(panel).querySelector("sp-care-sheet")!.shadowRoot!.querySelector("dialog")!;
    dialog.dispatchEvent(new Event("cancel", { cancelable: true })); dialog.click(); await flush(); await settle(panel);
    expect(FakeXhr.sent[0]!.aborted).toBe(false);
    expect(root(panel).querySelector("#care-form")).not.toBeNull();
    expect(root(panel).querySelector("#care-form .care-ask")).toBeNull();
  });

  it("waits for the low-disk answer before the form can close", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([]);
    FakeXhr.onSend = xhr => xhr.respond(507, { error: { code: "disk_low", message: "little free space", free_bytes: 640 * 1024 * 1024, override_allowed: true } });
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp()]);
    await click(panel, "Log care"); await flush(); await settle(panel);
    expect(root(panel).querySelector("#care-form .photo-alert")?.textContent).toContain("Upload anyway?");
    expect(closeButton(panel).disabled).toBe(true);
    root(panel).querySelector<HTMLButtonElement>("#care-form .photo-alert button")!.click(); await flush(); await settle(panel);
    expect(FakeXhr.sent).toHaveLength(1);
    expect(closeButton(panel).disabled).toBe(false);
    await discardForm(panel);
    expect(root(panel).querySelector("#care-form")).toBeNull();
    await click(panel, "Log care");
    expect(root(panel).querySelector<HTMLButtonElement>("#care-form fieldset")!.disabled).toBe(false);
  });

  it("keeps an edit open when none of its new photos goes up", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const note = careEvent({ kind: "note", payload: { text: "Old text" } });
    const { h, plant, uploadReply } = photoBackend([note]);
    let fail = true;
    FakeXhr.onSend = xhr => { if (fail) { fail = false; xhr.respond(413, "<html>too large</html>"); } else uploadReply(xhr); };
    const panel = await mount(h);
    const toasts: string[] = []; panel.addEventListener("hass-notification", e => toasts.push((e as CustomEvent<{ message: string }>).detail.message));
    await click(panel, "Aloe"); await click(panel, "Care");
    await click(panel, "Edit note");
    const text = root(panel).querySelector<HTMLInputElement>("#care-form input[type=text]")!;
    text.value = ""; text.dispatchEvent(new Event("input")); await settle(panel);
    await pick(panel, [webp()]);
    await click(panel, "Save"); await flush(); await settle(panel);
    // Nothing changed: the note keeps its text, and the form its edit.
    expect(toasts).toEqual([]);
    expect(h.calls.some(c => c.type === "smart_plants/care/edit")).toBe(false);
    expect(plant.care_events![0]!.payload).toEqual({ text: "Old text" });
    expect(root(panel).querySelector("#care-form .photo-alert")?.textContent).toContain("The photo is larger than your proxy allows");
    expect(root(panel).querySelectorAll(".photo-previews [role=img]")).toHaveLength(1);
    expect(root(panel).querySelector<HTMLInputElement>("#care-form input[type=text]")!.value).toBe("");
    await click(panel, "Retry upload"); await flush(); await settle(panel); await flush(); await settle(panel);
    expect(h.calls.filter(c => c.type === "smart_plants/care/edit")).toHaveLength(1);
    expect(toasts).toEqual(["Saved"]);
  });
});

describe("uploads that may have been stored", () => {
  const keyOf = (xhr: FakeXhr) => new URL(xhr.url, "http://localhost").searchParams.get("photo_key");

  it("resends a photo whose answer was lost with its key, and stores it once", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h, plant, uploadReply, lose } = photoBackend([]);
    FakeXhr.onSend = xhr => { if (FakeXhr.sent.length === 2) lose.add(keyOf(xhr)!); uploadReply(xhr); };
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp(), webp()]);
    await click(panel, "Log care"); await flush(); await settle(panel);
    expect(root(panel).querySelector("#care-form .photo-alert")?.textContent).toContain("Photo 2 of 2");
    await click(panel, "Retry upload"); await flush(); await settle(panel);
    const keys = FakeXhr.sent.map(keyOf);
    expect(keys[2]).toBe(keys[1]);
    expect(new Set(keys).size).toBe(2);
    expect(plant.care_events![0]!.photos).toEqual([keys[0], keys[1]]);
    expect(announced(panel)).toBe("Watering saved with 2 photos.");
  });

  it("does not log a note twice when its first answer was lost", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h, plant, noteReply, uploadReply, lose } = photoBackend([]);
    FakeXhr.onSend = xhr => { if (FakeXhr.sent.length === 1) lose.add(keyOf(xhr)!); if (isNoteUpload(xhr)) noteReply(xhr); else uploadReply(xhr); };
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    const select = root(panel).querySelector<HTMLSelectElement>("#care-form select")!;
    select.value = "note"; select.dispatchEvent(new Event("change")); await settle(panel);
    await pick(panel, [webp()]);
    await click(panel, "Log care"); await flush(); await settle(panel);
    expect(plant.care_events).toHaveLength(1);
    expect(root(panel).querySelectorAll(".photo-previews [role=img]")).toHaveLength(1);
    await click(panel, "Retry upload"); await flush(); await settle(panel);
    expect(FakeXhr.sent.map(keyOf)).toEqual([keyOf(FakeXhr.sent[0]!), keyOf(FakeXhr.sent[0]!)]);
    expect(plant.care_events).toHaveLength(1);
    expect(h.calls.some(c => c.type === "smart_plants/care/edit")).toBe(false);
    expect(announced(panel)).toBe("Note saved with 1 photo.");
  });

  async function lostNote(options: { clamp?: boolean } = {}) {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    let failEdit = false;
    const backend = photoBackend([], {}, { "smart_plants/care/edit": () => { if (!failEdit) return undefined; failEdit = false; throw { code: "storage_failed" }; } });
    const { h, plant, noteReply, uploadReply, lose } = backend;
    FakeXhr.onSend = xhr => {
      if (FakeXhr.sent.length === 1) lose.add(keyOf(xhr)!);
      if (isNoteUpload(xhr)) {
        noteReply(xhr);
        // The server moved the time back to its clock.
        if (options.clamp && FakeXhr.sent.length === 1) plant.care_events![0]!.occurred_at = "2026-01-02T11:10:00+01:00";
      } else uploadReply(xhr);
    };
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    const select = root(panel).querySelector<HTMLSelectElement>("#care-form select")!;
    select.value = "note"; select.dispatchEvent(new Event("change")); await settle(panel);
    const when = root(panel).querySelector<HTMLInputElement>("#care-form input[type=datetime-local]")!;
    when.value = "2026-01-02T11:15"; when.dispatchEvent(new Event("input")); await settle(panel);
    await pick(panel, [webp(), webp()]);
    await click(panel, "Log care"); await flush(); await settle(panel);
    return { ...backend, panel, failNextEdit: () => { failEdit = true; } };
  }

  it("locks the form while it isn't known whether the note was saved", async () => {
    const { panel, plant } = await lostNote();
    expect(plant.care_events).toHaveLength(1);
    expect(root(panel).querySelector<HTMLFieldSetElement>("#care-form fieldset")!.disabled).toBe(true);
    expect(root(panel).querySelector("#care-form .photo-alert")?.textContent).toContain("It isn't known whether the note was saved.");
    expect([...root(panel).querySelectorAll("#care-form .photo-alert button")].map(b => b.textContent?.trim())).toEqual(["Discard", "Retry upload"]);
    expect(root(panel).querySelector<HTMLButtonElement>(".care-history .li ha-dropdown button")!.disabled).toBe(true);
  });

  it("goes on with the same note after Retry when its edit failed", async () => {
    const { panel, h, plant, failNextEdit } = await lostNote({ clamp: true });
    failNextEdit();
    // Retry finds the note with the same key; its moved time is set back,
    // which fails once.
    await click(panel, "Retry upload"); await flush(); await settle(panel);
    expect(h.calls.filter(c => c.type === "smart_plants/care/edit")).toHaveLength(1);
    expect(plant.care_events).toHaveLength(1);
    expect(root(panel).querySelector<HTMLFieldSetElement>("#care-form fieldset")!.disabled).toBe(false);
    // Saving again edits that note and uploads the second photo: no new note.
    await click(panel, "Log care"); await flush(); await settle(panel); await flush(); await settle(panel);
    const edits = h.calls.filter(c => c.type === "smart_plants/care/edit");
    expect(edits).toHaveLength(2);
    expect(new Set(edits.map(c => c.event_id))).toEqual(new Set([plant.care_events![0]!.id]));
    expect(h.calls.some(c => c.type === "smart_plants/care/add")).toBe(false);
    expect(FakeXhr.sent.filter(isNoteUpload)).toHaveLength(2);
    expect(plant.care_events).toHaveLength(1);
    // The form time is local to the browser, so compare the instant, not the offset.
    expect(Date.parse(plant.care_events![0]!.occurred_at)).toBe(new Date("2026-01-02T11:15").getTime());
    expect(plant.care_events![0]!.photos).toHaveLength(2);
  });

  it("deletes a note that was saved after all when the form is discarded", async () => {
    const { panel, h, plant } = await lostNote();
    const note = plant.care_events![0]!;
    const fetch = vi.fn(async (url: string) => {
      void url;
      return Response.json({ plant: structuredClone(plant), event: structuredClone(note), care_photos: {} });
    });
    vi.stubGlobal("fetch", fetch);
    const confirm = vi.fn(() => true); vi.stubGlobal("confirm", confirm);
    await click(panel, "Discard"); await flush(); await settle(panel);
    expect(String(fetch.mock.calls[0]![0])).toMatch(/\/care\/photos\?photo_key=[0-9a-f]{32}&replay_only=1$/);
    // The question is asked inside the overlay, not in a browser prompt.
    expect(confirm).not.toHaveBeenCalled();
    expect(root(panel).querySelector("#care-form .care-ask [role=alertdialog], #care-form .care-ask")?.textContent).toContain("Delete note and photo?");
    root(panel).querySelector<HTMLButtonElement>("#care-form .care-ask .go")!.click(); await flush(); await settle(panel); await flush(); await settle(panel);
    expect(h.calls.filter(c => c.type === "smart_plants/care/delete").map(c => c.event_id)).toEqual([note.id]);
    expect(root(panel).querySelector(".photo-previews")).toBeNull();
    expect(root(panel).querySelector("#care-form")).toBeNull();
  });

  it("starts over when a discarded note was never saved", async () => {
    const { panel, h } = await lostNote();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: { code: "not_found" } }, { status: 404 })));
    const confirm = vi.fn(() => true); vi.stubGlobal("confirm", confirm);
    await click(panel, "Discard"); await flush(); await settle(panel);
    expect(confirm).not.toHaveBeenCalled();
    expect(h.calls.some(c => c.type === "smart_plants/care/delete")).toBe(false);
    expect(root(panel).querySelector(".photo-previews")).toBeNull();
  });

  const locked = (panel: SmartPlantsPanel) => root(panel).querySelector<HTMLFieldSetElement>("#care-form fieldset")!.disabled;
  const alertButtons = (panel: SmartPlantsPanel) => [...root(panel).querySelectorAll("#care-form .photo-alert button")].map(b => b.textContent?.trim());

  it("keeps the locked form when the delete is cancelled", async () => {
    const { panel, h, plant } = await lostNote();
    const note = plant.care_events![0]!;
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ plant: structuredClone(plant), event: structuredClone(note), care_photos: {} })));
    await click(panel, "Discard"); await flush(); await settle(panel);
    expect(root(panel).querySelector("#care-form .care-ask")?.textContent).toContain("Delete note and photo?");
    // Escape answers "Keep".
    root(panel).querySelector("sp-care-sheet")!.shadowRoot!.querySelector("dialog")!.dispatchEvent(new Event("cancel", { cancelable: true })); await flush(); await settle(panel); await flush(); await settle(panel);
    expect(root(panel).querySelector("#care-form .care-ask")).toBeNull();
    expect(h.calls.some(c => c.type === "smart_plants/care/delete")).toBe(false);
    expect(locked(panel)).toBe(true);
    expect(alertButtons(panel)).toEqual(["Discard", "Retry upload"]);
    expect(root(panel).querySelectorAll(".photo-previews [role=img]")).toHaveLength(2);
  });

  it("stays locked when Discard can't reach Home Assistant or the upload still runs", async () => {
    const { panel } = await lostNote();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new DOMException("The operation timed out.", "TimeoutError"); }));
    await click(panel, "Discard"); await flush(); await settle(panel);
    expect(locked(panel)).toBe(true);
    expect(alertButtons(panel)).toEqual(["Discard", "Retry upload"]);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: { code: "upload_in_progress" } }, { status: 409 })));
    await click(panel, "Discard"); await flush(); await settle(panel);
    expect(root(panel).querySelector("#care-form .photo-alert")?.textContent).toContain("The photo is still being saved. Try again in a moment.");
    expect(locked(panel)).toBe(true);
    expect(alertButtons(panel)).toEqual(["Discard", "Retry upload"]);
  });

  it("can't be closed while a note is pending; Retry and Discard stay at the bottom", async () => {
    const { panel } = await lostNote();
    const fetch = vi.fn(async () => Response.json({ error: { code: "not_found" } }, { status: 404 }));
    vi.stubGlobal("fetch", fetch);
    expect(closeButton(panel).disabled).toBe(true);
    root(panel).querySelector("sp-care-sheet")!.shadowRoot!.querySelector("dialog")!.dispatchEvent(new Event("cancel", { cancelable: true })); await flush(); await settle(panel);
    expect(fetch).not.toHaveBeenCalled();
    expect(root(panel).querySelector("#care-form")).not.toBeNull();
    expect(root(panel).querySelector("#care-form [slot=footer] .photo-alert")).not.toBeNull();
  });

  it("unlocks without the photo when its key belongs to another entry", async () => {
    const { panel } = await lostNote();
    FakeXhr.onSend = xhr => xhr.respond(409, { error: { code: "photo_key_conflict", message: "the photo key is in use" } });
    await click(panel, "Retry upload"); await flush(); await settle(panel);
    expect(locked(panel)).toBe(false);
    expect(root(panel).querySelectorAll(".photo-previews [role=img]")).toHaveLength(1);
    expect(root(panel).querySelector("#care-form [role=alert]")?.textContent).toContain("already saved with another entry");
    expect(alertButtons(panel)).toEqual([]);
  });

  it("unlocks when Discard finds the key on another entry", async () => {
    const { panel } = await lostNote();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: { code: "photo_key_conflict" } }, { status: 409 })));
    await click(panel, "Discard"); await flush(); await settle(panel);
    expect(locked(panel)).toBe(false);
    expect(root(panel).querySelectorAll(".photo-previews [role=img]")).toHaveLength(1);
  });

  it("unlocks when Retry gets a definite refusal", async () => {
    const { panel, plant } = await lostNote();
    // The first try was in fact not stored; the retry is refused outright.
    plant.care_events = [];
    FakeXhr.onSend = xhr => xhr.respond(400, { error: { code: "photo_limit", message: "care photo limit reached", scope: "plant", max: 100 } });
    await click(panel, "Retry upload"); await flush(); await settle(panel);
    expect(locked(panel)).toBe(false);
    expect(root(panel).querySelector("#care-form .photo-alert")?.textContent).toContain("Photo limit reached (100)");
    expect(alertButtons(panel)).toEqual(["Retry upload"]);
    expect(root(panel).querySelectorAll(".photo-previews [role=img]")).toHaveLength(2);
  });

  it("leaves out a photo whose key another entry holds", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h, plant, uploadReply } = photoBackend([]);
    FakeXhr.onSend = xhr => { if (FakeXhr.sent.length === 1) xhr.respond(409, { error: { code: "photo_key_conflict", message: "the photo key is in use" } }); else uploadReply(xhr); };
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp(), webp()]);
    await click(panel, "Log care"); await flush(); await settle(panel);
    expect(root(panel).querySelector("#care-form [role=alert]")?.textContent).toContain("already saved with another entry");
    expect(plant.care_events![0]!.photos).toHaveLength(1);
    expect(root(panel).querySelector(".photo-previews")).toBeNull();
    expect(root(panel).querySelector("#care-form .photo-alert")).toBeNull();
    // The overlay stays open with the reason until it is closed.
    await click(panel, "Close");
    expect(root(panel).querySelector("#care-form")).toBeNull();
  });
});

describe("leaving with photos not saved", () => {
  it("asks before leaving the plant with picked photos", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([]);
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp()]);
    const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true); vi.stubGlobal("confirm", confirm);
    await click(panel, "Back to overview");
    expect(confirm).toHaveBeenCalledWith("Photos for this plant aren't saved yet. Leave anyway?");
    expect(root(panel).querySelector("#care-form")).not.toBeNull();
    await click(panel, "Back to overview");
    expect(root(panel).querySelector("#care-form")).toBeNull();
  });
});

describe("saving an edit", () => {
  it("keeps the entry's stored time when only photos are added, and a new one when it is edited", async () => {
    fakeXhr();
    // Seconds and an offset the browser doesn't have.
    const stored = "2026-09-20T23:40:37+05:45";
    const { h, plant, uploadReply } = photoBackend([careEvent({ occurred_at: stored, local_date: "2026-09-20" })]);
    FakeXhr.onSend = uploadReply;
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Add photos");
    await pick(panel, [webp()]); await click(panel, "Save"); await flush(); await settle(panel); await flush(); await settle(panel);
    const edits = () => h.calls.filter(c => c.type === "smart_plants/care/edit").map(c => c.occurred_at);
    expect(edits()).toEqual([stored]);
    expect(plant.care_events![0]).toMatchObject({ occurred_at: stored, local_date: "2026-09-20" });
    expect(plant.care_events![0]!.photos).toHaveLength(1);
    await click(panel, "Edit repotting");
    const when = root(panel).querySelector<HTMLInputElement>("#care-form input[type=datetime-local]")!;
    when.value = "2026-09-19T08:15"; when.dispatchEvent(new Event("input")); await settle(panel);
    await click(panel, "Save"); await flush(); await settle(panel);
    expect(edits()[1]).toMatch(/^2026-09-19T08:15:00[+-]\d\d:\d\d$/);
  });
  it("retries once after a revision conflict and shows another admin's change", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    let first = true;
    const backend = photoBackend([careEvent({ kind: "watering", payload: { note: "Old" } })], {}, {
      "smart_plants/care/edit": () => {
        if (!first) return undefined;
        first = false; backend.plant.name = "Aloe renamed"; backend.plant.revision++;
        throw { code: "revision_conflict" };
      },
    });
    const panel = await mount(backend.h);
    await click(panel, "Aloe"); await click(panel, "Care");
    await click(panel, "Edit watering");
    const note = [...root(panel).querySelectorAll<HTMLInputElement>("#care-form input[type=text]")].at(-1)!;
    note.value = "New"; note.dispatchEvent(new Event("input")); await settle(panel);
    await click(panel, "Save"); await flush(); await settle(panel);
    const edits = backend.h.calls.filter(c => c.type === "smart_plants/care/edit");
    expect(edits.map(c => c.expected_revision)).toEqual([1, 2]);
    expect(backend.plant.care_events![0]!.payload).toEqual({ note: "New" });
    expect(root(panel).textContent).toContain("This plant was changed somewhere else");
  });

  it("can't be closed while an edit's photo uploads, and edits nothing before it is up", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h, plant } = photoBackend([careEvent({ kind: "note", payload: { text: "Old" } })]);
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care");
    await click(panel, "Edit note");
    const text = root(panel).querySelector<HTMLInputElement>("#care-form input[type=text]")!;
    text.value = ""; text.dispatchEvent(new Event("input")); await settle(panel);
    await pick(panel, [webp()]);
    await click(panel, "Save"); await flush();
    expect(FakeXhr.sent).toHaveLength(1);
    closeButton(panel).click(); await flush(); await settle(panel);
    expect(FakeXhr.sent[0]!.aborted).toBe(false);
    expect(root(panel).querySelector("#care-form")).not.toBeNull();
    expect(h.calls.some(c => c.type === "smart_plants/care/edit")).toBe(false);
    expect(plant.care_events![0]!.payload).toEqual({ text: "Old" });
  });

  it("can't be closed while its entry is saved, and shows a failed save inside", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const added = deferred<unknown>();
    const { h } = photoBackend([], {}, { "smart_plants/care/add": () => added.promise });
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp()]);
    await click(panel, "Log care");
    expect(closeButton(panel).disabled).toBe(true);
    closeButton(panel).click(); await settle(panel);
    expect(root(panel).querySelector("#care-form")).not.toBeNull();
    const event = careEvent({ kind: "watering", payload: { note: null } });
    added.resolve({ plant: { ...structuredClone(sample), revision: 2, care_events: [event] }, event, summary: { watering_count: 1, last_watered_at: event.occurred_at, last_watered_local_date: event.local_date }, care_photos: {} });
    await flush(); await settle(panel); await flush(); await settle(panel); await flush();
    // This answer lacks what the panel needs: the error shows in the overlay, which stays open with the photo.
    expect(root(panel).querySelector("#care-form .care-error")?.textContent).toContain("unexpected answer");
    expect(root(panel).querySelectorAll("#care-form .photo-previews [role=img]")).toHaveLength(1);
    expect(FakeXhr.sent).toHaveLength(0);
  });
});

describe("thumbnails and the viewer", () => {
  it("drops a planned retry when the thumbnail leaves the page", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    const photo = document.createElement("sp-care-photo") as SpCarePhoto;
    Object.assign(photo, { hass: harness().hass, plantId: "plant-1", eventId: EVENT_ID, photoId: hex(1), version: meta(1).v, eager: true });
    document.body.append(photo); await settle(photo); await flush(); await settle(photo);
    const internals = photo as unknown as { _retry?: unknown };
    expect(internals._retry).toBeDefined();
    expect(photo.shadowRoot!.querySelector("ha-icon")).not.toBeNull();
    photo.remove(); await flush();
    expect(internals._retry).toBeUndefined();
  });

  // Regression guard: the cancel event Chromium sends first already closes it.
  it("closes the viewer after a cancel the page cannot refuse", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const viewer = document.createElement("sp-photo-viewer");
    Object.assign(viewer, { hass: harness().hass, plantId: "plant-1", event: careEvent({ photos: [hex(1)] }), kind: "Repotting", photos: { [hex(1)]: meta(1) }, index: 0 });
    document.body.append(viewer); await settle(viewer);
    const closed = vi.fn(); viewer.addEventListener("viewer-close", closed);
    browserClose(viewer.shadowRoot!.querySelector("dialog")!); await settle(viewer);
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it("closes the viewer the browser closed without a cancel event as the close button does", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const viewer = document.createElement("sp-photo-viewer");
    Object.assign(viewer, { hass: harness().hass, plantId: "plant-1", event: careEvent({ photos: [hex(1)] }), kind: "Repotting", photos: { [hex(1)]: meta(1) }, index: 0 });
    document.body.append(viewer); await settle(viewer);
    const closed = vi.fn(); viewer.addEventListener("viewer-close", closed);
    closeWithoutCancel(viewer.shadowRoot!.querySelector("dialog")!); await settle(viewer);
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it("keeps focus in the viewer at the first and last photo, and Home and End move", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const viewer = document.createElement("sp-photo-viewer");
    Object.assign(viewer, { hass: harness().hass, plantId: "plant-1", event: careEvent({ photos: [hex(1), hex(2), hex(3)] }), kind: "Repotting", photos: { [hex(1)]: meta(1), [hex(2)]: meta(2), [hex(3)]: meta(3) }, index: 1 });
    document.body.append(viewer); await settle(viewer);
    const shadow = viewer.shadowRoot!;
    const next = shadow.querySelector<HTMLButtonElement>("button[aria-label='Next photo']")!;
    next.focus(); next.click(); await settle(viewer); await settle(viewer);
    expect(next.disabled).toBe(true);
    expect(shadow.activeElement).toBe(shadow.querySelector(".frame"));
    const dialog = shadow.querySelector("dialog")!;
    const previous = shadow.querySelector<HTMLButtonElement>("button[aria-label='Previous photo']")!;
    previous.focus();
    dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true })); await settle(viewer); await settle(viewer);
    expect(shadow.querySelector(".position")?.textContent).toBe("Photo 1 of 3");
    expect(shadow.activeElement).toBe(shadow.querySelector(".frame"));
    dialog.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true })); await settle(viewer);
    expect(shadow.querySelector(".position")?.textContent).toBe("Photo 3 of 3");
  });
});

describe("undo with photos", () => {
  it("asks first when the watering to undo took over photos", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([]);
    const panel = await mount(h);
    const toasts: { message: string; action?: { action: () => void } }[] = [];
    panel.addEventListener("hass-notification", e => toasts.push((e as CustomEvent<{ message: string; action?: { action: () => void } }>).detail));
    await click(panel, "Aloe"); await click(panel, "Watered"); await settle(panel);
    const undo = toasts.find(toast => toast.message === "Watering logged for Aloe")!.action!;
    const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true); vi.stubGlobal("confirm", confirm);
    undo.action(); await settle(panel);
    expect(confirm).toHaveBeenLastCalledWith("Also removes 2 photos. Continue?");
    expect(h.calls.some(c => c.type === "smart_plants/care/delete")).toBe(false);
    undo.action(); await settle(panel); await settle(panel);
    expect(h.calls.filter(c => c.type === "smart_plants/care/delete")).toHaveLength(1);
  });
});

describe("how photos in the care form look", () => {
  const picked = (key: number, patch: Partial<PickedPhoto> = {}): PickedPhoto => ({ key, photoKey: hex(key), file: webp(), url: `blob:photo-${key}`, status: "picked", progress: 0, announced: 0, position: 0, error: "", ...patch });
  const draw = (patch: Partial<PickerOptions>) => {
    const container = document.createElement("div"); document.body.append(container);
    render(renderPhotoPicker({ l: ENGLISH, hass: undefined, plantId: "plant-1", event: undefined, photos: {}, removed: new Set(), picked: [], preparing: 0, full: "", multiple: true, accept: "image/*", disabled: false, dropping: false,
      onPick: () => undefined, onRemovePicked: () => undefined, onToggleStored: () => undefined, ...patch }), container);
    return container;
  };
  const tile = (container: HTMLElement, index: number) => container.querySelectorAll<HTMLElement>(".photo-previews li:not(.photo-add)")[index]!;
  const leaves = (item: HTMLElement) => item.querySelectorAll(".vine .vl.on").length;

  it("shows a seedling for each photo being prepared, after the picked ones, without a remove button", () => {
    const container = draw({ picked: [picked(1)], preparing: 2 });
    const items = [...container.querySelectorAll<HTMLElement>(".photo-previews li:not(.photo-add)")];
    expect(items.map(item => item.className)).toEqual(["picked", "preparing", "preparing"]);
    expect(items.map(item => item.querySelector("[role=img]")!.getAttribute("aria-label"))).toEqual(["Photo 1, not uploaded yet", "Photo 2, preparing", "Photo 3, preparing"]);
    for (const item of items.slice(1)) {
      expect(item.querySelector("button")).toBeNull();
      expect(item.querySelector("svg.sprout")?.getAttribute("aria-hidden")).toBe("true");
      expect(item.querySelector("img")).toBeNull();
    }
    expect(draw({ picked: [picked(1)], preparing: 0 }).querySelectorAll("li.preparing")).toHaveLength(0);
    expect(draw({ preparing: 1 }).querySelector(".photo-previews [role=img]")?.getAttribute("aria-label")).toBe("Photo 1, preparing");
  });

  it("grows the vine with the upload and adds a leaf at 25, 50 and 75 %", () => {
    const at = (progress: number) => tile(draw({ picked: [picked(1, { status: "uploading", progress, announced: announcedProgress(progress), position: 1 })] }), 0);
    const start = at(0);
    expect(start.querySelectorAll(".vine .vl")).toHaveLength(3);
    expect([...start.querySelectorAll(".vine .vl")].every(leaf => leaf.namespaceURI === "http://www.w3.org/2000/svg")).toBe(true);
    expect(leaves(start)).toBe(0);
    expect(start.querySelector(".vine .grow")!.getAttribute("stroke-dashoffset")).toBe("100");
    expect(start.querySelector(".vine")!.getAttribute("aria-hidden")).toBe("true");
    expect([0.24, 0.25, 0.5, 0.74, 0.75, 1].map(progress => leaves(at(progress)))).toEqual([0, 1, 2, 2, 3, 3]);
    const third = at(0.3);
    expect(third.querySelector(".vine .grow")!.getAttribute("stroke-dashoffset")).toBe("70");
    expect(third.querySelector(".pct")?.textContent).toBe("30%");
    expect(third.querySelector("[role=img]")!.getAttribute("aria-label")).toBe("Photo 1, uploading, 25%");
    expect(third.querySelector(".state, button.remove")).toBeNull();
  });

  it("marks an uploaded photo with a leaf badge and no remove button", () => {
    const done = tile(draw({ picked: [picked(1, { status: "done", progress: 1, announced: 1, position: 1 })] }), 0);
    expect(done.className).toBe("done");
    expect(done.querySelector(".badge ha-icon")?.getAttribute("icon")).toBe("mdi:leaf");
    expect(done.querySelector(".badge")?.getAttribute("aria-hidden")).toBe("true");
    expect(done.querySelector(".vine, .pct, button")).toBeNull();
    expect(done.querySelector("[role=img]")!.getAttribute("aria-label")).toBe("Photo 1, uploaded");
  });

  it("keeps a failed photo's vine where it stopped, with its alert icon and remove button", () => {
    const failed = tile(draw({ picked: [picked(1, { status: "failed", progress: 0.6, announced: 0.5, position: 1, error: "x" })], disabled: true }), 0);
    expect(failed.className).toBe("failed");
    expect(leaves(failed)).toBe(2);
    expect(failed.querySelector(".pct")).toBeNull();
    expect(failed.querySelector(".flag ha-icon")?.getAttribute("icon")).toBe("mdi:alert-circle-outline");
    expect(failed.querySelector("[role=img]")!.getAttribute("aria-label")).toBe("Photo 1, upload failed");
    const remove = failed.querySelector<HTMLButtonElement>("button.remove")!;
    expect(remove.getAttribute("aria-label")).toBe("Remove photo 1");
    expect(remove.disabled).toBe(false);
  });

  it("lets the thumbnails of an entry sprout in one after another only when asked", () => {
    const options = { l: ENGLISH, hass: undefined, plantId: "plant-1", event: careEvent({ photos: [hex(1), hex(2)] }), photos: { [hex(1)]: meta(1), [hex(2)]: meta(2) }, kind: "Repotting", onOpen: () => undefined };
    const container = document.createElement("div"); document.body.append(container);
    render(renderThumbGrid(options), container);
    expect(container.querySelector(".photo-grid")!.classList.contains("sprouting")).toBe(false);
    render(renderThumbGrid({ ...options, sprouting: new Set([hex(1), hex(2)]) }), container);
    expect(container.querySelector(".photo-grid")!.classList.contains("sprouting")).toBe(true);
    expect([...container.querySelectorAll<HTMLElement>("button.thumb.fresh")].map(button => button.style.getPropertyValue("--i").trim())).toEqual(["0", "1"]);
    // Photos added to an entry later: only the new one sprouts in.
    render(renderThumbGrid({ ...options, sprouting: new Set([hex(2)]) }), container);
    expect([...container.querySelectorAll("button.thumb")].map(button => button.classList.contains("fresh"))).toEqual([false, true]);
    expect(container.querySelector<HTMLElement>("button.thumb.fresh")!.style.getPropertyValue("--i").trim()).toBe("0");
    render(renderThumbGrid({ ...options, sprouting: new Set([hex(9)]) }), container);
    expect(container.querySelector(".photo-grid")!.classList.contains("sprouting")).toBe(false);
  });
});

describe("the care form while photos are prepared and saved", () => {
  const OTHER_ID = "0a3ad4c1-3a3b-4d1c-9fd3-2f3c7c0f4a11";
  const placeholders = (panel: SmartPlantsPanel) => [...root(panel).querySelectorAll<HTMLElement>("#care-form .photo-previews li.preparing")];
  const labels = (panel: SmartPlantsPanel) => [...root(panel).querySelectorAll("#care-form .photo-previews [role=img]")].map(item => item.getAttribute("aria-label"));

  it("shows a placeholder for each photo until it is ready, only as many as still fit", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const { h } = photoBackend([]);
    const prepare = vi.mocked(prepareImage);
    const first = deferred<File>(); const second = deferred<File>();
    prepare.mockImplementationOnce(() => first.promise).mockImplementationOnce(() => second.promise);
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp(), webp()]);
    expect(placeholders(panel)).toHaveLength(2);
    expect(labels(panel)).toEqual(["Photo 1, preparing", "Photo 2, preparing"]);
    expect(root(panel).querySelector("#care-form .photo-previews li.preparing button")).toBeNull();
    expect(status(panel)).toBe("Preparing 2 photos…");
    first.resolve(webp()); await flush(); await settle(panel);
    expect(labels(panel)).toEqual(["Photo 1, not uploaded yet", "Photo 2, preparing"]);
    second.resolve(webp()); await flush(); await settle(panel);
    expect(placeholders(panel)).toHaveLength(0);
    expect(labels(panel)).toEqual(["Photo 1, not uploaded yet", "Photo 2, not uploaded yet"]);
    // Six more for an entry that takes four: placeholders only for the two that fit.
    const slow = deferred<File>(); prepare.mockImplementationOnce(() => slow.promise);
    await pick(panel, [webp(), webp(), webp(), webp(), webp(), webp()]);
    expect(placeholders(panel)).toHaveLength(2);
    slow.resolve(webp()); await flush(); await settle(panel); await flush(); await settle(panel);
    expect(placeholders(panel)).toHaveLength(0);
    expect(labels(panel)).toHaveLength(4);
  });

  it("says what was saved and lets only the new entry's thumbnails sprout in, once", async () => {
    fakeXhr(); vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const timers: Array<() => void> = [];
    const setTimer = window.setTimeout.bind(window);
    vi.spyOn(window, "setTimeout").mockImplementation(((handler: () => void, delay?: number) => {
      if (delay === 2500) { timers.push(handler); return 0; }
      return setTimer(handler, delay);
    }) as typeof window.setTimeout);
    const { h, uploadReply } = photoBackend([careEvent({ id: OTHER_ID, occurred_at: "2026-11-01T10:00:00+01:00", local_date: "2026-11-01", photos: [hex(1)] })], { [hex(1)]: meta(1) });
    FakeXhr.onSend = uploadReply;
    const panel = await mount(h);
    await click(panel, "Aloe"); await click(panel, "Care"); await click(panel, "Log care");
    await pick(panel, [webp(), webp()]);
    expect(root(panel).querySelector("#care-form .photo-status ha-icon")).toBeNull();
    await click(panel, "Log care"); await flush(); await settle(panel);
    expect(announced(panel)).toBe("Watering saved with 2 photos.");
    const grids = () => [...root(panel).querySelectorAll<HTMLElement>(".care-history .photo-grid")];
    const sprouting = () => grids().filter(grid => grid.classList.contains("sprouting"));
    expect(grids()).toHaveLength(2);
    expect(sprouting()).toHaveLength(1);
    expect([...sprouting()[0]!.querySelectorAll("button.thumb")].map(b => b.getAttribute("aria-label")?.split(":")[0])).toEqual(["Open photo 1 of 2", "Open photo 2 of 2"]);
    expect(sprouting()[0]!.querySelector("button.thumb")?.getAttribute("aria-label")).toContain("Watering");
    expect(timers).toHaveLength(1);
    timers[0]!(); await settle(panel);
    expect(sprouting()).toHaveLength(0);
    // A later message in the status line has no leaf.
    await click(panel, "Log care");
    expect(announced(panel)).toBe("");
    await pick(panel, [webp()]);
    expect(root(panel).querySelector("#care-form .photo-status ha-icon")).toBeNull();
  });
});
