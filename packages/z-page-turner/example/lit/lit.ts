/**
 * ─ In a Lit element ─
 *
 * The page turner used the way an app's own element would: the book is
 * in the element's shadow root, its pages the README's sections, and the
 * element attaches a page turner to the book once it has drawn, takes
 * its events into its own state, hands it the keys it hears, and
 * detaches it when it leaves the page.
 */

import { LitElement, html, unsafeCSS } from "lit";
import { customElement, query, state } from "lit/decorators.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import readme from "../../README.md?raw";
import { PageTurner, type PageTurnerShape } from "../../src/index.js";
import { pagesOf } from "../shared/markdown.js";
import readmeBook from "../shared/readme-book.css?inline";
import { pagesShown } from "../shared/shown.js";

/** The README's sections, read once: every book drawn takes the same pages. */
const PAGES = pagesOf(readme);

/**
 * A book of the README in a Lit element, turned by the page turner, with buttons and the pages
 * shown said in words.
 *
 * @cssproperty --example-paper - The pages.
 * @cssproperty --example-ink - Their words.
 * @cssproperty --example-rule - Their headings.
 * @cssproperty --example-cover - The cover round the book.
 */
@customElement("zpt-example-book")
export class ExampleBook extends LitElement {
  // The same book styles as the other examples, taken into the shadow root.
  static override styles = unsafeCSS(readmeBook);

  @state() private shown = "";
  @query("#book") private book!: HTMLElement;
  private readonly turner = new PageTurner({ pages: ".page" });

  constructor() {
    super();
    // Keys pressed anywhere in the element turn the book, not only inside the book.
    this.addEventListener("keydown", this.turner.turnOnKeydown);
  }

  override firstUpdated(): void {
    this.open();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Put back on the page after it was taken off: the book is attached again.
    if (this.hasUpdated) {
      this.open();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.turner.detach();
  }

  /** Attaches the page turner to the book the template drew. */
  private open(): void {
    this.turner.attach(this.book);
    this.shown = pagesShown(this.turner.currentPage, this.turner.totalPages);
  }

  private pick(event: Event): void {
    const shape = (event.target as HTMLSelectElement).value as PageTurnerShape;
    this.turner.set("turnAnimation", { shape });
  }

  override render() {
    return html`<div class="bar">
        <button type="button" @click=${() => this.turner.turn("first")}>First</button>
        <button type="button" @click=${() => this.turner.turn("previous")}>Back</button>
        <button type="button" @click=${() => this.turner.turn("next")}>Forward</button>
        <button type="button" @click=${() => this.turner.turn("last")}>Last</button>
        <label
          >Shape
          <select @change=${this.pick}>
            <option value="arc">Arc</option>
            <option value="peel">Peel</option>
          </select>
        </label>
        <span>${this.shown}</span>
      </div>
      <div class="room">
        <div
          id="book"
          tabindex="0"
          @zpt-turn-end=${({ detail }: HTMLElementEventMap["zpt-turn-end"]) =>
            (this.shown = pagesShown(detail.to, detail.totalPages))}
          @zpt-layout=${({ detail }: HTMLElementEventMap["zpt-layout"]) =>
            (this.shown = pagesShown(detail.currentPage, detail.totalPages))}
        >
          ${PAGES.map(
            // Which side of the fold each page lies on, for its CSS to shade it.
            (page, at) =>
              html`<section class="page" data-side=${at % 2 === 0 ? "left" : "right"}>
                ${unsafeHTML(page)}
              </section>`
          )}
        </div>
      </div>`;
  }
}
