// happy-dom's IntersectionObserver never reports anything. Tests see every
// observed element as on screen, shortly after it is observed, as a browser
// would report it (tests that run in Node, without a DOM, are left alone);
// a test that needs to control visibility replaces this
// with `manualVisibility()` from test-helpers.ts.
class OnScreenObserver {
  constructor(private readonly _callback: IntersectionObserverCallback) {}
  observe(target: Element): void {
    queueMicrotask(() => this._callback([{ target, isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver));
  }
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] { return []; }
}

const dom = typeof Element === "function";
if (dom) globalThis.IntersectionObserver = OnScreenObserver as unknown as typeof IntersectionObserver;

// Browsers mark the `finished` promise of an animation as handled, so a
// cancelled fade is no error; happy-dom doesn't.
const animate = dom ? Element.prototype.animate as Element["animate"] | undefined : undefined;
if (animate) {
  Element.prototype.animate = function (this: Element, ...args: Parameters<Element["animate"]>) {
    const animation = animate.apply(this, args);
    animation.finished?.catch(() => undefined);
    return animation;
  };
}

// Runs the tests on a later day, to find tests that only pass on today's date.
// The weekly CI run sets this; fixed and faked dates in a test still win.
const offsetDays = typeof process === "object" ? Number(process.env.TEST_CLOCK_OFFSET_DAYS ?? 0) : 0;
if (offsetDays) {
  const RealDate = Date;
  const now = () => RealDate.now() + offsetDays * 86_400_000;
  globalThis.Date = new Proxy(RealDate, {
    construct: (target, args: unknown[], newTarget) => Reflect.construct(target, args.length ? args : [now()], newTarget) as Date,
    apply: () => new RealDate(now()).toString(),
    get: (target, key, receiver) => key === "now" ? now : Reflect.get(target, key, receiver) as unknown,
  });
}
