/**
 * ─ In a Lit element ─
 *
 * The page turner used the way an app's own element would: the book is
 * in the element's shadow root, its pages the README's sections, and the
 * element starts the demo once it has drawn, keeps what the book says in
 * its own state, and stops it when it leaves the page.
 */

import { LitElement, html, unsafeCSS } from "lit";
import { customElement, query, state } from "lit/decorators.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import readme from "../../README.md?raw";
import { PageTurner, type PageTurnerShape } from "../../src/index.js";
import { startDemo, type DemoWords } from "../shared/demo.js";
import { SHAPES, SLIDERS, TURNS, markBare } from "../shared/knobs.js";
import { pagesOf } from "../shared/markdown.js";
import readmeBook from "../shared/readme-book.css?inline";

/** The README's sections, read once: every book drawn takes the same pages. */
const PAGES = pagesOf(readme);

/**
 * A book of the README in a Lit element, turned by the page turner, with the demo's controls and
 * what the book says.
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

  @state() private words: DemoWords = { shown: "", drawn: "", heard: "" };
  @query("#book") private book!: HTMLElement;
  private readonly turner = new PageTurner({ pages: ".page" });
  private readonly isBare = markBare();
  private stop: (() => void) | undefined;

  override firstUpdated(): void {
    this.open();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Put back on the page after it was taken off: the demo starts again.
    if (this.hasUpdated) {
      this.open();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stop?.();
    this.stop = undefined;
  }

  private open(): void {
    this.stop = startDemo(this.turner, this.book, (words) => (this.words = words));
  }

  override render() {
    return html`<div class="demo" ?data-bare=${this.isBare}>
      <div class="bar">
        ${TURNS.map(
          ({ label, to }) =>
            html`<button type="button" @click=${() => this.turner.turn(to)}>${label}</button>`
        )}
        <label
          >Shape
          <select
            @change=${(event: Event) =>
              this.turner.set("turnAnimation", {
                shape: (event.target as HTMLSelectElement).value as PageTurnerShape,
              })}
          >
            ${SHAPES.map(({ label, value }) => html`<option value=${value}>${label}</option>`)}
          </select>
        </label>
        ${SLIDERS.map(
          ({ label, key, min, max, step, value }) =>
            html`<label
              >${label}
              <input
                type="range"
                min=${min}
                max=${max}
                step=${step}
                .value=${String(value)}
                @input=${(event: Event) =>
                  this.turner.set("turnAnimation", {
                    [key]: Number((event.target as HTMLInputElement).value),
                  })}
            /></label>`
        )}
        <span>${this.words.shown}</span>
        <span>${this.words.drawn}</span>
        <span>${this.words.heard}</span>
      </div>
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
}
