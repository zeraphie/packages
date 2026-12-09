/**
 * ─ Finding the packages ─
 *
 * The explorer learns what the repo holds from paths and file contents alone,
 * which the site reads at build time. A package is a folder under `packages/`
 * with a `package.json`; an example is a folder under its `example/` with an
 * `index.html` of its own. Examples come in the order the package's own
 * `example/index.html` links them, so the explorer matches that page.
 */

/** A package the explorer shows: its published name, its version, its folder, and its examples by folder. */
export interface FoundPackage {
  name: string;
  /** The version its manifest gives; undefined when it gives none. */
  version?: string | undefined;
  /** The package's folder under `packages/`. */
  folder: string;
  examples: string[];
  /** Whether its manifest marks it private: internal to the repo, never published. */
  isPrivate: boolean;
}

const MANIFEST_PATH = /^\/packages\/([^/]+)\/package\.json$/u;
const EXAMPLE_PATH = /^\/packages\/([^/]+)\/example\/([^/]+)\/index\.html$/u;
const INDEX_PATH = /^\/packages\/([^/]+)\/example\/index\.html$/u;

// A link from the index page to an example beside it: `./plain/`, `plain/` or `./plain/index.html`.
const EXAMPLE_LINK = /href="(?:\.\/)?([^/"#?]+)\/(?:index\.html)?"/gu;

/**
 * The packages in the repo, each with its examples, from the paths the site read.
 *
 * Packages are in name order. Examples are in the order the package's
 * `example/index.html` links them; one it does not link, or every one when there
 * is no such page, follows in folder order. An example in a folder with no
 * `package.json` belongs to no package and is left out.
 *
 * @param manifests Each `/packages/<folder>/package.json` by its path, as parsed.
 * @param examplePaths Each `/packages/<folder>/example/<example>/index.html`.
 * @param indexPages Each `/packages/<folder>/example/index.html` by its path, as text.
 * @throws {Error} When a path is not one of those, or a manifest has no name.
 */
export function findPackages(
  manifests: Record<string, unknown>,
  examplePaths: readonly string[],
  indexPages: Record<string, string> = {}
): FoundPackage[] {
  const examplesByFolder = new Map<string, string[]>();
  for (const path of examplePaths) {
    const [, folder = "", example = ""] = matchPath(path, EXAMPLE_PATH);
    examplesByFolder.set(folder, [...(examplesByFolder.get(folder) ?? []), example]);
  }

  const linksByFolder = new Map<string, string[]>();
  for (const [path, html] of Object.entries(indexPages)) {
    const [, folder = ""] = matchPath(path, INDEX_PATH);
    linksByFolder.set(folder, linkedExamples(html));
  }

  return Object.entries(manifests)
    .map(([path, manifest]) => {
      const [, folder = ""] = matchPath(path, MANIFEST_PATH);
      return {
        name: nameOf(manifest, path),
        version: versionOf(manifest),
        folder,
        examples: inLinkOrder(examplesByFolder.get(folder) ?? [], linksByFolder.get(folder) ?? []),
        isPrivate: (manifest as { private?: unknown }).private === true,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function linkedExamples(html: string): string[] {
  return [...html.matchAll(EXAMPLE_LINK)].map(([, example = ""]) => example);
}

function inLinkOrder(examples: readonly string[], links: readonly string[]): string[] {
  const rank = (example: string): number => {
    const at = links.indexOf(example);
    return at === -1 ? links.length : at;
  };
  return [...examples].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

function matchPath(path: string, pattern: RegExp): RegExpExecArray {
  const match = pattern.exec(path);
  if (!match) {
    throw new Error(`The explorer read ${path}, where it expected a path like ${pattern.source}.`);
  }
  return match;
}

function versionOf(manifest: unknown): string | undefined {
  const version =
    typeof manifest === "object" && manifest !== null
      ? (manifest as { version?: unknown }).version
      : undefined;
  return typeof version === "string" && version !== "" ? version : undefined;
}

function nameOf(manifest: unknown, path: string): string {
  const name =
    typeof manifest === "object" && manifest !== null
      ? (manifest as { name?: unknown }).name
      : undefined;
  if (typeof name !== "string" || name === "") {
    throw new Error(`${path} has no name; give it a "name" so the explorer can list it.`);
  }
  return name;
}
