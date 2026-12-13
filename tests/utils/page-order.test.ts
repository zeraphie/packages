import { describe, expect, test } from "bun:test";

import { neighbours } from "../../src/utils/page-order.js";

const page = (label: string, isCurrent = false) => ({ label, path: `/${label}/`, isCurrent });

describe("the pages either side of the one shown", () => {
  test("are the one before and the one after in a section", () => {
    const found = neighbours([[page("plain"), page("lit", true), page("react")], [page("config")]]);
    expect([found.previous?.label, found.next?.label]).toEqual(["plain", "react"]);
  });

  test("cross from the examples to the docs pages, and back", () => {
    const sections = [
      [page("plain"), page("react", true)],
      [page("config"), page("events")],
    ];
    expect(neighbours(sections).next?.label).toBe("config");
    const back = [
      [page("plain"), page("react")],
      [page("config", true), page("events")],
    ];
    expect(neighbours(back).previous?.label).toBe("react");
  });

  test("stop at the first page and at the last", () => {
    const first = neighbours([[page("plain", true), page("lit")], [page("config")]]);
    expect(first.previous).toBeUndefined();
    expect(first.next?.label).toBe("lit");
    const last = neighbours([[page("plain"), page("lit")], [page("config", true)]]);
    expect(last.next).toBeUndefined();
    expect(last.previous?.label).toBe("lit");
  });

  test("skip a section with no pages", () => {
    expect(neighbours([[], [page("router", true), page("theme")]])).toEqual({
      next: page("theme"),
    });
  });

  test("are neither when no page is shown, or the package has one page", () => {
    expect(neighbours([[page("plain")], [page("config")]])).toEqual({});
    expect(neighbours([[page("plain", true)]])).toEqual({});
  });
});
