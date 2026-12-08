import { describe, expect, test } from "bun:test";

import { PLAIN, madeWith } from "../../src/utils/made-with.js";

describe("madeWith", () => {
  test("names Lit for an entry that imports lit", () => {
    expect(madeWith(`import { LitElement, html } from "lit";`)).toBe("Lit");
  });

  test("names Lit from a path inside the package", () => {
    expect(madeWith(`import { customElement } from "lit/decorators.js";`)).toBe("Lit");
  });

  test("names React for an entry that imports react", () => {
    expect(
      madeWith(
        `import { StrictMode } from "react";\nimport { createRoot } from "react-dom/client";`
      )
    ).toBe("React");
  });

  test("is plain when the entry imports only its own files", () => {
    expect(
      madeWith(
        `import readme from "../../README.md?raw";\nimport { startDemo } from "../shared/demo.js";`
      )
    ).toBe(PLAIN);
  });

  test("is plain when the entry imports nothing", () => {
    expect(madeWith(`document.body.append("hello");`)).toBe(PLAIN);
  });

  test("is plain for a package that is no framework it knows", () => {
    expect(madeWith(`import { marked } from "marked";`)).toBe(PLAIN);
  });

  test("does not take a package whose name only starts like a framework's", () => {
    expect(madeWith(`import thing from "lit-something";`)).toBe(PLAIN);
  });

  test("reads a side-effect import and a dynamic one", () => {
    expect(madeWith(`import "lit";`)).toBe("Lit");
    expect(madeWith(`const { render } = await import("react");`)).toBe("React");
  });

  test("reads single quotes", () => {
    expect(madeWith(`import { html } from 'lit';`)).toBe("Lit");
  });

  test("takes a scoped package whole, so its scope is not read as a framework", () => {
    expect(madeWith(`import x from "@lit/react";`)).toBe(PLAIN);
  });

  test("names the first framework imported", () => {
    expect(madeWith(`import "react";\nimport "lit";`)).toBe("React");
  });
});
