# @materials3d/element

## 0.6.6

### Patch Changes

- Updated dependencies [[`ad25bb0`](https://github.com/Amir-Abushanab/materials3d/commit/ad25bb0a622a987dcf067002f9e4bfcfa599d251)]:
  - @materials3d/core@0.6.6

## 0.6.5

### Patch Changes

- [#32](https://github.com/Amir-Abushanab/materials3d/pull/32) [`81c40d6`](https://github.com/Amir-Abushanab/materials3d/commit/81c40d612e4770fd7081c8c02e267f7f304d6125) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - `<materials-3d hidden>` hides the element again. The default display is a `:host` rule, and an author rule outranks the user agent's `[hidden] { display: none }` whatever tree it comes from, so since 0.6.4 the attribute did nothing (nor did it before, under the inline `display: block`). The rule now reads `:host(:not([hidden])), :host([hidden="until-found" i]) { display: block }`: any `hidden` value hides the element, and `hidden="until-found"` keeps its box as the user agent intends, with only the contents hidden. A hidden element's lazy start waits until it is shown.

- [#32](https://github.com/Amir-Abushanab/materials3d/pull/32) [`81c40d6`](https://github.com/Amir-Abushanab/materials3d/commit/81c40d612e4770fd7081c8c02e267f7f304d6125) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - `<materials-3d>` takes its `position: relative` from a `:host` rule as well, so the shell no longer writes an inline `position: relative` on it when it mounts. Page CSS can give the element any position at any time; before, a rule that applied after mount (a class added later, a media query) lost to the inline style. The poster still overlays the canvas exactly. Containers that are not the element, such as the React wrapper's `<div>`, still get the shell's inline position when they are static.

- [#32](https://github.com/Amir-Abushanab/materials3d/pull/32) [`81c40d6`](https://github.com/Amir-Abushanab/materials3d/commit/81c40d612e4770fd7081c8c02e267f7f304d6125) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - `register(tag)` works for a tag other than `materials-3d`. It threw `NotSupportedError`, because importing the package had already defined the same class as `<materials-3d>` and a registry takes each class only once; any other tag now gets a subclass of its own. Calling it again for a tag that already has the element, from this copy of the package or another, does nothing, and a tag some other element holds throws an error that names it. Importing the package still defines `<materials-3d>`, and stays quiet where another element holds that tag already.
- Updated dependencies [[`81c40d6`](https://github.com/Amir-Abushanab/materials3d/commit/81c40d612e4770fd7081c8c02e267f7f304d6125)]:
  - @materials3d/core@0.6.5

## 0.6.4

### Patch Changes

- [#30](https://github.com/Amir-Abushanab/materials3d/pull/30) [`f23bd5d`](https://github.com/Amir-Abushanab/materials3d/commit/f23bd5d4edcc35f47c492ce56137aeaa97a3c3b2) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - `<materials-3d>` no longer writes an inline `display: block` onto itself when it connects. An inline style outranks every stylesheet rule, so page CSS that hid the element (to hold back its lazy start until a panel opens, say) never applied, and the scene mounted while it was meant to be hidden. The default now comes from a `:host { display: block }` rule in a closed shadow root that holds a single slot, so what the element renders stays in the light DOM. Any page rule that sets `display` overrides it, one in a cascade layer (Tailwind 4's `hidden`) or of zero specificity included, and an element nothing styles is still a block. The sheet is constructed and adopted, so a strict CSP `style-src` does not block it. Browsers without constructable stylesheets (Safari before 16.4) keep the old inline default. A `display: none !important` written to get around the old behaviour can go back to a plain `display: none`.
- Updated dependencies []:
  - @materials3d/core@0.6.4

## 0.6.3

### Patch Changes

- Updated dependencies [[`7c4e056`](https://github.com/Amir-Abushanab/materials3d/commit/7c4e056e19fe3ba0ae0ec436acda6d3ec22fb973)]:
  - @materials3d/core@0.6.3

## 0.6.2

### Patch Changes

- Updated dependencies [[`2a61aac`](https://github.com/Amir-Abushanab/materials3d/commit/2a61aace2a9a80d454ff16590bcbbbe42046fa07)]:
  - @materials3d/core@0.6.2

## 0.6.1

### Patch Changes

- Updated dependencies [[`5ad796c`](https://github.com/Amir-Abushanab/materials3d/commit/5ad796c78b1d2f528762afafc73e581d2113323f)]:
  - @materials3d/core@0.6.1

## 0.6.0

### Patch Changes

- Updated dependencies [[`6e530f9`](https://github.com/Amir-Abushanab/materials3d/commit/6e530f9782c8d47dc0bc2761fd362e9d1726e39f)]:
  - @materials3d/core@0.6.0

## 0.5.0

### Minor Changes

- [#10](https://github.com/Amir-Abushanab/materials3d/pull/10) [`915b8f3`](https://github.com/Amir-Abushanab/materials3d/commit/915b8f3f7f8309ae419b60601801fc3ab42dec1b) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - Add a `fade-ms` attribute to `<materials-3d>`, exposing the shell's `fadeMs` option (poster→canvas crossfade duration, default 300ms). `fade-ms="0"` swaps with no crossfade, which is what you want once the poster and the first live frame match — a dissolve is visible precisely because it blends a frozen still against a scene that has kept animating. Previously only reachable through `createMaterials`, so element users had no way to tune it.

  Also documents capturing posters at the device pixel ratio they will be displayed at: `snapshot()` returns the canvas backing store, so a headless capture at the default `deviceScaleFactor: 1` yields a poster at half the resolution a 2x display renders the live canvas at, and the handoff shows up as a sharpening.

### Patch Changes

- Updated dependencies []:
  - @materials3d/core@0.5.0

## 0.4.1

### Patch Changes

- Updated dependencies [[`cc2daab`](https://github.com/Amir-Abushanab/materials3d/commit/cc2daab9ceebc298dc54facda8b660de663cc66a)]:
  - @materials3d/core@0.4.1

## 0.4.0

### Minor Changes

- [#7](https://github.com/Amir-Abushanab/materials3d/pull/7) [`2d7b156`](https://github.com/Amir-Abushanab/materials3d/commit/2d7b1566aa26a9716a6d65d52488a1577651709d) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - Device tilt as an interaction input. `tiltX` / `tiltY` join the binding sources, reading the phone's
  orientation sensor normalized 0..1 the way a ball would roll on the screen and resting at 0.5 in
  whatever pose the reader was already holding — the first reading becomes the neutral centre, and the
  axes are rotated by the screen angle so `tiltX` means "toward the right edge" in every orientation.
  On these materials it is the most literal reading of the surface: tilt the device and the highlight
  travels across the glass the way it would on a real object in your hand.

  Binding either source is what arms the sensor; a scene that mentions neither attaches no
  `deviceorientation` listener. `interaction.tilt` tunes it (`range`, `smoothing`, `invertX` /
  `invertY`) and `tilt.pointer` lets tilt stand in for the cursor, so the lamp-follows-the-cursor scene
  works on a phone without a second set of bindings.

  **iOS gets no tilt, on purpose.** Safari gates the sensor behind a modal permission dialog, and
  nothing here opens one — a tilt-bound scene on an iPhone reads 0.5 on both axes and renders exactly
  as it would with no tilt at all. A decorative effect is not worth interrupting a reader for, so tilt
  is an enhancement some phones simply don't get. `enableTilt()` on the renderer / handle / element is
  the explicit opt-in for a page where tilt is the point; `tiltStatus()` reports where the sensor
  stands, and `recenterTilt()` re-takes the neutral pose after a change of grip.

  **The interactivity runtime is now a lazy chunk.** The controller, its listeners, the applier tables
  and the new tilt sensor (~3.7 KB gzipped) used to ship in every bundle, including the scenes that
  bind nothing; both engines now reach them through a dynamic import, and the eager core chunk drops
  from 75.9 KB to 72.7 KB gzipped. `interactionActive` moved to `renderer/interactionGates.ts` (it is
  re-exported from `@materials3d/core/renderer` as before), and a dependency-cruiser rule fails the
  build if anything in the eager graph imports the runtime again.

  BREAKING, narrowly: `InteractionController` is now a TYPE-only export of `@materials3d/core/renderer`
  — a value re-export would drag the chunk back into every bundle. The renderers own the instance;
  nothing outside them could usefully construct one.

  The one behavioural difference: interaction goes live a chunk-fetch after the first frame rather
  than on it. Nothing to react to until a reader moves, so it is invisible in practice —
  `setInteractionInput` calls made in that window are staged and replayed, and `enableTilt()` reports
  false (and starts the fetch) if it somehow lands first.

### Patch Changes

- Updated dependencies [[`2d7b156`](https://github.com/Amir-Abushanab/materials3d/commit/2d7b1566aa26a9716a6d65d52488a1577651709d)]:
  - @materials3d/core@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [[`9308bca`](https://github.com/Amir-Abushanab/materials3d/commit/9308bcaa15ba1f907ddfe38cccae672b2eab8f64)]:
  - @materials3d/core@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [[`82ba9e9`](https://github.com/Amir-Abushanab/materials3d/commit/82ba9e9b80098a0366786077c0ea427b8c549ee3)]:
  - @materials3d/core@0.2.0

## 0.1.0

### Minor Changes

- Initial release: the `<materials-3d>` custom element, self-registering on import (a no-op
  outside a browser). Attributes: `preset`, `src`, `config`, `poster`, `poster-fit`, `paused`,
  `lazy`, `webgl`, `min-size`, `renderer`, `transparent`; a `config` property for framework
  bindings and a read-only `handle`. Events `materials3d-ready` and `materials3d-fallback`.
