/**
 * ─ Every kind of knob ─
 *
 * A beacon the panel works: buttons move it, a choice and a select pick its
 * shape and colour, sliders set its size and spin, a switch rings it. Each
 * change is an event on the beacon, which the panel's log hears, and the
 * readouts say what it is. The knobs are listed once, as the panel takes them,
 * and each sets the beacon's look in the example's store, which the beacon
 * follows. Stopping the example takes the panel away.
 */

import { exampleStore, runExample } from "z-packages-example-helper";

import { createKnobsSlice, STARTING_LOOK, type BeaconLook } from "../shared/state/slices/knobs.js";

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

  /** Says on the beacon that one of its looks was set. */
  function look(name: string, value: string): void {
    beacon.dispatchEvent(new CustomEvent("beacon-look", { detail: { name, value } }));
  }

  /** Draws the beacon as the store has it. */
  function draw({ shape, colour, size, spin, isRinging }: BeaconLook): void {
    beacon.dataset.shape = shape;
    beacon.style.setProperty("--colour", COLOURS[colour as keyof typeof COLOURS]);
    beacon.style.setProperty("--size", `${size}px`);
    beacon.style.setProperty("--spin", `${spin}deg`);
    beacon.toggleAttribute("data-ringing", isRinging);
  }

  // The beacon follows the store: it is drawn again at each change, and says which look changed.
  const store = exampleStore(createKnobsSlice);
  const { setKnobs } = store.getState();
  const SAID = {
    shape: (now: BeaconLook) => now.shape,
    colour: (now: BeaconLook) => now.colour,
    size: (now: BeaconLook) => `${now.size}px`,
    spin: (now: BeaconLook) => `${now.spin}deg`,
    isRinging: (now: BeaconLook) => String(now.isRinging),
  } as const;
  draw(store.getState().knobs);
  const unfollow = store.subscribe(
    (state) => state.knobs,
    (now, before) => {
      draw(now);
      for (const name of Object.keys(SAID) as (keyof BeaconLook)[]) {
        if (now[name] !== before[name]) {
          look(name === "isRinging" ? "ringing" : name, SAID[name](now));
        }
      }
    }
  );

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
          value: STARTING_LOOK.shape,
          options: [
            { label: "Hex", value: "hex", icon: shapeIcon("M12 3 20 7.5V16.5L12 21 4 16.5V7.5Z") },
            { label: "Square", value: "square", icon: shapeIcon("M5 5H19V19H5Z") },
          ],
          read: () => store.getState().knobs.shape,
          change: (value) => setKnobs({ shape: value as BeaconLook["shape"] }),
        },
        {
          kind: "choice",
          key: "colour",
          label: "Colour",
          value: STARTING_LOOK.colour,
          options: Object.keys(COLOURS).map((name) => ({
            label: name[0]?.toUpperCase() + name.slice(1),
            value: name,
          })),
          read: () => store.getState().knobs.colour,
          change: (value) => setKnobs({ colour: value }),
        },
        {
          kind: "number",
          key: "size",
          label: "Size",
          value: STARTING_LOOK.size,
          min: 32,
          max: 200,
          step: 4,
          unit: "px",
          read: () => store.getState().knobs.size,
          change: (value) => setKnobs({ size: value }),
        },
        {
          kind: "number",
          key: "spin",
          label: "Spin",
          value: STARTING_LOOK.spin,
          min: 0,
          max: 180,
          step: 15,
          unit: "deg",
          read: () => store.getState().knobs.spin,
          change: (value) => setKnobs({ spin: value }),
        },
        {
          kind: "toggle",
          key: "ringing",
          label: "Ring it",
          value: STARTING_LOOK.isRinging,
          // Only the hex has a ring to show, so the switch is hidden for the square.
          applies: (values) => values.shape === "hex",
          read: () => store.getState().knobs.isRinging,
          change: (value) => setKnobs({ isRinging: value }),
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
  return () => {
    unfollow();
    panel.remove();
  };
});
