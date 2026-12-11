/**
 * ─ In a Lit element ─
 *
 * The sniffer used the way an app's own element would: the element
 * shows what it reads in its shadow root, with the knob panel above,
 * and takes the panel down when it leaves the page.
 */

import { LitElement, html, unsafeCSS } from "lit";
import { customElement, query, state } from "lit/decorators.js";
import { startDemo } from "../shared/demo.js";
import { readingOf } from "../shared/reading.js";
import readingCss from "../shared/reading.css?inline";
// #region snippet
import { BrowserSniffer } from "../../src/index.js";

// #endregion

/**
 * What the sniffer reads, in a Lit element, with the knob panel above it.
 *
 * @cssproperty --example-card - The reading's ground.
 * @cssproperty --example-muted - Its labels, and the names not matched.
 * @cssproperty --example-yes - The names matched.
 */
// #region snippet
@customElement("zbs-example-reading")
export class ExampleReading extends LitElement {
  @state() private sniffer = new BrowserSniffer();
  // #endregion

  static override styles = unsafeCSS(readingCss);

  @query(".knobs") private knobs!: HTMLElement;
  private stop: (() => void) | undefined;

  override firstUpdated(): void {
    this.start();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Put back on the page after it was taken off: its knobs again.
    if (this.hasUpdated) {
      this.start();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stop?.();
    this.stop = undefined;
  }

  private start(): void {
    this.stop = startDemo(this.knobs, (userAgent) => {
      // #region snippet
      this.sniffer = new BrowserSniffer(userAgent);
      // #endregion
    });
  }

  override render() {
    const reading = readingOf(this.sniffer);
    return html`<div class="knobs"></div>
      <section class="reading">
        <dl>
          <dt>browser</dt>
          <dd>${reading.browser}</dd>
          <dt>name</dt>
          <dd>${reading.name}</dd>
          <dt>version</dt>
          <dd>${reading.version}</dd>
        </dl>
        <ul>
          ${reading.names.map(
            ({ name, isMatched }) => html`<li ?data-matched=${isMatched}>${name}</li>`
          )}
        </ul>
        <p class="agent">${reading.userAgent}</p>
      </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "zbs-example-reading": ExampleReading;
  }
}
