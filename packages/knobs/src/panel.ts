/**
 * ─ The knob panel ─
 *
 * An example lists its knobs once, in groups, and the panel draws them in a
 * shadow root of its own, so no page's styles reach it and it reaches none.
 * It goes where the example puts it, unless the page holds a knob home, as the
 * explorer does beside its preview. Values are kept per package and carry
 * from one of its example pages to the next; Reset puts every knob back.
 */

import { shownGroups } from "./applies.js";
import { KNOB_HOME, showFailure } from "z-packages-example-helper";

import { chevron, make } from "./dom.js";
import {
  checkGroups,
  holdsValue,
  type ActionKnob,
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
  /**
   * Rows of buttons shown under the panel's title, above its groups and apart from them: what
   * the example can be told to do, where the groups hold how it does it.
   *
   * @default []
   */
  readonly actions?: readonly ActionKnob[];
  readonly groups: readonly KnobGroup[];
  /** Where the values are kept: the browser's localStorage when left out. */
  readonly storage?: KnobStorage;
}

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

/** A group as drawn: its element, its summary, its logs, and each knob's own elements, in the knobs' order. */
interface DrawnGroup {
  readonly group: KnobGroup;
  readonly element: HTMLElement;
  readonly summary: HTMLElement;
  readonly logs: LogRow[];
  readonly parts: HTMLElement[][];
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
  private isFolded = false;
  private isRemoved = false;

  /**
   * Draws a panel showing each value kept for a knob from an earlier page. The kept values are
   * handed to the knobs a moment later, once whatever made the panel has finished its own start,
   * so a knob's change may call on anything the example sets up, in any order.
   *
   * @throws {RangeError} When the groups are written wrong, as {@link checkGroups} says.
   */
  constructor(config: KnobPanelConfig) {
    // The buttons under the title are checked, shown and hidden as a group of their own.
    const top: KnobGroup = { name: "Actions", knobs: config.actions ?? [] };
    checkGroups([top, ...config.groups]);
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
      this.drawTop(top),
      ...config.groups.map((group) => this.drawGroup(group)),
      make("p", "foot mono", {}, [
        this.isKept ? "[prose: the foot, values kept]" : "[prose: the foot, values not kept]",
      ]),
    ]);
    this.element = make("div", "", { "data-knobs": this.name });
    const root = this.element.attachShadow({ mode: "open" });
    root.append(make("style", "", {}, [PANEL_CSS]), this.panel);

    for (const knob of this.knobs) {
      this.rows.get(knob.key)?.show(this.values.get(knob.key) as KnobValue);
    }
    this.read();
    queueMicrotask(() => this.handKept());
  }

  // Hands each knob the value kept for it, where that is not the knob's first. A knob that
  // throws is said on the page, as an example that did not start is.
  private handKept(): void {
    if (this.isRemoved) {
      return;
    }
    const kept = valuesToKeep(this.knobs, Object.fromEntries(this.values));
    try {
      for (const knob of this.knobs) {
        if (knob.key in kept) {
          (knob.change as (value: KnobValue) => void)(kept[knob.key] as KnobValue);
        }
      }
    } catch (error) {
      reportError(error);
      showFailure(error);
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

  /**
   * Reads every readout again, and every shut group's values, and shows only what has something
   * to do with the values held now; for a change the panel did not see.
   */
  read(): void {
    for (const read of this.readers) {
      read();
    }
    const values = Object.fromEntries(this.values);
    const shown = shownGroups(
      this.groups.map((drawn) => drawn.group),
      values
    );
    for (const [at, drawn] of this.groups.entries()) {
      const group = shown[at];
      drawn.element.hidden = this.isFolded || group?.isShown !== true;
      for (const [knobAt, elements] of drawn.parts.entries()) {
        const knob = group?.knobs[knobAt];
        for (const element of elements) {
          element.hidden = knob?.isShown !== true;
        }
        // A row of buttons shares its width among the buttons on show.
        const row = knob !== undefined && knob.actions.length > 0 ? elements[0] : undefined;
        if (row !== undefined) {
          [...row.children].forEach((button, buttonAt) => {
            (button as HTMLElement).hidden = knob?.actions[buttonAt] !== true;
          });
          row.style.setProperty("--columns", String(knob?.actions.filter(Boolean).length ?? 0));
        }
      }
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
    this.isRemoved = true;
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
      this.isFolded = !isOpen;
      this.panel.querySelector(".foot")?.toggleAttribute("hidden", !isOpen);
      this.read();
    });
    return make("div", "title", {}, [
      make("span", "label", {}, ["Knobs"]),
      make("span", "name mono", {}, [this.name]),
      reset,
      fold,
    ]);
  }

  private drawTop(group: KnobGroup): HTMLElement {
    const rows = group.knobs.flatMap((knob) => (knob.kind === "action" ? [drawAction(knob)] : []));
    const element = make("div", "top", {}, rows);
    this.groups.push({
      group,
      element,
      summary: make("span", ""),
      logs: [],
      parts: rows.map((row) => [row]),
    });
    return element;
  }

  private drawGroup(group: KnobGroup): HTMLElement {
    const summary = make("span", "summary mono");
    const head = make("button", "group-head label", { type: "button", "aria-expanded": "true" });
    head.append(chevron(10, 2, "9 18 15 12 9 6"), group.name, summary);
    const body = make("div", "group-body");
    const element = make("div", "group", { "data-open": true }, [head, body]);
    const drawn: DrawnGroup = { group, element, summary, logs: [], parts: [] };

    for (const [at, knob] of group.knobs.entries()) {
      switch (knob.kind) {
        case "action": {
          const row = drawAction(knob);
          drawn.parts[at] = [row];
          body.append(row);
          break;
        }
        case "readout": {
          // A run of readouts draws as one list, from its first, which has noted the others' parts.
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
          readouts.parts.forEach((part, runAt) => {
            drawn.parts[at + runAt] = part;
          });
          body.append(readouts.element);
          this.readers.push(readouts.read);
          break;
        }
        case "log": {
          const log = drawLog(knob, () => this.read());
          drawn.logs.push(log);
          drawn.parts[at] = [log.element];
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
          this.readers.push(row.read);
          drawn.parts[at] = [row.element];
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
