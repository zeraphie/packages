/**
 * ─ In a Lit element ─
 *
 * The page turner used the way an app's own element would: the book is
 * in the element's shadow root, its pages the README's sections. The
 * element attaches the page turner once it has drawn, shows the knob
 * panel, and takes both down when it leaves the page.
 */

import { LitElement, html, unsafeCSS } from "lit";
import { customElement, query } from "lit/decorators.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import readme from "../../README.md?raw";
import { startDemo } from "../shared/demo.js";
import { markBare } from "../shared/knobs.js";
import { pagesOf } from "../shared/markdown.js";
import readmeBook from "../shared/readme-book.css?inline";
// #region snippet
import { PageTurner } from "../../src/index.js";

// #endregion

/** The README's sections, read once: every book drawn takes the same pages. */
const PAGES = pagesOf(readme);

/**
 * A book of the README in a Lit element, turned by the page turner, with the knob panel above it.
 *
 * @cssproperty --example-paper - The pages.
 * @cssproperty --example-ink - Their words.
 * @cssproperty --example-rule - Their headings.
 * @cssproperty --example-cover - The cover round the book.
 */
// #region snippet
@customElement("zpt-example-book")
export class ExampleBook extends LitElement {
  @query("#book") private book!: HTMLElement;
  private readonly turner = new PageTurner({ pages: ".page" });

  // #endregion
  // The same book styles as the other examples, taken into the shadow root.
  static override styles = unsafeCSS(readmeBook);

  @query(".knobs") private knobs!: HTMLElement;
  private readonly isBare = markBare();
  private stop: (() => void) | undefined;

  // #region snippet
  override firstUpdated(): void {
    this.turner.attach(this.book);
    // #endregion
    this.stop = startDemo(this.turner, this.book, this.knobs);
    // #region snippet
  }
  // #endregion

  override connectedCallback(): void {
    super.connectedCallback();
    // Put back on the page after it was taken off: attached again, with its knobs.
    if (this.hasUpdated) {
      this.turner.attach(this.book);
      this.stop = startDemo(this.turner, this.book, this.knobs);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stop?.();
    this.stop = undefined;
    this.turner.detach();
  }

  override render() {
    return html`<div class="demo" ?data-bare=${this.isBare}>
      <div class="knobs"></div>
      <div class="room">
        <div id="book" tabindex="0">
          ${PAGES.map(
            // Which side of the fold each page lies on, for its CSS to shade it.
            (page, at) =>
              html`<section class="page" data-side=${at % 2 === 0 ? "left" : "right"}>
                ${unsafeHTML(page)}
              </section>`
          )}
        </div>
      </div>
    </div>`;
  }
  // #region snippet
}
// #endregion
