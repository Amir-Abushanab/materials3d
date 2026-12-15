import { mergeSceneConfig, type SceneConfig } from "../config/model";
import type { MaterialRenderer, MaterialRendererOptions } from "../renderer/MaterialRenderer";
import type { NodeMaterialRenderer } from "../renderer/NodeMaterialRenderer";
import type { TiltStatus } from "../renderer/tilt";
import { probeWebGL, minSide, prefersReducedData, prefersReducedMotion } from "./probe";
import { ensurePositioned, setupPoster, type Poster, type PosterFit } from "./poster";

export type { PosterFit } from "./poster";

/** Why the shell showed the poster instead of live glass. */
export type FallbackReason =
  | "no-webgl"
  /** WebGL exists, but it is a software rasterizer — the poster is the better answer. Distinct from
   *  `"no-webgl"` on purpose: a page that wants to say "your browser cannot do this" and one that
   *  wants to say "this machine has no GPU" are different messages. */
  | "software-renderer"
  | "reduced-motion"
  | "save-data"
  | "small-viewport"
  | "context-lost"
  | "load-error";

/** poster → loading → running, or → fallback (permanent poster). */
export type MaterialState = "poster" | "loading" | "running" | "fallback";

/**
 * The heavy module fetched on upgrade.
 *
 * Stays typed against the WebGL engine even though there are now two, because `onReady` hands this
 * renderer to consumers: widening it to the smaller surface both engines share would be a public
 * API break for everyone, to describe a second engine that is still being built. The WebGPU
 * loader asserts itself into this shape instead, and says why, see `core-loader-webgpu`.
 */
type CoreModule = typeof import("../core-loader");

/** Which engine build to fetch. */
/** `"webgpu"` selects the EXPERIMENTAL node/TSL engine, see `MaterialOptions.renderer`. */
export type RendererKind = "webgl" | "webgpu";

/**
 * The class `onReady` actually hands back, given the engine that was asked for.
 *
 * A conditional type rather than a widened one, so a consumer keeps the concrete class both today
 * and after the split: `"webgpu"` really does construct a `NodeMaterialRenderer`, and typing it as
 * the WebGL class was the one place this API said something untrue.
 *
 * `import type`, erased at compile time, so naming the node renderer here costs a default build
 * nothing. The two engines are separate three builds and must stay that way; see
 * `core-loader-webgpu`.
 */
export type EngineFor<R extends RendererKind> = R extends "webgpu"
  ? NodeMaterialRenderer
  : MaterialRenderer;

export interface MaterialOptions<R extends RendererKind = "webgl"> {
  /** Poster URL / data-URI. Defaults to adopting the container's `<img data-materials3d-poster>` (SSR). */
  poster?: string;
  /** Poster `object-fit`. Default `"fill"`, matches the canvas, so a poster captured at the
   *  container's aspect hands off with no visible jump. */
  posterFit?: PosterFit;
  /** Wait until the container nears the viewport before fetching the engine. Default true. */
  lazy?: boolean;
  /** IntersectionObserver margin for the lazy trigger. Default "200px". */
  rootMargin?: string;
  /**
   * - `"auto"` (default) — probe, and upgrade only onto a GPU. A software rasterizer (SwiftShader,
   *   llvmpipe) keeps the poster and reports `"software-renderer"`: four passes per frame on the
   *   CPU costs seconds of blocked main thread, which is worse for the page than the still it
   *   already has.
   * - `"force"` — skip the probe entirely and upgrade regardless. The escape hatch if you genuinely
   *   want the live render on a software renderer.
   * - `"off"` — stay a poster. THIS is how you decline the upgrade; `paused` does not, it keeps the
   *   whole renderer and only stops the frames.
   */
  webgl?: "auto" | "force" | "off";
  /** Forward prefers-reduced-motion to the renderer (freezes to a static frame). Default true. */
  respectReducedMotion?: boolean;
  /** With reduced motion: "static" upgrades to a frozen frame; "poster" stays a poster.
   *  Default "static". */
  reducedMotionBehavior?: "static" | "poster";
  /** Keep a permanent poster when the user has Save-Data on. Default true. */
  respectSaveData?: boolean;
  /**
   * Stay a poster when the container's shorter side is below this many CSS pixels. Default 0
   * (off). Worth setting for a hero: four passes at phone DPR is a real cost, and a still frame
   * of a glass composition loses far less than a still frame of, say, a video would.
   *
   * Measured when the scene is about to upgrade (after the `lazy` wait), not at mount, and only
   * once the container has a box: one that is not laid out yet (inside a `display: none`
   * ancestor, a closed tab or carousel slide) is waited for, not read as 0 and given up on.
   */
  minSizeForWebGL?: number;
  /** Poster→canvas crossfade duration (ms). Default 300. */
  fadeMs?: number;
  /**
   * Start paused.
   *
   * This stops FRAMES; it does not decline the upgrade. The engine is still fetched, the renderer
   * still builds, ready still fires, state still reaches `"running"` and the poster is still
   * swapped out for a (static) canvas. If what you want is "keep the still and do nothing", that is
   * `webgl: "off"`.
   */
  paused?: boolean;
  onReady?(renderer: EngineFor<R>): void;
  onFallback?(reason: FallbackReason): void;
  onStateChange?(state: MaterialState): void;
  /**
   * Which engine to fetch. Default `"webgl"`.
   *
   * `"webgpu"` is EXPERIMENTAL and not pixel-equal to the WebGL engine, which is the reference.
   * See `WEBGPU.md` for where it stands and what differs.
   *
   * `"webgpu"` fetches a SEPARATE build, three's node renderer and TSL, and is the only way to
   * reach a WebGPU backend. It is opt-in rather than automatic because the two engines are
   * different bundles that share only three's core: the default path stays at roughly 733 KB while
   * this one is nearer 1,028 KB, and a consumer who will never touch WebGPU should not pay for it.
   *
   * `"webgpu"` still runs on WebGL wherever WebGPU is unavailable, three's node renderer falls
   * back to a WebGL backend on its own, so this selects the ENGINE, not the backend. What it
   * actually buys is TSL and whatever a WebGPU backend adds where the browser has one.
   */
  renderer?: R;
  /** Seam for the standalone/CDN build to supply the core synchronously (three already bundled). */
  loadCore?(): Promise<CoreModule>;
}

