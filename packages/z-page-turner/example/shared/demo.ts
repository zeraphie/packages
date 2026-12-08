/**
 * ─ The demo's wiring ─
 *
 * What every example does once its book is on the page, whatever drew
 * it: attach the page turner, hear the keys pressed anywhere on the
 * page, and say what the book shows and last sent. The framework keeps
 * the words in its own state and puts them under its bar.
 */

import type { PageTurner } from "../../src/index.js";
import { eventHeard, pagesShown, viewShown } from "./shown.js";

/** The words under the bar: the pages open, how the book is drawn, and the last event heard. */
export interface DemoWords {
  readonly shown: string;
  readonly drawn: string;
  readonly heard: string;
}

/**
 * Attaches `turner` to `book` and says what it shows through `say`, on each event it sends.
 * Returns what undoes it all: the listeners go, and the page turner lets go of the book.
 */
export function startDemo(
  turner: PageTurner,
  book: HTMLElement,
  say: (words: DemoWords) => void
): () => void {
  let heard = "";
  const sayNow = (currentPage: readonly number[], totalPages: number) =>
    say({ shown: pagesShown(currentPage, totalPages), drawn: viewShown(turner.view), heard });
  const onTurnStart = ({ type, detail }: HTMLElementEventMap["zpt-turn-start"]) => {
    heard = eventHeard(type, detail);
    sayNow(detail.from, detail.totalPages);
  };
  const onTurnEnd = ({ type, detail }: HTMLElementEventMap["zpt-turn-end"]) => {
    heard = eventHeard(type, detail);
    sayNow(detail.to, detail.totalPages);
  };
  const onLayout = ({ type, detail }: HTMLElementEventMap["zpt-layout"]) => {
    heard = eventHeard(type, detail);
    sayNow(detail.currentPage, detail.totalPages);
  };
  book.addEventListener("zpt-turn-start", onTurnStart);
  book.addEventListener("zpt-turn-end", onTurnEnd);
  book.addEventListener("zpt-layout", onLayout);
  // The book hears keys pressed inside it; these are the ones pressed anywhere else on the page.
  document.addEventListener("keydown", turner.turnOnKeydown);
  turner.attach(book);
  sayNow(turner.currentPage, turner.totalPages);
  return () => {
    turner.detach();
    document.removeEventListener("keydown", turner.turnOnKeydown);
    book.removeEventListener("zpt-turn-start", onTurnStart);
    book.removeEventListener("zpt-turn-end", onTurnEnd);
    book.removeEventListener("zpt-layout", onLayout);
  };
}
