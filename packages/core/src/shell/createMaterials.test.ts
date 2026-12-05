import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMaterialsImpl } from "./createMaterials";

/** The shell's observers, driven by hand. */
class FakeObserver {
  static all: FakeObserver[] = [];
  disconnected = false;
  constructor(public cb: (entries: { isIntersecting: boolean }[]) => void) {
    FakeObserver.all.push(this);
  }
  observe(): void {}
  disconnect(): void {
    this.disconnected = true;
  }
}
class FakeIO extends FakeObserver {}
class FakeRO extends FakeObserver {}
const live = <T extends FakeObserver>(kind: new (...a: never[]) => T) =>
  FakeObserver.all.filter((o): o is T => o instanceof kind && !o.disconnected);
const fireIO = (isIntersecting = true) => live(FakeIO).forEach((o) => o.cb([{ isIntersecting }]));
const fireRO = () => live(FakeRO).forEach((o) => o.cb([]));

/** Just enough container for the shell: a box size and no SSR poster. */
const box = (w: number, h: number) =>
  ({
    clientWidth: w,
    clientHeight: h,
    style: {},
    querySelector: () => null,
  }) as unknown as HTMLElement & {
    clientWidth: number;
    clientHeight: number;
  };

beforeEach(() => {
  FakeObserver.all = [];
  vi.stubGlobal("IntersectionObserver", FakeIO);
  vi.stubGlobal("ResizeObserver", FakeRO);
  vi.stubGlobal("getComputedStyle", () => ({ position: "relative" }));
});
afterEach(() => vi.unstubAllGlobals());

function mount(container: HTMLElement, lazy: boolean) {
  const loadCore = vi.fn(() => new Promise<never>(() => {}));
  const onFallback = vi.fn();
  const handle = createMaterialsImpl(
    loadCore,
    container,
    {},
    {
      lazy,
      webgl: "force", // no GL probe in node
      minSizeForWebGL: 200,
      onFallback,
    },
  );
  return { handle, loadCore, onFallback };
}

describe("minSizeForWebGL", () => {
  it("falls back on a laid-out box below the minimum", () => {
    const { loadCore, onFallback } = mount(box(150, 300), false);
    expect(onFallback).toHaveBeenCalledWith("small-viewport");
    expect(loadCore).not.toHaveBeenCalled();
  });

  it("waits for a box that is not laid out yet, then upgrades once it is big enough", () => {
    const c = box(0, 0); // inside a display:none parent
    const { handle, loadCore, onFallback } = mount(c, false);
    expect(onFallback).not.toHaveBeenCalled();
    expect(handle.state).toBe("poster");
    c.clientWidth = 355;
    c.clientHeight = 256;
    fireRO();
    expect(onFallback).not.toHaveBeenCalled();
    expect(loadCore).toHaveBeenCalledOnce();
  });

  it("still falls back when the box it was waiting for opens too small", () => {
    const c = box(0, 0);
    const { loadCore, onFallback } = mount(c, false);
    c.clientWidth = 120;
    c.clientHeight = 120;
    fireRO();
    expect(onFallback).toHaveBeenCalledWith("small-viewport");
    expect(loadCore).not.toHaveBeenCalled();
  });

  it("measures at the lazy trigger, not at mount", () => {
    const c = box(0, 0);
    const { loadCore, onFallback } = mount(c, true);
    expect(onFallback).not.toHaveBeenCalled();
    c.clientWidth = 400;
    c.clientHeight = 300;
    fireIO();
    expect(onFallback).not.toHaveBeenCalled();
    expect(loadCore).toHaveBeenCalledOnce();
  });

  it("keeps waiting while the box is still zero, and stops on destroy", () => {
    const c = box(0, 0);
    const { handle, loadCore } = mount(c, false);
    fireRO(); // a resize that is still 0x0
    expect(live(FakeRO)).toHaveLength(1);
    handle.destroy();
    expect(live(FakeRO)).toHaveLength(0);
    c.clientWidth = 400;
    c.clientHeight = 300;
    fireRO();
    expect(loadCore).not.toHaveBeenCalled();
  });
});
