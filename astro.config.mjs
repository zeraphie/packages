/**
 * ─ The package explorer ─
 *
 * The packages docs site: static pages from the root `src/`, served as a
 * project site under izelya.me, so every path sits under `/packages`.
 * It builds to the root `dist/`, apart from each package's own `dist/`.
 */

import { statSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "astro/config";

const BASE = "/packages";
const EXAMPLE_FILE = /\/packages\/[^/]+\/example\//u;

/**
 * Keeps every file of a package's examples whole in the build.
 *
 * A package says it has no side effects, which holds for what it publishes, but the bundler
 * takes that for every file under its folder. An example's scripts run for what they do, so
 * without this the build drops their code and the example's page stays empty.
 */
function examplesKeepSideEffects() {
  return {
    name: "examples-keep-side-effects",
    enforce: /** @type {const} */ ("pre"),
    /** @type {import("vite").Plugin["resolveId"]} */
    async resolveId(source, importer, options) {
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (resolved && EXAMPLE_FILE.test(resolved.id.replaceAll("\\", "/"))) {
        return { ...resolved, moduleSideEffects: true };
      }
      return resolved;
    },
  };
}

/**
 * Serves the repo's own `packages/` files in dev, where the site's base has the same name.
 *
 * The dev server takes `/packages/` off the front of every address as the base, so an address
 * to a package's file, such as an example's script, lost its folder and was not found. An
 * address that names a file under `packages/` gets the base put before it first.
 */
function packagesServedUnderBase() {
  return {
    name: "packages-served-under-base",
    /** @type {import("vite").Plugin["configureServer"]} */
    configureServer(server) {
      // Astro puts its base handling first once the server is made, so this goes in front of it
      // the same way, afterwards.
      return () => {
        server.middlewares.stack.unshift({
          route: "",
          /** @type {import("vite").Connect.NextHandleFunction} */
          handle(request, _response, next) {
            const [pathname = ""] = (request.url ?? "").split("?");
            if (
              pathname.startsWith(`${BASE}/`) &&
              isFile(join(server.config.root, decodeURI(pathname)))
            ) {
              request.url = `${BASE}${request.url}`;
            }
            next();
          },
        });
      };
    },
  };
}

/** @param {string} path */
function isFile(path) {
  return statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;
}

export default defineConfig({
  site: "https://izelya.me",
  base: BASE,
  // The router fetches a page while its link is on screen, so the next page is in hand before the
  // click; a sidebar row is on screen only while the sidebar is open.
  prefetch: { prefetchAll: true, defaultStrategy: "viewport" },
  vite: { plugins: [examplesKeepSideEffects(), packagesServedUnderBase()] },
});
