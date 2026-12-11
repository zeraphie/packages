# z-astro-helpers

[prose: what the package is, in Izzy's words]

## Installation

```bash
bun add z-astro-helpers
```

## Usage

In the layout that installs Astro's `ClientRouter`, once for the document:

```astro
<script>
  import { navigate } from "astro:transitions/client";
  import { setNavigate } from "@hexpunk/core";
  import {
    keepThemeAcrossSwaps,
    navigateThroughRouter,
    persistElementsOnce,
    restoreScrollAtOnce,
  } from "z-astro-helpers";

  navigateThroughRouter(setNavigate, navigate);
  keepThemeAcrossSwaps("dark");
  restoreScrollAtOnce();
  persistElementsOnce();
</script>
```

In a page's script, wiring that belongs to each visit:

```astro
<script>
  import { onPageVisit } from "z-astro-helpers";

  onPageVisit((signal) => {
    const button = document.querySelector("button");
    if (button === null) {
      return;
    }
    button.addEventListener("click", () => {}, { signal });
  });
</script>
```

## Docs

The full reference is in the docs: [Router](./docs/router.md).
