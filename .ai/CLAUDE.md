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
  they stay out of the published files.
- **Release notes are written, not generated.** Each change carries a
  hand-written changeset; commits are history, not changelog.

## What exists

@CATALOGUE.md

## Where things live

- `packages/<name>/`: one published package, with its own `src/`,
  `tests/`, `example/`, `package.json`, `LICENSE` and `mise.toml`.
- `tools/`: scripts that run across the whole repo, the reuse check
  among them.
- Import rules, as `tools/reuse.config.ts` holds them: none yet. With
  the second package, a rule keeps each package from taking another's
  folder; what one needs from another it imports by package name.

## Key paths

- `.ai/base.json`: the stack layers and options this project takes
- `mise.toml`: the pinned tool versions, and tasks over the bun scripts (`mise run setup`, `mise run check`)
- `.changeset/`: the changesets waiting for release; their notes become the changelog
- `tools/reuse.config.ts`: the reuse table and the import rules, one
  table for every package
- `.ai/CATALOGUE.md`: what's shared, written by `bun run catalogue`
- `tsconfig.base.json`: the compiler options every package extends
- `.plan/`: local-only research, ADRs and plans (gitignored)
