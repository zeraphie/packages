/**
 * ─ What the repo holds, as the site builds ─
 *
 * The files the explorer reads from the repo, globbed once for every page:
 * each package's manifest, each example's page, and each package's index of
 * its examples. Vite reads them at build time and watches them in dev.
 */

import { findPackages } from "./packages.js";

/** Each example's `index.html`, as text, by its path from the repo root. */
export const EXAMPLE_PAGES = import.meta.glob<string>("/packages/*/example/*/index.html", {
  eager: true,
  query: "?raw",
  import: "default",
});

/** The repo's packages, each with its examples, in the order the explorer shows them. */
export const PACKAGES = findPackages(
  import.meta.glob("/packages/*/package.json", { eager: true, import: "default" }),
  Object.keys(EXAMPLE_PAGES),
  import.meta.glob<string>("/packages/*/example/index.html", {
    eager: true,
    query: "?raw",
    import: "default",
  })
);
