import { describe, expect, test } from "bun:test";

import { exampleSnippet, snippetFiles, snippetOf } from "../../src/utils/snippet.js";

const PLAIN = `import readme from "../../README.md?raw";
// #region snippet
import { PageTurner } from "../../src/index.js";

// #endregion

const book = need("#book");

// #region snippet
const turner = new PageTurner({ pages: ".page" });
turner.attach(book);
// #endregion

startDemo(turner, book, knobs);`;

const COMPONENT = `// #region snippet
import { PageTurner } from "../../src/index.js";

// #endregion
export function Book() {
  // #region snippet
  useLayoutEffect(() => {
    const turner = new PageTurner();
    turner.attach(element);
    // #endregion
    const stop = startDemo(turner, element, place);
    // #region snippet
    return () => {
      // #endregion
      stop();
      // #region snippet
      turner.detach();
    };
  }, []);
  // #endregion
}`;

describe("snippetOf", () => {
  test("joins the marked regions in order, leaving out the marks and the lines between", () => {
    expect(snippetOf(PLAIN, "plain.ts")).toBe(
      `import { PageTurner } from "../../src/index.js";

const turner = new PageTurner({ pages: ".page" });
turner.attach(book);`
    );
  });

  test("takes lines from inside a function back to the left, keeping their indent to one another", () => {
    expect(snippetOf(COMPONENT, "Book.tsx")).toBe(
      `import { PageTurner } from "../../src/index.js";

useLayoutEffect(() => {
  const turner = new PageTurner();
  turner.attach(element);
  return () => {
    turner.detach();
  };
}, []);`
    );
  });

  test("gives nothing for a source with no marks", () => {
    expect(snippetOf("const a = 1;", "a.ts")).toBeUndefined();
  });

  test("reads Windows line ends as it reads the others", () => {
    expect(snippetOf(PLAIN.replaceAll("\n", "\r\n"), "plain.ts")).toBe(
      snippetOf(PLAIN, "plain.ts")
    );
  });

  test("refuses a region opened and never closed, naming the file", () => {
    expect(() => snippetOf("// #region snippet\nconst a = 1;", "open.ts")).toThrow("open.ts");
  });

  test("refuses a region closed that was not opened, or opened inside another", () => {
    expect(() => snippetOf("const a = 1;\n// #endregion", "close.ts")).toThrow("close.ts");
    expect(() =>
      snippetOf("// #region snippet\n// #region snippet\n// #endregion", "twice.ts")
    ).toThrow("twice.ts");
  });

  test("leaves a region of another name alone", () => {
    expect(snippetOf("// #region other\nconst a = 1;\n", "a.ts")).toBeUndefined();
  });
});

describe("snippetFiles", () => {
  const sources = {
    "/p/example/react/react.tsx": `import { StrictMode } from "react";\nimport { Book } from "./Book.js";`,
    "/p/example/react/Book.tsx": COMPONENT,
    "/p/example/plain/plain.ts": PLAIN,
  };

  test("reads the entry, then the files it imports from its own folder", () => {
    expect(snippetFiles("/p/example/react/react.tsx", sources).map(([path]) => path)).toEqual([
      "/p/example/react/react.tsx",
      "/p/example/react/Book.tsx",
    ]);
  });

  test("reads only the entry when it imports nothing from its folder", () => {
    expect(snippetFiles("/p/example/plain/plain.ts", sources).map(([path]) => path)).toEqual([
      "/p/example/plain/plain.ts",
    ]);
  });

  test("reads nothing for an entry it does not have", () => {
    expect(snippetFiles("/p/example/gone/gone.ts", sources)).toEqual([]);
  });
});

describe("exampleSnippet", () => {
  const sources = {
    "/p/example/react/react.tsx": `import { Book } from "./Book.js";\ncreateRoot(root).render(<Book />);`,
    "/p/example/react/Book.tsx": COMPONENT,
    "/p/example/plain/plain.ts": PLAIN,
  };

  test("imports the package by its published name, as a user of it would", () => {
    const { code } = exampleSnippet(["/p/example/plain/plain.ts"], sources, "z-page-turner");
    expect(code.split("\n")[0]).toBe(`import { PageTurner } from "z-page-turner";`);
    expect(code).not.toContain("src/index.js");
  });

  test("finds a component's snippet through the entry that mounts it, as TSX", () => {
    const snippet = exampleSnippet(["/p/example/react/react.tsx"], sources, "z-page-turner");
    expect(snippet.language).toBe("tsx");
    expect(snippet.code).toContain("turner.attach(element);");
    expect(snippet.code).not.toContain("createRoot");
  });

  test("is TypeScript when no file it is read from is TSX", () => {
    expect(exampleSnippet(["/p/example/plain/plain.ts"], sources, "z").language).toBe("typescript");
  });

  test("refuses an example that marks no snippet, naming its entry", () => {
    const bare = { "/p/example/bare/bare.ts": "const a = 1;" };
    expect(() => exampleSnippet(["/p/example/bare/bare.ts"], bare, "z")).toThrow(
      "/p/example/bare/bare.ts"
    );
  });
});
