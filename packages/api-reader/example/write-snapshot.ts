/**
 * ─ The example's snapshot ─
 *
 * The reader runs at build time, not in a browser, so its example shows
 * models read ahead: the lamp the tests read, once for every set of tags
 * the toggles can keep, each from its own source text. Run `bun run
 * snapshot` after the reader or the lamp changes; a test fails while
 * `plain/lamp.json` is out of date.
 */

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ApiModel } from "../src/model.js";
import { readApi } from "../src/read.js";
import { everyKept, keyOf, withTags } from "./plain/source.js";

/** Where the snapshot is written, beside the page that shows it. */
export const SNAPSHOT_PATH = join(import.meta.dir, "plain", "lamp.json");

/** The lamp's source, as the tests read it. */
export const LAMP_PATH = join(import.meta.dir, "..", "tests", "fixtures", "lamp.ts");

/** What the example shows: the lamp's whole source, and its model for each set of kept tags by its key. */
export interface LampSnapshot {
  readonly source: string;
  readonly models: Readonly<Record<string, ApiModel>>;
}

/** The lamp read once for every set of kept tags, each entry named by file alone so it reads the same on every machine. */
export async function lampSnapshot(): Promise<LampSnapshot> {
  const source = await Bun.file(LAMP_PATH).text();
  const folder = mkdtempSync(join(tmpdir(), "api-reader-snapshot-"));
  try {
    const models: Record<string, ApiModel> = {};
    for (const kept of everyKept()) {
      const path = join(folder, "lamp.ts");
      await Bun.write(path, withTags(source, kept));
      models[keyOf(kept)] = { ...readApi(path), entry: "lamp.ts" };
    }
    return { source, models };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  await Bun.write(SNAPSHOT_PATH, `${JSON.stringify(await lampSnapshot(), null, 2)}\n`);
}
