/**
 * ─ In a Lit element ─
 *
 * The password generator used the way an app's own element would: the
 * password is drawn in the element's shadow root, a new one for each
 * knob. The element shows the knob panel once it has drawn, and takes it
 * down when it leaves the page.
 */

import { LitElement, html, unsafeCSS } from "lit";
import { customElement, query } from "lit/decorators.js";
import { startDemo } from "../shared/demo.js";
import { markBare } from "../shared/knobs.js";
import passwordCss from "../shared/password.css?inline";
// #region snippet
import PasswordGen from "../../src/index.js";

// #endregion

/**
 * A password in a Lit element, from the password generator, with the knob panel above it.
 *
 * @cssproperty --example-box - The password's box.
 * @cssproperty --example-edge - Its edge.
 * @cssproperty --example-key - The password itself.
 */
// #region snippet
@customElement("zpg-example-password")
export class ExamplePassword extends LitElement {
  @query(".password") private output!: HTMLOutputElement;
  private readonly generator = new PasswordGen().setLength(16).generateKeyspace("luns");

  // #endregion
  // The same styles as the other examples, taken into the shadow root.
  static override styles = unsafeCSS(passwordCss);

  @query(".knobs") private knobs!: HTMLElement;
  private readonly isBare = markBare();
  private stop: (() => void) | undefined;

  // #region snippet
  override firstUpdated(): void {
    this.output.textContent = this.generator.password;
    // #endregion
    this.stop = startDemo(this.generator, this.output, this.knobs);
    // #region snippet
  }
  // #endregion

  override connectedCallback(): void {
    super.connectedCallback();
    // Put back on the page after it was taken off: its knobs again.
    if (this.hasUpdated) {
      this.stop = startDemo(this.generator, this.output, this.knobs);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stop?.();
    this.stop = undefined;
  }

  override render() {
    return html`<div class="demo" ?data-bare=${this.isBare}>
      <div class="knobs"></div>
      <output class="password" aria-live="polite"></output>
    </div>`;
  }
  // #region snippet
}
// #endregion
