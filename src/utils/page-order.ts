/**
 * ─ The page before and the page after ─
 *
 * A package's pages read in one order: its examples, then its docs
 * pages. From the page shown, the footer's two buttons go a page back
 * and a page on along that order, and stop at its ends.
 */

/** A page as the order holds it: its words, where it is, and whether it is the one shown. */
export interface OrderedPage {
  readonly label: string;
  /** The page's path from the site's base, such as `/z-page-turner/plain/`. */
  readonly path: string;
  readonly isCurrent: boolean;
}

/** The pages either side of the one shown; none on a side where the order ends. */
export interface Neighbours {
  previous?: OrderedPage;
  next?: OrderedPage;
}

/**
 * The pages before and after the one shown, through a package's sections in order. With no page
 * shown there is neither.
 *
 * @param sections - Each section's pages in order: the examples, then the docs pages.
 */
export function neighbours(sections: readonly (readonly OrderedPage[])[]): Neighbours {
  const pages = sections.flat();
  const at = pages.findIndex((page) => page.isCurrent);
  if (at === -1) {
    return {};
  }
  const previous = pages[at - 1];
  const next = pages[at + 1];
  return {
    ...(previous === undefined ? {} : { previous }),
    ...(next === undefined ? {} : { next }),
  };
}
