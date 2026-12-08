/**
 * ─ The README as a book, in React ─
 *
 * The page turner used from React: the component draws the book, its
 * pages the README's sections, makes and attaches a page turner in an
 * effect once the book is on the page, takes its events into its own
 * state, and detaches it in the cleanup. The pages are drawn once,
 * since the page turner moves them.
 */

import { memo, useLayoutEffect, useRef, useState, type ReactElement } from "react";
import readme from "../../README.md?raw";
import { PageTurner, type PageTurnerShape } from "../../src/index.js";
import { pagesOf } from "../shared/markdown.js";
import { pagesShown } from "../shared/shown.js";

/** The README's sections, each a page of the book; memo keeps React from drawing them again. */
const Pages = memo(function Pages(): ReactElement[] {
  return pagesOf(readme).map((html, at) => (
    <section
      key={at}
      className="page"
      // Which side of the fold the page lies on, for its CSS to shade it.
      data-side={at % 2 === 0 ? "left" : "right"}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  ));
});

/** A book of the README in a React component, with buttons and the pages shown said in words. */
export function ReadmeBook(): ReactElement {
  const book = useRef<HTMLDivElement>(null);
  const turner = useRef<PageTurner | null>(null);
  const [shown, setShown] = useState("");

  // A layout effect, so the page turner lets go of the pages before React takes them away.
  useLayoutEffect(() => {
    const element = book.current;
    if (element === null) {
      return undefined;
    }
    const made = new PageTurner({ pages: ".page" });
    const onTurnEnd = ({ detail }: HTMLElementEventMap["zpt-turn-end"]) =>
      setShown(pagesShown(detail.to, detail.totalPages));
    const onLayout = ({ detail }: HTMLElementEventMap["zpt-layout"]) =>
      setShown(pagesShown(detail.currentPage, detail.totalPages));
    element.addEventListener("zpt-turn-end", onTurnEnd);
    element.addEventListener("zpt-layout", onLayout);
    // The book hears keys pressed inside it; these are the ones pressed anywhere else on the page.
    document.addEventListener("keydown", made.turnOnKeydown);
    made.attach(element);
    turner.current = made;
    setShown(pagesShown(made.currentPage, made.totalPages));
    return () => {
      made.detach();
      turner.current = null;
      document.removeEventListener("keydown", made.turnOnKeydown);
      element.removeEventListener("zpt-turn-end", onTurnEnd);
      element.removeEventListener("zpt-layout", onLayout);
    };
  }, []);

  return (
    <>
      <div className="bar">
        <button type="button" onClick={() => turner.current?.turn("first")}>
          First
        </button>
        <button type="button" onClick={() => turner.current?.turn("previous")}>
          Back
        </button>
        <button type="button" onClick={() => turner.current?.turn("next")}>
          Forward
        </button>
        <button type="button" onClick={() => turner.current?.turn("last")}>
          Last
        </button>
        <label>
          Shape
          <select
            onChange={(event) =>
              turner.current?.set("turnAnimation", {
                shape: event.target.value as PageTurnerShape,
              })
            }
          >
            <option value="arc">Arc</option>
            <option value="peel">Peel</option>
          </select>
        </label>
        <span>{shown}</span>
      </div>
      <div className="room">
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the book takes the turning keys, so it takes focus */}
        <div id="book" ref={book} tabIndex={0}>
          <Pages />
        </div>
      </div>
    </>
  );
}
