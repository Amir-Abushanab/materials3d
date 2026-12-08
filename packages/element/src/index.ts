import { createMaterials, mergeSceneConfig } from "@materials3d/core";
import type {
  EngineFor,
  RendererKind,
  FallbackReason,
  SceneConfig,
  MaterialHandle,
  MaterialOptions,
  TiltStatus,
} from "@materials3d/core";

/** The attributes a live element answers to. The shell options are read once at mount instead. */
const LIVE_ATTRIBUTES = ["config", "src", "preset", "transparent", "paused"] as const;

// SSR-safe base: `class extends HTMLElement` evaluates HTMLElement at import time, which throws
// under Node. Fall back to a dummy base there, the element is never instantiated server-side
// (register() is guarded), so the missing DOM methods are never called.
const ElementBase: typeof HTMLElement =
  typeof HTMLElement !== "undefined"
    ? HTMLElement
    : (function Materials3DElementBase() {} as unknown as typeof HTMLElement);

/**
 * The element's own defaults, `display: block` and `position: relative`, as `:host` rules in a
 * shadow root of its own (see `#styleHost`). A `:host` rule is the weakest thing an author
 * stylesheet can say about an element: the cascade settles a shadow tree against the tree outside
 * it before it compares layers, specificity or order, and for normal declarations the outside
 * wins. So any page rule beats these, a plain `materials-3d { display: none }`, a `:where()` one
 * and one in an `@layer` (Tailwind 4's `hidden`) included.
 *
 * The display rule skips a host with `hidden`. Origin is settled before any of that, and these are
 * author rules, so a bare `:host { display: block }` beats the user agent's `[hidden]` rule and the
 * attribute stops hiding the element. `until-found` keeps its box in the user agent's own sheet
 * (only the contents are hidden, through `content-visibility`), so it keeps the block here too.
 *
 * The position rule is the shell's positioning context (the poster overlays the canvas). Without
 * it the shell finds a static container and writes an inline `position: relative`, which no page
 * rule can undo afterwards.
 *
 * These replaced an inline `display: block`, which beat every page rule: a stylesheet that hid the
 * element to hold back its lazy start never applied, and the scene mounted while hidden. Rules in
 * a sheet adopted by the document would not have been enough either: they outrank any author rule
 * in a layer, and one of zero specificity.
 */
const HOST_CSS = `
:host(:not([hidden])), :host([hidden="until-found" i]) { display: block }
:host { position: relative }
`;

/**
 * Each document's sheet of {@link HOST_CSS}. Constructed and adopted rather than a `<style>`
 * element, which a strict CSP `style-src` blocks. One per document, because a constructed sheet
 * can only be adopted in the document it was made for. Null where the browser has no
 * constructable stylesheets (Safari before 16.4) or the document has no window.
 */
const hostSheets = new WeakMap<Document, CSSStyleSheet | null>();

function hostSheet(doc: Document): CSSStyleSheet | null {
  let sheet = hostSheets.get(doc);
  if (sheet === undefined) {
    sheet = null;
    try {
      const view = doc.defaultView;
      if (view && "adoptedStyleSheets" in view.ShadowRoot.prototype) {
        sheet = new view.CSSStyleSheet();
        sheet.replaceSync(HOST_CSS);
      }
    } catch {
      sheet = null;
    }
    hostSheets.set(doc, sheet);
  }
  return sheet;
}

/** The tag importing the package defines. */
const TAG = "materials-3d";

/**
 * Marks the element classes this package defines, `Materials3DElement` and the subclasses
 * `register` makes, so `register` can tell a tag that already holds this element from one that
 * another element took. A global symbol, so a second copy of the package on the page (another
 * bundle, another version) counts as this element too.
 */
const BRAND = Symbol.for("@materials3d/element");

