import type { ReuseConfig } from "./reuse.js";

/** What the reuse check reads: every package's source, the shared pieces, and the import rules. */
export default {
  mode: "robust",
  // One table for the repo; a row that holds for one package names it under `within`.
  sources: ["packages"],
  // Empty until the first piece is shared; each row arrives with the piece it guards.
  table: [],
} satisfies ReuseConfig;
