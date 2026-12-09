/**
 * ─ Knobs ─
 *
 * The knob panel every example in the repo shows: an example lists its knobs
 * once, in folders, and the panel draws them, keeps their values for the
 * package, and goes where the example puts it or into the page's knob home.
 */

export { KNOB_HOME, KnobPanel, type KnobPanelConfig } from "./panel.js";
export type {
  ActionKnob,
  ChoiceKnob,
  Knob,
  KnobAction,
  KnobFolder,
  KnobOption,
  KnobValue,
  LogKnob,
  NumberKnob,
  ReadoutKnob,
  ToggleKnob,
  ValueKnob,
} from "./knob.js";
export type { KnobStorage } from "./store.js";
