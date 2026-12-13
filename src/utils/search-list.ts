/**
 * ─ A search box and its results ─
 *
 * What the palette and the header's box both do with a field to type
 * in and a list under it: each key typed lists the pages that answer,
 * the arrows move through them, and Enter goes to the marked one.
 */

import { type SearchEntry, searched } from "./search.js";

/** The parts of one search: where it is typed, where its results go, and the words for none. */
export interface SearchParts {
  readonly input: HTMLInputElement;
  readonly results: HTMLElement;
  readonly none: HTMLElement;
}

/**
 * Wires a search's parts until the signal ends, and returns what empties it again.
 *
 * @param base - The site's base path, put before each page's own.
 */
export function wireSearch(
  { input, results, none }: SearchParts,
  entries: readonly SearchEntry[],
  base: string,
  signal: AbortSignal
): () => void {
  let active = 0;

  /** Marks one result as the one Enter goes to, and keeps it in sight. */
  const mark = (at: number): void => {
    const rows = [...results.querySelectorAll("a")];
    active = Math.max(0, Math.min(rows.length - 1, at));
    for (const [each, row] of rows.entries()) {
      row.setAttribute("aria-selected", String(each === active));
    }
    rows[active]?.scrollIntoView({ block: "nearest" });
  };

  /** Lists the pages that answer what is typed. */
  const list = (): void => {
    const found = searched(entries, input.value);
    results.replaceChildren(
      ...found.map((entry) => {
        const row = document.createElement("a");
        row.href = `${base}${entry.path}`;
        row.setAttribute("role", "option");
        // The site's fade, for the marked and hovered row.
        row.className = "colour-fade";
        const title = document.createElement("span");
        title.className = "title";
        title.textContent = entry.title;
        const trail = document.createElement("span");
        trail.className = "trail";
        trail.textContent = entry.trail;
        row.append(title, trail);
        const item = document.createElement("li");
        item.setAttribute("role", "presentation");
        item.append(row);
        return item;
      })
    );
    none.hidden = found.length > 0 || input.value.trim() === "";
    mark(0);
  };

  input.addEventListener("input", list, { signal });
  input.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        mark(active + (event.key === "ArrowDown" ? 1 : -1));
      } else if (event.key === "Enter") {
        event.preventDefault();
        results.querySelectorAll("a")[active]?.click();
      }
    },
    { signal }
  );
  return () => {
    input.value = "";
    list();
  };
}
