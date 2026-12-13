/**
 * The attribute of the element a page offers as the knob panel's home. A page that holds one, as
 * the explorer does, gets the panel there wherever the example asks to show it.
 */
export const KNOB_HOME = "data-knob-home";

/**
 * Makes an element with a class, attributes and children: the one shape every part of the panel is
 * built from.
 *
 * @param attributes Each attribute by name; true sets it empty, false leaves it out.
 */
export function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  attributes: Readonly<Record<string, string | boolean>> = {},
  children: readonly (Node | string)[] = []
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className !== "") {
    element.className = className;
  }
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== false) {
      element.setAttribute(name, value === true ? "" : value);
    }
  }
  element.append(...children);
  return element;
}

const SVG = "http://www.w3.org/2000/svg";

/** A chevron drawn as a line, at a size and stroke; the panel turns it with CSS. */
export function chevron(size: number, stroke: number, points: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  for (const [name, value] of Object.entries({
    "aria-hidden": "true",
    width: String(size),
    height: String(size),
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": String(stroke),
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  })) {
    svg.setAttribute(name, value);
  }
  const line = document.createElementNS(SVG, "polyline");
  line.setAttribute("points", points);
  svg.append(line);
  return svg;
}
