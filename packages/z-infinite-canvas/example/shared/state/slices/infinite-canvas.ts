/**
 * ─ The canvas demo's settings ─
 *
 * What the examples' knobs set, held in a store: which camera shows, and
 * the package's options for everything a camera does. The demo reads them
 * at each use, so a knob takes hold at once, and every example of the
 * package reads the same slice.
 */

import type { ExampleDraft, ExampleSlice } from "z-packages-example-helper";
import type {
  ControlPresses,
  DragClick,
  DragEnds,
  FitLocation,
  GlideInterpolation,
  PanButtons,
  PinchMode,
  PointerHold,
  ResizeKeeps,
  WheelMode,
} from "../../../../src/index.js";

/** What the knobs hold, as the demo reads it. */
export interface Settings {
  readonly kind: "flat" | "depth";
  readonly drawsTo: "dom" | "svg";
  readonly wheel: {
    readonly mode: WheelMode;
    readonly doublingPx: number;
    readonly eventMostPx: number;
    readonly smoothMs: number;
  };
  readonly press: {
    readonly panButtons: PanButtons;
    readonly dragAfterPx: number;
    readonly controls: ControlPresses;
    readonly hold: PointerHold;
    readonly clickAfterDrag: DragClick;
  };
  readonly pinch: PinchMode;
  readonly dragEnds: DragEnds;
  readonly resizeKeeps: ResizeKeeps;
  readonly lostAfterMs: number;
  readonly keys: { readonly isOn: boolean; readonly panPx: number };
  readonly glide: {
    readonly ms: number;
    readonly ease: "in-out-cubic" | "out-cubic" | "out-expo";
    readonly interpolation: GlideInterpolation;
  };
  readonly coast: {
    readonly slowing: "off" | "spring" | "friction";
    readonly smoothMs: number;
    readonly friction: number;
  };
  readonly fit: {
    readonly padding: number;
    readonly isCapped: boolean;
    readonly most: number;
    readonly isFloored: boolean;
    readonly least: number;
    readonly whenTooBig: FitLocation;
  };
  readonly limits: { readonly min: number; readonly max: number };
  readonly travelRange: number;
  readonly zoomStep: number;
}

/** The settings the demo starts with: enough switched on to see every part of the package. */
export function startingSettings(): Settings {
  return {
    kind: "flat",
    drawsTo: "dom",
    wheel: { mode: "zoom", doublingPx: 100, eventMostPx: 20, smoothMs: 150 },
    press: {
      panButtons: "left",
      dragAfterPx: 4,
      controls: "take",
      hold: "on-drag",
      clickAfterDrag: "swallow",
    },
    pinch: "pan-and-zoom",
    dragEnds: "on-escape-or-blur",
    resizeKeeps: "top-left",
    lostAfterMs: 500,
    keys: { isOn: true, panPx: 80 },
    glide: { ms: 600, ease: "in-out-cubic", interpolation: "geometric" },
    coast: { slowing: "spring", smoothMs: 550, friction: 0.98 },
    fit: {
      padding: 32,
      isCapped: false,
      most: 1,
      isFloored: false,
      least: 0.5,
      whenTooBig: "centre",
    },
    limits: { min: 0.1, max: 8 },
    travelRange: 3,
    zoomStep: 1.25,
  };
}

/** A change to the settings, written as immer takes it: on a draft, in place. */
export type SettingsChange = (settings: ExampleDraft<Settings>) => void;

/** The canvas demo's slice of example state: its settings, and how they are changed. */
export interface InfiniteCanvasSlice {
  readonly infiniteCanvas: Settings;
  /** Changes the settings by what a change does to a draft of them. */
  setInfiniteCanvas(change: SettingsChange): void;
}

/** Makes the canvas demo's slice, at the settings the demo starts with. */
export const createInfiniteCanvasSlice: ExampleSlice<InfiniteCanvasSlice> = (set) => ({
  infiniteCanvas: startingSettings(),
  setInfiniteCanvas: (change) =>
    set((state) => {
      change(state.infiniteCanvas);
    }),
});
