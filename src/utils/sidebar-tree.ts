/**
 * ─ What the sidebar holds ─
 *
 * Every package the explorer lists, each a group of groups of links: its
 * examples under "Examples", then its docs pages under "Docs". The public
 * packages come first, in the home page's order; the internal ones follow
 * in one "Internal" group of their own, shut unless the page is one of
 * theirs. The page's own package starts open and its page is marked
 * current.
 */

import { type DocLink, type DocPageRef, docLinks } from "./docs/links.js";
import { type ExampleLink, exampleLinks } from "./example-links.js";
import type { FoundPackage } from "./packages.js";

/** The label of the group that holds a package's examples. */
export const EXAMPLES = "Examples";

/** The label of the group that holds a package's docs pages. */
export const DOCS = "Docs";

/** The label of the group that holds the internal packages. */
export const INTERNAL = "Internal";

/** A group of links inside a package's group: its label, and its rows in order. */
export interface SidebarGroup {
  label: string;
  rows: (ExampleLink | DocLink)[];
}

/** A package as the sidebar holds it: its name, whether it starts open, and its groups. */
export interface SidebarPackage {
  name: string;
  isOpen: boolean;
  groups: SidebarGroup[];
}

/** The group of internal packages: whether it starts open, and its packages in order. */
export interface SidebarInternal {
  isOpen: boolean;
  packages: SidebarPackage[];
}

/** The sidebar's tree: the public packages, then the internal ones' group where there are any. */
export interface SidebarTree {
  packages: SidebarPackage[];
  internal: SidebarInternal | undefined;
}

/** The page a sidebar sits on: its package's folder, and its example or its docs page. */
export interface SidebarPlace {
  folder: string;
  example?: string;
  page?: string;
}

/** A package the sidebar is given. */
type TreePackage = Pick<FoundPackage, "name" | "folder" | "examples" | "isPrivate">;

/**
 * The sidebar's tree for a page: the public packages, then the internal ones in a group of their
 * own, each kept in the order given. The page's own package is open with its page current, and
 * the internal group is open when that package is one of its own. A group with no rows is left
 * out, and so is the internal group when no package is internal.
 *
 * @param packages - The packages, in the order the sidebar lists them.
 * @param place - The page the sidebar sits on; none off a package's pages.
 * @param docs - Each package's docs pages, in order, by its folder.
 */
export function sidebarTree(
  packages: readonly TreePackage[],
  place?: SidebarPlace,
  docs: ReadonlyMap<string, readonly DocPageRef[]> = new Map()
): SidebarTree {
  const packageOf = (found: TreePackage): SidebarPackage => {
    const isHere = found.folder === place?.folder;
    const groups: SidebarGroup[] = [
      { label: EXAMPLES, rows: exampleLinks(found, isHere ? place?.example : undefined) },
      {
        label: DOCS,
        rows: docLinks(docs.get(found.folder) ?? [], isHere ? place?.page : undefined),
      },
    ];
    return {
      name: found.name,
      isOpen: isHere,
      groups: groups.filter((group) => group.rows.length > 0),
    };
  };
  const internal = packages.filter((found) => found.isPrivate);
  return {
    packages: packages.filter((found) => !found.isPrivate).map(packageOf),
    internal:
      internal.length === 0
        ? undefined
        : {
            isOpen: internal.some((found) => found.folder === place?.folder),
            packages: internal.map(packageOf),
          },
  };
}
