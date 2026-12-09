/**
 * ─ The site's content ─
 *
 * The packages' docs pages, read by the site's own loader from each
 * package's `docs/` folder.
 */

import { defineCollection } from "astro:content";
import { z } from "astro/zod";

import { docsLoader, type DocPageData } from "./utils/docs/loader.js";

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: z.custom<DocPageData>() }),
};
