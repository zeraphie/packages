/**
 * ─ The demo's canvas, drawn by pixi.js ─
 *
 * The same two worlds the other examples build from elements, drawn
 * into a pixi.js stage: the flat world's boxes in one container, and
 * the deep world's dots in a container a layer. Box B counts its taps
 * through pixi's own hit testing.
 */

import { Container, Graphics, Text } from "pixi.js";
import { BOXES, LAYERS, sunflower } from "../shared/scene.js";

// The examples' colours, as the page's stylesheet names them: pixi takes numbers, not CSS.
const BOX = 0x1f2a30;
const EDGE = 0x0088cc;
const MARK = 0x00cc88;
const TEXT = 0xe6ecef;

/** The two worlds on a pixi.js stage. */
export interface PixiScene {
  /** Holds the flat world's boxes, in the world's own pixels. */
  readonly world: Container;
  /** Holds each layer of the deep world, with how far ahead it starts. */
  readonly layers: readonly { readonly depth: number; readonly container: Container }[];
}

/** Draws the flat world's boxes into a container. Box B counts its taps. */
function drawnWorld(): Container {
  const world = new Container();
  for (const [name, box] of Object.entries(BOXES)) {
    const width = box.right - box.left;
    const height = box.bottom - box.top;
    const isMarked = name === "C" || name === "F";
    const shape = new Graphics()
      .rect(box.left, box.top, width, height)
      .fill(BOX)
      .stroke({ width: 2, color: isMarked ? MARK : EDGE, alignment: 1 });
    const label = new Text({
      text: name,
      style: { fill: TEXT, fontFamily: "system-ui, sans-serif", fontSize: 40, fontWeight: "700" },
    });
    label.anchor.set(0.5);
    label.position.set(box.left + width / 2, box.top + height / 2);
    if (name === "B") {
      let taps = 0;
      shape.eventMode = "static";
      shape.cursor = "pointer";
      shape.on("pointertap", () => {
        taps += 1;
        label.text = `B: ${taps}`;
      });
    }
    world.addChild(shape, label);
  }
  return world;
}

/** Builds both worlds onto a stage. */
export function pixiScene(stage: Container): PixiScene {
  const world = drawnWorld();
  const layers = LAYERS.map((layer, index) => {
    const container = new Container();
    const dots = new Graphics();
    for (const dot of sunflower(layer, index)) {
      dots.circle(dot.x, dot.y, dot.size / 2);
    }
    dots.fill(layer.colour);
    container.addChild(dots);
    return { depth: layer.depth, container };
  });
  stage.addChild(world, ...layers.map((layer) => layer.container));
  return { world, layers };
}
