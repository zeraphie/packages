/**
 * ─ Knobs ─
 *
 * The knob panel every example in the repo shows: an example lists its knobs
 * once, in groups, and the panel draws them, keeps their values for the
 * package, and goes where the example puts it or into the page's knob home.
 */

export { KnobPanel, type KnobPanelConfig } from "./panel.js";
export type {
  ActionKnob,
  ChoiceKnob,
  Conditional,
  HeldValues,
  Knob,
  KnobAction,
  KnobGroup,
  KnobOption,
  KnobValue,
  LogKnob,
  NumberKnob,
  ReadoutKnob,
  ToggleKnob,
  ValueKnob,
} from "./knob.js";
export { knobNameSlot } from "./knob.js";
export type { KnobStorage } from "./store.js";
