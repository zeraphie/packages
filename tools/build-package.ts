/**
 * ─ A package's build ─
 *
 * Bundles the package it is run from into one ES module for the browser,
 * in its `dist`. Every package's `build` script runs it, then `tsc` for the
 * types, since Bun does not write them.
 */

import { join } from "node:path";

const dir = process.cwd();
const { name } = (await Bun.file(join(dir, "package.json")).json()) as { name: string };

const result = await Bun.build({
  entrypoints: [join(dir, "src/index.ts")],
  outdir: join(dir, "dist"),
  target: "browser",
  format: "esm",
});

if (!result.success) {
  throw new AggregateError(result.logs, `${name} did not build; the logs say where.`);
}
