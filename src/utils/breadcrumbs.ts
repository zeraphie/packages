/**
 * ─ Breadcrumbs ─
 *
 * Where a page sits in the repo, as the header reads it left to right:
 * Packages or Internal, the package, Examples or Docs, and the page.
 * A step with a page of its own is a link: the group goes to the home
 * page, and the page to itself. The package and the section have no
 * page, so they are words only.
 */

/** One step of a page's breadcrumbs. */
export interface Crumb {
  /** The words the step reads. */
  label: string;
  /** Where the step goes, from the site's base, such as `/z-page-turner/plain/`; none for a step with no page of its own. */
  path?: string;
  /** Whether this is the page shown. */
  isCurrent: boolean;
}

/** A package's examples or its docs, as the breadcrumbs need them: its label and its pages' links. */
export interface CrumbSection {
  readonly label: string;
  readonly links: readonly {
    readonly label: string;
    readonly path: string;
    readonly isCurrent: boolean;
  }[];
}

/**
 * The breadcrumbs of a package's page: the package's group, which goes to the home page; the
 * package and the section the page is in, which go nowhere, since neither has a page of its
 * own; and the page, which goes to itself. A place that is no page of the package's stops at the
 * package.
 *
 * @param group - The group the package is in: Packages, or Internal.
 * @param title - The package's title.
 * @param sections - The package's sections in order, the page shown marked current.
 */
export function pageCrumbs(
  group: string,
  title: string,
  sections: readonly CrumbSection[]
): Crumb[] {
  const crumbs: Crumb[] = [
    { label: group, path: "/", isCurrent: false },
    { label: title, isCurrent: false },
  ];
  const section = sections.find((each) => each.links.some((link) => link.isCurrent));
  const page = section?.links.find((link) => link.isCurrent);
  if (section === undefined || page === undefined) {
    return crumbs;
  }
  return [
    ...crumbs,
    { label: section.label, isCurrent: false },
    { label: page.label, path: page.path, isCurrent: true },
  ];
}
