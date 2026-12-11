/**
 * ─ Persisted elements arrive once ─
 *
 * The router keeps a persisted element by putting it in the place of the
 * incoming page's copy. That copy is a custom element too: it is put in
 * the page for a moment first, starts, and goes on starting once taken
 * out, so an element that opens a WebGL context on its first draw opens
 * one each swap and never closes it. The copy is held back as an inert
 * template instead, which the router replaces all the same.
 */

/** The attribute the router marks a persisted element with. */
const PERSIST = "data-astro-transition-persist";

/** The parts of a document holding back the incoming copies needs. */
interface Swapped {
  querySelectorAll(selector: string): Iterable<Element>;
  querySelector(selector: string): Element | null;
}

/**
 * Swaps each persisted custom element of the incoming document that the current one already holds
 * for an inert template with the same mark, so the copy never starts. Returns how many it held.
 */
export function holdPersistedCopies(current: Swapped, incoming: Swapped & Document): number {
  let held = 0;
  for (const copy of incoming.querySelectorAll(`[${PERSIST}]`)) {
    const id = copy.getAttribute(PERSIST) ?? "";
    if (copy.localName.includes("-") && current.querySelector(`[${PERSIST}="${id}"]`) !== null) {
      const stand = incoming.createElement("template");
      stand.setAttribute(PERSIST, id);
      copy.replaceWith(stand);
      held += 1;
    }
  }
  return held;
}

/** Holds back the incoming copies of persisted custom elements on every swap the router makes. */
export function persistElementsOnce(): void {
  document.addEventListener("astro:before-swap", (event) => {
    holdPersistedCopies(document, (event as Event & { newDocument: Document }).newDocument);
  });
}
