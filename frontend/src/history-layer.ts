import type { ReactiveController, ReactiveControllerHost } from "lit";

// Back in the browser, or Android's back gesture, closes the top layer (the
// care form, the photo review, the crop view, the photo viewer) instead of
// leaving the page.
//
// Every open layer has one browser history entry with the page's own address.
// The entry's state says how many layers are open there, so the number of open
// layers and the current entry can be compared at any time:
// - a layer opened: an entry is added;
// - a layer closed by its button, Escape or a swipe: its entry is left again,
//   so the next Back does what it did before the layer opened;
// - Back: the top layer is asked to close, as Escape would. When it stays
//   (unsaved changes, a running upload), the entry just left is taken up
//   again. Going forward to it, not adding a new one, matters: browsers skip
//   entries that a page adds without the user having touched it since;
// - an entry of a layer that is no longer open (Forward after closing, a
//   reload, Back from another page): it is passed over.

const KEY = "smartPlantsLayer";
// A step through the history is reported by `popstate` within milliseconds.
// Another navigation can cancel it; it is not waited for longer than this.
const STEP_MS = 1000;

interface Layer { back: () => void }
const layers: Layer[] = [];
// The address the open layers belong to.
let address = "";
// Set while a step of our own is on its way.
let stepping: ReturnType<typeof setTimeout> | undefined;
// Set while the top layer decides whether it closes.
let asking = false;
let queued = false;
// Whether the page's own entry was told not to restore its scroll position.
let unscrolled = false;

function depth(): number {
  const value = (history.state as Record<string, unknown> | null)?.[KEY];
  return typeof value === "number" && value > 0 ? value : 0;
}

function step(delta: number): void {
  unscrolled = true;
  stepping = setTimeout(() => { stepping = undefined; }, STEP_MS);
  history.go(delta);
}

function add(from: number): void {
  // Leaving the entries again must not move the page, for example away from
  // the care entry just saved.
  if (!from) { history.scrollRestoration = "manual"; unscrolled = true; }
  // Marks the panel itself left on the entry hold for the layer's entry too;
  // Home Assistant's own (dialogs, first page) don't.
  const kept = Object.fromEntries(Object.entries((history.state ?? {}) as Record<string, unknown>).filter(([key]) => key.startsWith("smartPlants")));
  for (let n = from + 1; n <= layers.length; n++) history.pushState({ ...kept, [KEY]: n }, "");
  address = location.href;
}

// Brings the history entry in line with the open layers. `refused` after a
// Back that a layer did not follow.
function sync(refused = false): void {
  if (stepping !== undefined || asking) return;
  const have = depth(); const want = layers.length;
  if (have > want || (refused && have < want)) step(want - have);
  else if (have < want) add(have);
  else if (!want && unscrolled) { history.scrollRestoration = "auto"; unscrolled = false; }
}

// Layers that open and close in the same update count together.
function queueSync(): void {
  if (queued) return;
  queued = true;
  queueMicrotask(() => { queued = false; sync(); });
}

function moved(): void {
  if (asking) return;
  if (stepping !== undefined) { clearTimeout(stepping); stepping = undefined; sync(); return; }
  if (depth() >= layers.length) { sync(); return; }
  // Another page: the panel follows the address, and the layers go with it.
  if (location.href !== address) return;
  asking = true;
  try { layers.at(-1)!.back(); }
  // The page removes a layer that closes within its next update.
  finally { setTimeout(() => { asking = false; sync(true); }); }
}

window.addEventListener("popstate", moved);
// The panel stayed after a question and put the address back, on an entry
// without the layers. Home Assistant may take a moment to hand it the address
// that Back led to, so this waits for the change itself.
window.addEventListener("location-changed", () => { if (layers.length && location.href === address) queueSync(); });
// A reload with a layer open.
if (depth()) sync();

// Makes the host element a layer for as long as it is on the page. `back`
// closes it, or asks to, as Escape does.
export class HistoryLayer implements ReactiveController {
  private readonly _layer: Layer;
  constructor(host: ReactiveControllerHost, back: () => void) { this._layer = { back }; host.addController(this); }
  hostConnected(): void { if (!layers.includes(this._layer)) layers.push(this._layer); queueSync(); }
  hostDisconnected(): void { const index = layers.indexOf(this._layer); if (index >= 0) layers.splice(index, 1); queueSync(); }
}
