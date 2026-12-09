/**
 * ─ The knob panel ─
 *
 * An example lists its knobs once, in groups, and the panel draws them in a
 * shadow root of its own, so no page's styles reach it and it reaches none.
 * It goes where the example puts it, unless the page holds a knob home, as the
 * explorer does beside its preview. Values are kept per package and carry
 * from one of its example pages to the next; Reset puts every knob back.
 */

import { chevron, make } from "./dom.js";
import {
  checkGroups,
  holdsValue,
  type KnobGroup,
  type KnobValue,
  type ReadoutKnob,
  type ValueKnob,
} from "./knob.js";
import { drawAction, drawChoice, drawLog, drawNumber, drawReadouts, drawToggle } from "./rows.js";
import type { LogRow, ValueRow } from "./rows.js";
import { readValues, startingValue, valuesToKeep, writeValues, type KnobStorage } from "./store.js";
import { PANEL_CSS } from "./styles.js";
import { summaryOf } from "./summary.js";

/** What a knob panel is made with. */
export interface KnobPanelConfig {
  /** The package the knobs are for: the panel's title, and the name its values are kept under. */
  readonly name: string;
  readonly groups: readonly KnobGroup[];
  /** Where the values are kept: the browser's localStorage when left out. */
  readonly storage?: KnobStorage;
}

/**
 * The attribute of the element a page offers as the knob panel's home. A page that holds one, as
 * the explorer does, gets the panel there wherever the example asks to show it.
 */
export const KNOB_HOME = "data-knob-home";

/** A storage that keeps nothing, for a browser that will not keep anything for the page. */
const NOWHERE: KnobStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

/** The browser's localStorage, or nothing when the browser refuses it, as a sandboxed frame does. */
function browserStorage(): KnobStorage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** A group as drawn: its element, its summary, and its rows that hold values. */
interface DrawnGroup {
  readonly group: KnobGroup;
  readonly element: HTMLElement;
  readonly summary: HTMLElement;
  readonly logs: LogRow[];
}

/** A panel of knobs for one package, drawn from its groups. */
export class KnobPanel {
  /** The panel's own element, which holds the shadow root it draws in. */
  readonly element: HTMLElement;

  private readonly name: string;
  private readonly storage: KnobStorage;
  private readonly isKept: boolean;
  private readonly knobs: ValueKnob[];
  private readonly values = new Map<string, KnobValue>();
  private readonly rows = new Map<string, ValueRow>();
  private readonly readers: (() => void)[] = [];
  private readonly groups: DrawnGroup[] = [];
  private readonly panel: HTMLElement;

  /**
   * Draws a panel, and hands each knob a value kept for it from an earlier page.
   *
   * @throws {RangeError} When the groups are written wrong, as {@link checkGroups} says.
   */
  constructor(config: KnobPanelConfig) {
    checkGroups(config.groups);
    this.name = config.name;
    const storage = config.storage ?? browserStorage();
    this.storage = storage ?? NOWHERE;
    this.isKept = storage !== undefined;
    this.knobs = config.groups.flatMap((group) => group.knobs.filter(holdsValue));

    const kept = readValues(this.storage, this.name);
    for (const knob of this.knobs) {
      this.values.set(knob.key, startingValue(knob, kept[knob.key]));
    }

    this.panel = make("section", "panel", { "aria-label": "Knobs", "data-open": true }, [
      this.drawTitle(),
      ...config.groups.map((group) => this.drawGroup(group)),
      make("p", "foot mono", {}, [
        this.isKept
          ? `Kept for every ${this.name} example. Reset clears it.`
          : "Not kept: this browser keeps nothing for the page.",
      ]),
    ]);
    this.element = make("div", "", { "data-knobs": this.name });
    const root = this.element.attachShadow({ mode: "open" });
    root.append(make("style", "", {}, [PANEL_CSS]), this.panel);

    for (const knob of this.knobs) {
      const value = this.values.get(knob.key) as KnobValue;
      this.rows.get(knob.key)?.show(value);
      if (value !== knob.value) {
        (knob.change as (value: KnobValue) => void)(value);
      }
    }
    this.read();
  }

