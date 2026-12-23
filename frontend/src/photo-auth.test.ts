import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "./api.js";
import { deferred, harness, sample } from "./test-helpers.js";
import type { CareEvent, HomeAssistantLike, PlantRecord } from "./types.js";

// Photo requests with an access token that expired, for example while the
// panel stayed open in a background tab.

const EVENT_ID = "e6e6553a-f34c-4d88-864c-c94a74f97dfa";
const PHOTO = "0".repeat(31) + "1";
const KEY = "a".repeat(32);
const image = () => new Response(new Blob(["x"], { type: "image/webp" }));
const refused = () => new Response("401: Unauthorized", { status: 401 });
const flush = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };

class FakeXhr {
  static sent: FakeXhr[] = [];
  upload: { onprogress: ((event: ProgressEvent) => void) | null; onload: (() => void) | null } = { onprogress: null, onload: null };
  onload: (() => void) | null = null; onerror: (() => void) | null = null;
  status = 0; responseText = ""; url = ""; body: unknown = null; aborted = false; headers: Record<string, string> = {};
  open(_method: string, url: string): void { this.url = url; }
  setRequestHeader(name: string, value: string): void { this.headers[name] = value; }
  send(body: unknown): void { this.body = body; FakeXhr.sent.push(this); }
  abort(): void { this.aborted = true; }
  progress(loaded: number, total: number): void { this.upload.onprogress?.({ lengthComputable: true, loaded, total } as ProgressEvent); }
  respond(status: number, body: unknown): void { this.status = status; this.responseText = typeof body === "string" ? body : JSON.stringify(body); this.onload?.(); }
}

// Home Assistant's auth object: refreshing puts a new token in place.
function session(options: { expired?: boolean; refresh?: () => Promise<void> } = {}) {
  const auth = { accessToken: "old", expired: options.expired ?? false, refreshAccessToken: vi.fn(async () => { await options.refresh?.(); auth.accessToken = "new"; auth.expired = false; }) };
  const hass: HomeAssistantLike = { ...harness().hass, auth };
  return { hass, auth };
}
const tokens = (fetch: ReturnType<typeof vi.fn>) => fetch.mock.calls.map(call => (call[1] as RequestInit & { headers: Record<string, string> }).headers.Authorization);
const event = (): CareEvent => ({ schema_version: 2, id: EVENT_ID, kind: "watering", provenance: "manual", task_id: null, occurred_at: "2026-09-20T10:00:00+02:00", local_date: "2026-09-20", created_at: "2026-09-20T08:00:00Z", updated_at: "2026-09-20T08:00:00Z", payload: { note: null }, photos: [KEY] });
const plant = (): PlantRecord => ({ ...structuredClone(sample), revision: 3, care_events: [event()] });
const reply = () => ({ plant: plant(), event: event(), care_photos: {} });
const photo = () => new File(["photo"], "photo.webp", { type: "image/webp" });

