/**
 * ─ Finding the packages ─
 *
 * The explorer learns what the repo holds from paths and file contents alone,
 * which the site reads at build time. A package is a folder under `packages/`
 * with a `package.json`; an example is a folder under its `example/` with an
 * `index.html` of its own.
 */

/** A package the explorer shows: its published name, and its examples by folder. */
export interface FoundPackage {
  name: string;
  examples: string[];
}

const MANIFEST_PATH = /^\/packages\/([^/]+)\/package\.json$/u;
const EXAMPLE_PATH = /^\/packages\/([^/]+)\/example\/([^/]+)\/index\.html$/u;

/**
 * The packages in the repo, each with its examples, from the paths the site read.
 *
 * Packages are in name order and examples in folder order. An example in a folder
 * with no `package.json` belongs to no package and is left out.
 *
 * @param manifests Each `/packages/<folder>/package.json` by its path, as parsed.
 * @param examplePaths Each `/packages/<folder>/example/<example>/index.html`.
 * @throws {Error} When a path is not one of those, or a manifest has no name.
 */
export function findPackages(
  manifests: Record<string, unknown>,
  examplePaths: readonly string[]
): FoundPackage[] {
  const examplesByFolder = new Map<string, string[]>();
  for (const path of examplePaths) {
    const [, folder = "", example = ""] = matchPath(path, EXAMPLE_PATH);
    examplesByFolder.set(folder, [...(examplesByFolder.get(folder) ?? []), example]);
  }

  return Object.entries(manifests)
    .map(([path, manifest]) => {
      const [, folder = ""] = matchPath(path, MANIFEST_PATH);
      return {
        name: nameOf(manifest, path),
        examples: [...(examplesByFolder.get(folder) ?? [])].sort(),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function matchPath(path: string, pattern: RegExp): RegExpExecArray {
  const match = pattern.exec(path);
  if (!match) {
    throw new Error(`The explorer read ${path}, where it expected a path like ${pattern.source}.`);
  }
  return match;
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
