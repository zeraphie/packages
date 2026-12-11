---
"z-astro-helpers": patch
---

[prose: the first-release note, in Izzy's words. Facts for it: helpers for a site on Astro 7's client router. `onPageVisit` wires a page's script per visit, with an AbortSignal and a teardown, and arrives again from the back-forward cache. `keepThemeAcrossSwaps` keeps the html element's `data-theme` across swaps. `restoreScrollAtOnce` puts back and forward at their scroll position at once, before the first paint. `persistElementsOnce` stops a persisted custom element's incoming copy from starting on every swap. `navigateThroughRouter` sends a design system's element navigation, such as hexpunk's `setNavigate`, through the router. Imports nothing from Astro; Astro 7 is a peer dependency. Ships as an ES module with its types.]
