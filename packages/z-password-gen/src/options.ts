/** What a user of the password generator sets. */
export interface PasswordGenOptions {
  /**
   * How many characters a password has; never fewer than 8.
   *
   * @default 16
   */
  readonly length: number;
  /**
   * The character sets a password is drawn from, a letter for each: `l` lowercase, `u` uppercase,
   * `n` numbers, `s` special characters, `w` whitespace.
   *
   * @default "luns"
   */
  readonly sets: string;
}

/** The fewest characters a password may have. */
export const MINIMUM_LENGTH = 8;

/** The options a password generator starts with. */
export const DEFAULT_OPTIONS: PasswordGenOptions = { length: 16, sets: "luns" };
