---
"@materials3d/element": patch
---

`<materials-3d hidden>` hides the element again. The default display is a `:host` rule, and an author rule outranks the user agent's `[hidden] { display: none }` whatever tree it comes from, so since 0.6.4 the attribute did nothing (nor did it before, under the inline `display: block`). The rule now reads `:host(:not([hidden])), :host([hidden="until-found" i]) { display: block }`: any `hidden` value hides the element, and `hidden="until-found"` keeps its box as the user agent intends, with only the contents hidden. A hidden element's lazy start waits until it is shown.
