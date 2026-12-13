/**
 * ─ What the repo holds, as the site builds ─
 *
 * The files the explorer reads from the repo, globbed once for every page:
 * each package's manifest, each example's page and scripts, and each
 * package's index of its examples. Vite reads them at build time and
 * watches them in dev. When each package was last released is asked once,
 * as the site starts building.
 */

import { findPackages } from "./packages.js";
import { releaseDays } from "./release-days.js";

/** Each example's `index.html`, as text, by its path from the repo root. */
export const EXAMPLE_PAGES = import.meta.glob<string>("/packages/*/example/*/index.html", {
  eager: true,
  query: "?raw",
  import: "default",
});

/** Each example's scripts, its shared ones too, as text, by its path from the repo root. */
export const EXAMPLE_SCRIPTS = import.meta.glob<string>("/packages/*/example/*/*.{ts,tsx}", {
  eager: true,
  query: "?raw",
  import: "default",
});

/** The path of an example's `index.html` from the repo root, as EXAMPLE_PAGES holds it. */
export function examplePagePath(folder: string, example: string): string {
  return `/packages/${folder}/example/${example}/index.html`;
}

const MANIFESTS = import.meta.glob("/packages/*/package.json", { eager: true, import: "default" });

const INDEX_PAGES = import.meta.glob<string>("/packages/*/example/index.html", {
  eager: true,
  query: "?raw",
  import: "default",
});

/** A package's manifest, its package.json as read, by the package's folder. */
export function manifestOf(folder: string): unknown {
  return MANIFESTS[`/packages/${folder}/package.json`];
}

/** The repo's packages, each with its examples, in the order the explorer shows them. */
export const PACKAGES = findPackages(
  MANIFESTS,
  Object.keys(EXAMPLE_PAGES),
  INDEX_PAGES,
  await releaseDays(findPackages(MANIFESTS, []))
);
