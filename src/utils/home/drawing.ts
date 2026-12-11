/**
 * ─ What the home page draws ─
 *
 * From what is picked, the hexes on show and the tethers between them.
 * Each level shows the items of the one picked before it: a pair shows
 * both of its hexes, a wheel the picked item and its neighbours, where
 * its turn puts them. A tether runs from each picked item to every item
 * of the next level in reach, the one that carries on the picked path
 * marked.
 */

import { cellCentre, columnX, type HexCell, type Point } from "./lattice.js";
import { LEVEL_COLUMNS, type Level, pairCell, type WheelLevel, wheelPlaces } from "./levels.js";
import type { HomeGroup, Picks } from "./picks.js";
import type { Section } from "./sections.js";

/** The hexes' radius on the home page, in pixels: the design's. */
export const HOME_RADIUS = 64;

/** A hex on show: its level, the key of its element, its cell, and how it stands. */
export interface DrawnHex {
  readonly level: Level;
  readonly key: string;
  readonly cell: HexCell;
  readonly isPicked: boolean;
  /** How strongly it shows, from 0 to 1: less than 1 toward a wheel's ends. */
  readonly opacity: number;
}

/**
 * A tether on show: the key and level of the hex it runs to, the cells it joins, whether it is on
 * the picked path, and how strongly it shows, from 0 to 1.
 */
export interface DrawnTether {
  readonly key: string;
  readonly level: Level;
  readonly from: HexCell;
  readonly to: HexCell;
  readonly isPicked: boolean;
  readonly opacity: number;
}

/** Where each wheel is: its turn, 0 with its first item on the centre row. */
export type WheelTurns = Readonly<Record<WheelLevel, number>>;

/** Everything the home page draws for what is picked. */
export interface HomeDrawing {
  readonly hexes: DrawnHex[];
  readonly tethers: DrawnTether[];
}

// Which of a pair's two places a section takes: Examples above, Docs below.
const SECTION_PLACES: Readonly<Record<Section, 0 | 1>> = { examples: 0, docs: 1 };

/**
 * The key of a hex's element: its place at each level down to its own, such as `0-2-docs-1` for
 * the second docs page of the first group's third package.
 */
export function hexKey(group: number, found?: number, section?: Section, page?: number): string {
  return [group, found, section, page].filter((part) => part !== undefined).join("-");
}

// A hex with how strongly its tether shows, which the drawing keeps on the tether.
type Hung = DrawnHex & { readonly tetherOpacity: number };

/**
 * The hexes and tethers on show for what is picked.
 *
 * @param turns - Where each wheel is; left out, each rests on its pick.
 */
export function homeDrawing(
  groups: readonly HomeGroup[],
  picks: Picks,
  turns: WheelTurns = { package: picks.package ?? 0, page: picks.page ?? 0 }
): HomeDrawing {
  const hexes: DrawnHex[] = [];
  const tethers: DrawnTether[] = [];
  // Each level's hexes hang from the picked hex of the level before.
  const hang = (parent: DrawnHex | undefined, children: Hung[]): void => {
    for (const { tetherOpacity, ...hex } of children) {
      hexes.push(hex);
      if (parent !== undefined && tetherOpacity > 0) {
        tethers.push({
          key: hex.key,
          level: hex.level,
          from: parent.cell,
          to: hex.cell,
          isPicked: hex.isPicked,
          opacity: tetherOpacity,
        });
      }
    }
  };
  const pickedOf = (children: readonly DrawnHex[]): DrawnHex | undefined =>
    children.find((child) => child.isPicked);

  const groupHexes = groups.slice(0, 2).map((_, at) => ({
    level: "group" as const,
    key: hexKey(at),
    cell: pairCell("group", at === 0 ? 0 : 1),
    isPicked: at === picks.group,
    opacity: 1,
    tetherOpacity: 1,
  }));
  hang(undefined, groupHexes);

  const packages = groups[picks.group]?.packages ?? [];
  const packageHexes =
    picks.package === undefined
      ? []
      : wheelPlaces("package", packages.length, turns.package).map((place) => ({
          level: "package" as const,
          key: hexKey(picks.group, place.index),
          cell: place.cell,
          isPicked: place.index === picks.package,
          opacity: place.opacity,
          tetherOpacity: place.tetherOpacity,
        }));
  hang(pickedOf(groupHexes), packageHexes);

  const sections = packages[picks.package ?? -1]?.sections ?? [];
  const sectionHexes = sections.map((section) => ({
    level: "section" as const,
    key: hexKey(picks.group, picks.package, section.kind),
    cell: pairCell("section", SECTION_PLACES[section.kind]),
    isPicked: section.kind === picks.section,
    opacity: 1,
    tetherOpacity: 1,
  }));
  hang(pickedOf(packageHexes), sectionHexes);

  const pages = sections.find((section) => section.kind === picks.section)?.pages ?? 0;
  const pageHexes =
    picks.page === undefined
      ? []
      : wheelPlaces("page", pages, turns.page).map((place) => ({
          level: "page" as const,
          key: hexKey(picks.group, picks.package, picks.section, place.index),
          cell: place.cell,
          isPicked: place.index === picks.page,
          opacity: place.opacity,
          tetherOpacity: place.tetherOpacity,
        }));
  hang(pickedOf(sectionHexes), pageHexes);

  return { hexes, tethers };
}

/** The middle of the four levels, which the home page puts at its own middle: halfway across them, on the wheels' centre row. */
export function homeMiddle(radius: number): Point {
  return { x: columnX((LEVEL_COLUMNS.group + LEVEL_COLUMNS.page) / 2, radius), y: 0 };
}

/** Where a cell's centre is from the home page's middle. */
export function placeOf(cell: HexCell, radius: number): Point {
  const centre = cellCentre(cell, radius);
  const middle = homeMiddle(radius);
  return { x: centre.x - middle.x, y: centre.y - middle.y };
}
