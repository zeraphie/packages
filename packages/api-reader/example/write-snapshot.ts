/**
 * ─ The example's snapshot ─
 *
 * The reader runs at build time, not in a browser, so its example shows
 * models read ahead: the lamp the tests read, once for every set of tags
 * the toggles can keep, each from its own source text, with that source
 * and the reader's output coloured. Run `bun run snapshot` after the
 * reader, the lamp or the colours change; a test fails while
 * `plain/lamp.json` is out of date.
 */

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { colouredCode } from "z-internal-highlight";

import type { ApiModel } from "../src/model.js";
import { readApi } from "../src/read.js";
import { LinePool, type BlockLines } from "./plain/lines.js";
import { everyKept, keyOf, withTags } from "./plain/source.js";
import { lampOutput } from "./plain/view.js";

/** Where the snapshot is written, beside the page that shows it. */
export const SNAPSHOT_PATH = join(import.meta.dir, "plain", "lamp.json");

/** The lamp's source, as the tests read it. */
export const LAMP_PATH = join(import.meta.dir, "..", "tests", "fixtures", "lamp.ts");

/** The source and the output for one set of kept tags, coloured, as places in the snapshot's lines. */
export interface ColouredBlocks {
  readonly source: BlockLines;
  readonly output: BlockLines;
}

/**
 * What the example shows: the lamp's whole source, and for each set of kept tags by its key its
 * model and its blocks coloured, whose lines are each kept once in `lines`.
 */
export interface LampSnapshot {
  readonly source: string;
  readonly models: Readonly<Record<string, ApiModel>>;
  readonly lines: readonly string[];
  readonly coloured: Readonly<Record<string, ColouredBlocks>>;
}

/** The lamp read once for every set of kept tags, each entry named by file alone so it reads the same on every machine. */
export async function lampSnapshot(): Promise<LampSnapshot> {
  const source = await Bun.file(LAMP_PATH).text();
  const folder = mkdtempSync(join(tmpdir(), "api-reader-snapshot-"));
  try {
    const models: Record<string, ApiModel> = {};
    const coloured: Record<string, ColouredBlocks> = {};
    const pool = new LinePool();
    for (const kept of everyKept()) {
      const path = join(folder, "lamp.ts");
      const keptSource = withTags(source, kept);
      await Bun.write(path, keptSource);
      const model: ApiModel = { ...readApi(path), entry: "lamp.ts" };
      const output = JSON.stringify(lampOutput(model), null, 2);
      models[keyOf(kept)] = model;
      coloured[keyOf(kept)] = {
        source: pool.add(await colouredCode(keptSource, "typescript")),
        output: pool.add(await colouredCode(output, "json")),
      };
    }
    return { source, models, lines: pool.lines, coloured };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  await Bun.write(SNAPSHOT_PATH, `${JSON.stringify(await lampSnapshot(), null, 2)}\n`);
}
