/** The letter that names a character set: lowercase, uppercase, numbers, special characters, whitespace. */
export type PasswordGenSetLetter = "l" | "u" | "n" | "s" | "w";

/** The characters each set holds, by the letter that names it. */
export const CHARACTER_SETS: Readonly<Record<PasswordGenSetLetter, string>> = {
  l: "abcdefghijklmnopqrstuvwxyz",
  u: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  n: "1234567890",
  s: "!@#$%&*?,./|[]{}()",
  w: " ",
};

/** Whether a letter names one of the character sets. */
export function isSetLetter(letter: string): letter is PasswordGenSetLetter {
  return Object.hasOwn(CHARACTER_SETS, letter);
}

/**
 * The keyspace a string of set letters makes: each named set's characters once, in the order named.
 *
 * @throws {RangeError} When `sets` is empty or holds a letter that names no set.
 */
export function keyspaceOf(sets: string): string {
  const letters = [...new Set(sets)];
  if (letters.length === 0) {
    throw new RangeError('A password needs at least one character set, such as "luns".');
  }
  return letters
    .map((letter) => {
      if (!isSetLetter(letter)) {
        throw new RangeError(`"${letter}" names no character set; the sets are l, u, n, s and w.`);
      }
      return CHARACTER_SETS[letter];
    })
    .join("");
}
