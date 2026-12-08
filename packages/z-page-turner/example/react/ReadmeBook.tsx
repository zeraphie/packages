/**
 * ─ The README as a book, in React ─
 *
 * The page turner used from React: the component draws the book, its
 * pages the README's sections, makes the page turner and starts the
 * demo in an effect once the book is on the page, keeps what the book
 * says in its own state, and stops it in the cleanup. The pages are
 * drawn once, since the page turner moves them.
 */

import { memo, useLayoutEffect, useRef, useState, type ReactElement } from "react";
import readme from "../../README.md?raw";
import { PageTurner, type PageTurnerShape } from "../../src/index.js";
import { startDemo, type DemoWords } from "../shared/demo.js";
import { SHAPES, SLIDERS, TURNS, markBare } from "../shared/knobs.js";
import { pagesOf } from "../shared/markdown.js";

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

/** A book of the README in a React component, with the demo's controls and what the book says. */
export function ReadmeBook(): ReactElement {
  const book = useRef<HTMLDivElement>(null);
  const turner = useRef<PageTurner | null>(null);
  const [isBare] = useState(markBare);
  const [words, setWords] = useState<DemoWords>({ shown: "", drawn: "", heard: "" });

  // A layout effect, so the page turner lets go of the pages before React takes them away.
  useLayoutEffect(() => {
    const element = book.current;
    if (element === null) {
      return undefined;
    }
    const made = new PageTurner({ pages: ".page" });
    turner.current = made;
    const stop = startDemo(made, element, setWords);
    return () => {
      stop();
      turner.current = null;
    };
  }, []);

  return (
    <div className="demo" data-bare={isBare || undefined}>
      <div className="bar">
        {TURNS.map(({ label, to }) => (
          <button key={to} type="button" onClick={() => turner.current?.turn(to)}>
            {label}
          </button>
        ))}
        <label>
          Shape
          <select
            onChange={(event) =>
              turner.current?.set("turnAnimation", {
                shape: event.target.value as PageTurnerShape,
              })
            }
          >
            {SHAPES.map(({ label, value }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {SLIDERS.map(({ label, key, min, max, step, value }) => (
          <label key={key}>
            {label}
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              defaultValue={value}
              onInput={(event) =>
                turner.current?.set("turnAnimation", {
                  [key]: Number(event.currentTarget.value),
                })
              }
            />
          </label>
        ))}
        <span>{words.shown}</span>
        <span>{words.drawn}</span>
        <span>{words.heard}</span>
      </div>
      <div className="room">
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the book takes the turning keys, so it takes focus */}
        <div id="book" ref={book} tabIndex={0}>
          <Pages />
        </div>
      </div>
    </div>
  );
}
