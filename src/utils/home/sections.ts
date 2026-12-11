/**
 * ─ Examples or Docs, as the package changes ─
 *
 * A package's third level is its examples and its docs. Turning the
 * package wheel keeps whichever was picked, so a reader going through
 * the packages' docs stays in docs.
 */

/** One of a package's two sections. */
export type Section = "examples" | "docs";

/**
 * The section that stays picked when the package changes: the one picked before where the new
 * package has it, or else the one it has, so Docs for a package with no examples. None when
 * none was picked or the package has neither.
 *
 * @param picked - The section picked before the change.
 * @param has - The sections the new package has.
 */
export function keptSection(
  picked: Section | undefined,
  has: readonly Section[]
): Section | undefined {
  if (picked === undefined || has.includes(picked)) {
    return picked;
  }
  return has[0];
}
