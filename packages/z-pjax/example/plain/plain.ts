/**
 * ─ A plain example ─
 *
 * PJAX with no framework, over three small pages beside the example.
 * Each link loads its page into the frame: the page's section is swapped
 * in, and its title and tone carried over, and the onload queue runs.
 *
 * The example asks for each page with `request` rather than `setup`, so
 * the address stays as it is and the example can sit inside another
 * page; `setup` would push each page to history. Stopping lets go of the
 * links, gives the window its onload back and takes the panel away.
 */

import { KnobPanel, type KnobGroup } from "z-internal-knobs";
import { runExample } from "z-packages-example-helper";
import one from "./pages/one.html?url";
import three from "./pages/three.html?url";
import two from "./pages/two.html?url";
// #region snippet
import PJAX from "../../src/index.js";

// #endregion

/** Each page beside the example, by the name its link carries. */
const PAGES: Readonly<Record<string, string>> = { one, two, three };

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`The example has no ${selector}.`);
  }
  return found;
}

/** The example's own event, sent on the frame each time the onload queue runs. */
const HEARD = "example-onload";

/** A page's full address, by the name its link carries. */
function pageUrl(page: string): string {
  return new URL(PAGES[page] ?? "", location.href).href;
}

runExample(() => {
  const frame = need<HTMLElement>("#pjax-frame");
  const knobs = need<HTMLElement>(".knobs");
  const title = need<HTMLElement>("#pjax-title");
  const windowOnload = window.onload;

  for (const link of frame.querySelectorAll<HTMLAnchorElement>("a[data-page]")) {
    link.href = pageUrl(link.dataset["page"] ?? "");
  }

  let loads = 0;
  // #region snippet
  const pjax = new PJAX("#pjax-page", ".pjax-link", {
    textContent: ["#pjax-title"],
    attribute: [{ selector: "#pjax-frame", attribute: "data-tone" }],
  });

  pjax.onload(() => {
    loads += 1;
  });
  // #endregion
  // The example says each run of the queue on the frame, for the panel's log to hear.
  pjax.onload(() => frame.dispatchEvent(new CustomEvent(HEARD, { detail: loads })));

  // Each link loads its page with no push to history; see the note at the top.
  const onClick = (event: MouseEvent): void => {
    const link = (event.target as Element).closest<HTMLAnchorElement>(pjax.links);
    if (link !== null && link.origin === location.origin) {
      event.preventDefault();
      pjax.request(link.href);
    }
  };
  frame.addEventListener("click", onClick);
  pjax.execQueue();

  const groups: KnobGroup[] = [
    {
      name: "Request",
      knobs: [
        {
          kind: "action",
          label: "Request",
          actions: [
            { label: "One", run: () => pjax.request(pageUrl("one")) },
            { label: "Two", run: () => pjax.request(pageUrl("two")), isMain: true },
            { label: "Three", run: () => pjax.request(pageUrl("three")) },
          ],
        },
      ],
    },
    {
      name: "State",
      knobs: [
        { kind: "readout", label: "Title", read: () => title.textContent ?? "" },
        { kind: "readout", label: "Tone", read: () => frame.dataset["tone"] ?? "" },
        { kind: "readout", label: "Onload ran", read: () => `${loads} times` },
      ],
    },
    {
      name: "Onload",
      knobs: [
        {
          kind: "log",
          label: "Onload",
          target: frame,
          events: [HEARD],
          say: () => `onload ran: ${title.textContent ?? ""}`,
        },
      ],
    },
  ];
  const panel = new KnobPanel({ name: "z-pjax", groups });
  panel.show(knobs);

  return () => {
    panel.remove();
    frame.removeEventListener("click", onClick);
    window.onload = windowOnload;
  };
});
