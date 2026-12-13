/**
 * ─ A model, read ahead ─
 *
 * The reader runs at build time, so this page shows models it read then,
 * from `lamp.json`: the lamp, once for every set of tags the toggles keep.
 * The source sits on top, coloured when the snapshot was written; the Code
 * tab shows what the reader's helpers give for it as a tree that folds, and
 * the Preview tab the same as tables. Stopping the example takes the panel
 * away and empties the page.
 */

import { HpCode } from "@hexpunk/core";
import { colouredBlock, themedLines } from "z-internal-highlight";
import { KnobPanel, type KnobGroup } from "z-internal-knobs";
import { exampleStore, runExample } from "z-packages-example-helper";

import type { ApiModel } from "../../src/model.js";
import { createApiReaderSlice } from "../shared/state/slices/api-reader.js";
import snapshot from "./lamp.json";
import { colouredFrom, type BlockLines } from "./lines.js";
import { keyOf, TAG_KINDS, withTags } from "./source.js";
import { drawTree } from "./tree-view.js";
import { pathOf } from "./tree.js";
import { lampOutput, lampTables, type ViewTable } from "./view.js";

/** An element the example's page must hold. */
function need(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (found === null) {
    throw new Error(`The example's page has no ${selector}; its index.html draws it.`);
  }
  return found;
}

/** Makes an element holding text. */
function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = ""
): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  made.textContent = text;
  return made;
}

/** A table as the page draws it; a table with no rows says so. */
function drawTable(table: ViewTable): HTMLTableElement {
  const drawn = element("table");
  drawn.append(element("caption", table.title));
  const head = drawn.createTHead().insertRow();
  for (const column of table.columns) {
    head.append(element("th", column));
  }
  const body = drawn.createTBody();
  if (table.rows.length === 0) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = table.columns.length;
    cell.textContent = "None";
  }
  for (const row of table.rows) {
    const line = body.insertRow();
    for (const cell of row) {
      line.insertCell().textContent = cell;
    }
  }
  return drawn;
}

runExample(() => {
  const source = need("#source");
  const output = need("#output");
  const preview = need("#preview");
  const bench = need(".bench");
  const models = snapshot.models as Record<string, ApiModel>;
  const coloured = snapshot.coloured as Record<string, BlockLines>;
  const store = exampleStore(createApiReaderSlice);
  // What is open in the tree: each helper's output and the first row of the first, to start with.
  const allKept = models[keyOf(TAG_KINDS)];
  const calls = allKept === undefined ? [] : Object.keys(lampOutput(allKept));
  const open = new Set<string>(calls.map((call) => pathOf([call])));
  if (calls[0] !== undefined) {
    open.add(pathOf([calls[0], "0"]));
  }

  /** Draws the source, the output and the tables for the tags kept now. */
  function draw(): void {
    const { tags } = store.getState().apiReader;
    const keptNow = TAG_KINDS.filter((kind) => tags[kind]);
    const model = models[keyOf(keptNow)];
    const sourceLines = coloured[keyOf(keptNow)];
    if (model === undefined || sourceLines === undefined) {
      throw new Error(`lamp.json holds no model for "${keyOf(keptNow)}"; run bun run snapshot.`);
    }
    const sourceText = withTags(snapshot.source, keptNow);
    source.replaceChildren(
      colouredBlock(sourceText, "typescript", colouredFrom(snapshot.lines, sourceLines))
    );
    output.replaceChildren(drawTree(lampOutput(model), open));
    preview.replaceChildren(...lampTables(model).map(drawTable));
  }

  /** The panel: a toggle for each kind of tag, kept in the source or taken out, in the store. */
  const groups: KnobGroup[] = [
    {
      name: "Tags",
      knobs: TAG_KINDS.map((kind) => ({
        kind: "toggle" as const,
        key: kind,
        label: `@${kind}`,
        value: true,
        read: () => store.getState().apiReader.tags[kind],
        change: (isKept: boolean) => store.getState().setApiReaderTag(kind, isKept),
      })),
    },
  ];

  // hp-code asks for its lines; they are the ones coloured for the theme it sits in.
  HpCode.setHighlighter(themedLines);
  draw();
  const unfollow = store.subscribe((state) => state.apiReader.tags, draw);
  const panel = new KnobPanel({ name: "api-reader", groups });
  panel.show(bench);
  return () => {
    unfollow();
    panel.remove();
    source.replaceChildren();
    output.replaceChildren();
    preview.replaceChildren();
  };
});
