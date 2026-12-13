/** A position, in whichever space the caller names: the world's units or screen pixels. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

/** The size of the view a camera looks through, in screen pixels. */
export interface ViewSize {
  readonly width: number;
  readonly height: number;
}

/** A box in the world, by its edges: its left and top less than its right and bottom. */
export interface WorldRect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * How much of a view's edges is kept clear, in screen pixels: what a header, a footer or a panel
 * covers. A side left out is 0.
 */
export interface Insets {
  /**
   * How much of the view's top edge is covered.
   *
   * @default 0
   */
  readonly top?: number;
  /**
   * How much of the view's right edge is covered.
   *
   * @default 0
   */
  readonly right?: number;
  /**
   * How much of the view's bottom edge is covered.
   *
   * @default 0
   */
  readonly bottom?: number;
  /**
   * How much of the view's left edge is covered.
   *
   * @default 0
   */
  readonly left?: number;
}
