/**
 * ─ Elements navigate through the router ─
 *
 * A design system's elements that navigate do it through one delegate,
 * a full page load by default. Handing the delegate the router's own
 * navigate keeps every such move in the same document.
 */

/** A router's navigate: goes to an address in the same document. */
export type RouterNavigate = (href: string) => unknown;

/** What registers a navigation delegate, as hexpunk's setNavigate does. */
export type SetNavigate = (navigate: (href: string) => void) => void;

/** Sends every element navigation through the router, once for the document. */
export function navigateThroughRouter(setNavigate: SetNavigate, navigate: RouterNavigate): void {
  setNavigate((href) => void navigate(href));
}