export interface SnapshotOptions {
  /** Image MIME type. Default `"image/webp"`. */
  type?: string;
  /** Encoder quality 0–1 for lossy types. */
  quality?: number;
  /** Render a fixed animation-time for a reproducible frame (default: the live frame). Poster
   *  captures should pass `0`, the frame the scene opens on, so the file doesn't churn. */
  time?: number;
}

export interface MaterialHandle<R extends RendererKind = "webgl"> {
  readonly state: MaterialState;
  readonly renderer: EngineFor<R> | null;
  /** Capture the current live frame as an image Blob. Resolves `null` until the scene is running
   *, wait for {@link MaterialOptions.onReady} (or the element's `materials3d-ready` event) first. */
  snapshot(options?: SnapshotOptions): Promise<Blob | null>;
  /**
   * Merge a partial config, one level deep: a nested block such as `{ post: { bloom: 1 } }` keeps
   * the rest of that block, while arrays (`lamps`, `items`) replace wholesale. See
   * `mergeSceneConfig` for the exact rule. Merged onto the live config once the scene is running,
   * and onto the staged one before then.
   */
  set(config: Partial<SceneConfig>): void;
  /**
   * Explicitly ask for the device-orientation sensor. OPTIONAL, and on iOS it opens a modal
   * permission dialog — nothing calls it for you, and a decorative scene should simply go without
   * tilt on that platform rather than interrupt the reader. CALL IT FROM A USER GESTURE: iOS 13+
   * grants the sensor only from inside a tap handler.
   *
   * Before the scene has upgraded there is no renderer to ask, so the request is REMEMBERED and
   * replayed on upgrade; that replay is no longer inside the gesture, so on iOS it resolves false
   * and the reader taps again. Gate the button on {@link MaterialOptions.onReady} (or the element's
   * `materials3d-ready` event) and the first tap is the only tap.
   */
  enableTilt(): Promise<boolean>;
  /** Where the tilt sensor stands. `"prompt"` is exactly when a tap-to-enable affordance helps. */
  tiltStatus(): TiltStatus;
  /** Take the next orientation reading as the neutral pose (the reader has changed grip). */
  recenterTilt(): void;
  play(): void;
  pause(): void;
  /** Safe in any state (aborts a pending upgrade, disposes a live renderer, removes the poster). */
  destroy(): void;
}

/**
 * The shell implementation. `loadCore` is an explicit parameter (not read from options) so the
 * standalone/CDN build can pass a synchronous core and NOT bundle the dynamic-import path, its
 * output stays a single file. The public {@link createMaterials} supplies the dynamic-import default.
 */
