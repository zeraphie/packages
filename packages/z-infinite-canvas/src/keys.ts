/**
 * ─ What a key asks for ─
 *
 * A canvas with the focus may be moved from the keyboard: the arrows
 * pan it, plus and minus zoom it, and 0 asks for the whole of it. This
 * says what a key asks; nothing here listens.
 */

/** How keys move a canvas. Everything left out takes the value given. */
export interface KeyOptions {
  /**
   * How far an arrow key pans, in pixels.
   *
   * @default 80
   */
  readonly panPx?: number;
  /**
   * How far an arrow key pans with Shift held, in pixels.
   *
   * @default 320
   */
  readonly fastPanPx?: number;
}

/** The parts of a key event a key is read from. */
export interface KeyInput {
  readonly key: string;
  readonly shiftKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
}

/**
 * What a key asks of a camera: a pan by a distance on screen, a zoom by steps, in for more
 * than 0, the whole of the content, or nothing.
 */
export type KeyIntent =
  | { readonly kind: "pan"; readonly dx: number; readonly dy: number }
  | { readonly kind: "zoom"; readonly steps: number }
  | { readonly kind: "whole" }
  | { readonly kind: "none" };

const NONE: KeyIntent = { kind: "none" };

/**
 * What a key asks of a camera. An arrow moves the view its own way, so the world goes the other;
 * plus or equals zooms a step in and minus a step out; 0 asks for the whole. A key with Ctrl, Alt
 * or the command key held is the browser's, and asks nothing.
 */
export function keyIntent(input: KeyInput, options: KeyOptions = {}): KeyIntent {
  if (input.ctrlKey || input.metaKey || input.altKey) {
    return NONE;
  }
  const { panPx = 80, fastPanPx = 320 } = options;
  const px = input.shiftKey ? fastPanPx : panPx;
  switch (input.key) {
    case "ArrowLeft":
      return { kind: "pan", dx: px, dy: 0 };
    case "ArrowRight":
      return { kind: "pan", dx: -px, dy: 0 };
    case "ArrowUp":
      return { kind: "pan", dx: 0, dy: px };
    case "ArrowDown":
      return { kind: "pan", dx: 0, dy: -px };
    case "+":
    case "=":
      return { kind: "zoom", steps: 1 };
    case "-":
    case "_":
      return { kind: "zoom", steps: -1 };
    case "0":
      return { kind: "whole" };
    default:
      return NONE;
  }
}
