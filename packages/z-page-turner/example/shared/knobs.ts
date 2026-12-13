/**
 * ─ The demo's knobs ─
 *
 * The page turner's knobs, written once for the plain, Lit and React
 * examples: turning, the turn's shape and timing, what the book shows,
 * and what it sends. Each knob that holds a value is keyed by the public
 * option it sets, and reads and sets it in the package's slice of the
 * store.
 */

import type { ChoiceKnob, KnobGroup, NumberKnob } from "z-internal-knobs";
import type { ExampleStore } from "z-packages-example-helper";
import {
  PageTurner,
  type PageTurnerLayoutDetail,
  type PageTurnerShape,
  type PageTurnerTurnDetail,
} from "../../src/index.js";
import { eventLine, pagesShown, viewShown } from "./shown.js";
import type { PageTurnerSlice } from "./state/slices/page-turner.js";

/** The events the panel's log hears on the book. */
const HEARD = ["zpt-turn-start", "zpt-turn-end", "zpt-layout"] as const;

/**
 * The page turner's knobs for a turner and the book it is attached to, in the panel's groups. A
 * knob that holds a value sets it in the store.
 */
export function knobGroups(
  turner: PageTurner,
  book: HTMLElement,
  store: ExampleStore<PageTurnerSlice>
): KnobGroup[] {
  const { setPageTurner } = store.getState();
  const settings = (): PageTurnerSlice["pageTurner"] => store.getState().pageTurner;
  const shape: ChoiceKnob<PageTurnerShape> = {
    kind: "choice",
    key: "turnAnimation.shape",
    label: "Shape",
    value: PageTurner.defaults.turnAnimation.shape,
    options: [
      { label: "Arc", value: "arc" },
      { label: "Peel", value: "peel" },
    ],
    read: () => settings().shape,
    change: (value) => setPageTurner({ shape: value }),
  };
  const time: NumberKnob = {
    kind: "number",
    key: "turnAnimation.duration",
    label: "Time",
    value: PageTurner.defaults.turnAnimation.duration,
    min: 200,
    max: 4000,
    step: 20,
    unit: "ms",
    read: () => settings().duration,
    change: (value) => setPageTurner({ duration: value }),
  };
  const fan: NumberKnob = {
    kind: "number",
    key: "turnAnimation.fanGap",
    label: "Fan",
    value: PageTurner.defaults.turnAnimation.fanGap,
    min: 0,
    max: 0.6,
    step: 0.02,
    read: () => settings().fanGap,
    change: (value) => setPageTurner({ fanGap: value }),
  };
  return [
    {
      name: "Turn",
      knobs: [
        {
          kind: "action",
          label: "Turn",
          actions: [
            { label: "First", run: () => turner.turn("first") },
            { label: "Back", run: () => turner.turn("previous") },
            { label: "Next", run: () => turner.turn("next"), isMain: true },
            { label: "Last", run: () => turner.turn("last") },
          ],
        },
      ],
    },
    {
      name: "Animation",
      knobs: [shape, time, fan],
      summary: (values) =>
        `${String(values[shape.key])}, ${String(values[time.key])} ${time.unit ?? ""}`.trim(),
    },
    {
      name: "State",
      knobs: [
        {
          kind: "readout",
          label: "Shown",
          read: () => pagesShown(turner.currentPage, turner.totalPages),
        },
        { kind: "readout", label: "Drawn", read: () => viewShown(turner.view) },
      ],
    },
    {
      name: "Events",
      knobs: [
        {
          kind: "log",
          label: "Events",
          target: book,
          events: HEARD,
          say: (event) =>
            eventLine(
              event.type,
              (event as CustomEvent<PageTurnerTurnDetail | PageTurnerLayoutDetail>).detail
            ),
        },
      ],
    },
  ];
}

/**
 * Whether the address asks for the book alone ("?bare"), marking the page's body so its own heading
 * and words step aside; the example marks its own knobs and room.
 */
export function markBare(): boolean {
  const isBare = new URLSearchParams(location.search).has("bare");
  document.body.toggleAttribute("data-bare", isBare);
  return isBare;
}
