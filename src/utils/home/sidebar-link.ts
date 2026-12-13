/**
 * Opens, in the packages' sidebar, the groups that hold a page, and shuts every other group: so
 * what is picked on the home page is what the sidebar shows open. The sidebar itself is left as
 * it is, open or shut.
 *
 * @param sidebar - The sidebar's element.
 * @param pathname - The picked page's address, as a link's `pathname` has it.
 */
export function openInSidebar(sidebar: HTMLElement, pathname: string): void {
  const row = [...sidebar.querySelectorAll<HTMLAnchorElement>("a.item")].find(
    (each) => each.pathname === pathname
  );
  if (row === undefined) {
    return;
  }
  const holding = new Set<HTMLDetailsElement>();
  for (
    let group = row.closest("details");
    group;
    group = group.parentElement?.closest("details") ?? null
  ) {
    holding.add(group);
  }
  for (const group of sidebar.querySelectorAll("details")) {
    group.open = holding.has(group);
  }
}
