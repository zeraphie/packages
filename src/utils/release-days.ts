/**
 * ─ When each package was last released ─
 *
 * The explorer lists packages most recently released first. A release's
 * day is the day npm published the package's newest version, asked of
 * the registry as the site builds. A package npm does not hold, an
 * internal one among them, takes the day of the last commit in its
 * folder instead.
 */

import { execFile } from "node:child_process";
import { promisify } from "node:util";

/** A package whose last release is looked up: its published name, its folder, and whether it is private. */
export interface ReleasedPackage {
  name: string;
  folder: string;
  isPrivate: boolean;
}

const REGISTRY = "https://registry.npmjs.org";

// The registry's `time` also says when the package's entry was made and last touched, which are not releases.
const NOT_VERSIONS = new Set(["created", "modified"]);

const run = promisify(execFile);

/**
 * The day npm last published a version of a package, as `YYYY-MM-DD`, from the registry's
 * document for it; undefined when the document lists no published version.
 *
 * @param document The registry's answer for a package, as parsed.
 */
export function lastPublishDay(document: unknown): string | undefined {
  const time =
    typeof document === "object" && document !== null
      ? (document as { time?: unknown }).time
      : undefined;
  if (typeof time !== "object" || time === null) {
    return undefined;
  }
  const published = Object.entries(time)
    .filter(
      (entry): entry is [string, string] =>
        !NOT_VERSIONS.has(entry[0]) && typeof entry[1] === "string"
    )
    .map(([, at]) => at)
    .sort();
  return published.at(-1)?.slice(0, 10);
}

/**
 * The day of each package's last release, as `YYYY-MM-DD`, by its folder: the day npm last
 * published it, or the day of the last commit in its folder when npm does not hold it. A
 * package with neither has no entry.
 *
 * @throws {Error} When the registry cannot be reached or answers with an error, or git cannot be run.
 *
 * @param packages The packages to look up.
 */
export async function releaseDays(
  packages: readonly ReleasedPackage[]
): Promise<Record<string, string>> {
  const days = await Promise.all(
    packages.map(async (found) => {
      const day =
        (found.isPrivate ? undefined : await publishDay(found.name)) ??
        (await commitDay(found.folder));
      return [found.folder, day] as const;
    })
  );
  return Object.fromEntries(
    days.filter((entry): entry is [string, string] => entry[1] !== undefined)
  );
}

async function publishDay(name: string): Promise<string | undefined> {
  const address = `${REGISTRY}/${encodeURIComponent(name)}`;
  const response = await fetch(address).catch((error: unknown) => {
    throw new Error(
      `Could not reach ${address} to ask when ${name} was last published; the explorer needs npm to order its packages, so build it online.`,
      { cause: error }
    );
  });
  if (response.status === 404) {
    return undefined;
  }
  if (!response.ok) {
    throw new Error(
      `${address} answered ${response.status}, where the explorer expected ${name}'s versions or a 404; try the build again.`
    );
  }
  return lastPublishDay(await response.json());
}

async function commitDay(folder: string): Promise<string | undefined> {
  const { stdout } = await run("git", ["log", "-1", "--format=%cs", "--", `packages/${folder}`]);
  return stdout.trim() || undefined;
}
