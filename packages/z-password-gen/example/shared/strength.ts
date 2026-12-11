/**
 * How strong a password is, in bits: how many guesses, as a power of two, it takes to try every
 * password of its length from its keyspace. Whole bits, rounded down.
 */
export function strengthOf(length: number, keyspaceSize: number): number {
  return Math.floor(length * Math.log2(keyspaceSize));
}
