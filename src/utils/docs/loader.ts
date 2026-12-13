/**
 * ─ The docs pages' loader ─
 *
 * Reads every package's docs pages for the site's content: each Markdown
 * file in `packages/<folder>/docs/`, its runs of Markdown rendered by
 * Astro's own renderer and its markers drawn from the package's API, read
 * once per package from `src/index.ts`. In dev it reads them all again when
 * a docs file or a package's source changes.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import type { Loader, LoaderContext } from "astro/loaders";
import { readApi } from "z-internal-api-reader";

import { codeLanguageOf, type CodeLanguage } from "z-internal-highlight";
import { blockOf, type ApiBlock } from "./blocks.js";
import { parseDocFile } from "./markers.js";

/** A piece of a docs page as the site shows it: rendered Markdown, code for hp-code, or a block from the API. */
export type DocPagePiece =
  | { readonly kind: "markdown"; readonly html: string }
  | { readonly kind: "code"; readonly code: string; readonly language: CodeLanguage }
  | { readonly kind: "block"; readonly block: ApiBlock };

/** A docs page as the site's content holds it. */
export interface DocPageData {
  /** The package's folder under `packages/`. */
  readonly folder: string;
  /** The page's name in its path: its file's name without `.md`. */
  readonly slug: string;
  readonly label: string;
  readonly order: number;
  readonly pieces: readonly DocPagePiece[];
}

// A change to a file under one of these reads the pages again, in dev.
const WATCHED = /\/packages\/[^/]+\/(?:docs|src)\//u;

/** The loader for the docs pages: every package's `docs/*.md`, drawn from its API. */
export function docsLoader(): Loader {
  return {
    name: "package-docs",
    load: async (context) => {
      await loadAll(context);
      const { watcher } = context;
      if (watcher === undefined) {
        return;
      }
      watcher.add(join(fileURLToPath(context.config.root), "packages"));
      const onChange = async (path: string): Promise<void> => {
        if (!WATCHED.test(path.replaceAll("\\", "/"))) {
          return;
        }
        try {
          await loadAll(context);
          context.logger.info("Reloaded the docs pages");
        } catch (error) {
          context.logger.error(`Failed to reload the docs pages: ${(error as Error).message}`);
        }
      };
      for (const event of ["change", "add", "unlink"] as const) {
        watcher.on(event, (path: string) => void onChange(path));
      }
    },
  };
}

async function loadAll(context: LoaderContext): Promise<void> {
  const root = fileURLToPath(context.config.root);
  const packagesDir = join(root, "packages");
  const render = async (markdown: string): Promise<string> =>
    markdown.trim() === "" ? "" : (await context.renderMarkdown(markdown)).html;

  const pages: { id: string; data: DocPageData }[] = [];
  for (const folder of readdirSync(packagesDir)) {
    const docsDir = join(packagesDir, folder, "docs");
    const files = isDir(docsDir) ? readdirSync(docsDir).filter((name) => name.endsWith(".md")) : [];
    if (files.length === 0) {
      continue;
    }
    const model = await readApi(join(packagesDir, folder, "src", "index.ts"));
    for (const name of files) {
      const path = join(docsDir, name);
      const file = relative(root, path).replaceAll("\\", "/");
      const parsed = parseDocFile(readFileSync(path, "utf8"), file);
      const pieces = await Promise.all(
        parsed.chunks.map(async (chunk): Promise<DocPagePiece> => {
          switch (chunk.kind) {
            case "markdown":
              return { kind: "markdown", html: await render(chunk.text) };
            case "code":
              return { kind: "code", code: chunk.code, language: codeLanguageOf(chunk.language) };
            case "marker":
              return { kind: "block", block: await blockOf(chunk, model, file, render) };
          }
        })
      );
      const slug = name.slice(0, -".md".length);
      pages.push({
        id: `${folder}/${slug}`,
        data: { folder, slug, label: parsed.label, order: parsed.order, pieces },
      });
    }
  }

  context.store.clear();
  for (const page of pages) {
    const data = await context.parseData({ id: page.id, data: { ...page.data } });
    context.store.set({ id: page.id, data, digest: context.generateDigest(data) });
  }
}

function isDir(path: string): boolean {
  return statSync(path, { throwIfNoEntry: false })?.isDirectory() ?? false;
}
