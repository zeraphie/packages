/**
 * ─ The demo's knobs ─
 *
 * The camera's knobs, written once for every example: the buttons that
 * send it somewhere, and a group for each thing it does, holding the
 * package's options for that. A knob that holds a value is keyed by the option it sets.
 * The values live in the demo's slice of the store, which the demo reads at
 * each use, so a knob takes hold at once.
 */

import type { ActionKnob, ChoiceKnob, HeldValues, KnobGroup, NumberKnob } from "z-internal-knobs";
import type { ExampleStore } from "z-packages-example-helper";
import {
  wheelZoomFactor,
  type FitLocation,
  type GlideInterpolation,
  type ControlPresses,
  type DragClick,
  type DragEnds,
  type PanButtons,
  type PinchMode,
  type PointerHold,
  type ResizeKeeps,
  type WheelMode,
} from "../../src/index.js";
import { fitLocationIcon } from "./fit-location-icon.js";
import { mouseIcon } from "./mouse-icon.js";
import {
  startingSettings,
  type InfiniteCanvasSlice,
  type Settings,
} from "./state/slices/infinite-canvas.js";

/** What the knobs' buttons do, and what their readout says. */
export interface DemoActions {
  kindChanged(): void;
  drawsToChanged(): void;
  fitAll(): void;
  fitOne(): void;
  intoView(): void;
  centre(): void;
  zoomIn(): void;
  zoomOut(): void;
  home(): void;
  /** Whether the boxes are in view. */
  content(): string;
  /** What the last tap on the canvas was. */
  tap(): string;
  /** Puts every knob back to its first value. */
  reset(): void;
  read(): string;
}

// How far one tick of a mouse's wheel scrolls, in pixels, as browsers report it.
const MOUSE_TICK_PX = 100;

// Where a fit may show a box too big for the view, with each one's words.
const FIT_LOCATIONS: readonly (readonly [FitLocation, string])[] = [
  ["top-left", "Top left"],
  ["top-right", "Top right"],
  ["centre", "Middle"],
  ["bottom-left", "Bottom left"],
  ["bottom-right", "Bottom right"],
];

// When a knob has anything to do: each reads the values the panel holds, by the knobs' keys.
const isFlat = (values: HeldValues): boolean => values["kind"] === "flat";
const isDepth = (values: HeldValues): boolean => values["kind"] === "depth";
const isScrollOn = (values: HeldValues): boolean => values["wheel.mode"] !== "none";

/**
 * The buttons that send the camera somewhere, for the panel to show under its title: the flat
 * camera's four, or the depth camera's one.
 */
export function demoButtons(actions: DemoActions): ActionKnob[] {
  return [
    {
      kind: "action",
      label: "Go to",
      applies: isFlat,
      actions: [
        { label: "Fit all", run: actions.fitAll, isMain: true },
        { label: "Fit C", run: actions.fitOne },
        { label: "Show F", run: actions.intoView },
        { label: "Centre A", run: actions.centre },
      ],
    },
    {
      kind: "action",
      label: "Zoom",
      actions: [
        { label: "Zoom out", run: actions.zoomOut },
        { label: "Zoom in", run: actions.zoomIn },
      ],
    },
    {
      kind: "action",
      label: "Go to",
      applies: isDepth,
      actions: [{ label: "Reset to start", run: actions.home }],
    },
    { kind: "action", label: "Knobs", actions: [{ label: "Reset defaults", run: actions.reset }] },
  ];
}

/**
 * The camera's knobs over the store that holds the demo's settings, in the panel's groups: one for
 * each thing the camera does. A knob starts at the demo's first settings, and sets its value in
 * the store.
 *
 * @param hasElements - Whether the worlds are elements of the page: then "Draws to" has two ways to choose from, and a press can land on a button.
 */
