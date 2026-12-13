/**
 * ─ Every kind of knob ─
 *
 * A beacon the panel works: buttons move it, a choice and a select pick its
 * shape and colour, sliders set its size and spin, a switch rings it. Each
 * change is an event on the beacon, which the panel's log hears, and the
 * readouts say what it is. The knobs are listed once, as the panel takes them.
 * Stopping the example takes the panel away.
 */

import { runExample } from "z-packages-example-helper";

// #region snippet
import { KnobPanel, type ActionKnob, type KnobGroup } from "../../src/index.js";

// #endregion

/** An element the example's page must hold. */
function need(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (found === null) {
    throw new Error(`The example's page has no ${selector}; its index.html draws it.`);
  }
  return found;
}

runExample(() => {
  const beacon = need("#beacon");
  const bench = need(".bench");

  const PLACES = { left: "20%", centre: "50%", right: "80%" } as const;
  type Place = keyof typeof PLACES;

  const COLOURS = {
    blue: "#0088cc",
    green: "#00cc88",
    amber: "#f0a020",
    rose: "#e0507a",
    slate: "#8090a0",
  } as const;

  let place: Place = "centre";

  /** Moves the beacon, and says so on it. */
  function moveTo(to: Place): void {
    if (to === place) {
      return;
    }
    const from = place;
    place = to;
    beacon.style.setProperty("--at", PLACES[to]);
    beacon.dispatchEvent(new CustomEvent("beacon-move", { detail: { from, to } }));
  }

  /** Sets one of the beacon's looks, and says so on it. */
  function look(name: string, value: string): void {
    beacon.dispatchEvent(new CustomEvent("beacon-look", { detail: { name, value } }));
  }

  /** What the beacon can be told to do: the buttons under the panel's title. */
  const actions: ActionKnob[] = [
    {
      kind: "action",
      label: "Move",
      actions: [
        { label: "Left", run: () => moveTo("left") },
        { label: "Centre", run: () => moveTo("centre"), isMain: true },
        { label: "Right", run: () => moveTo("right") },
      ],
    },
  ];

  // A shape as a small picture for its option, drawn in the option's own colour.
  const shapeIcon = (outline: string): string =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="${outline}"/></svg>`;

  /** The beacon's knobs, in the panel's groups. */
  const groups: KnobGroup[] = [
    {
      name: "Look",
      // Shut, the group says what the beacon is, in its own words.
      summary: (values) =>
        `a ${String(values.colour)} ${String(values.shape)}, ${String(values.size)} px`,
      knobs: [
        {
          kind: "choice",
          key: "shape",
          label: "Shape",
          value: "hex",
          options: [
            { label: "Hex", value: "hex", icon: shapeIcon("M12 3 20 7.5V16.5L12 21 4 16.5V7.5Z") },
            { label: "Square", value: "square", icon: shapeIcon("M5 5H19V19H5Z") },
          ],
          change: (value) => {
            beacon.dataset.shape = value;
            look("shape", value);
          },
        },
        {
          kind: "choice",
          key: "colour",
          label: "Colour",
          value: "blue",
          options: Object.keys(COLOURS).map((name) => ({
            label: name[0]?.toUpperCase() + name.slice(1),
            value: name,
          })),
          change: (value) => {
            beacon.style.setProperty("--colour", COLOURS[value as keyof typeof COLOURS]);
            look("colour", value);
          },
        },
        {
          kind: "number",
          key: "size",
          label: "Size",
          value: 96,
          min: 32,
          max: 200,
          step: 4,
          unit: "px",
          change: (value) => {
            beacon.style.setProperty("--size", `${value}px`);
            look("size", `${value}px`);
          },
        },
        {
          kind: "number",
          key: "spin",
          label: "Spin",
          value: 0,
          min: 0,
          max: 180,
          step: 15,
          unit: "deg",
          change: (value) => {
            beacon.style.setProperty("--spin", `${value}deg`);
            look("spin", `${value}deg`);
          },
        },
        {
          kind: "toggle",
          key: "ringing",
          label: "Ring it",
          value: false,
          // Only the hex has a ring to show, so the switch is hidden for the square.
          applies: (values) => values.shape === "hex",
          change: (value) => {
            beacon.toggleAttribute("data-ringing", value);
            look("ringing", String(value));
          },
        },
      ],
    },
    {
      name: "State",
      knobs: [
        { kind: "readout", label: "Where", read: () => place },
        {
          kind: "readout",
          label: "Size",
          read: () => getComputedStyle(beacon).width,
        },
      ],
    },
    {
      name: "Events",
      knobs: [
        {
          kind: "log",
          label: "Events",
          target: beacon,
          events: ["beacon-move", "beacon-look"],
          say: (event) => {
            const { detail } = event as CustomEvent<Record<string, string>>;
            return event.type === "beacon-move"
              ? `beacon-move ${detail.from} to ${detail.to}`
              : `beacon-look ${detail.name} ${detail.value}`;
          },
        },
      ],
    },
  ];

  // #region snippet
  const panel = new KnobPanel({ name: "knobs", actions, groups });
  panel.show(bench);
  // #endregion
  return () => panel.remove();
});
