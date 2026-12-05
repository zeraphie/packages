/** What a key asks of the book. */
export type KeyIntent = "forward" | "back" | "home" | "end";

/** The turning keys as what they ask; null for every other key. */
export function keyIntent(key: string, isShift: boolean): KeyIntent | null {
  if (key === "Home") {
    return "home";
  }
  if (key === "End") {
    return "end";
  }
  if (key === "ArrowRight" || key === "PageDown" || (key === " " && !isShift)) {
    return "forward";
  }
  if (key === "ArrowLeft" || key === "PageUp" || (key === " " && isShift)) {
    return "back";
  }
  return null;
}

/** Whether a key is meant for what it was pressed on: typing in a field, or Space on a button. */
export function isForControl(event: KeyboardEvent): boolean {
  const on = event.composedPath()[0];
  if (!(on instanceof Element)) {
    return false;
  }
  return (
    on.matches("input, textarea, select, [contenteditable]") ||
    (event.key === " " && on.matches("button, a"))
  );
}
