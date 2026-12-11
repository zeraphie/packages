/**
 * ─ Finding the packages ─
 *
 * The explorer learns what the repo holds from paths and file contents alone,
 * which the site reads at build time. A package is a folder under `packages/`
 * with a `package.json`; an example is a folder under its `example/` with an
 * `index.html` of its own. Examples come in the order the package's own
 * `example/index.html` links them, so the explorer matches that page. A
 * package's title and tagline are its manifest's `displayName` and
 * `description`; the packages come most recently released first.
 */

/** The tagline a package shows until its manifest's `description` is written. */
export const TAGLINE_PLACEHOLDER = "[prose: tagline]";

/** A package the explorer shows: its published name, its title and tagline, its version, its folder, and its examples by folder. */
export interface FoundPackage {
  name: string;
  /** Its manifest's `displayName`; made from its name when it gives none. */
  title: string;
  /** Its manifest's `description`; a placeholder when it gives none. */
  tagline: string;
  /** The version its manifest gives; undefined when it gives none. */
  version?: string | undefined;
  /** The day of its last release, as `YYYY-MM-DD`; undefined when it has had none. */
  released?: string | undefined;
  /** The package's folder under `packages/`. */
  folder: string;
  examples: string[];
  /** Whether its manifest marks it private: internal to the repo, never published. */
  isPrivate: boolean;
}

const MANIFEST_PATH = /^\/packages\/([^/]+)\/package\.json$/u;
const EXAMPLE_PATH = /^\/packages\/([^/]+)\/example\/([^/]+)\/index\.html$/u;
const NAME_PREFIX = /^z-(?:internal-)?/u;
const RELEASE_DAY = /^\d{4}-\d{2}-\d{2}$/u;
const INDEX_PATH = /^\/packages\/([^/]+)\/example\/index\.html$/u;

// A link from the index page to an example beside it: `./plain/`, `plain/` or `./plain/index.html`.
const EXAMPLE_LINK = /href="(?:\.\/)?([^/"#?]+)\/(?:index\.html)?"/gu;

/**
 * The packages in the repo, each with its examples, from the paths the site read.
 *
 * Packages are most recently released first: those released the same day, and then those
 * never released, are in name order. Examples are in the order the package's
 * `example/index.html` links them; one it does not link, or every one when there
 * is no such page, follows in folder order. An example in a folder with no
 * `package.json` belongs to no package and is left out.
 *
 * @param manifests Each `/packages/<folder>/package.json` by its path, as parsed.
 * @param examplePaths Each `/packages/<folder>/example/<example>/index.html`.
 * @param indexPages Each `/packages/<folder>/example/index.html` by its path, as text.
 * @param releases The day of each package's last release, as `YYYY-MM-DD`, by its folder.
 * @throws {Error} When a path is not one of those, a manifest has no name, or a release's day
 *   is not written that way.
 */
export function findPackages(
  manifests: Record<string, unknown>,
  examplePaths: readonly string[],
  indexPages: Record<string, string> = {},
  releases: Record<string, string> = {}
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
      const name = nameOf(manifest, path);
      return {
        name,
        title: textOf(manifest, "displayName") ?? titleFromName(name),
        tagline: textOf(manifest, "description") ?? TAGLINE_PLACEHOLDER,
        version: textOf(manifest, "version"),
        released: releaseDay(releases[folder], folder),
        folder,
        examples: inLinkOrder(examplesByFolder.get(folder) ?? [], linksByFolder.get(folder) ?? []),
        isPrivate: (manifest as { private?: unknown }).private === true,
      };
    })
    .sort(byLastRelease);
}

/**
 * A title made from a package's name, for one whose manifest gives none: the `z-` or
 * `z-internal-` it starts with dropped, and each word between hyphens given a capital, so
 * `z-page-turner` is "Page Turner".
 */
export function titleFromName(name: string): string {
  return name
    .replace(NAME_PREFIX, "")
    .split("-")
    .filter((word) => word !== "")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// Days written as `YYYY-MM-DD` sort as text, so the newest release comes first.
function byLastRelease(a: FoundPackage, b: FoundPackage): number {
  if (a.released !== b.released) {
    if (a.released === undefined) {
      return 1;
    }
    if (b.released === undefined) {
      return -1;
    }
    return a.released < b.released ? 1 : -1;
  }
  return a.name.localeCompare(b.name);
}

function releaseDay(day: string | undefined, folder: string): string | undefined {
  if (day !== undefined && !RELEASE_DAY.test(day)) {
    throw new Error(
      `The last release of packages/${folder} is given as "${day}"; write its day as YYYY-MM-DD.`
    );
  }
  return day;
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

function textOf(manifest: unknown, field: string): string | undefined {
  const value =
    typeof manifest === "object" && manifest !== null
      ? (manifest as Record<string, unknown>)[field]
      : undefined;
  return typeof value === "string" && value !== "" ? value : undefined;
}

function nameOf(manifest: unknown, path: string): string {
  const name = textOf(manifest, "name");
  if (name === undefined) {
    throw new Error(`${path} has no name; give it a "name" so the explorer can list it.`);
  }
  return name;
}
