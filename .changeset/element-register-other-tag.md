---
"@materials3d/element": patch
---

`register(tag)` works for a tag other than `materials-3d`. It threw `NotSupportedError`, because importing the package had already defined the same class as `<materials-3d>` and a registry takes each class only once; any other tag now gets a subclass of its own. Calling it again for a tag that already has the element, from this copy of the package or another, does nothing, and a tag some other element holds throws an error that names it. Importing the package still defines `<materials-3d>`, and stays quiet where another element holds that tag already.
