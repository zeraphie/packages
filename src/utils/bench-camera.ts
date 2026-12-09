/**
 * ─ Where the bench's camera looks ─
 *
 * The bench frames what matters the way izelya.me frames its world: the
 * content fitted to both sides of the window, inside a margin that
 * shrinks on a small screen.
 */

/** A box in the grid's world, by its centre and its size, in the grid's own pixels. */
export interface WorldBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Where the camera looks and how close: a world point at the window's centre, and a zoom. */
export interface CameraFrame {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

// The margin round the framed content, as izelya.me keeps it: 64px, or 9% of the window's
// shorter side when that is less.
const MARGIN = 64;
const MARGIN_SHARE = 0.09;

/**
 * The frame that fits boxes inside a window, scaled by `share`: 1 fills it, less sits short of it.
 * Given a `centre`, the frame looks at that point and fits the boxes round it.
 */
export function frameFor(
  boxes: readonly WorldBox[],
  window: { readonly width: number; readonly height: number },
  share = 1,
  centre?: { readonly x: number; readonly y: number }
): CameraFrame {
  if (boxes.length === 0) {
    return { x: centre?.x ?? 0, y: centre?.y ?? 0, zoom: 1 };
  }
  let left = Math.min(...boxes.map((box) => box.x - box.width / 2));
  let right = Math.max(...boxes.map((box) => box.x + box.width / 2));
  let top = Math.min(...boxes.map((box) => box.y - box.height / 2));
  let bottom = Math.max(...boxes.map((box) => box.y + box.height / 2));
  if (centre !== undefined) {
    // As far each way as the furthest side reaches, so the centre stays in the middle.
    const across = Math.max(centre.x - left, right - centre.x);
    const down = Math.max(centre.y - top, bottom - centre.y);
    [left, right, top, bottom] = [
      centre.x - across,
      centre.x + across,
      centre.y - down,
      centre.y + down,
    ];
  }
  const margin = Math.min(MARGIN, Math.round(Math.min(window.width, window.height) * MARGIN_SHARE));
  const zoom =
    Math.min(
      (window.width - 2 * margin) / (right - left),
      (window.height - 2 * margin) / (bottom - top)
    ) * share;
  return { x: (left + right) / 2, y: (top + bottom) / 2, zoom };
}
