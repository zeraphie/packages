import { getCollection } from "astro:content";

import { docPagesByFolder } from "./links.js";
import type { DocPageData } from "./loader.js";

/** Every package's docs pages from the site's content, by its folder, each package's in their order. */
export async function docPagesOfSite(): Promise<Map<string, DocPageData[]>> {
  return docPagesByFolder((await getCollection("docs")).map((entry) => entry.data));
}