export function knobGroups(
  store: ExampleStore<InfiniteCanvasSlice>,
  actions: DemoActions,
  hasElements = true
): KnobGroup[] {
  const first = startingSettings();
  const set = store.getState().setInfiniteCanvas;
  const kind: ChoiceKnob<Settings["kind"]> = {
    kind: "choice",
    key: "kind",
    label: "Kind",
    value: first.kind,
    options: [
      { label: "Infinite Canvas", value: "flat" },
      { label: "Infinite Dive", value: "depth" },
    ],
    read: () => store.getState().infiniteCanvas.kind,
    change: (value) => {
      set((settings) => {
        settings.kind = value;
      });
      actions.kindChanged();
    },
  };
  const mode: ChoiceKnob<WheelMode> = {
    kind: "choice",
    key: "wheel.mode",
    label: "On scroll",
    value: first.wheel.mode,
    options: [
      { label: "Nothing", value: "none" },
      { label: "Zoom", value: "zoom" },
      { label: "Zoom with Ctrl", value: "zoom-with-ctrl" },
      { label: "Ctrl zooms, plain pans", value: "zoom-with-ctrl-else-pan" },
    ],
    read: () => store.getState().infiniteCanvas.wheel.mode,
    change: (value) => {
      set((settings) => {
        settings.wheel.mode = value;
      });
    },
  };
  const slowing: ChoiceKnob<Settings["coast"]["slowing"]> = {
    kind: "choice",
    key: "coast.slowing",
    label: "On drag end",
    value: first.coast.slowing,
    options: [
      { label: "Stop", value: "off" },
      { label: "Spring", value: "spring" },
      { label: "Friction", value: "friction" },
    ],
    read: () => store.getState().infiniteCanvas.coast.slowing,
    change: (value) => {
      set((settings) => {
        settings.coast.slowing = value;
      });
    },
  };
  const glideMs: NumberKnob = {
    kind: "number",
    key: "glide.ms",
    label: "Duration",
    value: first.glide.ms,
    min: 0,
    max: 2000,
    step: 50,
    unit: "ms",
    read: () => store.getState().infiniteCanvas.glide.ms,
    change: (value) => {
      set((settings) => {
        settings.glide.ms = value;
      });
    },
  };
  return [
    {
      name: "Camera",
      knobs: [
        kind,
        {
          kind: "choice",
          key: "drawsTo",
          label: "Draws to",
          value: first.drawsTo,
          options: [
            { label: "DOM", value: "dom" },
            { label: "SVG", value: "svg" },
          ],
          applies: (values) => hasElements && isFlat(values),
          read: () => store.getState().infiniteCanvas.drawsTo,
          change: (value) => {
            set((settings) => {
              settings.drawsTo = value as Settings["drawsTo"];
            });
            actions.drawsToChanged();
          },
        },
        { kind: "readout", label: "Now", read: actions.read },
        { kind: "readout", label: "Last tap", read: actions.tap },
      ],
      summary: (values) => String(values[kind.key]),
    },
    {
      name: "Zoom",
      knobs: [
        mode,
        {
          kind: "number",
          key: "wheel.doublingPx",
          label: "Rate of zoom",
          value: first.wheel.doublingPx,
          min: 20,
          max: 800,
          step: 10,
          unit: "px",
          applies: isScrollOn,
          read: () => store.getState().infiniteCanvas.wheel.doublingPx,
          change: (value) => {
            set((settings) => {
              settings.wheel.doublingPx = value;
            });
          },
        },
        {
          kind: "choice",
          key: "wheel.eventMostPx",
          label: "Rate of zoom per scroll",
          value: String(first.wheel.eventMostPx),
          options: [
            { label: "No limit", value: "Infinity" },
            { label: "20px", value: "20" },
            { label: "50px", value: "50" },
          ],
          applies: isScrollOn,
          // What one tick of a mouse's wheel comes to: a scroll of 100 pixels, of which no more
          // than this is counted, at the rate above.
          aside: () =>
            `x${wheelZoomFactor(-MOUSE_TICK_PX, store.getState().infiniteCanvas.wheel).toFixed(2)}`,
          read: () => String(store.getState().infiniteCanvas.wheel.eventMostPx),
          change: (value) => {
            set((settings) => {
              settings.wheel.eventMostPx = Number(value);
            });
          },
        },
        {
          kind: "number",
          key: "wheel.smoothMs",
          label: "Duration",
          value: first.wheel.smoothMs,
          min: 0,
          max: 600,
          step: 10,
          unit: "ms",
          applies: isScrollOn,
          read: () => store.getState().infiniteCanvas.wheel.smoothMs,
          change: (value) => {
            set((settings) => {
              settings.wheel.smoothMs = value;
            });
          },
        },
        {
          kind: "number",
          key: "zoomStep",
          label: "Zoom per button press",
          value: first.zoomStep,
          min: 1.05,
          max: 2,
          step: 0.05,
          unit: "x",
          read: () => store.getState().infiniteCanvas.zoomStep,
          change: (value) => {
            set((settings) => {
              settings.zoomStep = value;
            });
          },
        },
        {
          kind: "number",
          key: "limits.min",
          label: "Min zoom",
          value: first.limits.min,
          min: 0.05,
          max: 1,
          step: 0.05,
          unit: "x",
          applies: isFlat,
          read: () => store.getState().infiniteCanvas.limits.min,
          change: (value) => {
            set((settings) => {
              settings.limits.min = value;
            });
          },
        },
        {
          kind: "number",
          key: "limits.max",
          label: "Max zoom",
          value: first.limits.max,
          min: 1,
          max: 32,
          step: 1,
          unit: "x",
          applies: isFlat,
          read: () => store.getState().infiniteCanvas.limits.max,
          change: (value) => {
            set((settings) => {
              settings.limits.max = value;
            });
          },
        },
        {
          kind: "number",
          key: "travelRange",
          label: "Max travel in or out",
          value: first.travelRange,
          min: 0.5,
          max: 12,
          step: 0.5,
          applies: isDepth,
          read: () => store.getState().infiniteCanvas.travelRange,
          change: (value) => {
            set((settings) => {
              settings.travelRange = value;
            });
          },
        },
      ],
      summary: (values) => String(values[mode.key]),
    },
    {
      name: "View",
      applies: isFlat,
      knobs: [
        {
          kind: "choice",
          key: "resizeKeeps",
          label: "On resize",
          value: first.resizeKeeps,
          options: [
            { label: "Top left", value: "top-left" },
            { label: "Centre", value: "centre" },
          ],
          read: () => store.getState().infiniteCanvas.resizeKeeps,
          change: (value) => {
            set((settings) => {
              settings.resizeKeeps = value as ResizeKeeps;
            });
          },
        },
        {
          kind: "number",
          key: "lostAfterMs",
          label: "Back button delay",
          value: first.lostAfterMs,
          min: 0,
          max: 3000,
          step: 100,
          unit: "ms",
          read: () => store.getState().infiniteCanvas.lostAfterMs,
          change: (value) => {
            set((settings) => {
              settings.lostAfterMs = value;
            });
          },
        },
        { kind: "readout", label: "Content visible", read: actions.content },
      ],
    },
    {
      name: "Pan",
      knobs: [
        {
          kind: "choice",
          key: "press.panButtons",
          label: "Buttons that pan",
          value: first.press.panButtons,
          options: [
            { label: "Left", value: "left", icon: mouseIcon({ left: true }) },
            {
              label: "Left and middle",
              value: "left-and-middle",
              icon: mouseIcon({ left: true, middle: true }),
            },
            {
              label: "Any",
              value: "any",
              icon: mouseIcon({ left: true, middle: true, right: true }),
            },
          ],
          read: () => store.getState().infiniteCanvas.press.panButtons,
          change: (value) => {
            set((settings) => {
              settings.press.panButtons = value as PanButtons;
            });
          },
        },
        {
          kind: "number",
          key: "press.dragAfterPx",
          label: "Drag after pointer moves",
          value: first.press.dragAfterPx,
          min: 0,
          max: 12,
          step: 1,
          unit: "px",
          read: () => store.getState().infiniteCanvas.press.dragAfterPx,
          change: (value) => {
            set((settings) => {
              settings.press.dragAfterPx = value;
            });
          },
        },
        {
          kind: "choice",
          key: "press.hold",
          label: "Pointer capture",
          value: first.press.hold,
          options: [
            { label: "On drag start", value: "on-drag" },
            { label: "On press", value: "on-press" },
          ],
          read: () => store.getState().infiniteCanvas.press.hold,
          change: (value) => {
            set((settings) => {
              settings.press.hold = value as PointerHold;
            });
          },
        },
        {
          kind: "choice",
          key: "press.controls",
          label: "Bubble presses",
          value: first.press.controls,
          options: [
            { label: "On", value: "take" },
            { label: "Off", value: "leave" },
          ],
          applies: () => hasElements,
          read: () => store.getState().infiniteCanvas.press.controls,
          change: (value) => {
            set((settings) => {
              settings.press.controls = value as ControlPresses;
            });
          },
        },
        {
          kind: "choice",
          key: "press.clickAfterDrag",
          label: "Click after drag",
          value: first.press.clickAfterDrag,
          options: [
            { label: "Swallow", value: "swallow" },
            { label: "Keep", value: "keep" },
          ],
          read: () => store.getState().infiniteCanvas.press.clickAfterDrag,
          change: (value) => {
            set((settings) => {
              settings.press.clickAfterDrag = value as DragClick;
            });
          },
        },
        {
          kind: "choice",
          key: "dragEnds",
          label: "Drag ends",
          value: first.dragEnds,
          options: [
            { label: "On release, Escape or blur", value: "on-escape-or-blur" },
            { label: "On release", value: "on-release" },
          ],
          read: () => store.getState().infiniteCanvas.dragEnds,
          change: (value) => {
            set((settings) => {
              settings.dragEnds = value as DragEnds;
            });
          },
        },
        {
          kind: "choice",
          key: "pinch",
          label: "On pinch",
          value: first.pinch,
          options: [
            { label: "Pan and zoom", value: "pan-and-zoom" },
            { label: "Zoom", value: "zoom" },
            { label: "Nothing", value: "none" },
          ],
          read: () => store.getState().infiniteCanvas.pinch,
          change: (value) => {
            set((settings) => {
              settings.pinch = value as PinchMode;
            });
          },
        },
        {
          kind: "toggle",
          key: "keys",
          label: "Keys",
          value: first.keys.isOn,
          read: () => store.getState().infiniteCanvas.keys.isOn,
          change: (value) => {
            set((settings) => {
              settings.keys.isOn = value;
            });
          },
        },
        {
          kind: "number",
          key: "keys.panPx",
          label: "Pan per button press",
          value: first.keys.panPx,
          min: 10,
          max: 320,
          step: 10,
          unit: "px",
          applies: (values) => values["keys"] === true,
          read: () => store.getState().infiniteCanvas.keys.panPx,
          change: (value) => {
            set((settings) => {
              settings.keys.panPx = value;
            });
          },
        },
      ],
    },
    {
      name: "Friction",
      knobs: [
        slowing,
        {
          kind: "number",
          key: "coast.smoothMs",
          label: "Duration",
          value: first.coast.smoothMs,
          min: 100,
          max: 1500,
          step: 50,
          unit: "ms",
          applies: (values) => values[slowing.key] === "spring",
          read: () => store.getState().infiniteCanvas.coast.smoothMs,
          change: (value) => {
            set((settings) => {
              settings.coast.smoothMs = value;
            });
          },
        },
        {
          kind: "number",
          key: "coast.friction",
          label: "Speed kept each moment",
          value: first.coast.friction,
          min: 0.8,
          max: 0.995,
          step: 0.005,
          applies: (values) => values[slowing.key] === "friction",
          read: () => store.getState().infiniteCanvas.coast.friction,
          change: (value) => {
            set((settings) => {
              settings.coast.friction = value;
            });
          },
        },
      ],
      summary: (values) => String(values[slowing.key]),
    },
    {
      name: "Go to",
      applies: isFlat,
      knobs: [
        glideMs,
        {
          kind: "choice",
          key: "glide.ease",
          label: "Ease",
          value: first.glide.ease,
          options: [
            { label: "In Out Cubic", value: "in-out-cubic" },
            { label: "Out Cubic", value: "out-cubic" },
            { label: "Out Exponential", value: "out-expo" },
          ],
          applies: (values) => Number(values[glideMs.key]) > 0,
          read: () => store.getState().infiniteCanvas.glide.ease,
          change: (value) => {
            set((settings) => {
              settings.glide.ease = value as Settings["glide"]["ease"];
            });
          },
        },
        {
          kind: "choice",
          key: "glide.interpolation",
          label: "Interpolation",
          value: first.glide.interpolation,
          options: [
            { label: "Geometric", value: "geometric" },
            { label: "Linear", value: "linear" },
          ],
          applies: (values) => Number(values[glideMs.key]) > 0,
          read: () => store.getState().infiniteCanvas.glide.interpolation,
          change: (value) => {
            set((settings) => {
              settings.glide.interpolation = value as GlideInterpolation;
            });
          },
        },
      ],
      summary: (values) => `${String(values[glideMs.key])} ${glideMs.unit ?? ""}`.trim(),
    },
    {
      name: "Fit",
      applies: isFlat,
      knobs: [
        {
          kind: "number",
          key: "fit.padding",
          label: "Padding",
          value: first.fit.padding,
          min: 0,
          max: 120,
          step: 4,
          unit: "px",
          read: () => store.getState().infiniteCanvas.fit.padding,
          change: (value) => {
            set((settings) => {
              settings.fit.padding = value;
            });
          },
        },
        {
          kind: "toggle",
          key: "fit.isCapped",
          label: "Stop zooming in at max",
          value: first.fit.isCapped,
          read: () => store.getState().infiniteCanvas.fit.isCapped,
          change: (value) => {
            set((settings) => {
              settings.fit.isCapped = value;
            });
          },
        },
        {
          kind: "number",
          key: "fit.most",
          label: "Max zoom to fit",
          value: first.fit.most,
          min: 0.25,
          max: 8,
          step: 0.25,
          unit: "x",
          applies: (values) => values["fit.isCapped"] === true,
          read: () => store.getState().infiniteCanvas.fit.most,
          change: (value) => {
            set((settings) => {
              settings.fit.most = value;
            });
          },
        },
        {
          kind: "toggle",
          key: "fit.isFloored",
          label: "Stop zooming out at min",
          value: first.fit.isFloored,
          read: () => store.getState().infiniteCanvas.fit.isFloored,
          change: (value) => {
            set((settings) => {
              settings.fit.isFloored = value;
            });
          },
        },
        {
          kind: "number",
          key: "fit.least",
          label: "Min zoom to fit",
          value: first.fit.least,
          min: 0.1,
          max: 2,
          step: 0.1,
          unit: "x",
          applies: (values) => values["fit.isFloored"] === true,
          read: () => store.getState().infiniteCanvas.fit.least,
          change: (value) => {
            set((settings) => {
              settings.fit.least = value;
            });
          },
        },
        {
          kind: "choice",
          key: "fit.whenTooBig",
          label: "Fit location",
          value: first.fit.whenTooBig,
          options: FIT_LOCATIONS.map(([value, label]) => ({
            label,
            value,
            icon: fitLocationIcon(value),
          })),
          // A box is only ever too big to fit when the fit may not zoom out as far as it needs.
          applies: (values) => values["fit.isFloored"] === true,
          read: () => store.getState().infiniteCanvas.fit.whenTooBig,
          change: (value) => {
            set((settings) => {
              settings.fit.whenTooBig = value as FitLocation;
            });
          },
        },
      ],
    },
  ];
}

/**
 * Whether the address asks for the canvas alone ("?bare"), marking the page's body so its own
 * heading and words step aside.
 */
export function markBare(): boolean {
  const isBare = new URLSearchParams(location.search).has("bare");
  document.body.toggleAttribute("data-bare", isBare);
  return isBare;
}
