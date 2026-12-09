/**
 * ─ Links to a package's examples ─
 *
 * What the explorer writes wherever it links a package's examples: the home
 * page's list and a package's sidebar read the same labels and paths, so the
 * two never disagree.
 */

import type { FoundPackage } from "./packages.js";

/** A link to one of a package's example pages, as the explorer lists it. */
export interface ExampleLink {
  /** The words the link reads: the example's folder. */
  label: string;
  /** The example page's path from the site's base, such as `/z-page-turner/plain/`. */
  path: string;
  /** Whether this is the example the page shows. */
  isCurrent: boolean;
}

/** Links to a package's examples, in the package's order, the one a page shows marked current. */
export function exampleLinks(
  found: Pick<FoundPackage, "folder" | "examples">,
  current?: string
): ExampleLink[] {
  return found.examples.map((example) => ({
    label: example,
    path: `/${found.folder}/${example}/`,
    isCurrent: example === current,
  }));
}
