---
"z-browser-sniffer": major
---

[prose: what 2.0.0 changes. Facts: ES module only, with its types, built to dist, so `main` and `exports` now point at a real build (1.x's `main` pointed at its source); a named export, `import { BrowserSniffer } from "z-browser-sniffer"`, in place of the default; takes a user agent string to read, `navigator.userAgent` when none is given, so the static `ua` getter is gone; no longer throws on a user agent with `Version/`, such as Safari's.]
