/**
 * ─ What the sidebar holds ─
 *
 * Every package the explorer lists, in the home page's order, each a group
 * of groups of links: its examples under "Getting started" today, and room
 * for more groups, such as its API, without the sidebar changing shape.
 * The page's own package starts open and its page is marked current.
 */

import { type ExampleLink, exampleLinks } from "./example-links.js";
import type { FoundPackage } from "./packages.js";

/** The label of the group that holds a package's examples. */
export const GETTING_STARTED = "Getting started";

/** A group of links inside a package's group: its label, and its rows in order. */
export interface SidebarGroup {
  label: string;
  rows: ExampleLink[];
}

/** A package as the sidebar holds it: its name, whether it is internal, whether it starts open, and its groups. */
export interface SidebarPackage {
  name: string;
  isPrivate: boolean;
  isOpen: boolean;
  groups: SidebarGroup[];
}

/** The page a sidebar sits on: its package's folder and its example. */
export interface SidebarPlace {
  folder: string;
  example: string;
}

/** The sidebar's tree for a page: every package, the page's own open with its page current; a group with no rows is left out. */
export function sidebarTree(
  packages: readonly Pick<FoundPackage, "name" | "folder" | "examples" | "isPrivate">[],
  place?: SidebarPlace
): SidebarPackage[] {
  return packages.map((found) => {
    const isHere = found.folder === place?.folder;
    const groups: SidebarGroup[] = [
      { label: GETTING_STARTED, rows: exampleLinks(found, isHere ? place?.example : undefined) },
    ];
    return {
      name: found.name,
      isPrivate: found.isPrivate,
      isOpen: isHere,
      groups: groups.filter((group) => group.rows.length > 0),
    };
  });
}
