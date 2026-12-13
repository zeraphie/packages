/**
 * ─ Reading an example page ─
 *
 * An example's own `index.html` is what the explorer shows of it, so no
 * second copy is kept. This takes the page apart into what the explorer
 * needs: the body to place in the preview, the heading and words it opens
 * on, the stylesheets the head links, the module scripts the body runs,
 * each as a path from the repo root, what it says it is made with, and
 * the height it expects to take once it has started.
 */

/** An example page taken apart: its body without scripts, its heading and words, the files it loads, what it is made with, and its expected height. */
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
  /** The height the example's content takes once it has started, without the page's own padding, from its `<meta name="expected-height">`, such as `636px`. */
  expectedHeight: string;
  /** Where what the page is made with lives, from its `<meta name="made-with-link">`, such as `https://lit.dev`; a plain page has none. */
  madeWithLink?: string;
}

const BODY = /<body[^>]*>([\s\S]*)<\/body>/iu;
const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/giu;
const STYLESHEET = /<link\b[^>]*\brel="stylesheet"[^>]*>/giu;
const MADE_WITH = /<meta\b[^>]*\bname="made-with"[^>]*>/iu;
const EXPECTED_HEIGHT = /<meta\b[^>]*\bname="expected-height"[^>]*>/iu;
const MADE_WITH_LINK = /<meta\b[^>]*\bname="made-with-link"[^>]*>/iu;
// A length a page can be held at before its example draws: a number and an absolute or font unit.
const LENGTH = /^\d+(?:\.\d+)?(?:px|rem|em)$/u;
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
 *   `module`, which the explorer could not run, no `<meta name="made-with">` naming its
 *   framework, no `<meta name="expected-height">` giving its height as a length, or a
 *   `<meta name="made-with-link">` that is not an https address.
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

  const expectedHeight = attributeOf(EXPECTED_HEIGHT.exec(html)?.[0] ?? "", "content")?.trim();
  if (expectedHeight === undefined || !LENGTH.test(expectedHeight)) {
    throw new Error(
      `${path} does not say how tall its example is once started; give its head <meta name="expected-height" content="600px" />, the height of its content without the page's padding, in px, rem or em (it has ${JSON.stringify(expectedHeight ?? "none")}).`
    );
  }

  const madeWithLink = attributeOf(MADE_WITH_LINK.exec(html)?.[0] ?? "", "content")?.trim();
  if (madeWithLink !== undefined && !/^https:\/\/\S+$/u.test(madeWithLink)) {
    throw new Error(
      `${path} gives a made-with link the explorer cannot follow; give its head <meta name="made-with-link" content="https://lit.dev" />, an https address (it has ${JSON.stringify(madeWithLink)}).`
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
    expectedHeight,
    ...(madeWithLink === undefined ? {} : { madeWithLink }),
  };
}

function attributeOf(tag: string, name: string): string | undefined {
  return new RegExp(`\\b${name}="([^"]*)"`, "u").exec(tag)?.[1];
}

function resolvedFrom(path: string, href: string): string {
  return new URL(href, `file://${path}`).pathname;
}
