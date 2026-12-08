/**
 * ─ The package's build ─
 *
 * Bundles the source into one ES module for the browser, in `dist`.
 * The types come after, from `tsc`, since Bun does not write them.
 */

const result = await Bun.build({
  entrypoints: ["./src/index.ts"],
  outdir: "./dist",
  target: "browser",
  format: "esm",
});

if (!result.success) {
  throw new AggregateError(result.logs, "z-page-turner did not build; the logs say where.");
}

// The await above needs a module, and nothing here exports.
export {};
