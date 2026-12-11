/** Whether this browser asks for less motion, so what would glide or slide goes there at once. */
export function isMotionReduced(): boolean {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}
