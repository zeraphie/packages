/**
 * ─ The panel's look ─
 *
 * The panel draws in its own shadow root, so these rules reach nothing outside
 * it and nothing outside reaches in, but its faces. The colours and sizes are
 * hexpunk's dark theme as the design has them, held here so the panel looks
 * the same on any page. It carries no font, since it needs none to work: its
 * text is in the face of the page around it, and its values in the mono face
 * the page gives it, or the browser's monospace.
 */

/**
 * The panel's stylesheet, for its shadow root.
 *
 * The page around the panel may set `--knobs-mono` to the font family its values are shown in, as
 * the explorer sets hexpunk's mono face; left unset, they are in the browser's monospace.
 */
export const PANEL_CSS = `
:host {
  all: initial;
  font-family: inherit;
  display: block;
  max-width: 340px;
  --ink: #eaeff2;
  --muted: #a8b2b8;
  --faint: #6b7780;
  --blue: #0088cc;
  --blue-deep: #00557f;
  --on-blue-deep: #c9ecff;
  --green: #00cc88;
  --green-deep: #005b3d;
  --on-green-deep: #9cffd0;
  --rule: #2a4955;
  --rule-faint: #1b2a30;
  --face: #202325;
  --well: #1a1c1d;
  --hover: #262b2e;
  --hex: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  --mono: var(--knobs-mono, monospace);
}
[hidden] { display: none !important; }
.panel {
  box-sizing: border-box;
  background: var(--face);
  border: 1px solid var(--rule);
  border-radius: 2px;
  color: var(--ink);
  font-size: 12px;
  line-height: 1.3;
}
button, input, select { font: inherit; color: inherit; margin: 0; }
button { cursor: pointer; transition: color 150ms, border-color 150ms, background 150ms; }
button:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid #ffffff; outline-offset: 1px; }
.label { font-size: 10px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; }
.mono { font-family: var(--mono); font-size: 11px; }

.title { display: flex; align-items: center; gap: 4px; height: 36px; padding: 0 2px 0 12px; }
.panel[data-open] > .title { border-bottom: 1px solid var(--rule); }
.title .name { flex-grow: 1; color: var(--faint); }
.reset { height: 32px; padding: 0 8px; background: none; border: 0; color: var(--blue); font-size: 11px; }
.fold { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; padding: 0; background: none; border: 0; color: var(--blue); }
.fold svg { transition: transform 150ms; transform: rotate(180deg); }
.panel[data-open] .fold svg { transform: none; }
.reset:hover, .fold:hover, .clear:hover { color: var(--green); }

.top { display: flex; flex-direction: column; gap: 4px; padding: 8px 12px 10px; border-bottom: 1px solid var(--rule); }
.top > .actions { padding: 0; }

.group + .group { border-top: 1px solid var(--rule-faint); }
.group-head { width: 100%; height: 28px; display: flex; align-items: center; gap: 6px; padding: 0 12px; background: none; border: 0; color: var(--muted); text-align: left; }
.group-head:hover { color: var(--green); }
.group-head svg { transition: transform 150ms; }
.group[data-open] .group-head svg { transform: rotate(90deg); }
.summary { margin-left: auto; font-weight: 400; letter-spacing: 0; text-transform: none; color: var(--faint); }
.group-body { display: flex; flex-direction: column; gap: 2px; padding: 0 6px 8px; }
.group-body > :not(.row) { margin: 0 6px; }

.row { display: flex; flex-direction: column; gap: 4px; padding: 5px 6px 6px; border-radius: 2px; transition: background 150ms; }
.row:hover { background: var(--hover); }
.row > .knob-name { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; color: var(--muted); }
.knob-name > .aside { color: var(--green); white-space: nowrap; }
.row:hover > .knob-name { color: var(--ink); }
.row > .control { display: flex; align-items: center; gap: 8px; }
.row.toggle { flex-direction: row; align-items: center; gap: 8px; }
.row.toggle > .knob-name { flex: 1; }

.actions { display: grid; grid-template-columns: repeat(var(--columns), minmax(0, 1fr)); gap: 4px; padding: 2px 0 0; }
.action { min-height: 28px; padding: 4px; background: transparent; color: var(--blue); border: 1px solid var(--rule); border-radius: 2px; font-size: 10px; font-weight: 700; line-height: 1.2; letter-spacing: 0.1em; text-transform: uppercase; overflow-wrap: anywhere; }
.action:hover { color: var(--green); border-color: var(--green); }
.action[data-main] { background: var(--blue); border-color: var(--blue); color: #ffffff; }
.action[data-main]:hover { background: var(--blue-deep); border-color: var(--blue-deep); color: var(--on-blue-deep); }

.choice { display: grid; grid-template-columns: repeat(var(--columns), minmax(0, 1fr)); border: 1px solid var(--rule); border-radius: 2px; }
.option { min-height: 24px; padding: 3px 4px; border: 0; border-radius: 0; background: transparent; color: var(--blue); font-size: 11px; line-height: 1.2; overflow-wrap: anywhere; }
.option:hover { color: var(--green); }
.option svg { display: block; width: 44px; height: 44px; max-width: 100%; margin: 2px auto; }
.option[aria-pressed="true"] { background: var(--green-deep); color: var(--on-green-deep); }
select { width: 100%; min-width: 0; height: 24px; padding: 0 4px; background: var(--well); border: 1px solid var(--rule); border-radius: 2px; color: var(--blue); font-size: 11px; }

input[type="range"] { -webkit-appearance: none; appearance: none; display: block; flex: 1; min-width: 0; height: 24px; background: transparent; cursor: pointer; }
input[type="range"]::-webkit-slider-runnable-track { height: 2px; background: linear-gradient(90deg, var(--blue) var(--fill), var(--rule) var(--fill)); }
input[type="range"]::-moz-range-track { height: 2px; background: linear-gradient(90deg, var(--blue) var(--fill), var(--rule) var(--fill)); }
input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 12px; height: 14px; margin-top: -6px; background: var(--blue); clip-path: var(--hex); }
input[type="range"]::-moz-range-thumb { width: 12px; height: 14px; border: 0; border-radius: 0; background: var(--blue); clip-path: var(--hex); }
input[type="range"]:hover::-webkit-slider-thumb, input[type="range"]:focus-visible::-webkit-slider-thumb { background: var(--green); }
input[type="range"]:hover::-moz-range-thumb, input[type="range"]:focus-visible::-moz-range-thumb { background: var(--green); }
.field { flex: 0 0 64px; display: flex; align-items: center; gap: 2px; height: 24px; box-sizing: border-box; padding: 0 6px; background: var(--well); border: 1px solid var(--rule); border-radius: 2px; color: var(--green); }
.field:focus-within { border-color: var(--blue); }
.field input { width: 100%; min-width: 0; padding: 0; background: none; border: 0; text-align: right; cursor: ew-resize; outline: none; }
.field input:focus { cursor: text; }
.unit { color: var(--faint); }

.switch { position: relative; flex: 0 0 36px; width: 36px; height: 18px; padding: 0; border-radius: 2px; border: 1px solid var(--rule); background: var(--well); }
.switch::after { content: ""; position: absolute; top: 1px; left: 2px; width: 12px; height: 14px; background: var(--faint); clip-path: var(--hex); transition: left 150ms; }
.switch[aria-checked="true"] { border-color: var(--green); background: var(--green-deep); }
.switch[aria-checked="true"]::after { left: 20px; background: var(--green); }

.readouts { display: grid; grid-template-columns: minmax(56px, max-content) minmax(0, 1fr); gap: 4px 8px; align-items: baseline; margin: 0; }
.readouts dt { color: var(--muted); }
.readouts dd { margin: 0; }

.log { display: flex; flex-direction: column; gap: 6px; }
.log ol { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 2px; line-height: 1.45; min-height: 64px; }
.log li { color: var(--muted); }
.log li:first-child { color: var(--ink); }
.log li.quiet { color: var(--faint); }
.clear { align-self: flex-start; height: 24px; padding: 0; background: none; border: 0; color: var(--blue); font-size: 11px; }

.foot { margin: 0; padding: 8px 12px; border-top: 1px solid var(--rule-faint); font-size: 10px; color: var(--faint); }

@media (prefers-reduced-motion: reduce) {
  button, .row, .fold svg, .group-head svg, .switch::after { transition: none; }
}
`;
