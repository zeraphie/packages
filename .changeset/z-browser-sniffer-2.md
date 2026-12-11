---
"z-browser-sniffer": major
---

[prose: what 2.0.0 changes. Facts: used as before (default import, same getters and methods, static `ua`); now an ES module with its types, built to dist, so `main` and `exports` point at a real build (1.x's `main` pointed at its source); also a named export `BrowserSniffer`; the constructor may take a user agent string to read in place of this browser's; no longer throws on a user agent with `Version/`, such as Safari's.]
