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
