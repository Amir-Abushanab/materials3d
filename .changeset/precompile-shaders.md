---
"@materials3d/core": patch
---

The first frame no longer waits on its shaders to link. On a cold shader cache (a first visit, a browser or driver update) the WebGL renderer's first frame waited for every program to link and held the page's frames. `createMaterials` (and `<materials-3d>`) now construct the renderer with a new `precompile` option: it holds its frames while `precompile()` runs one frame with a renderer that only records each draw, compiles exactly those programs with `compileAsync` (`KHR_parallel_shader_compile`), then draws. With the Principle Stash card's `aperture` scene on a fast Mac, blocked time drops from about 0.33 s to 0.16 s and the first frame's freeze from 0.34–0.35 s to 0.14–0.16 s. A renderer constructed directly draws at once, as before.
