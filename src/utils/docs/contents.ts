/**
 * ─ A docs page's contents ─
 *
 * The rail beside a docs page lists its sections: its own headings, a
 * class's groups of members and each member. A section's level is how
 * deep it sits on the page; the rail indents each from the shallowest
 * one there. The section being read is the last whose top has passed
 * a line near the top of the window.
 */

/** A section of a docs page as the page marks it: its anchor, its words, and how deep it sits. */
export interface ContentsSection {
  readonly id: string;
  readonly label: string;
  readonly level: number;
}

/** A line of the contents: its anchor, its words, and how far in it sits, 0 for the outermost. */
export interface ContentsLine {
  readonly id: string;
  readonly label: string;
  readonly depth: number;
}

/** The fewest sections a page needs for its contents to be worth showing. */
export const CONTENTS_LEAST = 2;

/** The contents of a page from its sections, each indented from the shallowest; none with fewer than two sections. */
export function contentsOf(sections: readonly ContentsSection[]): ContentsLine[] {
  if (sections.length < CONTENTS_LEAST) {
    return [];
  }
  const outermost = Math.min(...sections.map((section) => section.level));
  return sections.map(({ id, label, level }) => ({ id, label, depth: level - outermost }));
}

/**
 * The section being read: the last whose top has reached the reading line, or the first while
 * none has.
 *
 * @param tops - Each section's anchor and the distance from the window's top to its top, in page order.
 * @param line - How far down the window the reading line sits, in pixels.
 */
export function sectionRead(
  tops: readonly { readonly id: string; readonly top: number }[],
  line: number
): string | undefined {
  let read = tops[0]?.id;
  for (const { id, top } of tops) {
    if (top > line) {
      break;
    }
    read = id;
  }
  return read;
}
