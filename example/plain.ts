/**
 * ─ A plain example ─
 *
 * The page turner over six ordinary pages, with no framework: live
 * things on the pages to carry through a turn, two buttons, and the
 * pages shown said in words.
 */

import { PageTurner, type PageTurnDetail, type Shape } from "../src/index.js";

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
const shape = need<HTMLSelectElement>("#shape");
const duration = need<HTMLInputElement>("#duration");
const fan = need<HTMLInputElement>("#fan");
const clock = need<HTMLElement>(".clock");
const lines = need<HTMLElement>("#lines");

for (let line = 1; line <= 30; line++) {
  const text = document.createElement("p");
  text.textContent = `Line ${line} of a long page.`;
  lines.append(text);
}

const startedAt = performance.now();
setInterval(() => {
  const seconds = (performance.now() - startedAt) / 1000;
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  clock.textContent = `${minutes}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;
}, 100);

const turner = new PageTurner({ pages: ".page" });
turner.attach(book);

function say({ spread, spreads, perView }: PageTurnDetail): void {
  shown.textContent =
    perView === 2
      ? `Pages ${spread * 2 + 1} and ${spread * 2 + 2}, spread ${spread + 1} of ${spreads}`
      : `Page ${spread + 1} of ${spreads}`;
  drawn.textContent =
    book.dataset["zptView"] === "mesh"
      ? "Drawn as a mesh: the leaf bends."
      : "Drawn on a hinge: this browser cannot bend a live page, and the shape is not used.";
}
say({ spread: turner.spread, spreads: turner.spreads, perView: turner.perView });
book.addEventListener("z-page-turn", (event) => say(event.detail));

shape.addEventListener("change", () => turner.set("shape", shape.value as Shape));
duration.addEventListener("input", () => turner.set("duration", Number(duration.value)));
fan.addEventListener("input", () => turner.set("fanGap", Number(fan.value)));
// The book hears keys pressed inside it; these are the ones pressed anywhere else on the page.
document.addEventListener("keydown", turner.handleKey);
need("#first").addEventListener("click", () => turner.turn("first"));
need("#last").addEventListener("click", () => turner.turn("last"));
need("#back").addEventListener("click", () => turner.turn("previous"));
need("#forward").addEventListener("click", () => turner.turn("next"));
