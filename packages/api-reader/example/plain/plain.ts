/**
 * ─ A model, read ahead ─
 *
 * The reader runs at build time, so this page shows models it read then,
 * from `lamp.json`: the lamp, once for every set of tags the toggles keep.
 * The source sits on top; the Code tab shows what the reader's helpers give
 * for it, and the Preview tab the same as tables. Stopping the example
 * takes the panel away and empties the page.
 */

import "@hexpunk/core";
import { KnobPanel, runExample, type KnobGroup } from "z-internal-knobs";

import type { ApiModel } from "../../src/model.js";
import snapshot from "./lamp.json";
import { keyOf, TAG_KINDS, withTags, type TagKind } from "./source.js";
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

/** An hp-code block of the text; a new one each time, since hp-code reads its text once. */
function codeBlock(text: string, language: string): HTMLElement {
  const block = document.createElement("hp-code");
  block.setAttribute("language", language);
  block.textContent = text;
  return block;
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
  const kept = new Set<TagKind>(TAG_KINDS);

  /** Draws the source, the output and the tables for the tags kept now. */
  function draw(): void {
    const keptNow = TAG_KINDS.filter((kind) => kept.has(kind));
    const model = models[keyOf(keptNow)];
    if (model === undefined) {
      throw new Error(`lamp.json holds no model for "${keyOf(keptNow)}"; run bun run snapshot.`);
    }
    source.replaceChildren(codeBlock(withTags(snapshot.source, keptNow), "typescript"));
    output.replaceChildren(codeBlock(JSON.stringify(lampOutput(model), null, 2), "json"));
    preview.replaceChildren(...lampTables(model).map(drawTable));
  }

  /** The panel: a toggle for each kind of tag, kept in the source or taken out. */
  const groups: KnobGroup[] = [
    {
      name: "Tags",
      knobs: TAG_KINDS.map((kind) => ({
        kind: "toggle" as const,
        key: kind,
        label: `@${kind}`,
        value: true,
        change: (isKept: boolean) => {
          if (isKept) {
            kept.add(kind);
          } else {
            kept.delete(kind);
          }
          draw();
        },
      })),
    },
  ];

  draw();
  const panel = new KnobPanel({ name: "api-reader", groups });
  panel.show(bench);
  return () => {
    panel.remove();
    source.replaceChildren();
    output.replaceChildren();
    preview.replaceChildren();
  };
});
