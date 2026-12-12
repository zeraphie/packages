/**
 * ─ What the demo's canvas holds ─
 *
 * Two things to look at through a camera, built into a view: a flat
 * world of a few boxes, one of them a button so a click can be seen to
 * reach it, and a deep one of dots in layers at different distances.
 * Each says how to show itself for a camera.
 */

import {
  layerToScreen,
  scaleAt,
  type CameraState,
  type DepthState,
  type ViewSize,
  type WorldRect,
} from "../../src/index.js";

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

// The deep world's layers: how far ahead each is as the example starts, its colour and its dots' size.
const LAYERS = [
  { depth: 0.5, colour: "#eef3f6", size: 10 },
  { depth: 1, colour: "#00cc88", size: 8 },
  { depth: 2, colour: "#0088cc", size: 6 },
  { depth: 4, colour: "#56707c", size: 5 },
];

// How many dots a layer holds.
const DOTS = 60;

/** Something a view shows: its elements, and how to take them away. */
interface Scene {
  readonly remove: () => void;
}

/** The flat world in a view, and how to show it for a camera. */
export interface FlatScene extends Scene {
  show(camera: CameraState): void;
}

/** The deep world in a view, and how to show it for a camera in a view of a size. */
export interface DepthScene extends Scene {
  show(camera: DepthState, size: ViewSize): void;
}

/** Builds the flat world into a view. Box B is a button that counts its clicks. */
export function flatScene(view: HTMLElement): FlatScene {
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
      let clicks = 0;
      element.type = "button";
      element.addEventListener("click", () => {
        clicks += 1;
        element.textContent = `B: ${clicks}`;
      });
    }
    world.append(element);
  }
  view.append(world);
  return {
    show: ({ x, y, zoom }) => {
      world.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
    },
    remove: () => world.remove(),
  };
}

/** Builds the deep world into a view: the same scatter of dots on every layer, wider the farther off. */
export function depthScene(view: HTMLElement): DepthScene {
  const layers = LAYERS.map((layer, index) => {
    const element = document.createElement("div");
    element.className = "layer";
    for (let at = 0; at < DOTS; at += 1) {
      const dot = document.createElement("span");
      dot.className = "dot";
      // A sunflower's spiral, turned a little for each layer.
      const angle = at * 2.399963 + index;
      const reach = 30 * Math.sqrt(at + 1) * layer.depth;
      dot.style.left = `${Math.cos(angle) * reach}px`;
      dot.style.top = `${Math.sin(angle) * reach}px`;
      dot.style.width = `${layer.size * layer.depth}px`;
      dot.style.height = `${layer.size * layer.depth}px`;
      dot.style.background = layer.colour;
      element.append(dot);
    }
    view.append(element);
    return { depth: layer.depth, element };
  });
  return {
    show: (camera, size) => {
      for (const layer of layers) {
        const distance = layer.depth - camera.travel;
        // A layer the camera has reached is behind it.
        layer.element.hidden = distance <= 0.05;
        if (!layer.element.hidden) {
          const origin = layerToScreen(camera, size, { x: 0, y: 0 }, distance);
          layer.element.style.transform = `translate(${origin.x}px, ${origin.y}px) scale(${scaleAt(distance)})`;
        }
      }
    },
    remove: () => {
      for (const layer of layers) {
        layer.element.remove();
      }
    },
  };
}
