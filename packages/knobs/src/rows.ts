/**
 * ─ A row for each kind ─
 *
 * Each kind of knob draws as plain controls. A knob that holds a value hands
 * each new value to the panel and can be shown a value again, as Reset does;
 * readouts read again when asked; a log listens on the example until the
 * panel is taken down.
 */

import { make } from "./dom.js";
import {
  knobNameSlot,
  type ActionKnob,
  type ChoiceKnob,
  type KnobValue,
  type LogKnob,
  type NumberKnob,
  type ReadoutKnob,
  type ToggleKnob,
  type ValueKnob,
} from "./knob.js";
import { fillOf, numberText, readNumber } from "./number.js";
import { heardWith } from "./summary.js";

/** A knob's row as drawn, with how to show it a value again, and how to read again what it says beside its name. */
export interface ValueRow {
  readonly element: HTMLElement;
  show(value: KnobValue): void;
  read(): void;
}

/** What a row hands a new value to. */
export type SetValue = (value: KnobValue) => void;

// A choice with more options than this draws as a select.
const MOST_SEGMENTS = 4;

// A value knob's name: its label, in a slot the page may fill by the knob's key, and at its right
// what the knob says beside it, with how to read that again.
function named(knob: ValueKnob): { element: HTMLElement; read(): void } {
  const aside = make("span", "aside mono");
  const element = make("span", "knob-name", {}, [
    make("slot", "", { name: knobNameSlot(knob.key) }, [knob.label]),
    aside,
  ]);
  const read = (): void => {
    aside.textContent = knob.aside?.() ?? "";
    aside.hidden = aside.textContent === "";
  };
  return { element, read };
}

/** A row of buttons, the main one filled. */
export function drawAction(knob: ActionKnob): HTMLElement {
  const row = make("div", "actions", { role: "group", "aria-label": knob.label });
  row.style.setProperty("--columns", String(knob.actions.length));
  for (const action of knob.actions) {
    const button = make(
      "button",
      "action",
      { type: "button", "data-main": action.isMain === true },
      [action.label]
    );
    button.addEventListener("click", () => action.run());
    row.append(button);
  }
  return row;
}

/** A segmented row of options, or a select past four. */
export function drawChoice(knob: ChoiceKnob, set: SetValue): ValueRow {
  const name = named(knob);
  // A select shows only words, so options that are all pictures stay buttons.
  const isPictures = knob.options.every((option) => option.icon !== undefined);
  if (knob.options.length > MOST_SEGMENTS && !isPictures) {
    const select = make(
      "select",
      "",
      { "aria-label": knob.label },
      knob.options.map((option) => make("option", "", { value: option.value }, [option.label]))
    );
    select.addEventListener("change", () => set(select.value));
    return {
      element: make("div", "row", {}, [name.element, select]),
      show: (value) => (select.value = String(value)),
      read: name.read,
    };
  }
  const group = make("div", "choice", { role: "group", "aria-label": knob.label });
  group.style.setProperty("--columns", String(knob.options.length));
  const buttons = knob.options.map((option) => {
    const button = make("button", "option", { type: "button", "aria-pressed": "false" }, [
      option.label,
    ]);
    if (option.icon !== undefined) {
      // The picture stands in for the words, which a screen reader and a hover still give.
      button.innerHTML = option.icon;
      button.setAttribute("aria-label", option.label);
      button.title = option.label;
    }
    button.addEventListener("click", () => set(option.value));
    return button;
  });
  group.append(...buttons);
  return {
    element: make("div", "row", {}, [name.element, group]),
    show: (value) =>
      knob.options.forEach((option, at) =>
        buttons[at]?.setAttribute("aria-pressed", String(option.value === value))
      ),
    read: name.read,
  };
}

/** A slider and a field to type the number in, each showing what the other sets. */
export function drawNumber(knob: NumberKnob, set: SetValue): ValueRow {
  const range = make("input", "", {
    type: "range",
    "aria-label": knob.label,
    min: String(knob.min),
    max: String(knob.max),
    step: String(knob.step),
  });
  const field = make("input", "mono", {
    "aria-label": knob.unit === undefined ? knob.label : `${knob.label} in ${knob.unit}`,
    inputmode: knob.step < 1 ? "decimal" : "numeric",
  });
  const box = make("label", "field mono", {}, [field]);
  if (knob.unit !== undefined) {
    box.append(make("span", "unit", {}, [knob.unit]));
  }
  let shown = knob.value;
  const show = (value: KnobValue): void => {
    shown = Number(value);
    range.value = String(shown);
    field.value = numberText(shown, knob.step);
    range.style.setProperty("--fill", `${fillOf(shown, knob).toFixed(1)}%`);
  };
  range.addEventListener("input", () => set(Number(range.value)));
  field.addEventListener("change", () => {
    const value = readNumber(field.value, knob);
    if (value === null) {
      show(shown);
      return;
    }
    set(value);
  });
  const name = named(knob);
  return {
    element: make("div", "row", {}, [name.element, make("div", "control", {}, [range, box])]),
    show,
    read: name.read,
  };
}

/** A switch, its name filling the row. */
export function drawToggle(knob: ToggleKnob, set: SetValue): ValueRow {
  const button = make("button", "switch", {
    type: "button",
    role: "switch",
    "aria-checked": "false",
    "aria-label": knob.label,
  });
  button.addEventListener("click", () => set(button.getAttribute("aria-checked") !== "true"));
  const name = named(knob);
  return {
    element: make("div", "row toggle", {}, [name.element, button]),
    show: (value) => button.setAttribute("aria-checked", String(value === true)),
    read: name.read,
  };
}

/** Readouts side by side in one list, each one's own two elements, and how to read them again. */
export function drawReadouts(knobs: readonly ReadoutKnob[]): {
  element: HTMLElement;
  parts: HTMLElement[][];
  read(): void;
} {
  const values = knobs.map(() => make("dd", "mono"));
  const parts = knobs.map((knob, at) => [
    make("dt", "", {}, [knob.label]),
    values[at] as HTMLElement,
  ]);
  const element = make("dl", "readouts", {}, parts.flat());
  const read = (): void =>
    knobs.forEach((knob, at) => {
      const value = values[at];
      if (value !== undefined) {
        value.textContent = knob.read();
      }
    });
  return { element, parts, read };
}

/** A drawn log: its element, how many lines it holds, and how to stop it listening. */
export interface LogRow {
  readonly element: HTMLElement;
  count(): number;
  stop(): void;
}

/**
 * A log of the events heard on the example, newest first, with Clear.
 *
 * @param heard Called after each event is logged, so readouts and the group's summary follow.
 */
export function drawLog(knob: LogKnob, heard: () => void): LogRow {
  let lines: string[] = [];
  const list = make("ol", "mono", { "aria-live": "polite", "aria-label": knob.label });
  const clear = make("button", "clear", { type: "button" }, ["Clear"]);
  const draw = (): void => {
    list.replaceChildren(
      ...(lines.length === 0
        ? [make("li", "quiet", {}, ["[prose: the log, empty]"])]
        : lines.map((line) => make("li", "", {}, [line])))
    );
  };
  const listen = (event: Event): void => {
    lines = heardWith(lines, knob.say?.(event) ?? event.type);
    draw();
    heard();
  };
  for (const type of knob.events) {
    knob.target.addEventListener(type, listen);
  }
  clear.addEventListener("click", () => {
    lines = [];
    draw();
    heard();
  });
  draw();
  return {
    element: make("div", "log", {}, [list, clear]),
    count: () => lines.length,
    stop: () => knob.events.forEach((type) => knob.target.removeEventListener(type, listen)),
  };
}
