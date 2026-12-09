/**
 * ─ A docs page's file ─
 *
 * A package's docs page is a plain Markdown file in its `docs/` folder: a
 * little front matter for its label and its place, then Markdown, with a
 * marker line wherever a block is drawn from the package's API, such as
 * `<!-- api table PageTurnerConfig -->`. A marker is an HTML comment, so
 * the file reads cleanly anywhere Markdown is shown. A fenced code block
 * is a piece of its own, for hp-code, and a marker inside one is code.
 */

/** What a marker draws: an export's doc comment, a type's table, a class's members or its events. */
export type BlockKind = "doc" | "table" | "members" | "events";

/** A marker line: what it draws, the exported name it draws from, and its line in the file. */
export interface DocMarker {
  readonly kind: "marker";
  readonly block: BlockKind;
  readonly name: string;
  readonly line: number;
}

/** A run of the file's own Markdown between markers. */
export interface DocMarkdown {
  readonly kind: "markdown";
  readonly text: string;
}

/** A fenced code block: its code, and the language its fence names, empty where it names none. */
export interface DocCode {
  readonly kind: "code";
  readonly code: string;
  readonly language: string;
}

/** A piece of a docs page, in the file's order. */
export type DocChunk = DocMarker | DocMarkdown | DocCode;

/** A docs page's file taken apart: its label, its place among the package's pages, and its pieces. */
export interface DocFile {
  readonly label: string;
  readonly order: number;
  readonly chunks: readonly DocChunk[];
}

/** Thrown for a docs file the site cannot draw, naming the file and the line. */
export class DocFileError extends Error {
  override readonly name = "DocFileError";

  constructor(file: string, line: number, problem: string) {
    super(`${file}:${line}: ${problem}`);
  }
}

const MARKER = /^<!--\s*api\s+(doc|table|members|events)\s+([A-Za-z_$][\w$]*)\s*-->$/u;
const MARKER_START = /^<!--\s*api\b/u;
// A fence opens on three or more backticks or tildes, and closes on at least as many of the same.
const FENCE_OPEN = /^(`{3,}|~{3,})\s*([^\s`]*)/u;
const FENCE = "---";

/**
 * Takes a docs page's file apart: its front matter's label and order, and its Markdown split at
 * each marker line.
 *
 * @param text - The file, as text.
 * @param file - Its path, for the errors.
 * @throws {DocFileError} With no front matter, a label or order missing or wrong, a key it does
 *   not know, a line that starts a marker but is not one, or a code block never closed.
 */
export function parseDocFile(text: string, file: string): DocFile {
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  if (lines[0]?.trim() !== FENCE) {
    throw new DocFileError(
      file,
      1,
      `a docs page opens on front matter: "${FENCE}", then "label:" and "order:".`
    );
  }
  const end = lines.findIndex((line, at) => at > 0 && line.trim() === FENCE);
  if (end === -1) {
    throw new DocFileError(file, 1, `the front matter has no closing "${FENCE}".`);
  }
  const front = frontMatterOf(lines.slice(1, end), file);

  const chunks: DocChunk[] = [];
  let markdown: string[] = [];
  const flush = (): void => {
    if (markdown.some((line) => line.trim() !== "")) {
      chunks.push({ kind: "markdown", text: markdown.join("\n").trim() });
    }
    markdown = [];
  };
  let fence: { mark: string; language: string; code: string[] } | undefined;
  lines.slice(end + 1).forEach((raw, at) => {
    const line = end + 2 + at;
    const trimmed = raw.trim();
    if (fence !== undefined) {
      if (trimmed.startsWith(fence.mark) && trimmed.replaceAll(fence.mark[0] ?? "", "") === "") {
        chunks.push({ kind: "code", code: fence.code.join("\n"), language: fence.language });
        fence = undefined;
      } else {
        fence.code.push(raw);
      }
      return;
    }
    const [, mark, language = ""] = FENCE_OPEN.exec(trimmed) ?? [];
    if (mark !== undefined) {
      flush();
      fence = { mark, language, code: [] };
      return;
    }
    if (!MARKER_START.test(trimmed)) {
      markdown.push(raw);
      return;
    }
    const [, block, name = ""] = MARKER.exec(trimmed) ?? [];
    if (block === undefined) {
      throw new DocFileError(
        file,
        line,
        `"${trimmed}" is not a marker. A marker reads "<!-- api doc|table|members|events Name -->".`
      );
    }
    flush();
    chunks.push({ kind: "marker", block: block as BlockKind, name, line });
  });
  if (fence !== undefined) {
    throw new DocFileError(
      file,
      lines.length,
      `a code block opened with "${fence.mark}" is never closed.`
    );
  }
  flush();
  return { ...front, chunks };
}

function frontMatterOf(lines: readonly string[], file: string): Pick<DocFile, "label" | "order"> {
  let label: string | undefined;
  let order: number | undefined;
  lines.forEach((raw, at) => {
    const line = at + 2;
    if (raw.trim() === "") {
      return;
    }
    const [, key = "", value = ""] = /^([\w-]+):\s*(.*)$/u.exec(raw.trim()) ?? [];
    const plain = value.replace(/^(["'])(.*)\1$/u, "$2");
    if (key === "label" && plain !== "") {
      label = plain;
    } else if (key === "order" && /^-?\d+$/u.test(plain)) {
      order = Number(plain);
    } else {
      throw new DocFileError(
        file,
        line,
        `"${raw.trim()}" is not front matter the site reads: "label:" takes the page's name, "order:" a whole number.`
      );
    }
  });
  if (label === undefined || order === undefined) {
    throw new DocFileError(file, 1, `the front matter needs both "label:" and "order:".`);
  }
  return { label, order };
}
