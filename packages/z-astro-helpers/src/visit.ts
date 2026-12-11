/**
 * ─ Per-visit page scripts ─
 *
 * The layout installs Astro's client router, so the document outlives
 * any one page: a page's module script runs once, while the elements it
 * wired are swapped out and back in on every navigation. Wiring belongs
 * to a visit, not the module: redone on each arrival, released on each
 * departure.
 */

/** Releases what a visit took that its signal cannot. */
export type Teardown = () => void;

/**
 * Wires one visit of a page. The signal aborts when the visit ends: pass it to addEventListener
 * and check it after any await. Return a teardown for what a signal cannot release, and nothing
 * when the page's elements are not there, since page-load fires for every page the document shows.
 */
export type VisitSetup = (signal: AbortSignal) => Teardown | void;

/**
 * Runs `setup` on every arrival at a page and its teardown on every departure.
 *
 * Arrival is the module's own run and each astro:page-load after it, which coincide for the same
 * arrival, so a visit is never set up twice; a page shown again from the back-forward cache
 * arrives too. Departure is astro:before-swap, and pagehide when the document itself goes.
 */
export function onPageVisit(setup: VisitSetup): void {
  let visit: { controller: AbortController; teardown: Teardown | undefined } | undefined;

  const arrive = (): void => {
    if (visit !== undefined) {
      return;
    }
    const controller = new AbortController();
    const teardown = setup(controller.signal);
    visit = { controller, teardown: typeof teardown === "function" ? teardown : undefined };
  };

  const depart = (): void => {
    if (visit === undefined) {
      return;
    }
    const { controller, teardown } = visit;
    visit = undefined;
    controller.abort();
    teardown?.();
  };

  document.addEventListener("astro:page-load", arrive);
  document.addEventListener("astro:before-swap", depart);
  window.addEventListener("pagehide", depart);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      arrive();
    }
  });
  arrive();
}
