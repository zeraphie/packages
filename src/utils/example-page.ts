/**
 * ─ Reading an example page ─
 *
 * An example's own `index.html` is what the explorer shows of it, so no
 * second copy is kept. This takes the page apart into what the explorer
 * needs: the body to place in the preview, the heading and words it opens
 * on, the stylesheets the head links, the module scripts the body runs,
 * each as a path from the repo root, and what it says it is made with.
 */

/** An example page taken apart: its body without scripts, its heading and words, the files it loads, and what it is made with. */
export interface ExamplePage {
  /** The page's body, as HTML, without its scripts, heading or words. */
  body: string;
  /** The text of the `<h1>` the body opens on; undefined when it opens on none. */
  title: string | undefined;
  /** The `<p>` right after that heading, as HTML; undefined when there is none. */
  words: string | undefined;
  /** The stylesheets its head links, in order, as paths from the repo root. */
  stylesheets: string[];
  /** The module scripts its body runs, in order, as paths from the repo root. */
  entries: string[];
  /** The framework the page names in its `<meta name="made-with">`, such as `Lit`. */
  madeWith: string;
}

const BODY = /<body[^>]*>([\s\S]*)<\/body>/iu;
const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/giu;
const STYLESHEET = /<link\b[^>]*\brel="stylesheet"[^>]*>/giu;
const MADE_WITH = /<meta\b[^>]*\bname="made-with"[^>]*>/iu;
// The heading a body opens on, and the paragraph right after it.
const OPENING = /^<h1\b[^>]*>([\s\S]*?)<\/h1>\s*(?:<p\b[^>]*>([\s\S]*?)<\/p>)?/iu;
const TAG = /<[^>]*>/gu;

/**
 * Takes an example page apart, its links resolved against the page's own path.
 *
 * @param html The page's text.
 * @param path The page's path from the repo root, such as
 *   `/packages/z-page-turner/example/plain/index.html`.
 * @throws {Error} When the page has no body, a script with no `src` or of another type than
 *   `module`, which the explorer could not run, or no `<meta name="made-with">` naming its
 *   framework.
 */
export function readExamplePage(html: string, path: string): ExamplePage {
  const body = BODY.exec(html)?.[1];
  if (body === undefined) {
    throw new Error(`${path} has no <body>; the explorer shows an example's body.`);
  }

  const entries = [...body.matchAll(SCRIPT)].map(([, attributes = "", inline = ""]) => {
    const src = attributeOf(attributes, "src");
    if (src === undefined || attributeOf(attributes, "type") !== "module" || inline.trim()) {
      throw new Error(
        `${path} has a script the explorer cannot run; give it as <script type="module" src="./entry.ts"></script>.`
      );
    }
    return resolvedFrom(path, src);
  });

  const stylesheets = [...html.matchAll(STYLESHEET)].flatMap(([link]) => {
    const href = attributeOf(link, "href");
    return href === undefined ? [] : [resolvedFrom(path, href)];
  });

  const madeWith = attributeOf(MADE_WITH.exec(html)?.[0] ?? "", "content")?.trim();
  if (!madeWith) {
    throw new Error(
      `${path} does not say what it is made with; give its head <meta name="made-with" content="Lit" />, naming its framework, or Plain.`
    );
  }

  const rest = body.replace(SCRIPT, "").trim();
  const opening = OPENING.exec(rest);
  return {
    body: opening === null ? rest : rest.slice(opening[0].length).trim(),
    title: opening?.[1]?.replace(TAG, "").replace(/\s+/gu, " ").trim(),
    words: opening?.[2]?.replace(/\s+/gu, " ").trim(),
    stylesheets,
    entries,
    madeWith,
  };
}

function attributeOf(tag: string, name: string): string | undefined {
  return new RegExp(`\\b${name}="([^"]*)"`, "u").exec(tag)?.[1];
}

function resolvedFrom(path: string, href: string): string {
  return new URL(href, `file://${path}`).pathname;
}