/**
 * `<materials-3d>`: the framework-agnostic drop-in (Vue/Svelte/plain HTML). Renders into its light
 * DOM, and is `display: block` (unless `hidden`) and `position: relative` until the page's CSS says
 * otherwise (see `HOST_CSS`).
 *
 * Config attributes: `config` (JSON), `src` (URL to a config JSON), `preset` (name) and
 * `transparent` (drop the backdrop; `"false"` or `"0"` keeps it), merged in that order, each one
 * level deep (see `mergeSceneConfig`), then the `config` property last. `paused` starts and stops
 * playback. These are LIVE: a change after mount is pushed to the running scene. A `src` is
 * fetched once per URL and a `preset` resolved once per name, so an update re-reads neither.
 *
 * Shell options: `poster`, `poster-fit` (`fill` | `cover` | `contain`), `fade-ms` (poster→canvas
 * crossfade, default 300; `0` swaps instantly), `lazy`, `webgl` (`auto` | `force` | `off`),
 * `min-size` (CSS px) and `renderer` (`webgl`, the default, or `webgpu` for the experimental node
 * engine, a separate bundle). Read once at mount; changing one on a live element does nothing
 * until it is re-connected (the same contract as the React wrapper's mount-time props).
 *
 * Also a `config` property and a read-only `handle` getter. Emits `materials3d-ready` (detail =
 * renderer) and `materials3d-fallback` (detail = reason).
 */
export class Materials3DElement extends ElementBase {
  static readonly [BRAND] = true;

  static get observedAttributes(): string[] {
    return [...LIVE_ATTRIBUTES];
  }

  #handle: MaterialHandle | null = null;
  #config: Partial<SceneConfig> = {};
  #debounce?: ReturnType<typeof setTimeout>;
  /**
   * Which connect the in-flight `#mount` belongs to. `#mount` awaits the config, and a
   * disconnect + reconnect during that await queues a SECOND mount, without this check both
   * would finish and the first handle would be overwritten undestroyed (a leaked renderer).
   */
  #mountId = 0;
  /** The preset the last build resolved, so an update to another attribute skips the import. */
  #preset: { name: string; make: () => Partial<SceneConfig> } | null = null;
  /** The last `src` fetched successfully; a failed fetch is not cached, so the next update retries. */
  #src: { url: string; config: Partial<SceneConfig> } | null = null;
  /**
   * The shadow root that carries the `:host` rules: one slot and nothing else, so everything the
   * element renders stays in the light DOM, where the page's CSS reaches it as before. Closed, so
   * `shadowRoot` still reads null. Made on the first connect that has a sheet to adopt; null when
   * the markup had already given the element a shadow root.
   */
  #root?: ShadowRoot | null;

  /** The live shell handle (null before connect / after disconnect). */
  get handle(): MaterialHandle | null {
    return this.#handle;
  }

  /**
   * Explicitly ask for the device-orientation sensor. OPTIONAL, and on iOS it opens a modal
   * permission dialog — nothing calls it for you, and a decorative scene should simply go without
   * tilt there. CALL IT FROM A USER GESTURE (iOS grants the sensor only from inside a tap handler)
   * and only once `materials3d-ready` has fired — before that there is no renderer to ask, and the
   * replayed request has left the gesture.
   */
  enableTilt(): Promise<boolean> {
    return this.#handle?.enableTilt() ?? Promise.resolve(false);
  }

  /** Where the tilt sensor stands. `"prompt"` is exactly when a tap-to-enable affordance helps. */
  tiltStatus(): TiltStatus {
    return this.#handle?.tiltStatus() ?? "prompt";
  }

  /** Take the next orientation reading as the neutral pose (the reader has changed grip). */
  recenterTilt(): void {
    this.#handle?.recenterTilt();
  }

  /** Programmatic config, merged last (over the `preset`/`src`/`config` attributes). */
  get config(): Partial<SceneConfig> {
    return this.#config;
  }
  set config(value: Partial<SceneConfig>) {
    this.#config = value ?? {};
    this.#scheduleUpdate();
  }

