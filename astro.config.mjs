/**
 * ─ The package explorer ─
 *
 * The packages docs site: static pages from the root `src/`, served as a
 * project site under izelya.me, so every path sits under `/packages`.
 * It builds to the root `dist/`, apart from each package's own `dist/`.
 */

import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://izelya.me",
  base: "/packages",
});
