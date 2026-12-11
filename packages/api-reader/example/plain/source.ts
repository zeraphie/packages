/**
 * ─ The lamp with some tags taken out ─
 *
 * The example's toggles each take one kind of tag out of the lamp's doc
 * comments. The snapshot task reads each such source with the reader, and
 * the page shows the same source beside what was read from it.
 */

/** The kinds of tag the example's toggles take out or put back, in the order the panel lists them. */
export const TAG_KINDS = ["default", "fires", "example", "throws", "param"] as const;

/** One kind of tag the example's toggles take out or put back. */
export type TagKind = (typeof TAG_KINDS)[number];

// A doc comment line that opens a tag, such as ` * @default 300`.
const TAG_LINE = /^\s*\*\s*@(\w+)/u;
// A doc comment line with nothing on it but its star.
const BLANK_LINE = /^\s*\*\s*$/u;
// The line that closes a doc comment.
const CLOSE_LINE = /^\s*\*\/\s*$/u;

/**
 * The source with every tag of the kinds not kept taken out, each with the lines that carry on its
 * text, and a blank line left hanging before a comment's close taken out too.
 */
export function withTags(source: string, kept: readonly TagKind[]): string {
  const lines = source.split("\n");
  const out: string[] = [];
  let isDropping = false;
  for (const line of lines) {
    const tag = TAG_LINE.exec(line)?.[1];
    if (tag !== undefined) {
      isDropping = !(kept as readonly string[]).includes(tag) && isKind(tag);
    } else if (CLOSE_LINE.test(line) || BLANK_LINE.test(line)) {
      isDropping = false;
    }
    if (isDropping) {
      continue;
    }
    if (CLOSE_LINE.test(line)) {
      while (out.length > 0 && BLANK_LINE.test(out.at(-1) ?? "")) {
        out.pop();
      }
    }
    out.push(line);
  }
  return out.join("\n");
}

/** The key a set of kept kinds is stored under: the kinds in the panel's order, joined by `+`. */
export function keyOf(kept: readonly TagKind[]): string {
  return TAG_KINDS.filter((kind) => kept.includes(kind)).join("+");
}

/** Every set of kinds that can be kept, from all of them to none. */
export function everyKept(): TagKind[][] {
  return Array.from({ length: 2 ** TAG_KINDS.length }, (_, mask) =>
    TAG_KINDS.filter((_, at) => (mask & (1 << at)) === 0)
  );
}

function isKind(tag: string): tag is TagKind {
  return (TAG_KINDS as readonly string[]).includes(tag);
}
