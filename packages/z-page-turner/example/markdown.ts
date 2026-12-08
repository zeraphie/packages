/**
 * ─ A small markdown reader ─
 *
 * Just enough to lay the README out as the pages of the plain example:
 * headings, paragraphs, fenced code, lists and tables, with code in a
 * line. A picture is left out. It reads no more of markdown than the
 * README writes, and has no browser in it.
 */

/** Text made safe to put into HTML. */
function escape(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** A line of text as HTML: what is in backticks as code, the rest as written. */
function inline(text: string): string {
  return escape(text).replace(/`([^`]+)`/gu, "<code>$1</code>");
}

/** A table row's cells, without the bars round them. */
function cells(row: string): string[] {
  return row
    .trim()
    .replace(/^\||\|$/gu, "")
    .split("|")
    .map((cell) => cell.trim());
}

function tableOf(rows: readonly string[]): string {
  const [head = "", , ...body] = rows;
  const heads = cells(head).map((cell) => `<th>${inline(cell)}</th>`);
  const lines = body.map(
    (row) =>
      `<tr>${cells(row)
        .map((cell) => `<td>${inline(cell)}</td>`)
        .join("")}</tr>`
  );
  return `<div class="table"><table><thead><tr>${heads.join("")}</tr></thead><tbody>${lines.join("")}</tbody></table></div>`;
}

/**
 * The README as pages of HTML, one for each second-level heading, in order. What comes before
 * the first of them, the title, leads the first page.
 */
export function pagesOf(markdown: string): string[] {
  const lines = markdown.replaceAll("\r\n", "\n").split("\n");
  const pages: string[] = [];
  let page: string[] = [];
  let hasHeading = false;
  let text: string[] = [];

  const endText = () => {
    if (text.length > 0) {
      page.push(`<p>${inline(text.join(" "))}</p>`);
      text = [];
    }
  };

  /** The lines from `at` on that pass a test, and the line after them. */
  const run = (at: number, isIn: (line: string) => boolean): [string[], number] => {
    let end = at;
    while (end < lines.length && isIn(lines[end] ?? "")) {
      end += 1;
    }
    return [lines.slice(at, end), end];
  };

  let at = 0;
  while (at < lines.length) {
    const line = lines[at] ?? "";
    if (line.startsWith("```")) {
      endText();
      const [code, end] = run(at + 1, (inside) => !inside.startsWith("```"));
      page.push(`<pre><code>${escape(code.join("\n"))}</code></pre>`);
      at = end + 1;
    } else if (line.startsWith("|")) {
      endText();
      const [rows, end] = run(at, (row) => row.startsWith("|"));
      page.push(tableOf(rows));
      at = end;
    } else if (line.startsWith("- ")) {
      endText();
      const [items, end] = run(at, (item) => item.startsWith("- "));
      page.push(`<ul>${items.map((item) => `<li>${inline(item.slice(2))}</li>`).join("")}</ul>`);
      at = end;
    } else if (line.startsWith("## ")) {
      endText();
      // The first heading keeps the title above it; each one after starts a page.
      if (hasHeading) {
        pages.push(page.join(""));
        page = [];
      }
      hasHeading = true;
      page.push(`<h2>${inline(line.slice(3))}</h2>`);
      at += 1;
    } else if (line.startsWith("# ")) {
      endText();
      page.push(`<h1>${inline(line.slice(2))}</h1>`);
      at += 1;
    } else if (line.trim() === "" || line.startsWith("<!--") || line.startsWith("![")) {
      // A blank line parts paragraphs. A comment and a picture are left out: the book is the picture.
      endText();
      at += 1;
    } else {
      text.push(line.trim());
      at += 1;
    }
  }
  endText();
  if (page.length > 0) {
    pages.push(page.join(""));
  }
  return pages;
}
