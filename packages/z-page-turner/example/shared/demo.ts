/**
 * ─ The demo's wiring ─
 *
 * What every example adds once it has attached the page turner to its
 * book, whatever drew it: the knob panel, and the keys pressed anywhere on
 * the page. The panel goes in the place the example gives, or beside the
 * example where the page offers a knob home, as the explorer does.
 */

import { KnobPanel } from "z-internal-knobs";
import type { PageTurner } from "../../src/index.js";
import { knobGroups } from "./knobs.js";

/**
 * Shows the page turner's knobs for `turner`, attached to `book`, in `place`, and turns the book
 * for keys pressed anywhere on the page. Returns what undoes it: the panel goes, and the keys are
 * left alone; the example detaches the page turner itself.
 */
export function startDemo(turner: PageTurner, book: HTMLElement, place: Element): () => void {
  const panel = new KnobPanel({ name: "z-page-turner", groups: knobGroups(turner, book) });
  panel.show(place);
  // The book hears keys pressed inside it; these are the ones pressed anywhere else on the page.
  document.addEventListener("keydown", turner.turnOnKeydown);
  return () => {
    document.removeEventListener("keydown", turner.turnOnKeydown);
    panel.remove();
  };
}
