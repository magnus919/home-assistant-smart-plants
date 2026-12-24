import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactiveControllerHost } from "lit";
import { HistoryLayer } from "./history-layer.js";

// A browser history of one page: the test DOM's own doesn't go back.
class FakeHistory {
  entries: unknown[] = [null]; at = 0; scrollRestoration = "auto";
  get state(): unknown { return this.entries[this.at]; }
  pushState(state: unknown): void { this.entries.splice(++this.at, Infinity, state); }
  replaceState(state: unknown): void { this.entries[this.at] = state; }
  go(delta: number): void {
    setTimeout(() => {
      const next = this.at + delta; if (next < 0 || next >= this.entries.length) return;
      this.at = next; window.dispatchEvent(new PopStateEvent("popstate", { state: this.state }));
    });
  }
  back(): void { this.go(-1); }
  forward(): void { this.go(1); }
}
const wait = () => new Promise(resolve => setTimeout(resolve, 80));
let fake: FakeHistory;
const open: HistoryLayer[] = [];
// A layer that closes on Back, or stays when `stays()`.
function layer(stays = () => false) {
  const back = vi.fn(() => { if (!stays()) close(); });
  const item = new HistoryLayer({ addController: () => undefined } as unknown as ReactiveControllerHost, back);
  const close = () => { item.hostDisconnected(); open.splice(open.indexOf(item), 1); };
  item.hostConnected(); open.push(item);
  return { back, close };
}

beforeEach(() => { fake = new FakeHistory(); vi.stubGlobal("history", fake); });
afterEach(async () => { for (const item of open.splice(0)) item.hostDisconnected(); await wait(); await wait(); vi.unstubAllGlobals(); });

describe("layers in the browser history", () => {
  it("adds one entry per layer and leaves it again when the layer closes itself", async () => {
    const form = layer(); await wait();
    expect(fake.at).toBe(1);
    const crop = layer(); await wait();
    expect(fake.at).toBe(2);
    crop.close(); await wait();
    expect(fake.at).toBe(1);
    form.close(); await wait();
    expect(fake.at).toBe(0);
    expect(form.back).not.toHaveBeenCalled(); expect(crop.back).not.toHaveBeenCalled();
  });
  it("closes only the top layer on Back", async () => {
    const form = layer(); await wait(); const crop = layer(); await wait();
    fake.back(); await wait();
    expect(crop.back).toHaveBeenCalledOnce(); expect(form.back).not.toHaveBeenCalled();
    expect(fake.at).toBe(1);
    fake.back(); await wait();
    expect(form.back).toHaveBeenCalledOnce();
    expect(fake.at).toBe(0);
  });
  it("goes forward to the same entry when a layer stays, without adding one", async () => {
    let stays = true; const form = layer(() => stays); await wait();
    const push = vi.spyOn(fake, "pushState");
    fake.back(); await wait();
    fake.back(); await wait();
    expect(form.back).toHaveBeenCalledTimes(2);
    expect(fake.at).toBe(1); expect(push).not.toHaveBeenCalled();
    stays = false; fake.back(); await wait();
    expect(fake.at).toBe(0);
  });
  it("passes over the entry of a closed layer", async () => {
    const form = layer(); await wait(); form.close(); await wait();
    fake.forward(); await wait(); await wait();
    expect(fake.at).toBe(0);
  });
  it("counts layers that change places in one update as one", async () => {
    const review = layer(); await wait();
    const push = vi.spyOn(fake, "pushState"); const go = vi.spyOn(fake, "go");
    review.close(); layer(); await wait();
    expect(push).not.toHaveBeenCalled(); expect(go).not.toHaveBeenCalled();
  });
  it("leaves Back alone when it led to another address", async () => {
    const form = layer(); await wait();
    const before = location.href;
    vi.stubGlobal("location", { href: `${before}elsewhere` });
    fake.at = 0; window.dispatchEvent(new PopStateEvent("popstate")); await wait();
    expect(form.back).not.toHaveBeenCalled(); expect(fake.at).toBe(0);
    // The page stays after a question and puts the address back, a while later.
    vi.stubGlobal("location", { href: before });
    fake.pushState(null); window.dispatchEvent(new CustomEvent("location-changed")); await wait();
    expect(fake.entries).toEqual([null, null, { smartPlantsLayer: 1 }]); expect(fake.at).toBe(2);
    fake.back(); await wait();
    expect(form.back).toHaveBeenCalledOnce();
  });
  it("keeps the panel's own marks on the entry, not Home Assistant's, and the scroll position", async () => {
    fake.replaceState({ smartPlantsPlace: "a", root: true, opensDialog: true });
    const form = layer(); await wait();
    expect(fake.state).toEqual({ smartPlantsPlace: "a", smartPlantsLayer: 1 });
    expect(fake.scrollRestoration).toBe("manual");
    form.close(); await wait();
    expect(fake.state).toEqual({ smartPlantsPlace: "a", root: true, opensDialog: true });
    expect(fake.scrollRestoration).toBe("auto");
  });
});
