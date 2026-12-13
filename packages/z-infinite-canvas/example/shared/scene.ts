/**
 * ─ What the demo's canvas holds ─
 *
 * Two things to look at through a camera, built into a view: a flat
 * world of a few boxes, one of them a button so a click can be seen to
 * reach it, and a deep one of dots in layers at different distances.
 * The flat one is built twice, as DOM and as SVG, to be written to
 * either way.
 */

import type { WorldRect } from "../../src/index.js";

/** The flat world's boxes, by name, in the world's own pixels. */
export const BOXES = {
  A: { left: 0, top: 0, right: 160, bottom: 100 },
  B: { left: 260, top: -40, right: 420, bottom: 80 },
  C: { left: 120, top: 220, right: 420, bottom: 300 },
  D: { left: -260, top: 160, right: -120, bottom: 340 },
  E: { left: 560, top: 180, right: 660, bottom: 260 },
  F: { left: 1500, top: 900, right: 1700, bottom: 1000 },
} as const satisfies Record<string, WorldRect>;

/** The box that holds every box of the flat world. */
export const ALL_BOXES: WorldRect = {
  left: Math.min(...Object.values(BOXES).map((box) => box.left)),
  top: Math.min(...Object.values(BOXES).map((box) => box.top)),
  right: Math.max(...Object.values(BOXES).map((box) => box.right)),
  bottom: Math.max(...Object.values(BOXES).map((box) => box.bottom)),
};

/** The deep world's layers: how far ahead each is as the example starts, its colour and its dots' size. */
export const LAYERS = [
  { depth: 0.5, colour: "#eef3f6", size: 10 },
  { depth: 1, colour: "#00cc88", size: 8 },
  { depth: 2, colour: "#0088cc", size: 6 },
  { depth: 4, colour: "#56707c", size: 5 },
];

// How many dots a layer holds.
const DOTS = 60;

/** A dot of a layer: its middle from the layer's own, and how wide it is. */
export interface Dot {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

/**
 * A layer's dots: the same scatter on every layer, a sunflower's spiral turned a little for
 * each, wider and larger the farther off the layer starts.
 *
 * @param index - Which layer, counted from the nearest.
 */
export function sunflower(layer: (typeof LAYERS)[number], index: number): Dot[] {
  return Array.from({ length: DOTS }, (_, at) => {
    const angle = at * 2.399963 + index;
    const reach = 30 * Math.sqrt(at + 1) * layer.depth;
    return {
      x: Math.cos(angle) * reach,
      y: Math.sin(angle) * reach,
      size: layer.size * layer.depth,
    };
  });
}

/** The flat world in a view, built twice over: as DOM elements, and as an SVG drawing. */
export interface FlatScene {
  /** The element that holds the world's boxes, in the world's own pixels. */
  readonly world: HTMLElement;
  /** The SVG group that holds the same boxes drawn, in the world's own units. */
  readonly group: SVGGElement;
  readonly remove: () => void;
}

/** The deep world in a view: an element for each layer, and how far ahead it starts. */
export interface DepthScene {
  readonly layers: readonly { readonly depth: number; readonly element: HTMLElement }[];
  readonly remove: () => void;
}

const SVG = "http://www.w3.org/2000/svg";

/** Counts the clicks on box B in its own words. */
function counting(element: Element, label: Element): void {
  let clicks = 0;
  element.addEventListener("click", (event) => {
    event.preventDefault();
    clicks += 1;
    label.textContent = `B: ${clicks}`;
  });
}

/** The flat world's boxes as DOM elements. Box B is a button that counts its clicks. */
function domWorld(): HTMLElement {
  const world = document.createElement("div");
  world.className = "world";
  for (const [name, box] of Object.entries(BOXES)) {
    const element = document.createElement(name === "B" ? "button" : "div");
    element.className = "box";
    element.textContent = name;
    element.toggleAttribute("data-mark", name === "C" || name === "F");
    element.style.left = `${box.left}px`;
    element.style.top = `${box.top}px`;
    element.style.width = `${box.right - box.left}px`;
    element.style.height = `${box.bottom - box.top}px`;
    if (element instanceof HTMLButtonElement) {
      element.type = "button";
      counting(element, element);
    }
    world.append(element);
  }
  return world;
}

/** The same boxes drawn in SVG, inside a group. Box B is a link that counts its clicks. */
function svgWorld(): { root: SVGSVGElement; group: SVGGElement } {
  const root = document.createElementNS(SVG, "svg");
  root.setAttribute("class", "world-svg");
  const group = document.createElementNS(SVG, "g");
  for (const [name, box] of Object.entries(BOXES)) {
    const holder = document.createElementNS(SVG, name === "B" ? "a" : "g");
    const rect = document.createElementNS(SVG, "rect");
    rect.setAttribute("class", "box");
    rect.toggleAttribute("data-mark", name === "C" || name === "F");
    rect.setAttribute("x", String(box.left));
    rect.setAttribute("y", String(box.top));
    rect.setAttribute("width", String(box.right - box.left));
    rect.setAttribute("height", String(box.bottom - box.top));
    const label = document.createElementNS(SVG, "text");
    label.setAttribute("x", String((box.left + box.right) / 2));
    label.setAttribute("y", String((box.top + box.bottom) / 2));
    label.textContent = name;
    if (name === "B") {
      holder.setAttribute("href", "#");
      counting(holder, label);
    }
    holder.append(rect, label);
    group.append(holder);
  }
  root.append(group);
  return { root, group };
}

/** Builds the flat world into a view, as DOM elements and as an SVG drawing. */
export function flatScene(view: HTMLElement): FlatScene {
  const world = domWorld();
  const { root, group } = svgWorld();
  view.append(world, root);
  return {
    world,
    group,
    remove: () => {
      world.remove();
      root.remove();
    },
  };
}

/** Builds the deep world into a view: the same scatter of dots on every layer, wider the farther off. */
export function depthScene(view: HTMLElement): DepthScene {
  const layers = LAYERS.map((layer, index) => {
    const element = document.createElement("div");
    element.className = "layer";
    for (const { x, y, size } of sunflower(layer, index)) {
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.background = layer.colour;
      element.append(dot);
    }
    view.append(element);
    return { depth: layer.depth, element };
  });
  return {
    layers,
    remove: () => {
      for (const layer of layers) {
        layer.element.remove();
      }
    },
  };
}
