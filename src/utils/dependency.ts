/** A package another package depends on, as its manifest names it. */
export interface PackageDependency {
  /** The dependency's package name, such as `zustand`. */
  name: string;
  /** The range of versions asked for, such as `^5.0.0`. */
  range: string;
  /** Whether whoever installs the package must bring it themselves: a peer dependency. */
  isPeer: boolean;
}

/**
 * What a package needs once it is installed, from its manifest: its dependencies, then its peer
 * dependencies, each in the manifest's order. What it needs only to be built or shown is left
 * out, as is one of the repo's own packages taken from the workspace. A package its manifest
 * marks private is never installed, so it is said to need nothing.
 *
 * @param manifest A package.json, as read.
 */
export function packageDependencies(manifest: unknown): PackageDependency[] {
  if (typeof manifest !== "object" || manifest === null) {
    return [];
  }
  const held = manifest as Record<string, unknown>;
  if (held["private"] === true) {
    return [];
  }
  return (["dependencies", "peerDependencies"] as const).flatMap((key) => {
    const group = held[key];
    if (typeof group !== "object" || group === null) {
      return [];
    }
    return Object.entries(group).flatMap(([name, range]) =>
      typeof range === "string" && !range.startsWith("workspace:")
        ? [{ name, range, isPeer: key === "peerDependencies" }]
        : []
    );
  });
}
