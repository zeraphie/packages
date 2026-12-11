/**
 * ─ Excerpts ─
 *
 * Text cut short for a share: at a space, with no stop left hanging.
 */

/** The punctuation an excerpt does not end on. */
const STOPS = [".", "!", "?", ",", ";", ":"];

/**
 * Text cut to at most `length` characters, at the last space before then where it has one,
 * with a stop at its end taken off; text that fits is kept whole.
 */
export function excerpt(text: string, length = 140): string {
  if (text.length <= length) {
    return text;
  }

  let cut = length;
  if (text.includes(" ")) {
    while (cut-- > 0 && text.charAt(cut) !== " ") {
      // Back to the last space before the length.
    }
  }

  let short = text.substring(0, cut);
  for (const stop of STOPS.toReversed()) {
    if (short.endsWith(stop)) {
      short = short.slice(0, -1);
    }
  }
  return short.trim();
}
