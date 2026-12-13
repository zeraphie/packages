/**
 * ─ The demo's wiring ─
 *
 * What every example adds once it has attached the page turner to its
 * book, whatever drew it: the store its settings are held in, which the
 * page turner follows, the knob panel that sets them, and the keys pressed
 * anywhere on the page. The panel goes in the place the example gives, or beside the
 * example where the page offers a knob home, as the explorer does.
 */

import { KnobPanel } from "z-internal-knobs";
import { exampleStore } from "z-packages-example-helper";
import type { PageTurner } from "../../src/index.js";
import { knobGroups } from "./knobs.js";
import { createPageTurnerSlice, type PageTurnerSettings } from "./state/slices/page-turner.js";

/**
 * Shows the page turner's knobs for `turner`, attached to `book`, in `place`, and turns the book
 * for keys pressed anywhere on the page. The page turner takes its settings from the store, now
 * and whenever one changes. Returns what undoes it: the panel goes, the store is no longer
 * followed, and the keys are left alone; the example detaches the page turner itself.
 */
export function startDemo(turner: PageTurner, book: HTMLElement, place: Element): () => void {
  const store = exampleStore(createPageTurnerSlice);
  const follow = (settings: PageTurnerSettings): void => turner.set("turnAnimation", settings);
  follow(store.getState().pageTurner);
  const unfollow = store.subscribe((state) => state.pageTurner, follow);
  const panel = new KnobPanel({
    name: "z-page-turner",
    groups: knobGroups(turner, book, store),
  });
  panel.show(place);
  // The book hears keys pressed inside it; these are the ones pressed anywhere else on the page.
  document.addEventListener("keydown", turner.turnOnKeydown);
  return () => {
    document.removeEventListener("keydown", turner.turnOnKeydown);
    unfollow();
    panel.remove();
  };
}
