# Browser Sniffer

A simple class for getting information about the current browser

---

## Installation

This is available as a package on npm so you can add this to your project by using npm or yarn

**npm**

```bash
npm install z-browser-sniffer
```

**yarn**

```bash
yarn add z-browser-sniffer
```

## Usage

In your main JavaScript file, import the class

```javascript
import BrowserSniffer from "z-browser-sniffer";

let sniff = new BrowserSniffer();

// Gives you access to the browser and the browser's version
console.log(sniff.browser, sniff.name, sniff.version); // Chrome 63, Chrome, 63

// You can also test against them if you want
console.log(sniff.matchBrowser("Chrome 63")); // true/false

// It is case insensitive and matches the individual name and version, but
// if you want to test individually you can
console.log(sniff.matchName("Chrome")); // true/false

// Note that it's major browser versions
console.log(sniff.matchVersion("63")); // true/false
```

The API is in the [docs](./docs/browser-sniffer.md), and examples are in [example](./example/).