  connectedCallback(): void {
    // Where the `:host` rules can't be had, the old inline display stands in (and the shell writes
    // its inline position, as before). It still never overrides a display the page set inline, and
    // as before it does not give way to `hidden`.
    if (!this.#styleHost() && !this.style.display) this.style.display = "block";
    void this.#mount(++this.#mountId);
  }

  /**
   * Put the `:host` rules in place. On every connect, not just the first: moving the element to
   * another document empties its shadow root's adopted sheets, and only a sheet made for that
   * document can go back in. False where there is no sheet, or no shadow root of our own for it.
   */
  #styleHost(): boolean {
    const sheet = hostSheet(this.ownerDocument);
    if (!sheet) return false;
    if (this.#root === undefined) {
      try {
        this.#root = this.attachShadow({ mode: "closed" });
        this.#root.append(this.ownerDocument.createElement("slot"));
      } catch {
        this.#root = null; // a shadow root declared in the markup is already there
      }
    }
    if (!this.#root) return false;
    if (!this.#root.adoptedStyleSheets.includes(sheet)) this.#root.adoptedStyleSheets = [sheet];
    return true;
  }

  disconnectedCallback(): void {
    this.#mountId++; // invalidate a mount still awaiting its config
    clearTimeout(this.#debounce);
    this.#handle?.destroy();
    this.#handle = null;
  }

  attributeChangedCallback(name: string): void {
    if (!this.#handle) return;
    if (name === "paused") {
      if (this.#boolAttr("paused")) this.#handle.pause();
      else this.#handle.play();
    } else {
      this.#scheduleUpdate();
    }
  }

  async #mount(id: number): Promise<void> {
    const config = await this.#buildConfig();
    if (id !== this.#mountId || !this.isConnected) return; // superseded while the config resolved
    const minSize = Number(this.getAttribute("min-size"));
    const options: MaterialOptions<RendererKind> = {
      poster: this.getAttribute("poster") ?? undefined,
      posterFit: (this.getAttribute("poster-fit") as MaterialOptions["posterFit"]) ?? undefined,
      fadeMs: this.#numAttr("fade-ms"),
      lazy: this.#boolAttr("lazy"),
      webgl: (this.getAttribute("webgl") as MaterialOptions["webgl"]) ?? undefined,
      minSizeForWebGL: Number.isFinite(minSize) && minSize > 0 ? minSize : undefined,
      paused: this.#boolAttr("paused"),
      // `renderer="webgpu"` fetches the node-renderer build. Anything else, including absent, is
      // the default WebGL engine, the option is opt-in precisely because it is a second bundle.
      renderer: this.getAttribute("renderer") === "webgpu" ? "webgpu" : undefined,
      onReady: (renderer: EngineFor<RendererKind>) =>
        this.dispatchEvent(new CustomEvent("materials3d-ready", { detail: renderer })),
      onFallback: (reason: FallbackReason) =>
        this.dispatchEvent(new CustomEvent("materials3d-fallback", { detail: reason })),
    };
    this.#handle = createMaterials<RendererKind>(this, config, options);
  }

  /** default ← preset ← src JSON ← config attribute ← config property, one level deep each. */
  async #buildConfig(): Promise<Partial<SceneConfig>> {
    let base: Partial<SceneConfig> = {};
    const presetName = this.getAttribute("preset");
    if (presetName) {
      if (this.#preset?.name !== presetName) {
        const { PRESETS, isPresetName } = await import("@materials3d/core/presets");
        const make = isPresetName(presetName)
          ? PRESETS[presetName]
          : (): Partial<SceneConfig> => ({});
        this.#preset = { name: presetName, make };
      }
      base = this.#preset.make();
    }
    const src = this.getAttribute("src");
    if (src) {
      if (this.#src?.url !== src) {
        try {
          const json: unknown = await fetch(src).then((r) => r.json());
          if (json && typeof json === "object" && !Array.isArray(json)) {
            this.#src = { url: src, config: json as Partial<SceneConfig> };
          }
        } catch {
          // ignore a failed/invalid config fetch; fall through to whatever we have
        }
      }
      // Cloned so the cache never shares an object with a config the shell may go on to hold.
      if (this.#src?.url === src) base = mergeSceneConfig(base, structuredClone(this.#src.config));
    }
    const transparent = this.#boolAttr("transparent");
    if (transparent !== undefined) base = { ...base, transparentBackground: transparent };
    return mergeSceneConfig(
      mergeSceneConfig(base, parseJson(this.getAttribute("config"))),
      this.#config,
    );
  }

  #scheduleUpdate(): void {
    clearTimeout(this.#debounce);
    this.#debounce = setTimeout(() => {
      void this.#update();
    }, 50);
  }

  async #update(): Promise<void> {
    const handle = this.#handle;
    if (!handle) return;
    const config = await this.#buildConfig();
    if (this.#handle !== handle) return; // destroyed or remounted while the config resolved
    handle.set(config);
  }

  /**
   * A non-negative number attribute, or undefined for the shell default.
   *
   * Not the inline `Number(getAttribute(...))` that `min-size` uses: that leans on `Number(null)`
   * being 0 and rejects 0 as "absent", which is fine for a size and wrong for a duration.
   * `fade-ms="0"` means swap with no crossfade at all, so it must not share an encoding with
   * "not set". Unparseable and negative still fall through to the default.
   */
  #numAttr(name: string): number | undefined {
    if (!this.hasAttribute(name)) return undefined;
    const value = Number(this.getAttribute(name));
    return Number.isFinite(value) && value >= 0 ? value : undefined;
  }

  /** Presence = true; `"false"`/`"0"` = false; absent = undefined (shell default). */
  #boolAttr(name: string): boolean | undefined {
    if (!this.hasAttribute(name)) return undefined;
    const value = this.getAttribute(name);
    return value !== "false" && value !== "0";
  }
}

function parseJson(json: string | null): Partial<SceneConfig> {
  if (!json) return {};
  try {
    return JSON.parse(json) as Partial<SceneConfig>;
  } catch {
    return {};
  }
}

/** Under Node (SSR) there is no registry, and the element is never defined there. */
const hasRegistry = (): boolean =>
  typeof window !== "undefined" && typeof customElements !== "undefined";

/**
 * Define the element under `tag` unless the tag already holds it. Any tag but `<materials-3d>` gets
 * a subclass of its own: a registry takes each constructor once, and importing the package gave
 * `Materials3DElement` itself to `<materials-3d>`. Returns the constructor of another element
 * that holds the tag instead, if one does.
 */
function define(tag: string): CustomElementConstructor | undefined {
  const existing = customElements.get(tag);
  if (existing) return BRAND in existing ? undefined : existing;
  customElements.define(
    tag,
    tag === TAG ? Materials3DElement : class extends Materials3DElement {},
  );
  return undefined;
}

/**
 * Define the element under `tag`. Importing the package already defines `<materials-3d>`, so this
 * is for another tag name, which gets a subclass of its own. Idempotent: a tag that already holds
 * this element, from this copy of the package or another, is left as it is. Throws when some other
 * element holds the tag. A no-op under Node.
 */
export function register(tag = TAG): void {
  if (!hasRegistry()) return;
  const other = define(tag);
  if (other) {
    const name = other.name ? ` (${other.name})` : "";
    throw new Error(
      `@materials3d/element: <${tag}> is already defined by another element${name}; register this one under a different tag`,
    );
  }
}

// Self-register on import so a bare `import "@materials3d/element"` makes <materials-3d> work. Guarded so
// importing under Node (SSR) is a no-op rather than a ReferenceError, and quiet where another element
// holds the tag already: an import must not throw, and register(tag) can still put this one elsewhere.
if (hasRegistry()) define(TAG);

declare global {
  interface HTMLElementTagNameMap {
    /** So `document.querySelector("materials-3d")` types as the element. */
    "materials-3d": Materials3DElement;
  }
}

export type {
  SceneConfig,
  MaterialHandle,
  FallbackReason,
  SnapshotOptions,
} from "@materials3d/core";
