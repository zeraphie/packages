/**
 * ─ The theme across page swaps ─
 *
 * A page's theme is set on its html element as it loads, never in its
 * HTML, so the router's swap of the html element's attributes would drop
 * it. It is stamped onto the incoming page before the swap instead, since
 * elements connect, and read the theme, during the swap itself.
 */

/** The part of a document the theme lives on. */
interface Themed {
  readonly documentElement: Pick<Element, "getAttribute" | "setAttribute">;
}

/** Gives the incoming document the theme the current one shows, or the fallback when it shows none. */
export function stampTheme(from: Themed, to: Themed, fallback: string): void {
  to.documentElement.setAttribute(
    "data-theme",
    from.documentElement.getAttribute("data-theme") ?? fallback
  );
}

/** Keeps the page's theme across every swap the router makes, the fallback where none is set. */
export function keepThemeAcrossSwaps(fallback: string): void {
  document.addEventListener("astro:before-swap", (event) => {
    stampTheme(document, (event as Event & { newDocument: Document }).newDocument, fallback);
  });
}
