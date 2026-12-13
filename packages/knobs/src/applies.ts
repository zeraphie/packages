/**
 * ─ What a panel shows now ─
 *
 * A group, a knob and a button may each say when it has anything to do,
 * from the values the knobs hold. The panel shows only what has: a
 * button of a row, a knob, a whole group. A row of buttons with none to
 * show goes with them, and so does a group left with no knob. What is
 * hidden keeps its value, so it is as it was when it comes back.
 */

import { holdsValue, type Conditional, type HeldValues, type KnobGroup } from "./knob.js";

/** A knob as the panel shows it now: whether it is on show, and for a row of buttons, which of them are. */
export interface ShownKnob {
  readonly isShown: boolean;
  /** Whether each button of an action knob is on show, in order; none for any other knob. */
  readonly actions: readonly boolean[];
}

/** A group as the panel shows it now: whether it is on show, and each of its knobs. */
export interface ShownGroup {
  readonly isShown: boolean;
  readonly knobs: readonly ShownKnob[];
}

/** Whether something has anything to do with the values held now; it has when it does not say. */
export function appliesNow(item: Conditional, values: HeldValues): boolean {
  return item.applies?.(values) ?? true;
}

/**
 * The values every knob of some groups holds: what is given for it, or its first value where
 * nothing is.
 */
export function heldBy(groups: readonly KnobGroup[], given: HeldValues): HeldValues {
  const knobs = groups.flatMap((group) => group.knobs.filter(holdsValue));
  return {
    ...given,
    ...Object.fromEntries(knobs.map((knob) => [knob.key, given[knob.key] ?? knob.value])),
  };
}

/**
 * What a panel shows of its groups for the values held now: each group, knob and button that has
 * something to do. A row of buttons shows while any of its buttons does, and a group while any
 * of its knobs does.
 *
 * @param values The values the knobs hold, by key; a knob with none there counts at its first.
 */
export function shownGroups(groups: readonly KnobGroup[], values: HeldValues): ShownGroup[] {
  const held = heldBy(groups, values);
  return groups.map((group) => {
    const knobs = group.knobs.map((knob): ShownKnob => {
      const actions =
        knob.kind === "action" ? knob.actions.map((action) => appliesNow(action, held)) : [];
      const hasButton = knob.kind !== "action" || actions.includes(true);
      return { isShown: appliesNow(knob, held) && hasButton, actions };
    });
    return { isShown: appliesNow(group, held) && knobs.some((knob) => knob.isShown), knobs };
  });
}
