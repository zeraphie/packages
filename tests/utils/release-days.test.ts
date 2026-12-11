import { describe, expect, test } from "bun:test";

import { lastPublishDay } from "../../src/utils/release-days.js";

describe("the day npm last published a package", () => {
  test("takes the newest version's day, whatever order the versions are listed in", () => {
    const day = lastPublishDay({
      time: {
        "1.0.3": "2018-01-22T10:11:12.000Z",
        "1.0.0": "2018-01-18T09:00:00.000Z",
        "1.0.2": "2018-01-19T09:00:00.000Z",
      },
    });
    expect(day).toBe("2018-01-22");
  });

  test("leaves out when the registry's entry was made and last touched", () => {
    const day = lastPublishDay({
      time: {
        created: "2018-01-18T08:00:00.000Z",
        modified: "2022-05-25T00:00:00.000Z",
        "1.0.0": "2018-02-12T09:00:00.000Z",
      },
    });
    expect(day).toBe("2018-02-12");
  });

  test("gives none for a document that lists no published version", () => {
    expect(lastPublishDay({ time: { created: "2018-01-18T08:00:00.000Z" } })).toBeUndefined();
    expect(lastPublishDay({ time: { "1.0.0": 3 } })).toBeUndefined();
    expect(lastPublishDay({ error: "Not found" })).toBeUndefined();
    expect(lastPublishDay(null)).toBeUndefined();
  });
});
