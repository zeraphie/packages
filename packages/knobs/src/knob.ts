/**
 * ─ What a panel is made of ─
 *
 * A panel is groups of knobs, and a knob is one of six kinds. Four kinds hold
 * nothing: an action runs, a readout reads, a log listens. Choice, number and
 * toggle hold a value, which the panel keeps for the package between pages.
 */

/** A value a knob holds and the panel keeps. */
export type KnobValue = string | number | boolean;

/** One button of an action knob: its words, what it does, and whether it is the row's main one. */
export interface KnobAction {
  readonly label: string;
  run(): void;
  /**
   * The one button of the row drawn filled.
   *
   * @default false
   */
  readonly isMain?: boolean;
}

/** A row of up to four buttons. */
export interface ActionKnob {
  readonly kind: "action";
  /** The row's name, for a screen reader. */
  readonly label: string;
  readonly actions: readonly KnobAction[];
}

/** What every knob that holds a value has: a key it is kept by, its words, its first value, and what it changes. */
interface ValueKnobBase<T extends KnobValue> {
  /** The name the value is kept by, unique among the package's knobs. */
  readonly key: string;
  readonly label: string;
  /** The value it starts at, and goes back to on Reset. */
  readonly value: T;
  /** Called with each new value, and with a kept one when the panel starts. */
  change(value: T): void;
}

/** One option of a choice knob: its words, and the value it stands for. */
export interface KnobOption<T extends string = string> {
  readonly label: string;
  readonly value: T;
}

/** One of two to four options as a segmented row, or more as a select. */
export interface ChoiceKnob<T extends string = string> extends ValueKnobBase<T> {
  readonly kind: "choice";
  readonly options: readonly KnobOption<T>[];
}

/** A number on a slider, with a field beside it to type it in. */
export interface NumberKnob extends ValueKnobBase<number> {
  readonly kind: "number";
  readonly min: number;
  readonly max: number;
  /** The step the slider moves by; the number shows as many decimals as it has. */
  readonly step: number;
  /** The unit the field shows after the number, such as "ms". */
  readonly unit?: string;
}

/** A switch, on or off. */
export interface ToggleKnob extends ValueKnobBase<boolean> {
  readonly kind: "toggle";
}

/** A value the example reports, read again after every knob and every heard event. */
export interface ReadoutKnob {
  readonly kind: "readout";
  readonly label: string;
  read(): string;
}

/** The events the panel listens for on the example, newest first, with Clear. */
export interface LogKnob {
  readonly kind: "log";
  readonly label: string;
  /** What the events are heard on, such as the example's book. */
  readonly target: EventTarget;
  readonly events: readonly string[];
  /** The line an event is logged as; its type when left out. */
  say?(event: Event): string;
}

/** A knob that holds a value the panel keeps. */
export type ValueKnob = ChoiceKnob | NumberKnob | ToggleKnob;

/** Any of the six kinds of knob. */
export type Knob = ActionKnob | ValueKnob | ReadoutKnob | LogKnob;

/** A titled group of knobs, which folds away and shows its values when shut. */
export interface KnobGroup {
  readonly name: string;
  readonly knobs: readonly Knob[];
  /**
   * What the group says beside its name when shut, from the values its knobs hold by key; built
   * from its knobs when left out.
   */
  summary?(values: Readonly<Record<string, KnobValue>>): string;
}

/**
 * The slot a value knob's name is drawn in. A child of the panel's element given this slot shows
 * in place of the knob's label, as a link the page wraps round it; the label is the slot's own
 * content, shown when nothing is given.
 *
 * @example
 * link.slot = knobNameSlot("turnAnimation.duration");
 * panel.element.append(link);
 */
export function knobNameSlot(key: string): string {
  return `name:${key}`;
}

/** Whether a knob holds a value the panel keeps. */
export function holdsValue(knob: Knob): knob is ValueKnob {
  return knob.kind === "choice" || knob.kind === "number" || knob.kind === "toggle";
}

/**
 * Checks a panel's groups before it is drawn, so a mistake shows where the knobs are written.
 *
 * @throws {RangeError} When an action knob holds no buttons, more than four, or more than one main
 *   one; when a choice knob has fewer than two options; or when two knobs share a key.
 */
export function checkGroups(groups: readonly KnobGroup[]): void {
  const keys = new Set<string>();
  for (const knob of groups.flatMap((group) => group.knobs)) {
    if (knob.kind === "action") {
      if (knob.actions.length === 0 || knob.actions.length > 4) {
        throw new RangeError(
          `The action knob "${knob.label}" holds ${knob.actions.length} buttons; give it one to four.`
        );
      }
      if (knob.actions.filter((action) => action.isMain === true).length > 1) {
        throw new RangeError(
          `The action knob "${knob.label}" has more than one main button; mark one at most.`
        );
      }
    }
    if (knob.kind === "choice" && knob.options.length < 2) {
      throw new RangeError(
        `The choice knob "${knob.key}" has ${knob.options.length} options; give it two or more.`
      );
    }
    if (holdsValue(knob)) {
      if (keys.has(knob.key)) {
        throw new RangeError(`Two knobs are kept by the key "${knob.key}"; give each its own.`);
      }
      keys.add(knob.key);
    }
  }
}
