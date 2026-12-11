/**
 * ─ Social links ─
 *
 * Draws a link for each enabled service inside a wrapper, each sharing
 * what the page is about; the links that share to a site open it in a
 * popup, and print prints the page.
 */

import { excerpt } from "./excerpt.js";
import { ICONS } from "./icons.js";
import {
  opensInPopup,
  shareUrl,
  type SocialLinksOptions,
  type SocialLinksParams,
} from "./params.js";
import { popupFeatures } from "./popup.js";
import {
  servicesToDraw,
  startingServices,
  type SocialLinksService,
  type SocialLinksServiceName,
} from "./services.js";

/** Draws links that share a page to social sites, by email or telephone, or print it. */
export class SocialLinks {
  /** The element the links are drawn in. */
  readonly wrapper: HTMLElement;
  /** What the links share, the options' gaps filled from the page. */
  readonly params: SocialLinksParams;
  /** Every service, enabled or not; set a service's `enabled` or `order` before `renderLinks`. */
  readonly services: Record<SocialLinksServiceName, SocialLinksService>;

  #drawn: HTMLAnchorElement[] = [];
  #listening = new AbortController();

  /**
   * @param wrapper The element the links are drawn in, or a selector for it.
   * @param options What is shared, and where to write or ring.
   * @throws {Error} When the selector matches no element.
   */
  constructor(wrapper: HTMLElement | string, options: SocialLinksOptions = {}) {
    const found = typeof wrapper === "string" ? document.querySelector(wrapper) : wrapper;
    if (!(found instanceof HTMLElement)) {
      throw new Error(`z-social-links found no element for ${String(wrapper)}.`);
    }
    this.wrapper = found;
    this.params = {
      url: options.url || window.location.href,
      title: options.title || SocialLinks.getTitle(),
      text: options.text || SocialLinks.getFirstParagraph(),
      telephone: options.telephone || null,
      email: options.email || null,
    };
    this.services = startingServices();
  }

  /** Draws a link for each enabled service at the end of the wrapper, lowest `order` first. */
  renderLinks(): void {
    const signal = this.#listening.signal;
    for (const service of servicesToDraw(this.services)) {
      const link = this.#linkFor(service);
      this.wrapper.append(link);
      this.#drawn.push(link);

      if (service.name === "print") {
        link.addEventListener(
          "click",
          (event) => {
            event.preventDefault();
            window.print();
          },
          { signal }
        );
      } else if (opensInPopup(service)) {
        link.addEventListener("click", openInPopup, { capture: true, signal });
      }
    }
  }

  /** Takes away every link it drew, and what each listened for. */
  destroy(): void {
    this.#listening.abort();
    this.#listening = new AbortController();
    for (const link of this.#drawn) {
      link.remove();
    }
    this.#drawn = [];
  }

  /** The page's first h1, or else its title, cut to 140 characters; empty when it has neither. */
  static getTitle(): string {
    const heading = document.querySelector("h1") ?? document.querySelector("title");
    return heading instanceof HTMLElement ? excerpt(heading.innerText) : "";
  }

  /** The page's first paragraph, cut to 140 characters; empty when it has none. */
  static getFirstParagraph(): string {
    const paragraph = document.querySelector("p");
    return paragraph instanceof HTMLElement ? excerpt(paragraph.innerText) : "";
  }

  #linkFor(service: SocialLinksService): HTMLAnchorElement {
    const link = document.createElement("a");
    link.className = service.name;
    link.rel = "external nofollow";
    link.setAttribute("href", shareUrl(service, this.params));
    if (opensInPopup(service)) {
      link.target = "_blank";
    }
    link.innerHTML = ICONS[service.name];
    return link;
  }
}

function openInPopup(event: MouseEvent): void {
  event.stopPropagation();
  event.preventDefault();
  const link = event.currentTarget as HTMLAnchorElement;
  window.open(link.getAttribute("href") ?? "", "social sharing", popupFeatures(window.screen));
}
