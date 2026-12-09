import { describe, expect, test } from "bun:test";

import { eventLine, pagesShown, viewShown } from "../../../example/shared/shown.js";

describe("eventLine", () => {
  test("says a turn's pages from and to, counted from 1", () => {
    const detail = { from: [2, 3], to: [4, 5], totalPages: 12, pagesPerView: 2 as const };
    expect(eventLine("zpt-turn-end", detail)).toBe("zpt-turn-end 3-4 to 5-6");
  });

  test("says a turn of one page at a time with one page each side", () => {
    const detail = { from: [0], to: [1], totalPages: 12, pagesPerView: 1 as const };
    expect(eventLine("zpt-turn-start", detail)).toBe("zpt-turn-start 1 to 2");
  });

  test("says how many pages a layout puts in a view", () => {
    const detail = { currentPage: [0], totalPages: 12, pagesPerView: 1 as const };
    expect(eventLine("zpt-layout", detail)).toBe("zpt-layout 1 to a view");
  });
});

describe("pagesShown", () => {
  test("says two pages, or one, as a reader counts them", () => {
    expect(pagesShown([4, 5], 12)).toBe("Pages 5 and 6 of 12");
    expect(pagesShown([0], 12)).toBe("Page 1 of 12");
  });
});

describe("viewShown", () => {
  test("says the mesh and the hinge differently", () => {
    expect(viewShown("mesh")).not.toBe(viewShown("hinge"));
  });
});
