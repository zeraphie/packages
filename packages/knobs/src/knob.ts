/**
 * ─ What a panel is made of ─
 *
 * A panel is groups of knobs, and a knob is one of six kinds. Four kinds hold
 * nothing: an action runs, a readout reads, a log listens. Choice, number and
 * toggle set a value the example holds: the panel reads it to draw it, and
 * hands back each new one.
 */

/** A value a knob sets. */
export type KnobValue = string | number | boolean;

/** The values a panel's knobs hold, by each knob's key. */
export type HeldValues = Readonly<Record<string, KnobValue>>;

/** What a group, a knob and a button each may say: when it has anything to do. */
export interface Conditional {
  /**
   * Whether it has anything to do with the values the knobs hold now. The panel hides it while it
   * has not, and shows it again once it has; a hidden knob keeps its value. Left out, it is
   * always on show.
   *
   * @example
   * applies: (values) => values["coast.slowing"] === "spring"
   */
  applies?(values: HeldValues): boolean;
}

/** One button of an action knob: its words, what it does, and whether it is the row's main one. */
export interface KnobAction extends Conditional {
  readonly label: string;
  run(): void;
  /**
   * The one button of the row drawn filled.
   *
   * @default false
   */
  readonly isMain?: boolean;
}

/** A row of up to four buttons; hidden while none of its buttons has anything to do. */
export interface ActionKnob extends Conditional {
  readonly kind: "action";
  /** The row's name, for a screen reader. */
  readonly label: string;
  readonly actions: readonly KnobAction[];
}

/** What every knob that holds a value has: a key it is known by, its words, its first value, how it is read, and what it changes. */
interface ValueKnobBase<T extends KnobValue> extends Conditional {
  /** The name the value is known by, unique among the package's knobs. */
  readonly key: string;
  readonly label: string;
  /** The value it starts at, and goes back to on Reset. */
  readonly value: T;
  /** The value as it is now, read from wherever the example holds it. */
  read(): T;
  /** Called with each new value the panel is given, and with the first on Reset. */
  change(value: T): void;
  /**
   * A few words shown at the right of the knob's name, such as what its value comes to with
   * another's; read again after every knob and every heard event.
   *
   * @example
   * aside: () => `x${zoomPerTick().toFixed(2)}`
   */
  aside?(): string;
}

/** One option of a choice knob: its words, the value it stands for, and a picture to show in place of the words. */
export interface KnobOption<T extends string = string> {
  /** The option's words: shown on it, or with a picture, said to a screen reader and shown on hover. */
  readonly label: string;
  readonly value: T;
  /**
   * A picture for the option, as SVG markup, shown in place of its words in a segmented row. It
   * takes the option's colour where it draws with `currentColor`. A select shows the words.
   */
  readonly icon?: string;
}

/**
 * One of two to four options as a segmented row, or more as a select. Options that each carry a
 * picture stay a row of buttons however many they are, since a select would show only words.
 */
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
export interface ReadoutKnob extends Conditional {
  readonly kind: "readout";
  readonly label: string;
  read(): string;
}

/** The events the panel listens for on the example, newest first, with Clear. */
export interface LogKnob extends Conditional {
  readonly kind: "log";
  readonly label: string;
  /** What the events are heard on, such as the example's book. */
  readonly target: EventTarget;
  readonly events: readonly string[];
  /** The line an event is logged as; its type when left out. */
  say?(event: Event): string;
}

/** A knob that sets a value the example holds. */
export type ValueKnob = ChoiceKnob | NumberKnob | ToggleKnob;

/** Any of the six kinds of knob. */
export type Knob = ActionKnob | ValueKnob | ReadoutKnob | LogKnob;

/**
 * A titled group of knobs, which folds away and shows its values when shut; hidden while none of
 * its knobs has anything to do.
 */
export interface KnobGroup extends Conditional {
  readonly name: string;
  readonly knobs: readonly Knob[];
  /**
   * What the group says beside its name when shut, from the values its knobs hold by key; built
   * from its knobs when left out.
   */
  summary?(values: HeldValues): string;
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

/** Whether a knob sets a value the example holds. */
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
        throw new RangeError(`Two knobs are known by the key "${knob.key}"; give each its own.`);
      }
      keys.add(knob.key);
    }
  }
}
