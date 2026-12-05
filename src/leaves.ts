/**
 * The leaves that turn between two spreads, in the order they lift. Leaf `n` lies between spread
 * `n - 1` and spread `n`: turning forward lifts the nearest leaf on the right first, turning back
 * the nearest on the left.
 */
export function leavesBetween(from: number, to: number): number[] {
  const leaves: number[] = [];
  for (let leaf = from + 1; leaf <= to; leaf++) {
    leaves.push(leaf);
  }
  for (let leaf = from; leaf > to; leaf--) {
    leaves.push(leaf);
  }
  return leaves;
}
