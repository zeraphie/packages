/**
 * ─ Links to a package's docs pages ─
 *
 * What the explorer writes wherever it links a package's docs pages: the
 * sidebar and the home page read the same labels, order and paths.
 */

/** A docs page as a link needs it: its package's folder, its name in its path, its label and its place. */
export interface DocPageRef {
  readonly folder: string;
  readonly slug: string;
  readonly label: string;
  readonly order: number;
}

/** A link to one of a package's docs pages. */
export interface DocLink {
  /** The words the link reads: the page's label. */
  label: string;
  /** The page's path from the site's base, such as `/z-page-turner/docs/config/`. */
  path: string;
  /** Whether this is the page shown. */
  isCurrent: boolean;
}

/** Every package's docs pages by its folder, each package's in their order, then by label. */
export function docPagesByFolder<Page extends DocPageRef>(
  pages: readonly Page[]
): Map<string, Page[]> {
  const byFolder = new Map<string, Page[]>();
  const sorted = [...pages].sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
  for (const page of sorted) {
    byFolder.set(page.folder, [...(byFolder.get(page.folder) ?? []), page]);
  }
  return byFolder;
}

/** Links to a package's docs pages, in the order given, the one a page shows marked current. */
export function docLinks(pages: readonly DocPageRef[], current?: string): DocLink[] {
  return pages.map((page) => ({
    label: page.label,
    path: `/${page.folder}/docs/${page.slug}/`,
    isCurrent: page.slug === current,
  }));
}
