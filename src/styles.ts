/**
 * ─ The book's styles ─
 *
 * One stylesheet for every book, adopted once by the document or the
 * shadow root a book is in. Colours and the eye's distance are custom
 * properties a user may set on the book: --zpt-perspective,
 * --zpt-shade-colour and --zpt-tint-colour.
 */

/** How far a corner reaches in from the book's edges, in pixels. */
const CORNER_REACH = 72;

const STYLES = `
  .zpt-book {
    position: relative;
    perspective: var(--zpt-perspective, 2400px);
  }

  /* A leaf hangs on the spine and lies on the right until it is turned. */
  .zpt-leaf {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 50%;
    width: 50%;
    z-index: var(--zpt-depth, 0);
    transform-origin: 0 50%;
    transform: rotateY(calc(var(--zpt-turned, 0) * -180deg));
    transform-style: preserve-3d;
  }

  .zpt-face {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    overflow: hidden;
    backface-visibility: hidden;
  }

  .zpt-face[data-side="back"] {
    transform: rotateY(180deg);
  }

  /* The shade on a turning leaf, deepest at the spine. */
  .zpt-face::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: var(--zpt-shade, 0);
    background: linear-gradient(
      to right,
      var(--zpt-shade-colour, rgb(40 25 10)),
      transparent 140%
    );
  }

  .zpt-face[data-side="back"]::after {
    background: linear-gradient(
      to left,
      var(--zpt-shade-colour, rgb(40 25 10)),
      transparent 140%
    );
  }

  /* A corner takes a drag only while it has a leaf to turn. */
  .zpt-corner {
    position: absolute;
    z-index: var(--zpt-depth, 0);
    width: ${CORNER_REACH}px;
    height: ${CORNER_REACH}px;
    pointer-events: none;
    touch-action: none;
  }

  .zpt-corner[data-corner^="t"] {
    top: 0;
  }

  .zpt-corner[data-corner^="b"] {
    bottom: 0;
  }

  .zpt-corner[data-corner$="l"] {
    left: 0;
  }

  .zpt-corner[data-corner$="r"] {
    right: 0;
  }

  .zpt-corner[data-turns] {
    pointer-events: auto;
    cursor: grab;
  }

  .zpt-corner[data-held] {
    cursor: grabbing;
  }

  /* The tint: strongest at the book's own corner, gone at the corner's reach. */
  .zpt-corner::before {
    content: "";
    position: absolute;
    inset: 0;
    opacity: 0;
    transition: opacity 0.15s;
    background: radial-gradient(
      circle at var(--zpt-corner-x) var(--zpt-corner-y),
      var(--zpt-tint-colour, rgb(122 74 34)),
      transparent 70%
    );
  }

  .zpt-corner[data-corner^="t"] {
    --zpt-corner-y: 0%;
  }

  .zpt-corner[data-corner^="b"] {
    --zpt-corner-y: 100%;
  }

  .zpt-corner[data-corner$="l"] {
    --zpt-corner-x: 0%;
  }

  .zpt-corner[data-corner$="r"] {
    --zpt-corner-x: 100%;
  }

  .zpt-corner[data-turns]:hover::before {
    opacity: var(--zpt-corner-tint, 0);
  }

  @media (prefers-reduced-motion: reduce) {
    .zpt-corner {
      display: none;
    }
  }
`;

let sheet: CSSStyleSheet | undefined;

/** Gives a document or a shadow root the book's styles, once. */
export function adoptStyles(root: Document | ShadowRoot): void {
  if (sheet === undefined) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(STYLES);
  }
  if (!root.adoptedStyleSheets.includes(sheet)) {
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  }
}
