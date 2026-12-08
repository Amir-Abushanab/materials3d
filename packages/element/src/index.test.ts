// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { Materials3DElement, register } from "./index";

// jsdom resolves the whole cascade, shadow trees, `@layer` and adopted sheets included, so these
// read the computed `display` the way a browser does. `webgl="off"` keeps every element a poster:
// no engine import and no GL probe.

function scene(tag = "materials-3d"): HTMLElement {
  const el = document.createElement(tag);
  el.setAttribute("webgl", "off");
  return el;
}

/** A second document with a window of its own. Only this document's registry defines the element,
 *  so an element meant for the frame is made here and moved in, as a page would. */
function frame(): Window & typeof globalThis {
  const iframe = document.createElement("iframe");
  document.body.append(iframe);
  return iframe.contentWindow as Window & typeof globalThis;
}

function pageStyle(css: string): void {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
}

const computed = (el: Element): CSSStyleDeclaration =>
  (el.ownerDocument.defaultView ?? window).getComputedStyle(el);
const display = (el: Element): string => computed(el).display;

const POSTER = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

/** The shell has mounted once it has put up the poster. */
const mounted = (el: Element): Promise<void> =>
  vi.waitFor(() => expect(el.querySelector("img[data-materials3d-poster]")).not.toBeNull());

afterEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
});

describe("<materials-3d> display", () => {
  it("is a block when nothing styles it, with no inline display", () => {
    const el = scene();
    document.body.append(el);
    expect(display(el)).toBe("block");
    expect(el.style.display).toBe("");
  });

  it("loses to a page stylesheet that hides it, from the moment it connects", () => {
    pageStyle("materials-3d { display: none }");
    const el = scene();
    document.body.append(el);
    expect(display(el)).toBe("none");
    expect(el.style.display).toBe("");
  });

  it("follows a stylesheet that holds it back until its panel is ready", () => {
    pageStyle(".panel:not([data-ready]) materials-3d { display: none }");
    const panel = document.createElement("div");
    panel.className = "panel";
    const el = scene();
    panel.append(el);
    document.body.append(panel);
    expect(display(el)).toBe("none");
    panel.setAttribute("data-ready", "");
    expect(display(el)).toBe("block");
  });

  it.each([
    ["a rule in a cascade layer", "@layer utilities { .hidden { display: none } }"],
    ["a rule of zero specificity", ":where(materials-3d) { display: none }"],
  ])("loses to %s too", (_, css) => {
    pageStyle(css);
    const el = scene();
    el.className = "hidden";
    document.body.append(el);
    expect(display(el)).toBe("none");
  });

  it("leaves a display the page set inline alone", () => {
    const el = scene();
    el.style.display = "flex";
    document.body.append(el);
    expect(el.style.display).toBe("flex");
    expect(display(el)).toBe("flex");
  });

  it.each([
    ["present", ""],
    ["set to any value but until-found", "false"],
  ])("is hidden by the hidden attribute when it is %s", (_, value) => {
    const el = scene();
    el.setAttribute("hidden", value);
    document.body.append(el);
    expect(display(el)).toBe("none");
    el.removeAttribute("hidden");
    expect(display(el)).toBe("block");
  });

  it.each(["until-found", "Until-Found"])(
    'keeps its box with hidden="%s", as the user agent does',
    (value) => {
      const el = scene();
      el.setAttribute("hidden", value);
      document.body.append(el);
      expect(display(el)).toBe("block");
    },
  );

  it("works inside another component's shadow root, whose own styles still win", () => {
    const outer = document.createElement("div");
    const root = outer.attachShadow({ mode: "open" });
    const el = scene();
    root.append(el);
    document.body.append(outer);
    expect(display(el)).toBe("block");
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("materials-3d { display: none }");
    root.adoptedStyleSheets = [sheet];
    expect(display(el)).toBe("none");
  });

  it("gives the same default to a subclass under another tag name", () => {
    customElements.define("glass-scene", class extends Materials3DElement {});
    const el = scene("glass-scene");
    document.body.append(el);
    expect(display(el)).toBe("block");
    expect(el.style.display).toBe("");
  });

  it("keeps what it renders in the light DOM", async () => {
    const el = scene();
    el.setAttribute("poster", POSTER);
    document.body.append(el);
    expect(el.shadowRoot).toBeNull();
    await mounted(el);
  });

  it("is a block again after it moves to another document", () => {
    const el = scene();
    document.body.append(el);
    frame().document.body.append(el);
    expect(display(el)).toBe("block");
    expect(el.style.display).toBe("");
  });

  it("falls back to the inline defaults without constructable stylesheets", async () => {
    const view = frame();
    // What a browser without them (Safari before 16.4) offers: no `adoptedStyleSheets` to set.
    delete (view.ShadowRoot.prototype as Partial<ShadowRoot>).adoptedStyleSheets;
    const el = scene();
    el.setAttribute("poster", POSTER);
    view.document.body.append(el);
    expect(el.style.display).toBe("block");
    expect(display(el)).toBe("block");
    await mounted(el);
    expect(el.style.position).toBe("relative"); // the shell's, on a static container
  });
});

describe("<materials-3d> position", () => {
  it("is relative from its own sheet, so the shell writes no inline position", async () => {
    const el = scene();
    el.setAttribute("poster", POSTER);
    document.body.append(el);
    expect(computed(el).position).toBe("relative");
    await mounted(el);
    expect(el.style.position).toBe("");
    expect(computed(el).position).toBe("relative");
  });

  it("takes a position the page sets, after it mounted too", async () => {
    pageStyle("materials-3d.pinned { position: fixed }");
    const el = scene();
    el.setAttribute("poster", POSTER);
    document.body.append(el);
    await mounted(el);
    el.classList.add("pinned");
    expect(computed(el).position).toBe("fixed");
  });
});

describe("register", () => {
  it("leaves <materials-3d>, which the import defined, as it is", () => {
    expect(customElements.get("materials-3d")).toBe(Materials3DElement);
    expect(() => register()).not.toThrow();
    expect(customElements.get("materials-3d")).toBe(Materials3DElement);
  });

  it("defines a subclass under another tag, once", () => {
    register("x-glass");
    const XGlass = customElements.get("x-glass");
    expect(XGlass).not.toBe(Materials3DElement);
    expect(XGlass?.prototype).toBeInstanceOf(Materials3DElement);
    expect(() => register("x-glass")).not.toThrow();
    expect(customElements.get("x-glass")).toBe(XGlass);
    const el = scene("x-glass");
    document.body.append(el);
    expect(el).toBeInstanceOf(Materials3DElement);
    expect(display(el)).toBe("block");
  });

  it("throws a clear error for a tag another element holds", () => {
    customElements.define("other-scene", class OtherScene extends HTMLElement {});
    expect(() => register("other-scene")).toThrow(
      /<other-scene> is already defined by another element \(OtherScene\)/,
    );
  });

  it("leaves a tag that another copy of the package defined as it is", () => {
    const brand = Symbol.for("@materials3d/element");
    customElements.define(
      "copied-scene",
      class extends HTMLElement {
        static readonly [brand] = true;
      },
    );
    expect(() => register("copied-scene")).not.toThrow();
  });
});