  /**
   * Puts the panel on the page: in the page's knob home if it has one, or else at the end of the
   * place the example gives.
   */
  show(place: Element): void {
    (document.querySelector(`[${KNOB_HOME}]`) ?? place).append(this.element);
  }

  /** Reads every readout again, and every shut group's values; for a change the panel did not see. */
  read(): void {
    for (const read of this.readers) {
      read();
    }
    for (const drawn of this.groups) {
      const heard = drawn.logs.reduce((sum, log) => sum + log.count(), 0);
      const isOpen = drawn.element.hasAttribute("data-open");
      drawn.summary.textContent = summaryOf(
        drawn.group,
        isOpen,
        Object.fromEntries(this.values),
        heard
      );
    }
  }

  /** Puts every knob back to its first value, and clears what is kept for the package. */
  reset(): void {
    for (const knob of this.knobs) {
      this.set(knob, knob.value);
    }
  }

  /** Takes the panel off the page, and stops its logs listening. */
  remove(): void {
    for (const log of this.groups.flatMap((drawn) => drawn.logs)) {
      log.stop();
    }
    this.element.remove();
  }

  private set(knob: ValueKnob, value: KnobValue): void {
    if (this.values.get(knob.key) === value) {
      return;
    }
    this.values.set(knob.key, value);
    this.rows.get(knob.key)?.show(value);
    writeValues(this.storage, this.name, valuesToKeep(this.knobs, Object.fromEntries(this.values)));
    (knob.change as (value: KnobValue) => void)(value);
    this.read();
  }

  private drawTitle(): HTMLElement {
    const reset = make("button", "reset", { type: "button" }, ["Reset"]);
    reset.addEventListener("click", () => this.reset());
    const fold = make("button", "fold", {
      type: "button",
      "aria-expanded": "true",
      "aria-label": "Fold the knobs",
    });
    fold.append(chevron(14, 1.5, "6 15 12 9 18 15"));
    fold.addEventListener("click", () => {
      const isOpen = this.panel.toggleAttribute("data-open");
      fold.setAttribute("aria-expanded", String(isOpen));
      for (const drawn of this.groups) {
        drawn.element.hidden = !isOpen;
      }
      this.panel.querySelector(".foot")?.toggleAttribute("hidden", !isOpen);
    });
    return make("div", "title", {}, [
      make("span", "label", {}, ["Knobs"]),
      make("span", "name mono", {}, [this.name]),
      reset,
      fold,
    ]);
  }

  private drawGroup(group: KnobGroup): HTMLElement {
    const summary = make("span", "summary mono");
    const head = make("button", "group-head label", { type: "button", "aria-expanded": "true" });
    head.append(chevron(10, 2, "9 18 15 12 9 6"), group.name, summary);
    const body = make("div", "group-body");
    const element = make("div", "group", { "data-open": true }, [head, body]);
    const drawn: DrawnGroup = { group, element, summary, logs: [] };

    for (const [at, knob] of group.knobs.entries()) {
      switch (knob.kind) {
        case "action":
          body.append(drawAction(knob));
          break;
        case "readout": {
          // A run of readouts draws as one list, from its first.
          if (group.knobs[at - 1]?.kind === "readout") {
            break;
          }
          const run: ReadoutKnob[] = [];
          for (const next of group.knobs.slice(at)) {
            if (next.kind !== "readout") {
              break;
            }
            run.push(next);
          }
          const readouts = drawReadouts(run);
          body.append(readouts.element);
          this.readers.push(readouts.read);
          break;
        }
        case "log": {
          const log = drawLog(knob, () => this.read());
          drawn.logs.push(log);
          body.append(log.element);
          break;
        }
        default: {
          const set = (value: KnobValue): void => this.set(knob, value);
          const row =
            knob.kind === "choice"
              ? drawChoice(knob, set)
              : knob.kind === "number"
                ? drawNumber(knob, set)
                : drawToggle(knob, set);
          this.rows.set(knob.key, row);
          body.append(row.element);
        }
      }
    }

    head.addEventListener("click", () => {
      const isOpen = element.toggleAttribute("data-open");
      head.setAttribute("aria-expanded", String(isOpen));
      body.hidden = !isOpen;
      this.read();
    });
    this.groups.push(drawn);
    return element;
  }
}
