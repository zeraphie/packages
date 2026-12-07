# Changesets

Each change to a package carries a changeset: a short markdown file
naming the packages it bumps and how far, with a hand-written note. The
notes are the changelog and the release notes, so write them for the
person upgrading, not as a commit message.

Add one with `bunx changeset`. `bun run version-packages` applies them: it bumps
each package, writes its `CHANGELOG.md`, and updates `bun.lock`.
