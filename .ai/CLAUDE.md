# Packages — CLAUDE.md

Izzy's published JavaScript packages, in one bun workspace: each lives
in `packages/<name>`, builds to `dist`, and is published to npm as
`z-<name>`. The shared base (the workflow, reuse, style, testing and
security, and the stack layers named in `.ai/base.json`) comes from the
ai-usage plugin; this file holds only what is this project's own.
**Local until Izzy asks: never create a remote, push or deploy
unprompted.**

## House rules

- **Every package stands alone.** It is published and installed on its
  own, so it never reaches into another package's folder. What two
  packages share becomes a small workspace package of its own.
- **No runtime dependencies** unless a package makes the case.
- **Every package shows itself in use.** Each example sits in a folder
  of its own under `example/`, with what they share in
  `example/shared/` and an `example/index.html` that links them all;
  they stay out of the published files. A package of helpers that
  draw nothing, such as z-astro-helpers, needs no example: its tests
  and docs show it in use.
- **Release notes are written, not generated.** Each change carries a
  hand-written changeset; commits are history, not changelog.

## Examples and the explorer

- **An example's page is its own index.html.** It opens on an h1 and
  a p, says what it is made with in `<meta name="made-with">` and the
  height of its content once started, without the page's padding, in
  `<meta name="expected-height">`; the explorer shows it as it is,
  with no second copy. A page made with something other than plain
  markup gives its site in `<meta name="made-with-link">`.
- **An example sets its own type and colour on its body.** The
  explorer's preview resets nothing it inherits.
- **An example knows nothing of the explorer.** No Astro event names
  and no explorer imports under `packages/*/example`. An entry hands
  its start to `runExample` from z-packages-example-helper; the start
  returns what stops it: every listener, panel, attachment and root
  gone. It still runs alone from its own page.
- **An example's settings live in its package's slice.** The slice
  is written in `packages/<name>/example/shared/state/slices/`, holds
  its settings under one field named for the package, and is tested.
  An example gets its store from `exampleStore` in
  z-packages-example-helper: the explorer's, which holds every
  package's slice and is kept between visits, or one of its own when
  run alone, kept nowhere. A new slice is added to
  `src/state/store.ts`.
- **The knob panel holds no value.** A value knob gives `read` and
  `change`, both on the slice; the example calls `panel.read()` after
  a change the panel did not make.
- **Knobs come from the package's public options.** A value knob's key
  is the option's path, written as a string, such as `key:
  "turnAnimation.duration"`; the explorer links the knob and the
  option's docs row by it.
- **The site's page scripts wire a visit** through `onPageVisit`,
  never `DOMContentLoaded`, `readyState` or wiring that runs once;
  their listeners take its signal.
- **API docs come only from doc comments:** an option's default in
  `@default`, the events a class sends in `@fires`.
- **A package's docs pages are Markdown** in `packages/<name>/docs`,
  with marker lines for its API; its README points there rather than
  copying tables.
- **An internal package is documented from its public face**, as a
  published one is.
- [prose: the prose rule, in Izzy's words]

## What exists

@CATALOGUE.md

## Where things live

- `packages/<name>/`: one published package, with its own `src/`,
  `tests/`, `example/` (unless it draws nothing), `docs/`,
  `package.json`, `LICENSE` and `mise.toml`.
- `packages/api-reader/` and `packages/knobs/`: internal packages, not
  published. The same folders, an `example/` too, but no `LICENSE`.
- `packages/z-packages-example-helper/`: internal too; what every
  example is run through. It draws no example of its own.
- `src/`: the explorer, the Astro site that shows every package's
  examples and docs.
- `tools/`: scripts that run across the whole repo, the reuse check
  among them.
- Import rules, as `tools/reuse.config.ts` holds them: no package
  takes another's folder: what one needs from another it imports by
  package name.

## Key paths

- `.ai/base.json`: the stack layers and options this project takes
- `mise.toml`: the pinned tool versions, and tasks over the bun scripts (`mise run setup`, `mise run check`)
- `.changeset/`: the changesets waiting for release; their notes become the changelog
- `tools/reuse.config.ts`: the reuse table and the import rules, one
  table for every package
- `.ai/CATALOGUE.md`: what's shared, written by `bun run catalogue`
- `tsconfig.base.json`: the compiler options every package extends
- `tools/build-package.ts`: the bundle every package's `build` script runs, before `tsc` writes its types
- `src/state/store.ts`: the explorer's store, a slice from each
  package, kept in the browser; `src/state/kept.ts` reads it back
- `packages/z-packages-example-helper/src/`: `runExample` and
  `exampleStore`, what every example is run through
- `src/content.config.ts`: the site's content, each package's docs pages
- `packages/<name>/docs/`: a package's docs pages, Markdown
- `.plan/`: local-only research, ADRs and plans (gitignored)
