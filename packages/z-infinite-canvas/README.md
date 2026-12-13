# z-infinite-canvas

[prose: what the package is, in Izzy's words]

## Installation

```bash
bun add z-infinite-canvas
```

## Usage

```html
<div id="view">
  <div id="world">[prose: what the world holds]</div>
</div>
```

```ts
import { browserClock, Camera, listenTo, lookAfter, writeToElement } from "z-infinite-canvas";

const view = document.querySelector<HTMLElement>("#view");
const world = document.querySelector<HTMLElement>("#world");

const camera = new Camera(browserClock(), {
  limits: { min: 0.1, max: 8 },
  wheel: { mode: "zoom" },
});

const stops = [
  writeToElement(camera, world),
  listenTo(view, camera, { pinch: "pan-and-zoom" }),
  lookAfter(view, camera, {
    opening: (size) => camera.fitted(size, { left: 0, top: 0, right: 800, bottom: 600 }),
  }),
];
```

[prose: what each of the four calls does, and that each returns what stops it]

## Docs

The full reference is in the docs: [Cameras](./docs/cameras.md), [Listening](./docs/listening.md),
[Writing](./docs/targets.md), [Views](./docs/views.md), [Motion](./docs/motion.md) and
[Maths](./docs/maths.md).
