import type { ReuseConfig } from "./reuse.js";

const PAGE_TURNER = "packages/z-page-turner";
const KNOBS = "packages/knobs";
const API_READER = "packages/api-reader";
const PASSWORD_GEN = "packages/z-password-gen";
const BROWSER_SNIFFER = "packages/z-browser-sniffer";
const PJAX = "packages/z-pjax";
const SOCIAL_LINKS = "packages/z-social-links";
const ASTRO_HELPERS = "packages/z-astro-helpers";
const HIGHLIGHT = "packages/highlight";
const INFINITE_CANVAS = "packages/z-infinite-canvas";
const EXAMPLE_HELPER = "packages/z-packages-example-helper";

/** What the reuse check reads: every package's source, the explorer's, the shared pieces, and the import rules. */
export default {
  mode: "robust",
  // One table for the repo; a row that holds for one package names it under `within`.
  sources: ["packages", "src"],
  // The explorer's pages are Astro files, so they are read beside the TypeScript.
  pattern: "**/*.{ts,tsx,astro}",
  // The one build every package runs sits in tools, so it is read beside them.
  files: ["tools/build-package.ts"],
  // Each package's source is offered, so a session sees what is already written before it writes.
  catalogue: {
    offered: [
      `${PAGE_TURNER}/src`,
      `${KNOBS}/src`,
      `${API_READER}/src`,
      `${PASSWORD_GEN}/src`,
      `${BROWSER_SNIFFER}/src`,
      `${PJAX}/src`,
      `${SOCIAL_LINKS}/src`,
      `${ASTRO_HELPERS}/src`,
      `${HIGHLIGHT}/src`,
      `${INFINITE_CANVAS}/src`,
      `${EXAMPLE_HELPER}/src`,
    ],
  },
  // Every package stands alone: what one takes from another it imports by the package's name.
  imports: [
    {
      from: PAGE_TURNER,
      mayNotTake: [
        KNOBS,
        API_READER,
        PASSWORD_GEN,
        BROWSER_SNIFFER,
        PJAX,
        SOCIAL_LINKS,
        ASTRO_HELPERS,
        HIGHLIGHT,
        INFINITE_CANVAS,
        EXAMPLE_HELPER,
      ],
    },
    {
      from: KNOBS,
      mayNotTake: [
        PAGE_TURNER,
        API_READER,
        PASSWORD_GEN,
        BROWSER_SNIFFER,
        PJAX,
        SOCIAL_LINKS,
        ASTRO_HELPERS,
        HIGHLIGHT,
        INFINITE_CANVAS,
        EXAMPLE_HELPER,
      ],
    },
    {
      from: API_READER,
      mayNotTake: [
        PAGE_TURNER,
        KNOBS,
        PASSWORD_GEN,
        BROWSER_SNIFFER,
        PJAX,
        SOCIAL_LINKS,
        ASTRO_HELPERS,
        HIGHLIGHT,
        INFINITE_CANVAS,
        EXAMPLE_HELPER,
      ],
    },
    {
      from: PASSWORD_GEN,
      mayNotTake: [
        PAGE_TURNER,
        KNOBS,
        API_READER,
        BROWSER_SNIFFER,
        PJAX,
        SOCIAL_LINKS,
        ASTRO_HELPERS,
        HIGHLIGHT,
        INFINITE_CANVAS,
        EXAMPLE_HELPER,
      ],
    },
    {
      from: BROWSER_SNIFFER,
      mayNotTake: [
        PAGE_TURNER,
        KNOBS,
        API_READER,
        PASSWORD_GEN,
        PJAX,
        SOCIAL_LINKS,
        ASTRO_HELPERS,
        HIGHLIGHT,
        INFINITE_CANVAS,
        EXAMPLE_HELPER,
      ],
    },
    {
      from: PJAX,
      mayNotTake: [
        PAGE_TURNER,
        KNOBS,
        API_READER,
        PASSWORD_GEN,
        BROWSER_SNIFFER,
        SOCIAL_LINKS,
        ASTRO_HELPERS,
        HIGHLIGHT,
        INFINITE_CANVAS,
        EXAMPLE_HELPER,
      ],
    },
    {
      from: SOCIAL_LINKS,
      mayNotTake: [
        PAGE_TURNER,
        KNOBS,
        API_READER,
        PASSWORD_GEN,
        BROWSER_SNIFFER,
        PJAX,
        ASTRO_HELPERS,
        HIGHLIGHT,
        INFINITE_CANVAS,
        EXAMPLE_HELPER,
      ],
    },
    {
      from: ASTRO_HELPERS,
      mayNotTake: [
        PAGE_TURNER,
        KNOBS,
        API_READER,
        PASSWORD_GEN,
        BROWSER_SNIFFER,
        PJAX,
        SOCIAL_LINKS,
        HIGHLIGHT,
        INFINITE_CANVAS,
        EXAMPLE_HELPER,
      ],
    },
    {
      from: HIGHLIGHT,
      mayNotTake: [
        PAGE_TURNER,
        KNOBS,
        API_READER,
        PASSWORD_GEN,
        BROWSER_SNIFFER,
        PJAX,
        SOCIAL_LINKS,
        ASTRO_HELPERS,
        INFINITE_CANVAS,
        EXAMPLE_HELPER,
      ],
    },
    {
      from: INFINITE_CANVAS,
      mayNotTake: [
        PAGE_TURNER,
        KNOBS,
        API_READER,
        PASSWORD_GEN,
        BROWSER_SNIFFER,
        PJAX,
        SOCIAL_LINKS,
        ASTRO_HELPERS,
        HIGHLIGHT,
        EXAMPLE_HELPER,
      ],
    },
    {
      from: EXAMPLE_HELPER,
      mayNotTake: [
        PAGE_TURNER,
        KNOBS,
        API_READER,
        PASSWORD_GEN,
        BROWSER_SNIFFER,
        PJAX,
        SOCIAL_LINKS,
        ASTRO_HELPERS,
        HIGHLIGHT,
        INFINITE_CANVAS,
      ],
    },
  ],
  table: [
    {
      what: "a zustand store made by hand",
      pattern: /createStore</u,
      home: `${EXAMPLE_HELPER}/src/store.ts`,
      instead: "exampleStore, which hands an example the page's store or one of its own",
      excused: {
        "src/state/store.ts": "the explorer's store is the one that is kept, so it adds persist",
      },
    },
    {
      what: "a package's bundle built by hand",
      pattern: /Bun\.build\(/u,
      home: "tools/build-package.ts",
      instead: "its build script running tools/build-package.ts",
    },
    {
      what: "the site's base path read by hand",
      pattern: /import\.meta\.env\.BASE_URL/u,
      home: "src/utils/base-url.ts",
      instead: "BASE_URL from src/utils/base-url.ts",
    },
    {
      what: "an example page's path built by hand",
      pattern: /\$\{[\w.]*folder\}\/\$\{[\w.]*example\}\/`/u,
      home: "src/utils/example-links.ts",
      instead: "exampleLinks from src/utils/example-links.ts",
    },
    {
      what: "a docs page's path built by hand",
      pattern: /\/docs\/\$\{/u,
      home: "src/utils/docs/links.ts",
      instead: "docLinks from src/utils/docs/links.ts",
    },
    {
      what: "hp-code's coloured lines written by hand",
      pattern: /data-theme="dark" set:html/u,
      home: "src/atoms/ColouredCode.astro",
      instead: "ColouredCode from src/atoms/ColouredCode.astro",
    },
    {
      what: "the Internal mark written by hand",
      pattern: />Internal</u,
      home: "src/atoms/InternalMark.astro",
      instead: "InternalMark from src/atoms/InternalMark.astro",
    },
    {
      what: "a hex drawn as an SVG polygon",
      pattern: /<polygon[ >]/u,
      home: "src/atoms/HexShape.astro",
      instead: "HexShape from src/atoms/HexShape.astro",
    },
    {
      what: "a test for reduced motion written by hand",
      pattern: /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/u,
      home: `${PAGE_TURNER}/src/motion.ts`,
      instead:
        "isMotionReduced from motion.ts, or PageTurner.isMotionReduced() outside the package",
      within: [PAGE_TURNER],
    },
    {
      what: "a test for reduced motion written by hand in the explorer",
      pattern: /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/u,
      home: "src/utils/motion.ts",
      instead: "isMotionReduced from src/utils/motion.ts",
      within: ["src"],
    },
    {
      what: "TypeScript's own API taken outside the reader",
      pattern: /from "typescript\/(?:sync|async|ast)/u,
      home: `${API_READER}/src/read.ts`,
      instead: "readApi from z-internal-api-reader, whose read.ts is the one file that calls it",
    },
  ],
} satisfies ReuseConfig;
