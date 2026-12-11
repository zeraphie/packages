/**
 * ─ The tree, drawn ─
 *
 * The rows of `tree.ts` as elements: a box of rows, each with a button to
 * fold it where it folds, and under it a bar that opens or shuts every
 * object and list. What is open is kept by the page, so the tree stands the same
 * when the page draws another model.
 */

import { branchPaths, treeRows, type TreeRow } from "./tree.js";

function span(className: string, text: string): HTMLSpanElement {
  const made = document.createElement("span");
  made.className = className;
  made.textContent = text;
  return made;
}

function button(text: string, press: () => void): HTMLButtonElement {
  const made = document.createElement("button");
  made.type = "button";
  made.textContent = text;
  made.addEventListener("click", press);
  return made;
}

function drawRow(row: TreeRow, toggle: (path: string) => void): HTMLElement {
  const drawn = document.createElement("div");
  drawn.className = "tree-row";
  const indent = span("tree-indent", "");
  indent.style.setProperty("--depth", String(row.depth));
  drawn.append(indent);
  if (row.isOpen === null) {
    drawn.append(span("tree-fold", ""));
  } else {
    const fold = button("", () => toggle(row.path));
    fold.className = "tree-fold";
    fold.dataset.path = row.path;
    fold.setAttribute("aria-expanded", String(row.isOpen));
    fold.setAttribute("aria-label", `${row.isOpen ? "Fold" : "Unfold"} ${row.name}`);
    drawn.append(fold);
  }
  const line = span("tree-line", "");
  if (row.key !== "") {
    line.append(span("tree-key", row.key), span("tree-mark", ": "));
  }
  line.append(span(`tree-${row.kind}`, row.value));
  if (row.preview !== "") {
    line.append(span("tree-preview", ` ${row.preview}`));
  }
  if (row.hasComma) {
    line.append(span("tree-mark", ","));
  }
  if (row.count !== "") {
    line.append(span("tree-count", `  ${row.count}`));
  }
  drawn.append(line);
  return drawn;
}

/**
 * A value's entries as a tree that folds, with buttons under it to open and shut all of it.
 *
 * @param value The object whose entries are shown.
 * @param open The paths that are open; the tree changes it as rows fold, so the next tree drawn with it stands the same.
 */
export function drawTree(value: Readonly<Record<string, unknown>>, open: Set<string>): HTMLElement {
  const tree = document.createElement("div");
  tree.className = "tree";
  const rows = document.createElement("div");
  rows.className = "tree-rows";

  const draw = (): void => {
    rows.replaceChildren(...treeRows(value, open).map((row) => drawRow(row, toggle)));
  };
  const toggle = (path: string): void => {
    if (!open.delete(path)) {
      open.add(path);
    }
    draw();
    // The button pressed was drawn again; the one in its place takes the focus it held.
    rows.querySelector<HTMLElement>(`[data-path="${CSS.escape(path)}"]`)?.focus();
  };

  const bar = document.createElement("div");
  bar.className = "tree-bar";
  bar.append(
    button("Expand all", () => {
      for (const path of branchPaths(value)) {
        open.add(path);
      }
      draw();
    }),
    button("Collapse all", () => {
      open.clear();
      draw();
    })
  );
  tree.append(rows, bar);
  draw();
  return tree;
}
