---
"@materials3d/element": patch
---

`<materials-3d>` takes its `position: relative` from a `:host` rule as well, so the shell no longer writes an inline `position: relative` on it when it mounts. Page CSS can give the element any position at any time; before, a rule that applied after mount (a class added later, a media query) lost to the inline style. The poster still overlays the canvas exactly. Containers that are not the element, such as the React wrapper's `<div>`, still get the shell's inline position when they are static.
