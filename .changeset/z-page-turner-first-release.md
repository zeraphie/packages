---
"z-page-turner": patch
---

First release. Attach a `PageTurner` to an element, and its children become the pages of a book that turn like paper. In Chrome 157 and later each leaf bends as a mesh through HTML-in-canvas; every other browser turns it on a CSS 3D hinge; and with reduced motion the pages change without a turn. Turn by drag, wheel or keys, or with `turn()`; hear it through `zpt-turn-start`, `zpt-turn-end` and `zpt-layout`. Ships as an ES module with its types.
