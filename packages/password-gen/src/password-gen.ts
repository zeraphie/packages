import { DEFAULT_OPTIONS, MINIMUM_LENGTH, type PasswordGenOptions } from "./options.js";
import { RANDOM_LIMIT, randomInteger, type RandomBytes } from "./random.js";
import { keyspaceOf } from "./sets.js";

/**
 * Makes cryptographically strong passwords: each character drawn at random from a keyspace, the
 * characters a password may hold. Every setter returns the generator, so they chain.
 */
export class PasswordGen {
  /** The options a generator starts with where it is given none. */
  static readonly defaults: PasswordGenOptions = DEFAULT_OPTIONS;

  #length: number = DEFAULT_OPTIONS.length;
  #keyspace: string = keyspaceOf(DEFAULT_OPTIONS.sets);
  readonly #random: RandomBytes | undefined;

  /**
   * @param options - Any of the options; the rest are the defaults.
   * @param random - Where the random bytes come from; the browser's crypto when left out.
   * @throws {RangeError} When an option is out of its range, as its setter says.
   */
  constructor(options: Partial<PasswordGenOptions> = {}, random?: RandomBytes) {
    this.#random = random;
    this.setLength(options.length ?? DEFAULT_OPTIONS.length);
    this.generateKeyspace(options.sets ?? DEFAULT_OPTIONS.sets);
  }

  /** How many characters a password has. */
  get length(): number {
    return this.#length;
  }

  /** The characters a password is drawn from. */
  get keyspace(): string {
    return this.#keyspace;
  }

  /** A new password, each time it is read: keep it to use it again. */
  get password(): string {
    return this.generatePassword();
  }

  /**
   * Sets how many characters a password has.
   *
   * @throws {RangeError} When `length` is not a whole number, or is fewer than 8.
   */
  setLength(length: number): this {
    if (!Number.isInteger(length) || length < MINIMUM_LENGTH) {
      throw new RangeError(
        `A password has a whole number of characters, ${MINIMUM_LENGTH} or more; ${length} is not.`
      );
    }
    this.#length = length;
    return this;
  }

  /**
   * Sets the characters a password is drawn from, as they are.
   *
   * @throws {RangeError} When `keyspace` is empty, or holds 256 characters or more.
   */
  setKeyspace(keyspace: string): this {
    if (keyspace === "" || keyspace.length >= RANDOM_LIMIT) {
      throw new RangeError(
        `A keyspace holds 1 to ${RANDOM_LIMIT - 1} characters; this one holds ${keyspace.length}.`
      );
    }
    this.#keyspace = keyspace;
    return this;
  }

  /**
   * Sets the characters a password is drawn from to the character sets named, a letter for each.
   *
   * @param sets - The sets' letters, such as `"luns"`.
   * @throws {RangeError} When `sets` is empty or holds a letter that names no set.
   */
  generateKeyspace(sets: string = DEFAULT_OPTIONS.sets): this {
    this.#keyspace = keyspaceOf(sets);
    return this;
  }

  /** A new password: as many characters as its length, each drawn at random from the keyspace. */
  generatePassword(): string {
    const last = this.#keyspace.length - 1;
    let password = "";
    for (let at = 0; at < this.#length; at++) {
      password += this.#keyspace[randomInteger(0, last, this.#random)];
    }
    return password;
  }
}