afterEach(() => { FakeXhr.sent = []; vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("photo downloads with an expired access token", () => {
  const care = (hass: HomeAssistantLike, signal?: AbortSignal) => api.fetchCarePhoto(hass, sample.id, EVENT_ID, PHOTO, "abcdef12", "thumb", signal);
  it("refreshes a token known to be expired before the request, once for all photos", async () => {
    const { hass, auth } = session({ expired: true });
    const fetch = vi.fn(async () => image()); vi.stubGlobal("fetch", fetch);
    await Promise.all([care(hass), care(hass), api.fetchImage(hass, sample.id, PHOTO)]);
    expect(auth.refreshAccessToken).toHaveBeenCalledOnce();
    expect(tokens(fetch)).toEqual(["Bearer new", "Bearer new", "Bearer new"]);
  });
  it("refreshes and asks once more after a 401", async () => {
    const { hass, auth } = session();
    const fetch = vi.fn(async () => image()).mockResolvedValueOnce(refused()); vi.stubGlobal("fetch", fetch);
    expect((await care(hass)).type).toBe("image/webp");
    expect(auth.refreshAccessToken).toHaveBeenCalledOnce();
    expect(tokens(fetch)).toEqual(["Bearer old", "Bearer new"]);
  });
  it("uses a token refreshed meanwhile without refreshing again", async () => {
    const { hass, auth } = session();
    const fetch = vi.fn(async () => image()).mockImplementationOnce(async () => { auth.accessToken = "other"; return refused(); }); vi.stubGlobal("fetch", fetch);
    await care(hass);
    expect(auth.refreshAccessToken).not.toHaveBeenCalled();
    expect(tokens(fetch)).toEqual(["Bearer old", "Bearer other"]);
  });
  it("gives up after a second 401 and when the token can't be refreshed", async () => {
    const twice = session();
    const fetch = vi.fn(async () => refused()); vi.stubGlobal("fetch", fetch);
    await expect(care(twice.hass)).rejects.toBeInstanceOf(ApiError);
    expect(fetch).toHaveBeenCalledTimes(2);
    fetch.mockClear();
    const offline = session({ refresh: () => Promise.reject(new Error("offline")) });
    await expect(care(offline.hass)).rejects.toBeInstanceOf(ApiError);
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("stops at once when cancelled while the token is refreshed", async () => {
    const { hass } = session({ expired: true, refresh: () => new Promise(() => undefined) });
    const fetch = vi.fn(async () => image()); vi.stubGlobal("fetch", fetch);
    const abort = new AbortController(); const download = care(hass, abort.signal);
    abort.abort();
    await expect(download).rejects.toMatchObject({ name: "AbortError" });
    expect(fetch).not.toHaveBeenCalled();
  });
  it("repeats a removal and a plant photo upload the same way", async () => {
    const { hass } = session();
    const fetch = vi.fn(async () => new Response(JSON.stringify(reply()))).mockResolvedValueOnce(refused()); vi.stubGlobal("fetch", fetch);
    await api.deleteCarePhoto(hass, sample.id, EVENT_ID, PHOTO, 2);
    expect(tokens(fetch)).toEqual(["Bearer old", "Bearer new"]);
    const second = session(); const file = photo();
    fetch.mockClear(); fetch.mockResolvedValueOnce(refused());
    await api.uploadImage(second.hass, sample.id, 2, file);
    expect(fetch.mock.calls.map(call => ((call as unknown[])[1] as RequestInit).body)).toEqual([file, file]);
  });
});

describe("care photo uploads with an expired access token", () => {
  const upload = (hass: HomeAssistantLike, options: Parameters<typeof api.uploadCarePhoto>[5] = {}) => api.uploadCarePhoto(hass, sample.id, EVENT_ID, 2, photo(), { photoKey: KEY, ...options });
  it("refreshes a token known to be expired before sending the photo", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
    const { hass, auth } = session({ expired: true });
    const result = upload(hass); await flush();
    expect(auth.refreshAccessToken).toHaveBeenCalledOnce();
    expect(FakeXhr.sent.map(xhr => xhr.headers.Authorization)).toEqual(["Bearer new"]);
    FakeXhr.sent[0]!.respond(200, reply());
    expect((await result).event.photos).toEqual([KEY]);
  });
  it("sends the photo once more after a 401, under the same key and with its progress from the start", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
    const { hass } = session(); const progress: number[] = [];
    const result = upload(hass, { onProgress: fraction => progress.push(fraction) });
    FakeXhr.sent[0]!.progress(100, 100); FakeXhr.sent[0]!.respond(401, "401: Unauthorized"); await flush();
    expect(FakeXhr.sent.map(xhr => xhr.headers.Authorization)).toEqual(["Bearer old", "Bearer new"]);
    expect(FakeXhr.sent[1]!.url).toBe(FakeXhr.sent[0]!.url);
    expect(FakeXhr.sent[1]!.url).toContain(`photo_key=${KEY}`);
    expect(FakeXhr.sent[1]!.body).toBe(FakeXhr.sent[0]!.body);
    // A late event of the refused request changes nothing.
    FakeXhr.sent[1]!.progress(30, 100); FakeXhr.sent[0]!.progress(90, 100);
    FakeXhr.sent[1]!.respond(200, reply()); await result;
    expect(progress).toEqual([1, 0, 0.3]);
  });
  it("creates a note with its photo the same way", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
    const { hass } = session();
    const result = api.uploadPhotoNote(hass, sample.id, 2, event().occurred_at, "", photo(), { photoKey: KEY });
    FakeXhr.sent[0]!.respond(401, "401: Unauthorized"); await flush();
    expect(FakeXhr.sent).toHaveLength(2);
    const note = { ...event(), kind: "note" as const, payload: { text: null } };
    FakeXhr.sent[1]!.respond(200, { plant: { ...plant(), care_events: [note] }, event: note, care_photos: {} });
    expect((await result).event.kind).toBe("note");
  });
  it("never sends a third time, and never repeats another failure", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
    const twice = expect(upload(session().hass)).rejects.toBeInstanceOf(ApiError);
    FakeXhr.sent[0]!.respond(401, "401: Unauthorized"); await flush();
    FakeXhr.sent[1]!.respond(401, "401: Unauthorized"); await twice; await flush();
    expect(FakeXhr.sent).toHaveLength(2);
    // The answer was lost, so the photo may be stored: that is the form's Retry.
    const lost = expect(upload(session().hass)).rejects.toBeInstanceOf(ApiError);
    FakeXhr.sent[2]!.onerror?.(); await lost; await flush();
    expect(FakeXhr.sent).toHaveLength(3);
  });
  it("can be cancelled while the token is refreshed and during the second try", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXhr);
    const gate = deferred<void>(); const waiting = session({ refresh: () => gate.promise }); const first = new AbortController();
    const cancelled = expect(upload(waiting.hass, { signal: first.signal })).rejects.toMatchObject({ name: "AbortError" });
    FakeXhr.sent[0]!.respond(401, "401: Unauthorized"); await flush();
    first.abort(); await cancelled; gate.resolve(); await flush();
    expect(FakeXhr.sent).toHaveLength(1);
    const second = new AbortController();
    const stopped = expect(upload(session().hass, { signal: second.signal })).rejects.toMatchObject({ name: "AbortError" });
    FakeXhr.sent[1]!.respond(401, "401: Unauthorized"); await flush();
    second.abort(); await stopped;
    expect(FakeXhr.sent[2]!.aborted).toBe(true);
  });
  it("times out when the token refresh never answers", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXhr); vi.useFakeTimers();
    const { hass } = session({ expired: true, refresh: () => new Promise(() => undefined) });
    const failed = expect(upload(hass, { timeoutMs: 1000 })).rejects.toMatchObject({ code: "upload_timeout", details: { sent: false } });
    await vi.advanceTimersByTimeAsync(1100); await failed;
    expect(FakeXhr.sent).toHaveLength(0);
  });
});
