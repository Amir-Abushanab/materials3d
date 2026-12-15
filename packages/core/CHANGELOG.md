# @materials3d/core

## 0.6.6

### Patch Changes

- [#35](https://github.com/Amir-Abushanab/materials3d/pull/35) [`ad25bb0`](https://github.com/Amir-Abushanab/materials3d/commit/ad25bb0a622a987dcf067002f9e4bfcfa599d251) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - The first frame no longer waits on its shaders to link. On a cold shader cache (a first visit, a browser or driver update) the WebGL renderer's first frame waited for every program to link and held the page's frames. `createMaterials` (and `<materials-3d>`) now construct the renderer with a new `precompile` option: it holds its frames while `precompile()` runs one frame with a renderer that only records each draw, compiles exactly those programs with `compileAsync` (`KHR_parallel_shader_compile`), then draws. With the Principle Stash card's `aperture` scene on a fast Mac, blocked time drops from about 0.33 s to 0.16 s and the first frame's freeze from 0.34–0.35 s to 0.14–0.16 s. A renderer constructed directly draws at once, as before.

## 0.6.5

### Patch Changes

- [#32](https://github.com/Amir-Abushanab/materials3d/pull/32) [`81c40d6`](https://github.com/Amir-Abushanab/materials3d/commit/81c40d612e4770fd7081c8c02e267f7f304d6125) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - The agent skill notes that `<materials-3d>`'s `display: block` and `position: relative` are `:host` rules any page CSS overrides, that `hidden` hides it, and that an inline `display` beats every stylesheet.

## 0.6.4

No changes in this release.

## 0.6.3

### Patch Changes

- [#27](https://github.com/Amir-Abushanab/materials3d/pull/27) [`7c4e056`](https://github.com/Amir-Abushanab/materials3d/commit/7c4e056e19fe3ba0ae0ec436acda6d3ec22fb973) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - `minSizeForWebGL` (`min-size` on the element) is now measured when the scene is about to upgrade, after the `lazy` wait, and only once the container has a box. A shell mounted inside a `display: none` parent (a closed carousel slide or tab) used to read its size as 0 at mount and fall back to the poster for good; it now waits for the container to be laid out and measures that.

## 0.6.2

### Patch Changes

- [#21](https://github.com/Amir-Abushanab/materials3d/pull/21) [`2a61aac`](https://github.com/Amir-Abushanab/materials3d/commit/2a61aace2a9a80d454ff16590bcbbbe42046fa07) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - Fix scenes that bind `positionX` / `positionY` on a drifting shape opening in the wrong pose, and
  rendering different stills from the same config.

  A position binding runs after the motions and wins over a drift on the same axis, so at rest it
  holds that axis at the shape's authored position. Until the lazily loaded interaction chunk
  arrived, though, nothing wrote the binding, so the first frames showed the drift instead and the
  shapes snapped into place a moment later. A `captureImage` in that window exported the drifted
  pose, so the same config rendered differently depending on how fast one dynamic import resolved.
  `staircase` showed it in the WebGPU renderer; the WebGL renderer had the same gap. Both now draw
  the frames before the chunk in the same rest pose as every frame after it.

## 0.6.1

### Patch Changes

- [#17](https://github.com/Amir-Abushanab/materials3d/pull/17) [`5ad796c`](https://github.com/Amir-Abushanab/materials3d/commit/5ad796c78b1d2f528762afafc73e581d2113323f) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - Fix the WebGPU renderer on three 0.186: metals lost their direct highlight, and the prism's internal
  reflections and the reflections on opaque shapes came out wrong.

  three r186 (mrdoob/three.js#34251) stopped giving each branch of a TSL `select`/`If` its own node
  cache. A value that more than one branch reads was assigned inside whichever branch three generated
  first, and every other branch, and the code after the conditional, then read it unassigned. The
  values shared that way are now pinned with `.toVar()` before any branch reads them, so the
  generated shader is correct on every three version the peer range allows. The WebGL renderer was
  not affected. three fixed this upstream in mrdoob/three.js#34531, which is not in 0.186.1.

## 0.6.0

### Minor Changes

- [#12](https://github.com/Amir-Abushanab/materials3d/pull/12) [`6e530f9`](https://github.com/Amir-Abushanab/materials3d/commit/6e530f9782c8d47dc0bc2761fd362e9d1726e39f) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - `webgl="auto"` now upgrades only onto a GPU.

  A software rasterizer (SwiftShader, llvmpipe, Microsoft Basic Render) keeps the poster and reports a
  new `"software-renderer"` fallback reason. The probe already asked for this via
  `failIfMajorPerformanceCaveat`, which does not deliver it — Chrome hands back a SwiftShader context
  regardless — so a machine with no usable GPU ran four passes per frame on the CPU, costing seconds
  of blocked main thread, while the element was already carrying the better answer in its poster.

  `probeWebGL()` and `isSoftwareRenderer(gl)` are exported, because otherwise every consumer wanting
  this writes the same `WEBGL_debug_renderer_info` read, and the failure mode is silent: the extension
  is hidden under some privacy settings, and treating "cannot tell" as "software" downgrades people
  with a perfectly good GPU who then see a poster forever with nothing to report. An unreadable
  renderer counts as hardware.

  If you want the live render on a software renderer, that is `webgl="force"`.

## 0.5.0

## 0.4.1

### Patch Changes

- [`cc2daab`](https://github.com/Amir-Abushanab/materials3d/commit/cc2daab9ceebc298dc54facda8b660de663cc66a) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - Add pointer tilt, gentle hover zoom, and hover highlights to the Aperture preset. Glass rings gain iridescence and brighter reflections on hover, while the brass core brightens. Interactions ease back to their defaults when the pointer leaves.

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

## 0.3.0

### Minor Changes

- [#5](https://github.com/Amir-Abushanab/materials3d/pull/5) [`9308bca`](https://github.com/Amir-Abushanab/materials3d/commit/9308bcaa15ba1f907ddfe38cccae672b2eab8f64) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - **Breaking: the `orb` preset is gone**, replaced by `knot`. `PRESETS.orb` no longer exists and
  `preset="orb"` no longer resolves; use `knot`, or lift the old scene out of `gallery/orb.json` in
  an earlier tag and pass it as a config. The two are close relatives, `knot` was built on `orb`'s
  optics, which is most of the argument for the swap: the same numbers that lit a sphere light a
  loaded mesh unchanged.

  Add a `model` shape kind: point `shape.model` at a `.glb` and the renderer draws that mesh with
  the same materials, motions and post stack as the built-in primitives.

  The twelve primitives and `path` reach a lot of silhouettes, but not a shape with interior form
  that a designer built in Blender. This is the escape hatch for those, alongside `path`.

  - `.glb` only, read with a purpose-built parser rather than `GLTFLoader`: the glass shader uses
    `position` and `normal` and nothing else, so materials, textures, cameras, rigs and animation
    are all discarded, and the renderer chunk gains no dependency.
  - Node transforms are baked to world space, so a hierarchy arrives assembled rather than piled on
    the origin.
  - The mesh is centred and scaled until its longest half-extent is `r`, the same fit `path` gives
    a pasted SVG, so `r` resizes it whatever units it was authored in.
  - `material.path` is measured off the loaded geometry (half its shortest bounding-box extent),
    which reproduces the hand-written value for `rod`, `sphere`, `disc`, `ring`, `slab` and `prism`.
  - Quantized meshes (`KHR_mesh_quantization`) and sparse accessors are read, since neither needs a
    decoder and half-reading either gives a mesh that is wrong rather than one that is missing.
  - Compressed geometry (Draco, meshopt), external buffers and meshes over 250k triangles are
    refused by name instead of read as noise.
  - Loads asynchronously and rebuilds when the file lands, drawing a placeholder sphere meanwhile.
    `captureImage` waits for it, so a poster or a headless render is never a picture of the
    placeholder.

  A new `knot` preset draws a `.glb` in glass between a rod and a disc, all on one lamp field and
  one post stack. It carries its mesh inline (a 2016-triangle quantized trefoil, ~25 kB of base64)
  because a preset hands back a URL and nothing in this package can make one resolve in a consumer's
  app. That rides along with `@materials3d/core/presets` and the standalone build, not with the
  drop-in component, which does not import presets: about 8 kB gzip on the CDN bundle, and nothing
  at all for anyone using the React or element wrappers. It is meant to be the only preset that does
  this; a second one should link a hosted file, as `gallery/community/knot.json` does.

  **A `model` can stand in a traced beam.** `beam.targets` used to reach only the shapes whose
  cross-section is a parameter, a lathe's `r` and `sides` or a `path`'s drawn outline; a mesh has
  neither and was skipped in silence. It is now measured: the geometry is cut at the sheet's plane
  and the largest contour handed to the same tracer, so a `.glb` refracts and disperses light the way
  a `prism` item does. The same solid exported as a mesh and traced as a `model` reaches the polygon
  `crossSectionFor` derives analytically, which is the test that pins it.

  Cutting a mesh needs the item's whole pose, not the roll and centre a lathe needed, since the
  contour changes with the sheet's height and with every axis the item is turned about. Only the
  largest contour is traced: a plane through a pair of glasses returns the frame and both lens
  openings, and the tracer keeps a single inside, so aim through solid material.

  Materials Studio picks a `.glb` off disk, parsing it before it is applied so a bad file reports
  why rather than silently leaving a sphere. `pnpm make:glb` writes test meshes in the encodings no
  exporter hands you on request.

## 0.2.0

### Minor Changes

- [#1](https://github.com/Amir-Abushanab/materials3d/pull/1) [`82ba9e9`](https://github.com/Amir-Abushanab/materials3d/commit/82ba9e9b80098a0366786077c0ea427b8c549ee3) Thanks [@Amir-Abushanab](https://github.com/Amir-Abushanab)! - Stop defocused and silhouette edges from stairstepping.

  Three separate causes, none of which the others fix:

  **The main pass was never antialiased.** `antialias: true` on the WebGLRenderer only ever applied
  to the default framebuffer, and the scene never draws there — every pass lands in a render target,
  and a target gets no multisampling unless it asks. Only the HDR targets did, added for the beam, so
  every byte-path scene, which is every preset that does not tone map, drew its shapes with no
  antialiasing at all. `colorRT` now asks for four samples on both paths. `bgRT` and `plainRT`
  deliberately still do not: the plate stores a linear depth in its alpha that the main pass rejects
  samples against, and an MSAA resolve would average that across a silhouette into a depth belonging
  to neither side.

  **The depth-of-field blur radius aliased, and multisampling the colour cannot reach that.** The
  depth target is packed into two channels and sampled NEAREST, because interpolating the low byte of
  two depths decodes to a distance that is in neither — so the radius derived from it stepped binary
  across a silhouette. One pixel inside a shape the gather reached across many pixels; one pixel
  outside it reached across none, the depth pass having cleared to the focal depth. Both engines now
  pre-filter the radius over a 3x3, averaging the RADII rather than the packed depths, so each tap
  still decodes a valid depth of its own.

  **`quality` can now go above 1, up to 2, and supersamples when it does.** The scene passes render
  larger than the canvas and the post pass resolves them back down. It is the one setting that
  antialiases everything at once, the depth included, so it is the answer to a defocused edge that
  still reads as a staircase after the two fixes above. Costs the square — 1.5 is a bit over twice
  the fragment work of 1 — and is worth it for a small canvas at a high display density. The default
  is unchanged at 1, so no existing scene renders differently for this.

  Still outstanding: a defocused shape does not bleed OUTWARD past its own silhouette, because a pure
  gather has no way to express that — the sharp background beside it has no circle of confusion of its
  own, so it never reaches in. That wants a scatter-as-gather with an energy-normalised weight, which
  redistributes light and would re-calibrate every preset. Dilating the radius without that
  normalisation was tried and looks far worse than the staircase did.

## 0.1.0

### Minor Changes

- Initial release: scene-level materials for the web.
- A four-pass renderer (depth, plate, main, post) in which colour comes from a bounded field of
  lamps behind the glass. Glass refracts other glass through a shared plate pass with
  depth-validated sampling.
- Shapes: `rod`, `disc`, `prism`, `hex`, `cone`, `sphere`, `ring`, `droplet`, `blob`, `slab`,
  `arrow`, `extrude`, and `path`, which extrudes an SVG outline (a whole `.svg` file is accepted;
  the first subpath is the outline and later ones are holes). Flat-profile shapes take through
  `cuts`.
- Materials: `path`, `density`, `tint`, `ior`, `dispersion`, `lens`, `bend`, `magnify`, `rim`,
  `specular`, `saturation`, `emission`, `hueShift`; kinds `glass`, `frosted`, `glitter`, `liquid`,
  `metal`, `ceramic`, `plastic`; `measuredThickness` and `tracedRefraction` for faceted solids.
- `beam`: a traced spectral light beam through the scene's solids, with a caustic wash on the wall
  backdrop, tone mapping and HDR targets.
- Backdrops: colour, gradients (linear, radial, conic, mesh), image or video, a shaded wall with
  contact shadows, and `background: "transparent"`.
- Environment: analytic studio lighting or a prefiltered baked map (`environment: "baked"`).
- Post: depth of field, saturation-weighted or pyramid bloom, caustics, haze, vignette, grain,
  dust, tone mapping, mirror, and the finish effects `dither`, `halftone`, `halftoneCmyk`,
  `paperTexture`, `innerLight`.
- Interaction bindings from normalized inputs (`scroll`, `hover`, `hoverSelf`, `pointerX`,
  `pointerY`, `pointerSpeed`, `press`, `pressSelf`, `scrollVelocity`, `appear`, `custom:*`) to
  scene, shape and lamp targets. Touch is opt-in. Captures render the rest state.
- Motion per shape (`skewer`, `spin`, `drift`, `wobble`) with `phase`; `scatter` generates a row
  deterministically from a seed.
- Presets: `skewer`, `assembly`, `staircase`, `slimes`, `reactions`, `materials`, `prism`, `orb`.
- `createMaterials`: a poster-first shell with no static three import. It upgrades to WebGL when
  the container nears the viewport and falls back to the poster on no WebGL, Save-Data, reduced
  motion, small viewports, repeated context loss or a failed engine fetch.
- Deterministic capture: `seek`, `captureImage`, `snapshot({ time })`. Editor primitives: `pick`,
  `projectBounds`, `pointOnDragPlane`, `bakeScatter`, `rebuild`.
- An experimental WebGPU/TSL engine behind `renderer: "webgpu"`, reachable as
  `@materials3d/core/renderer-webgpu`. WebGL remains the reference; see WEBGPU.md.
- `@materials3d/core/studio`: offscreen thumbnail helpers.
