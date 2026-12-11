/**
 * ─ The popup ─
 *
 * A share opens in a small window of its own, near the middle of the
 * screen, rather than taking the page away.
 */

/** The popup's size. */
export const POPUP_SIZE = { width: 550, height: 420 } as const;

/** The part of the screen the popup is placed by. */
export interface ScreenRoom {
  readonly availWidth: number;
  readonly availHeight: number;
}

/** The popup's features, as `window.open` takes them: its size and place, and no bars. */
export function popupFeatures(screen: ScreenRoom): string {
  const features = {
    width: POPUP_SIZE.width,
    height: POPUP_SIZE.height,
    top: (screen.availHeight - 500) / 2,
    left: (screen.availWidth - 500) / 2,
    location: 0,
    menubar: 0,
    toolbar: 0,
    status: 0,
    scrollbars: 1,
    resizable: 1,
  };
  return Object.entries(features)
    .map(([key, value]) => `${key}=${value}`)
    .join(",");
}
