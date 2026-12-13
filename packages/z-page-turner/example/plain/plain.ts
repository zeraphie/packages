/**
 * ─ A plain example ─
 *
 * The page turner with no framework, over a book that is the package's
 * own README: a page for each of its main headings, read when the
 * example starts. The page turner is attached to the book, and the knob
 * panel shown above it; stopping takes both away.
 */

import readme from "../../README.md?raw";
import { runExample } from "z-packages-example-helper";
import { startDemo } from "../shared/demo.js";
import { markBare } from "../shared/knobs.js";
import { pagesOf } from "../shared/markdown.js";
// #region snippet
import { PageTurner } from "../../src/index.js";

// #endregion

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`The example has no ${selector}.`);
  }
  return found;
}

runExample(() => {
  const demo = need<HTMLElement>(".demo");
  const knobs = need<HTMLElement>(".knobs");
  const book = need<HTMLElement>("#book");

  demo.toggleAttribute("data-bare", markBare());

  // Each page says which side of the fold it lies on, for the page's own CSS to shade it.
  pagesOf(readme).forEach((html, at) => {
    const page = document.createElement("section");
    page.className = "page";
    page.dataset["side"] = at % 2 === 0 ? "left" : "right";
    page.innerHTML = html;
    book.append(page);
  });

  // #region snippet
  const turner = new PageTurner({ pages: ".page" });
  turner.attach(book);
  // #endregion

  const stop = startDemo(turner, book, knobs);
  return () => {
    stop();
    turner.detach();
  };
});
