/** One more than the largest number a random byte holds: a keyspace is never this long or longer. */
export const RANDOM_LIMIT = 256;

/** What gives the random bytes: the browser's crypto, or a test's own. */
export type RandomBytes = (bytes: Uint8Array<ArrayBuffer>) => Uint8Array<ArrayBuffer>;

const fromCrypto: RandomBytes = (bytes) => crypto.getRandomValues(bytes);

/**
 * A cryptographically strong random whole number from `min` to `max`, both included. A byte that
 * would favour the low numbers is thrown away and another drawn, so every number is as likely.
 *
 * @throws {RangeError} When the range is empty or holds `RANDOM_LIMIT` numbers or more.
 */
export function randomInteger(min: number, max: number, random: RandomBytes = fromCrypto): number {
  const range = max - min + 1;
  if (!Number.isInteger(min) || !Number.isInteger(max) || range < 1 || range > RANDOM_LIMIT) {
    throw new RangeError(
      `A random number is drawn from 1 to ${RANDOM_LIMIT} whole numbers; ${min} to ${max} is not.`
    );
  }
  // The highest byte that keeps every number as likely; above it, draw again.
  const fair = Math.floor(RANDOM_LIMIT / range) * range;
  const byte = new Uint8Array(1);
  for (;;) {
    const [drawn = 0] = random(byte);
    if (drawn < fair) {
      return min + (drawn % range);
    }
  }
}
