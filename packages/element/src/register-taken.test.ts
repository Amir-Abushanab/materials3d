// @vitest-environment jsdom
import { expect, it } from "vitest";

// Its own file, so its document starts without the element: some other element holds
// <materials-3d> before the package is imported.
class OtherScene extends HTMLElement {}
customElements.define("materials-3d", OtherScene);
const { Materials3DElement, register } = await import("./index");

it("imports without touching a <materials-3d> another element holds", () => {
  expect(customElements.get("materials-3d")).toBe(OtherScene);
});

it("throws for that tag when asked, and still registers under another", () => {
  expect(() => register()).toThrow(
    /<materials-3d> is already defined by another element \(OtherScene\)/,
  );
  register("y-glass");
  expect(document.createElement("y-glass")).toBeInstanceOf(Materials3DElement);
});