export function createMaterialsImpl<R extends RendererKind = "webgl">(
  loadCore: () => Promise<CoreModule>,
  container: HTMLElement,
  config: Partial<SceneConfig>,
  options: MaterialOptions<R>,
): MaterialHandle<R> {
  const {
    lazy = true,
    rootMargin = "200px",
    webgl = "auto",
    respectReducedMotion = true,
    reducedMotionBehavior = "static",
    respectSaveData = true,
    minSizeForWebGL = 0,
    fadeMs = 300,
  } = options;

  let state: MaterialState = "poster";
  let renderer: MaterialRenderer | null = null;
  let staged: Partial<SceneConfig> = { ...config };
  if (options.paused !== undefined) staged.paused = options.paused;

  let aborted = false;
  /** enableTilt() called before the upgrade — replayed once the renderer exists (see MaterialHandle). */
  let tiltRequested = false;
  let io: IntersectionObserver | null = null;
  let ro: ResizeObserver | null = null;
  let lostTimer: ReturnType<typeof setTimeout> | undefined;
  let lossCount = 0;

  ensurePositioned(container);
  const poster: Poster | null = setupPoster(container, options.poster, options.posterFit);

  function setState(next: MaterialState): void {
    if (state === next) return;
    state = next;
    options.onStateChange?.(next);
  }

  function fallback(reason: FallbackReason): void {
    setState("fallback");
    poster?.show();
    options.onFallback?.(reason);
  }

  function onContextRestored(): void {
    clearTimeout(lostTimer); // the renderer rebuilt in time; stay live
  }

  function onContextLost(): void {
    lossCount += 1;
    clearTimeout(lostTimer);
    if (lossCount >= 2) {
      teardownRenderer();
      fallback("context-lost");
      return;
    }
    // The renderer tries to restore; if it hasn't within ~4s, give up to the poster.
    lostTimer = setTimeout(() => {
      teardownRenderer();
      fallback("context-lost");
    }, 4000);
  }

  function teardownRenderer(): void {
    if (!renderer) return;
    const canvas = renderer.canvas;
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);
    renderer.dispose();
    renderer = null;
  }

  async function upgrade(): Promise<void> {
    setState("loading");
    let core: CoreModule;
    try {
      core = await loadCore();
    } catch {
      if (!aborted) fallback("load-error");
      return;
    }
    if (aborted) return;

    const full: Partial<SceneConfig> = { ...core.createDefaultConfig(), ...staged };
    // Before the renderer exists, not after. A `model` shape draws a placeholder sphere until its
    // `.glb` arrives and the renderer rebuilds itself, which is the right behaviour for an editor
    // and the wrong one for a hero: the poster would cross-fade to a sphere and then pop to the
    // real shape. Waiting here folds that into the load the poster is already covering.
    // Never rejects, so a mesh that will not load costs a frame of placeholder, not the scene.
    await core.preloadMeshes(full);
    if (aborted) return;
    // precompile: frames wait for the shaders to compile in the background (precompile() below).
    const rendererOptions: MaterialRendererOptions = { respectReducedMotion, precompile: true };
    renderer = new core.MaterialRenderer(container, full, rendererOptions);
    const made = renderer as { precompile?: () => Promise<void> };
    if (made.precompile) await made.precompile();
    if (aborted) return;
    const canvas = renderer.canvas;
    canvas.addEventListener("webglcontextlost", onContextLost, false);
    canvas.addEventListener("webglcontextrestored", onContextRestored, false);
    renderer.start();
    if (tiltRequested) void renderer.enableTilt();
    setState("running");
    // The one cast, and it is the same nominal gap `core-loader-webgpu` bridges: the value really
    // is a `NodeMaterialRenderer` when `"webgpu"` was asked for, because that loader constructed
    // it, only the local binding is typed as the WebGL class.
    options.onReady?.(renderer as unknown as EngineFor<R>);

    if (poster) {
      // Crossfade only after two frames, so the scene has definitely painted first.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!aborted && renderer) poster.fadeOut(fadeMs);
        }),
      );
    }
  }

  /**
   * The small-viewport gate, read off the box the scene would actually render into. A container
   * with no box yet is not a small viewport, it is one that has not been laid out: a shell mounted
   * inside a `display: none` ancestor (a closed carousel slide, a collapsed panel) reads 0 at
   * mount, and measuring it then gave up for good on a box that opens at full size a moment later.
   * Wait for the first real size instead, then measure that.
   */
  function checkSize(next: () => void): void {
    if (aborted) return;
    if (minSizeForWebGL <= 0) return next();
    const side = minSide(container);
    if (side > 0) return side < minSizeForWebGL ? fallback("small-viewport") : next();
    if (typeof ResizeObserver === "undefined") return fallback("small-viewport");
    ro = new ResizeObserver(() => {
      if (minSide(container) === 0) return;
      ro?.disconnect();
      ro = null;
      checkSize(next);
    });
    ro.observe(container);
  }

  function probeAndUpgrade(): void {
    if (aborted) return;
    if (webgl === "auto") {
      // One probe, two outcomes. Software is NOT folded into "no-webgl": the consumer asked to be
      // told why, and "this machine has no GPU" is a different thing to say than "your browser
      // cannot do this".
      const probe = probeWebGL();
      if (probe === "none") return fallback("no-webgl");
      if (probe === "software") return fallback("software-renderer");
    }
    void upgrade();
  }

  function begin(): void {
    // Permanent-poster gates, checked before any lazy wait or engine fetch.
    if (webgl === "off") return; // deliberate poster-only mode, no fallback callback
    if (respectSaveData && prefersReducedData()) return fallback("save-data");
    if (respectReducedMotion && reducedMotionBehavior === "poster" && prefersReducedMotion()) {
      return fallback("reduced-motion");
    }
    // The size gate is NOT here: it runs when the scene is about to upgrade, see checkSize.
    if (lazy && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io?.disconnect();
            io = null;
            checkSize(probeAndUpgrade);
          }
        },
        { rootMargin },
      );
      io.observe(container);
    } else {
      checkSize(probeAndUpgrade);
    }
  }

  const handle: MaterialHandle<R> = {
    get state() {
      return state;
    },
    get renderer() {
      return renderer as unknown as EngineFor<R> | null;
    },
    snapshot(opts = {}) {
      if (!renderer) return Promise.resolve(null);
      const { type = "image/webp", quality, time } = opts;
      return renderer.captureImage(type, quality, time);
    },
    set(next) {
      staged = mergeSceneConfig(staged, next);
      if (renderer) {
        renderer.setConfig(mergeSceneConfig(renderer.getConfig(), next));
        renderer.refreshPlayback(); // setConfig doesn't re-evaluate `paused` on its own
      }
    },
    enableTilt() {
      if (renderer) return renderer.enableTilt();
      tiltRequested = true;
      return Promise.resolve(false);
    },
    tiltStatus() {
      return renderer?.tiltStatus() ?? "prompt";
    },
    recenterTilt() {
      renderer?.recenterTilt();
    },
    play() {
      staged.paused = false;
      if (renderer) {
        renderer.getConfig().paused = false;
        renderer.refreshPlayback();
      }
    },
    pause() {
      staged.paused = true;
      if (renderer) {
        renderer.getConfig().paused = true;
        renderer.refreshPlayback();
      }
    },
    destroy() {
      aborted = true;
      io?.disconnect();
      io = null;
      ro?.disconnect();
      ro = null;
      clearTimeout(lostTimer);
      teardownRenderer();
      poster?.remove();
    },
  };

  begin();
  return handle;
}

/**
 * Mount a self-optimizing glass scene into a container: shows a poster immediately, then,
 * lazily, and only when the browser can actually run it, fetches the engine, builds the
 * renderer and crossfades in. Falls back to the poster on no-WebGL / save-data / reduced-motion /
 * small viewports / context loss / load errors.
 *
 * No static three import: the engine arrives via a dynamic import, so the shell stays tiny.
 */
export function createMaterials<R extends RendererKind = "webgl">(
  container: HTMLElement,
  config: Partial<SceneConfig> = {},
  options: MaterialOptions<R> = {} as MaterialOptions<R>,
): MaterialHandle<R> {
  return createMaterialsImpl<R>(
    options.loadCore ??
      // Two separate dynamic imports, not one parameterized by a variable: a bundler can only
      // code-split a literal import specifier, so folding these into `import(path)` would defeat
      // the split and pull both engines into every build.
      (options.renderer === "webgpu"
        ? () => import("../core-loader-webgpu")
        : () => import("../core-loader")),
    container,
    config,
    options,
  );
}

/** The drop-in embed contract: an alias of {@link createMaterials}. */
export const mountMaterials = createMaterials;
