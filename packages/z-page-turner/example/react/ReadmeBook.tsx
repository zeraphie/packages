/**
 * ─ The README as a book, in React ─
 *
 * The page turner used from React: the component draws the book, its
 * pages the README's sections, and in an effect once the book is on the
 * page makes the page turner, attaches it and shows the knob panel,
 * taking both down in the cleanup. The pages are drawn once, since the
 * page turner moves them.
 */

import { memo, useLayoutEffect, useRef, useState, type ReactElement } from "react";
import readme from "../../README.md?raw";
import { startDemo } from "../shared/demo.js";
import { markBare } from "../shared/knobs.js";
import { pagesOf } from "../shared/markdown.js";
// #region snippet
import { PageTurner } from "../../src/index.js";

// #endregion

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

/** A book of the README in a React component, with the knob panel above it. */
export function ReadmeBook(): ReactElement {
  const knobs = useRef<HTMLDivElement>(null);
  const [isBare] = useState(markBare);
  // #region snippet
  const book = useRef<HTMLDivElement>(null);

  // A layout effect, so the page turner lets go of the pages before React takes them away.
  useLayoutEffect(() => {
    const element = book.current;
    if (element === null) {
      return undefined;
    }
    const turner = new PageTurner({ pages: ".page" });
    turner.attach(element);
    // #endregion
    const stop = startDemo(turner, element, knobs.current ?? document.body);
    // #region snippet
    return () => {
      // #endregion
      stop();
      // #region snippet
      turner.detach();
    };
  }, []);
  // #endregion

  return (
    <div className="demo" data-bare={isBare || undefined}>
      <div className="knobs" ref={knobs} />
      <div className="room">
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the book takes the turning keys, so it takes focus */}
        <div id="book" ref={book} tabIndex={0}>
          <Pages />
        </div>
      </div>
    </div>
  );
}
