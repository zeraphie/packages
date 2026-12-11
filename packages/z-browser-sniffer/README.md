# Browser Sniffer

`z-browser-sniffer`

[prose: what it is]

## Using it

```bash
bun add z-browser-sniffer
```

```ts
import { BrowserSniffer } from "z-browser-sniffer";

const sniff = new BrowserSniffer();

sniff.browser; // "Chrome 131"
sniff.name; // "Chrome"
sniff.version; // "131"

sniff.matchBrowser("chrome 131"); // true
sniff.matchName("chrome"); // true
sniff.matchVersion("131"); // true

// Or read a user agent string of your own.
new BrowserSniffer(
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0"
).browser; // "Firefox 133"
```

The API is in the [docs](./docs/browser-sniffer.md), and examples are in [example](./example/).

[prose: moving from 1.x]
