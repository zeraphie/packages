/**
 * ─ PJAX ─
 *
 * 1.x's class, typed: it loads only part of a page on a link's click,
 * with pushstate and history, so a site makes fewer requests and feels
 * faster. Used as it was: made, given its onload functions, then set up.
 */

/** An attribute carried over from the page loaded: each element the selector finds takes its match's. */
export interface PjaxAttribute {
  /** A selector for the elements whose attribute is carried over, matched in order on both pages. */
  selector: string;
  /** The attribute carried over. */
  attribute: string;
}

/** What is carried over from the page loaded, outside the container. */
export interface PjaxReplace {
  /** Selectors for elements whose text is carried over, matched in order on both pages. */
  textContent: string[];
  /** Attributes carried over, matched in order on both pages. */
  attribute: PjaxAttribute[];
}

/**
 * Handles PJAX for a site: it uses pushstate and history to load only a portion of the page,
 * lowering the requests a page makes and so speeding up the user's experience.
 *
 * @example
 * const pjax = new PJAX();
 * pjax.onload(() => console.log("Loaded with pjax"));
 * pjax.setup();
 */
export class PJAX {
  /** The selector of the element swapped for its match on the page loaded. */
  container: string;
  /** The selector of the links that load with pjax. */
  links: string;
  /** What is carried over from the page loaded, outside the container. */
  replace: PjaxReplace;
  /** The functions run when the page loads, and after each pjax request. */
  queue: (() => void)[];
  /** What runs after each pjax request; `onload` sets it to run the queue. */
  afterLoad?: () => void;

  /**
   * Makes the class with a container, links and what is replaced, each the default when it is
   * left out, and an empty function queue.
   *
   * @param container The selector of the element swapped.
   * @param links The selector of the links that load with pjax.
   * @param replace What is carried over from the page loaded, outside the container.
   */
  constructor(container?: string, links?: string, replace?: PjaxReplace) {
    const own = this.constructor as typeof PJAX;
    this.container = container ?? own.DEFAULT_CONTAINER;
    this.links = links ?? own.DEFAULT_LINKS;
    this.replace = replace ?? own.DEFAULT_REPLACE;
    this.queue = [];

    this.linkEvent = this.linkEvent.bind(this);
    this.execQueue = this.execQueue.bind(this);
  }

  /** The default selector for PJAX to replace. */
  static get DEFAULT_CONTAINER(): string {
    return ".body";
  }

  /** The default selector of the links PJAX loads from. */
  static get DEFAULT_LINKS(): string {
    return ".pjax-link";
  }

  /** The default elements whose text or attribute is replaced. */
  static get DEFAULT_REPLACE(): PjaxReplace {
    return {
      textContent: ["title"],
      attribute: [
        { selector: 'meta[name$="title"]', attribute: "content" },
        { selector: 'meta[name$="description"]', attribute: "content" },
        { selector: 'meta[property^="og:"]', attribute: "content" },
        { selector: 'meta[property^="article:"]', attribute: "content" },
        { selector: 'link[rel="canonical"]', attribute: "href" },
      ],
    };
  }

  /**
   * Adds every event listener a site needs to use pjax: the links, and back and forward. Runs the
   * onload functions once.
   */
  setup(): this {
    if (typeof history !== "undefined" && typeof history.pushState === "function") {
      this.addLinkEvent(document.querySelectorAll(this.links));

      window.onpopstate = () => {
        this.request(window.location.href);
      };

      // Make sure the onload functions are fired at least once.
      this.execQueue();
    }

    return this;
  }

  /**
   * Adds the pjax link event to every link given. External links and file links are left out when
   * they are clicked.
   *
   * @param pjaxLinks The links to pjax.
   */
  addLinkEvent(pjaxLinks: NodeListOf<Element> | readonly Element[]): this {
    pjaxLinks.forEach((pjaxLink) => {
      pjaxLink.addEventListener("click", this.linkEvent, true);
    });

    return this;
  }

  /**
   * The pjax link event: loads a valid link with pjax and pushes it to history.
   *
   * @param e The click.
   */
  linkEvent(e: Event): false | undefined {
    const url = (e.currentTarget as HTMLAnchorElement).href;

    if ((this.constructor as typeof PJAX).validPjaxLink(url)) {
      e.stopPropagation();
      e.preventDefault();

      this.request(url);
      history.pushState(null, "", url);

      return false;
    }
    return undefined;
  }

  /**
   * Whether a url is one pjax loads: from the same origin, and not a file.
   *
   * @param url The url.
   */
  static validPjaxLink(url: string): boolean {
    // Invalid if not from the same origin.
    if (!url.includes(window.location.origin)) {
      return false;
    }

    // Invalid if it is a file.
    return !/^.*\.([a-z0-9]+)$/i.test(url);
  }

  /**
   * Makes the pjax request: replaces the title, the attributes and the container, and runs the
   * container's scripts.
   *
   * @param url The url to perform the pjax request to.
   */
  request(url: string): this {
    // Open an ajax get request to the url, requesting the document.
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url);
    xhr.responseType = "document";

    // After loading the document, do the replacing.
    xhr.addEventListener("load", () => {
      const response = xhr.response as Document;

      // Replace all the text content fields.
      for (const selector of this.replace.textContent) {
        const found = response.querySelectorAll(selector);
        document.querySelectorAll(selector).forEach((element, key) => {
          const match = found[key];
          if (match !== undefined) {
            element.textContent = match.textContent;
          }
        });
      }

      // Replace all the attributes.
      for (const { selector, attribute } of this.replace.attribute) {
        const found = response.querySelectorAll(selector);
        document.querySelectorAll(selector).forEach((element, key) => {
          const match = found[key];
          if (match !== undefined) {
            element.setAttribute(attribute, match.getAttribute(attribute) ?? "");
          }
        });
      }

      // Replace the actual content of the page.
      const newPage = response.querySelector(this.container);
      const currentPage = document.querySelector(this.container);
      if (newPage === null || currentPage === null) {
        return;
      }
      currentPage.parentNode?.replaceChild(newPage, currentPage);

      // Add the pjax link event to any new links in the content.
      this.addLinkEvent(document.querySelectorAll(`${this.container} ${this.links}`));

      // Replace all the script tags and execute them.
      document.querySelectorAll(`${this.container} script`).forEach((code) => {
        const script = document.createElement("script");
        script.text = code.textContent ?? "";
        document.head.appendChild(script).remove();
      });

      // Execute the queue.
      if (typeof this.afterLoad === "function") {
        this.afterLoad();
      }
    });

    // Actually send the ajax request.
    xhr.send();

    return this;
  }

  /** Runs the function queue; a function that throws is logged, and the rest still run. */
  execQueue(): this {
    // Guard against improper queues.
    if (!Array.isArray(this.queue) || this.queue.length === 0) {
      return this;
    }

    this.queue.forEach((func) => {
      if (typeof func === "function") {
        try {
          func();
        } catch (e) {
          // oxlint-disable-next-line no-console -- 1.x logs a failed function, and so does 2.x.
          console.log("Failed to execute: ", e, func);
        }
      }
    });

    return this;
  }

  /**
   * Use in place of `window.onload`: the callback fires when the page first loads and after every
   * pjax request.
   *
   * @param callback The callback function.
   */
  onload(callback: () => void): this {
    if (typeof callback === "function") {
      this.queue.push(callback);
    }

    window.onload = this.execQueue;
    this.afterLoad = this.execQueue;

    return this;
  }
}

export default PJAX;
