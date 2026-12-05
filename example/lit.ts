/**
 * ─ In a Lit element ─
 *
 * The page turner used the way an app's own element would: the book
 * and its pages are in the element's template, each page a Lit element
 * with a shadow root, and the element attaches a page turner to the
 * book once it has drawn, takes its event into its own state, hands it
 * the keys it hears, and detaches it when it leaves the page.
 */

import { LitElement, css, html } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import {
  PageTurner,
  type PageTurnerLayoutDetail,
  type PageTurnerShape,
  type PageTurnerTurnDetail,
} from "../src/index.js";

/** What every page of the example shares: its paper, and room to scroll inside itself. */
const sheet = css`
  :host {
    display: block;
    box-sizing: border-box;
    padding: 36px 40px;
    overflow: hidden auto;
    background: var(--example-paper);
    color: var(--example-ink);
  }

  h2 {
    margin: 0 0 14px;
    font-size: 13px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--example-rule);
  }
`;

/**
 * A page of the example book: a heading over whatever is put in it.
 *
 * @slot - The page's contents.
 * @cssproperty --example-paper - The page.
 * @cssproperty --example-ink - Its words.
 * @cssproperty --example-rule - Its heading.
 */
@customElement("zpt-example-page")
export class ExamplePage extends LitElement {
  static override styles = sheet;

  /** The page's heading. */
  @property() heading = "";

  override render() {
    return html`<h2>${this.heading}</h2>
      <slot></slot>`;
  }
}

/**
 * A page that keeps state of its own: a count, and words typed and not kept anywhere else.
 *
 * @cssproperty --example-paper - The page.
 * @cssproperty --example-ink - Its words.
 * @cssproperty --example-rule - Its heading, and the line under its field.
 */
@customElement("zpt-example-notes")
export class ExampleNotes extends LitElement {
  static override styles = [
    sheet,
    css`
      textarea {
        display: block;
        box-sizing: border-box;
        inline-size: 100%;
        block-size: 140px;
        margin-block-end: 14px;
        border: 0;
        border-block-end: 2px solid var(--example-rule);
        background: transparent;
        color: inherit;
        font: inherit;
        resize: none;
      }
    `,
  ];

  @state() private presses = 0;

  override render() {
    return html`<h2>State of its own</h2>
      <textarea aria-label="Notes">Typed here, and kept nowhere else.</textarea>
      <button type="button" @click=${() => this.presses++}>Pressed ${this.presses}</button>`;
  }
}

/**
 * A book in a Lit element: six pages in its template, turned by the page turner, with buttons and
 * the pages shown said in words.
 *
 * @cssproperty --example-paper - The pages.
 * @cssproperty --example-ink - Their words.
 * @cssproperty --example-rule - Their headings.
 * @cssproperty --example-cover - The cover round the book.
 */
@customElement("zpt-example-book")
export class ExampleBook extends LitElement {
  static override styles = css`
    :host {
      --example-paper: #e9d6aa;
      --example-ink: #2b2118;
      --example-rule: #7a4a22;
      --example-cover: #4a2f1f;
      display: block;
    }

    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      margin-block: 8px 28px;
    }

    /* The room the book has: as wide as the element. */
    .room {
      padding: 18px;
    }

    /* The book takes its width from the page turner; its cover is drawn round it. A press on its
       paper gives it focus, so the turning keys reach it. */
    .book {
      block-size: 600px;
      margin-inline: auto;
      outline: none;
      box-shadow: 0 0 0 18px var(--example-cover);
      --zpt-paper: var(--example-paper);
    }
  `;

  @state() private shown = "";
  @state() private shape: PageTurnerShape = "arc";
  @query(".book") private book!: HTMLElement;
  private readonly turner = new PageTurner();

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
    this.say(this.turner.currentPage, this.turner.totalPages);
  }

  private say(currentPage: readonly number[], totalPages: number): void {
    // Pages count from 0; a reader counts from 1.
    const open = currentPage.map((page) => page + 1).join(" and ");
    this.shown = `${currentPage.length === 2 ? "Pages" : "Page"} ${open} of ${totalPages}`;
  }

  private pick(event: Event): void {
    this.shape = (event.target as HTMLSelectElement).value as PageTurnerShape;
    this.turner.set("turnAnimation", { shape: this.shape });
  }

  override render() {
    return html`<nav>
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
      </nav>
      <div class="room">
        <div
          class="book"
          tabindex="0"
          @zpt-turn-end=${({ detail }: CustomEvent<PageTurnerTurnDetail>) =>
            this.say(detail.to, detail.totalPages)}
          @zpt-layout=${({ detail }: CustomEvent<PageTurnerLayoutDetail>) =>
            this.say(detail.currentPage, detail.totalPages)}
        >
          <zpt-example-page heading="You">
            <p>A page with a heading from a property, and this in its slot.</p>
            <label>Name <input type="text" value="Izzy" /></label>
          </zpt-example-page>
          <zpt-example-notes></zpt-example-notes>
          <zpt-example-page heading="The back of that leaf">
            <p>Turn back: the count and the words on the page before are as you left them.</p>
          </zpt-example-page>
          <zpt-example-notes></zpt-example-notes>
          <zpt-example-page heading="A long page">
            ${Array.from({ length: 30 }, (_, line) => html`<p>Line ${line + 1} of a long page.</p>`)}
          </zpt-example-page>
          <zpt-example-page heading="The last page">
            <label>Where <input type="text" placeholder="A place or a link" /></label>
          </zpt-example-page>
        </div>
      </div>`;
  }
}
