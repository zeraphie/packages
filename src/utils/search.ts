/**
 * ─ Search ─
 *
 * The site's search looks through a list of its pages, each with its
 * title and the trail that leads to it, and not through their text.
 * Every word typed must be found in a page's title or its trail; the
 * pages whose words are found earliest come first.
 */

/** A page as the search knows it. */
export interface SearchEntry {
  /** The page's own words: a package's title, an example's name, a docs page's label. */
  title: string;
  /** What leads to it, left to right, such as `Packages / Pjax / Examples`. */
  trail: string;
  /** The page's path from the site's base, such as `/z-pjax/plain/`. */
  path: string;
}

/** A package as the search lists it: its group, its title, and its sections of pages in order. */
export interface SearchedPackage {
  readonly group: string;
  readonly title: string;
  readonly sections: readonly {
    readonly label: string;
    readonly links: readonly { readonly label: string; readonly path: string }[];
  }[];
}

/**
 * Every page the search can find, in the site's order: each package, which goes to its first
 * page, then each of its pages. A package with no page is left out, since it has nowhere to go.
 */
export function searchEntries(packages: readonly SearchedPackage[]): SearchEntry[] {
  return packages.flatMap(({ group, title, sections }) => {
    const first = sections.flatMap((section) => section.links)[0];
    if (first === undefined) {
      return [];
    }
    return [
      { title, trail: group, path: first.path },
      ...sections.flatMap((section) =>
        section.links.map((link) => ({
          title: link.label,
          trail: `${group} / ${title} / ${section.label}`,
          path: link.path,
        }))
      ),
    ];
  });
}

/**
 * How well an entry answers some words: the lower the better, and undefined when a word is in
 * neither its title nor its trail. Each word counts by where it is first found, the title read
 * before the trail, so a word in a title beats the same word in a trail. A title that is the
 * words themselves, and nothing more, is best of all.
 */
function scoreOf(entry: SearchEntry, words: readonly string[]): number | undefined {
  const title = entry.title.toLowerCase();
  if (title === words.join(" ")) {
    return -1;
  }
  const text = `${title} ${entry.trail.toLowerCase()}`;
  let score = 0;
  for (const word of words) {
    const at = text.indexOf(word);
    if (at === -1) {
      return undefined;
    }
    score += at;
  }
  return score;
}

/**
 * The entries that answer a query, best first, and in the list's own order where two answer it
 * as well. Letters' case is not counted. A query of no words answers nothing.
 *
 * @param most - The most entries to give back.
 */
export function searched(entries: readonly SearchEntry[], query: string, most = 12): SearchEntry[] {
  const words = query.toLowerCase().split(/\s+/u).filter(Boolean);
  if (words.length === 0) {
    return [];
  }
  return entries
    .flatMap((entry, at) => {
      const score = scoreOf(entry, words);
      return score === undefined ? [] : [{ entry, score, at }];
    })
    .sort((a, b) => a.score - b.score || a.at - b.at)
    .slice(0, most)
    .map(({ entry }) => entry);
}
