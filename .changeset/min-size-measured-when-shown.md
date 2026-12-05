---
"@materials3d/core": patch
---

`minSizeForWebGL` (`min-size` on the element) is now measured when the scene is about to upgrade, after the `lazy` wait, and only once the container has a box. A shell mounted inside a `display: none` parent (a closed carousel slide or tab) used to read its size as 0 at mount and fall back to the poster for good; it now waits for the container to be laid out and measures that.
