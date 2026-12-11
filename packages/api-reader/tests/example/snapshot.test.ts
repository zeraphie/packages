import { describe, expect, test } from "bun:test";

import { lampSnapshot, SNAPSHOT_PATH } from "../../example/write-snapshot.js";

describe("the example's snapshot", () => {
  test("is the lamp as the reader reads it now; run `bun run snapshot` when it is not", async () => {
    const written: unknown = await Bun.file(SNAPSHOT_PATH).json();
    expect(written).toEqual(await lampSnapshot());
  });
});
