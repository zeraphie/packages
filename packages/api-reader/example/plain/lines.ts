/**
 * ─ Coloured lines, each kept once ─
 *
 * The snapshot holds the source and the output coloured for every set of
 * kept tags, and most lines are the same from one set to the next. So it
 * keeps each distinct coloured line once, and each block as the places of
 * its lines in that list.
 */

import type { ColouredCode } from "z-internal-highlight";

/** A block of coloured code, as the places of its lines in the list every block shares, for each theme. */
export interface BlockLines {
  readonly dark: readonly number[];
  readonly light: readonly number[];
}

/** The list of distinct coloured lines a snapshot is written with, which gives each block its places. */
export class LinePool {
  /** Every distinct coloured line, in the order first met. */
  readonly lines: string[] = [];

  private readonly places = new Map<string, number>();

  /** A block's lines as places in the list, each line added the first time it is met. */
  add(coloured: ColouredCode): BlockLines {
    return { dark: this.placesOf(coloured.dark), light: this.placesOf(coloured.light) };
  }

  private placesOf(html: string): number[] {
    return html.split("\n").map((line) => {
      const place = this.places.get(line) ?? this.lines.push(line) - 1;
      this.places.set(line, place);
      return place;
    });
  }
}

/** A block's coloured code again, from its places in the list of lines it was written with. */
export function colouredFrom(lines: readonly string[], block: BlockLines): ColouredCode {
  const join = (places: readonly number[]): string =>
    places.map((place) => lines[place] ?? "").join("\n");
  return { dark: join(block.dark), light: join(block.light) };
}
