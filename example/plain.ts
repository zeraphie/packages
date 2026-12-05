/**
 * ─ A plain example ─
 *
 * The page turner with no framework, over a book that is the package's
 * own README: a page for each of its main headings, read when the
 * example loads. Above the book, a few controls and what the book last
 * said.
 */

import readme from "../README.md?raw";
import { PageTurner, type PageTurnerShape } from "../src/index.js";
import { pagesOf } from "./markdown.js";

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`The example has no ${selector}.`);
  }
  return found;
}

const book = need<HTMLElement>("#book");
const shown = need<HTMLElement>("#shown");
const drawn = need<HTMLElement>("#drawn");
const heard = need<HTMLElement>("#heard");
const shape = need<HTMLSelectElement>("#shape");
const duration = need<HTMLInputElement>("#duration");
const fan = need<HTMLInputElement>("#fan");

// Each page says which side of the fold it lies on, for the page's own CSS to shade it.
pagesOf(readme).forEach((html, at) => {
  const page = document.createElement("section");
  page.className = "page";
  page.dataset["side"] = at % 2 === 0 ? "left" : "right";
  page.innerHTML = html;
  book.append(page);
});

// "?bare" on the address shows the book alone.
document.body.toggleAttribute("data-bare", new URLSearchParams(location.search).has("bare"));

const turner = new PageTurner({ pages: ".page" });
turner.attach(book);

/** Pages count from 0; a reader counts from 1. */
function asRead(pages: readonly number[], joint: string): string {
  return pages.map((page) => page + 1).join(joint);
}

function say(currentPage: readonly number[], totalPages: number): void {
  const pages = `${currentPage.length === 2 ? "Pages" : "Page"} ${asRead(currentPage, " and ")}`;
  shown.textContent = `${pages} of ${totalPages}`;
  drawn.textContent =
    turner.view === "mesh"
      ? "Drawn as a mesh: the leaf bends."
      : "Drawn on a hinge: this browser cannot bend a live page, and the shape is not used.";
}
say(turner.currentPage, turner.totalPages);

book.addEventListener("zpt-turn-start", ({ detail }) => {
  heard.textContent = `Heard zpt-turn-start, from ${asRead(detail.from, "-")} to ${asRead(detail.to, "-")}.`;
});
book.addEventListener("zpt-turn-end", ({ detail }) => {
  heard.textContent = `Heard zpt-turn-end, from ${asRead(detail.from, "-")} to ${asRead(detail.to, "-")}.`;
  say(detail.to, detail.totalPages);
});
book.addEventListener("zpt-layout", ({ detail }) => {
  heard.textContent = `Heard zpt-layout, ${detail.pagesPerView} to a view.`;
  say(detail.currentPage, detail.totalPages);
});

shape.addEventListener("change", () =>
  turner.set("turnAnimation", { shape: shape.value as PageTurnerShape })
);
duration.addEventListener("input", () =>
  turner.set("turnAnimation", { duration: Number(duration.value) })
);
fan.addEventListener("input", () => turner.set("turnAnimation", { fanGap: Number(fan.value) }));
// The book hears keys pressed inside it; these are the ones pressed anywhere else on the page.
document.addEventListener("keydown", turner.turnOnKeydown);
need("#first").addEventListener("click", () => turner.turn("first"));
need("#last").addEventListener("click", () => turner.turn("last"));
need("#back").addEventListener("click", () => turner.turn("previous"));
need("#forward").addEventListener("click", () => turner.turn("next"));
