/**
 * ─ A plain example ─
 *
 * The page turner with no framework, over a book that is the package's
 * own README: a page for each of its main headings, read when the
 * example loads. Above the book, the demo's controls and what the book
 * last said.
 */

import readme from "../../README.md?raw";
import { PageTurner } from "../../src/index.js";
import { startDemo } from "../shared/demo.js";
import { SHAPES, SLIDERS, TURNS, markBare } from "../shared/knobs.js";
import { pagesOf } from "../shared/markdown.js";

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`The example has no ${selector}.`);
  }
  return found;
}

const demo = need<HTMLElement>(".demo");
const bar = need<HTMLElement>(".bar");
const book = need<HTMLElement>("#book");
const turner = new PageTurner({ pages: ".page" });

demo.toggleAttribute("data-bare", markBare());

// Each page says which side of the fold it lies on, for the page's own CSS to shade it.
pagesOf(readme).forEach((html, at) => {
  const page = document.createElement("section");
  page.className = "page";
  page.dataset["side"] = at % 2 === 0 ? "left" : "right";
  page.innerHTML = html;
  book.append(page);
});

for (const { label, to } of TURNS) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", () => turner.turn(to));
  bar.append(button);
}

const shape = document.createElement("select");
shape.append(...SHAPES.map(({ label, value }) => new Option(label, value)));
shape.addEventListener("change", () => {
  const picked = SHAPES.find(({ value }) => value === shape.value);
  if (picked !== undefined) {
    turner.set("turnAnimation", { shape: picked.value });
  }
});
const shapeLabel = document.createElement("label");
shapeLabel.append("Shape ", shape);
bar.append(shapeLabel);

for (const { label, key, min, max, step, value } of SLIDERS) {
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = String(min);
  slider.max = String(max);
  slider.step = String(step);
  slider.value = String(value);
  slider.addEventListener("input", () =>
    turner.set("turnAnimation", { [key]: Number(slider.value) })
  );
  const sliderLabel = document.createElement("label");
  sliderLabel.append(`${label} `, slider);
  bar.append(sliderLabel);
}

const shown = document.createElement("span");
const drawn = document.createElement("span");
const heard = document.createElement("span");
bar.append(shown, drawn, heard);

startDemo(turner, book, (words) => {
  shown.textContent = words.shown;
  drawn.textContent = words.drawn;
  heard.textContent = words.heard;
});
