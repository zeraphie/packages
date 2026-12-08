/**
 * ─ In a React component ─
 *
 * The page turner used from React: the component draws the book, its
 * pages the README's sections, attaches a page turner once it is on the
 * page, takes its events into its own state, and detaches it when it
 * leaves. The pages are drawn once, since the page turner moves them.
 */

import { StrictMode, memo, useLayoutEffect, useRef, useState, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import readme from "../README.md?raw";
import { PageTurner, type PageTurnerShape } from "../src/index.js";
import { pagesOf } from "./markdown.js";
import { pagesShown } from "./shown.js";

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
function Book(): ReactElement {
  const book = useRef<HTMLDivElement>(null);
  const [turner] = useState(() => new PageTurner({ pages: ".page" }));
  const [shown, setShown] = useState("");

  // A layout effect, so the page turner lets go of the pages before React takes them away.
  useLayoutEffect(() => {
    const element = book.current;
    if (element === null) {
      return undefined;
    }
    const onTurnEnd = ({ detail }: HTMLElementEventMap["zpt-turn-end"]) =>
      setShown(pagesShown(detail.to, detail.totalPages));
    const onLayout = ({ detail }: HTMLElementEventMap["zpt-layout"]) =>
      setShown(pagesShown(detail.currentPage, detail.totalPages));
    element.addEventListener("zpt-turn-end", onTurnEnd);
    element.addEventListener("zpt-layout", onLayout);
    // The book hears keys pressed inside it; these are the ones pressed anywhere else on the page.
    document.addEventListener("keydown", turner.turnOnKeydown);
    turner.attach(element);
    setShown(pagesShown(turner.currentPage, turner.totalPages));
    return () => {
      turner.detach();
      document.removeEventListener("keydown", turner.turnOnKeydown);
      element.removeEventListener("zpt-turn-end", onTurnEnd);
      element.removeEventListener("zpt-layout", onLayout);
    };
  }, [turner]);

  return (
    <>
      <div className="bar">
        <button type="button" onClick={() => turner.turn("first")}>
          First
        </button>
        <button type="button" onClick={() => turner.turn("previous")}>
          Back
        </button>
        <button type="button" onClick={() => turner.turn("next")}>
          Forward
        </button>
        <button type="button" onClick={() => turner.turn("last")}>
          Last
        </button>
        <label>
          Shape
          <select
            onChange={(event) =>
              turner.set("turnAnimation", { shape: event.target.value as PageTurnerShape })
            }
          >
            <option value="arc">Arc</option>
            <option value="peel">Peel</option>
          </select>
        </label>
        <span>{shown}</span>
      </div>
      <div className="room">
        <div id="book" ref={book} tabIndex={0}>
          <Pages />
        </div>
      </div>
    </>
  );
}

const root = document.querySelector("#root");
if (root === null) {
  throw new Error("The React example has no #root to draw into.");
}
createRoot(root).render(
  <StrictMode>
    <Book />
  </StrictMode>
);
