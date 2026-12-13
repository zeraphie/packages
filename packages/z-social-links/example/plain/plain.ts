/**
 * ─ A plain example ─
 *
 * The links drawn with no framework, every service on, each sharing this
 * page: its heading and first paragraph are what the sites are told.
 * Under them, where each link goes. Stopping takes the links away.
 */

import { runExample } from "z-packages-example-helper";
// #region snippet
import SocialLinks from "../../src/index.js";

// #endregion

function need<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`The example has no ${selector}.`);
  }
  return found;
}

runExample(() => {
  const share = need<HTMLElement>(".share");
  const hrefs = need<HTMLElement>(".hrefs");

  // #region snippet
  const links = new SocialLinks(share, {
    email: "someone@example.com",
    telephone: "01234567890",
  });
  links.services.print.enabled = true;
  links.services.email.enabled = true;
  links.services.telephone.enabled = true;
  links.renderLinks();
  // #endregion

  for (const link of share.querySelectorAll("a")) {
    const row = document.createElement("li");
    const name = document.createElement("b");
    name.textContent = link.className;
    row.append(name, link.getAttribute("href") ?? "");
    hrefs.append(row);
  }

  return () => {
    links.destroy();
    hrefs.replaceChildren();
  };
});
