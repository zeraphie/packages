/**
 * ─ Knobs and the docs, linked both ways ─
 *
 * A value knob is keyed by the option it sets, such as
 * `turnAnimation.duration`, and a docs table's row by the same path. So a
 * knob's name links to the row that documents its option, and a row links
 * back to each example whose panel holds it. The examples know nothing of
 * the site: their keys are read from their scripts as text, at build time,
 * from each entry and every script of the examples it imports.
 */

import type { ExampleLink } from "../example-links.js";
import { docLinks } from "./links.js";
import type { DocPageData } from "./loader.js";

// A value knob's key, written as a string in its declaration: `key: "turnAnimation.shape"`.
const KNOB_KEY = /\bkey:\s*"([^"\\]+)"/gu;

// A script's import of another by a path from its own folder: `from "../shared/demo.js"`.
const RELATIVE_IMPORT = /\b(?:from|import)\s+"(\.{1,2}\/[^"]+)\.js"/gu;

/** The anchor of a knob's name on an example page, which a link from the docs lands on. */
export function knobAnchor(key: string): string {
  return `knob-${key}`;
}

/** The keys a script gives its knobs, in the order it writes them. */
export function knobKeysOf(source: string): string[] {
  return [...source.matchAll(KNOB_KEY)].flatMap(([, key]) => (key === undefined ? [] : [key]));
}

/** A path from a folder, its `./` and `../` steps taken. */
function joined(folder: string, relative: string): string {
  const parts = folder.split("/").filter((part) => part !== "");
  for (const step of relative.split("/")) {
    if (step === "..") {
      parts.pop();
    } else if (step !== ".") {
      parts.push(step);
    }
  }
  return `/${parts.join("/")}`;
}

/**
 * Every script an example's entries lead to: each entry, and each script among the sources that it
 * or one it leads to imports by a relative path, each once, in the order first reached. An import
 * from outside the sources, such as the package's own entry, leads nowhere.
 *
 * @param entries The example's entry scripts, from the repo's root.
 * @param sources Every example script by its path, as text.
 */
export function scriptsReached(
  entries: readonly string[],
  sources: Readonly<Record<string, string>>
): string[] {
  const reached: string[] = [];
  const reach = (path: string): void => {
    const source = sources[path];
    if (source === undefined || reached.includes(path)) {
      return;
    }
    reached.push(path);
    const folder = path.slice(0, path.lastIndexOf("/"));
    for (const [, relative] of source.matchAll(RELATIVE_IMPORT)) {
      const base = joined(folder, relative ?? "");
      reach(sources[`${base}.ts`] === undefined ? `${base}.tsx` : `${base}.ts`);
    }
  };
  for (const entry of entries) {
    reach(entry);
  }
  return reached;
}

/**
 * The knob keys an example declares, each once, from every script its entries lead to.
 *
 * @param entries The example's entry scripts, from the repo's root.
 * @param sources Every example script by its path, as text.
 */
export function exampleKnobKeys(
  entries: readonly string[],
  sources: Readonly<Record<string, string>>
): string[] {
  const keys = scriptsReached(entries, sources).flatMap((path) => knobKeysOf(sources[path] ?? ""));
  return [...new Set(keys)];
}

/**
 * Where each option path is documented: the first table row keyed by it, in the pages' order and
 * each page's tables in theirs, as the row's page and anchor from the site's base.
 *
 * @param pages A package's docs pages, in their order.
 */
export function optionLinks(pages: readonly DocPageData[]): Map<string, string> {
  const links = new Map<string, string>();
  const paths = docLinks(pages);
  for (const [at, page] of pages.entries()) {
    for (const piece of page.pieces) {
      if (piece.kind !== "block" || piece.block.kind !== "table") {
        continue;
      }
      for (const row of piece.block.rows) {
        if (!links.has(row.key)) {
          links.set(row.key, `${paths[at]?.path ?? ""}#${row.anchor}`);
        }
      }
    }
  }
  return links;
}

/** A link from a docs row to an example whose panel holds the row's knob. */
export interface KnobExampleLink {
  /** The words the link reads: the example's name. */
  label: string;
  /** The example page's path from the site's base, landing on the knob. */
  path: string;
}

/**
 * The examples that hold each knob key, by the key, in the examples' order.
 *
 * @param examples Each example's link, as the explorer lists it, with the knob keys it declares.
 */
export function knobExamples(
  examples: readonly { link: ExampleLink; keys: readonly string[] }[]
): Map<string, KnobExampleLink[]> {
  const byKey = new Map<string, KnobExampleLink[]>();
  for (const { link, keys } of examples) {
    for (const key of keys) {
      const found = { label: link.label, path: `${link.path}#${knobAnchor(key)}` };
      byKey.set(key, [...(byKey.get(key) ?? []), found]);
    }
  }
  return byKey;
}
