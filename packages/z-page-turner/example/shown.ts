/** The pages lying open, said as a reader counts them, from 1: "Pages 5 and 6 of 12". */
export function pagesShown(currentPage: readonly number[], totalPages: number): string {
  const open = currentPage.map((page) => page + 1).join(" and ");
  return `${currentPage.length === 2 ? "Pages" : "Page"} ${open} of ${totalPages}`;
}
