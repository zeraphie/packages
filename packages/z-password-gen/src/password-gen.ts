/**
 * Password generator class
 *
 * This is a JavaScript version of my PasswordGen PHP library accessible here:
 * https://github.com/zeraphie/passwordGen
 *
 * This does not rely on any outside libraries apart from the browser's
 * crypto object.
 */
export class PasswordGen {
  /** The length of the password generated. */
  length: number;

  /** The characters the password is drawn from. */
  keyspace: string;

  /**
   * Create a new PasswordGen instance and setting the default character
   * groups to be used by this class
   */
  constructor() {
    this.length = this.statics.default_length;
    this.keyspace = "";
    this.generateKeyspace();
  }

  /** The class this instance was made from, for its statics: a subclass's own where it has them. */
  private get statics(): typeof PasswordGen {
    return this.constructor as typeof PasswordGen;
  }

  /**
   * Getter for minimum_length class variable for the minimum length of
   * the password generated
   *
   * @returns The minimum password length
   */
  static get minimum_length(): number {
    return 8;
  }

  /**
   * Getter for maximum_random_integer class variable for the maximum limit of
   * random integer
   *
   * @returns The maximum random integer
   */
  static get maximum_random_integer(): number {
    return 256;
  }

  /**
   * Getter for default_length class variable used to generate the default
   * password length
   *
   * @returns The default password length
   */
  static get default_length(): number {
    return 16;
  }

  /**
   * Getter for default_sets class variable used to generate the keyspace
   *
   * @returns The default sets
   */
  static get default_sets(): string {
    return "luns";
  }

  /**
   * Getter for lowercase_letters set used in generating the keyspace
   *
   * @returns All lower case letters
   */
  static get lowercase_letters(): string {
    return "abcdefghijklmnopqrstuvwxyz";
  }

  /**
   * Getter for uppercase_letters set used in generating the keyspace
   *
   * @returns All upper case letters
   */
  static get uppercase_letters(): string {
    return "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  }

  /**
   * Getter for numbers set used in generating the keyspace
   *
   * @returns All single digits
   */
  static get numbers(): string {
    return "1234567890";
  }

  /**
   * Getter for special_characters set used in generating the keyspace
   *
   * @returns All special characters used
   */
  static get special_characters(): string {
    return "!@#$%&*?,./|[]{}()";
  }

  /**
   * Getter for whitespace set used in generating the keyspace
   *
   * @returns All whitespace characters used
   */
  static get whitespace(): string {
    return " ";
  }

  /**
   * Getter for the character sets used to generate the keyspace, by the
   * letter that names each
   *
   * @returns All character sets
   */
  static get character_sets(): Record<string, string> {
    return {
      l: this.lowercase_letters,
      u: this.uppercase_letters,
      n: this.numbers,
      s: this.special_characters,
      w: this.whitespace,
    };
  }

  /**
   * Test if any elements of an array exist as keys in another array
   *
   * @param needles The needles to search for
   * @param haystack The haystack to search
   * @returns Whether any needles exist as keys in the haystack
   */
  static arrayKeySearch(needles: readonly string[], haystack: object): boolean {
    return needles.some((needle) => Object.hasOwn(haystack, needle));
  }

  /**
   * Generate a cryptographically strong random number between two values
   *
   * @param min The minimum number
   * @param max The maximum number
   * @returns A random whole number from min to max, both included
   * @throws {string} When max is the maximum random integer or more.
   */
  static randomInteger(min: number, max: number): number {
    if (max >= this.maximum_random_integer) {
      // oxlint-disable-next-line no-throw-literal -- 1.x threw this message as a string, and callers may catch it so
      throw `Sorry the maximum is too large\nThe maximum size is ${this.maximum_random_integer}\n`;
    }
    const byteArray = new Uint8Array(1);
    const range = max - min + 1;
    // A byte past the last fair one would favour the low numbers: draw again.
    for (;;) {
      crypto.getRandomValues(byteArray);
      const [byte = 0] = byteArray;
      if (byte < Math.floor(this.maximum_random_integer / range) * range) {
        return min + (byte % range);
      }
    }
  }

  /**
   * Set the length of the password, checking if it's an integer and
   * higher than the minimum required length
   *
   * @param value Length of the generated password
   * @returns The current instance of PasswordGen
   */
  setLength(value = 0): this {
    if (Number.isInteger(value) && value >= this.statics.minimum_length) {
      this.length = value;
    }
    return this;
  }

  /**
   * Set the keyspace of the password generator, checking if it's set and not
   * an empty string
   *
   * @param keyspace The keyspace to be used by the generator
   * @returns The current instance of PasswordGen
   */
  setKeyspace(keyspace = ""): this {
    if (typeof keyspace === "string" && keyspace !== "") {
      if (keyspace.length < this.statics.maximum_random_integer) {
        this.keyspace = keyspace;
      } else {
        // oxlint-disable-next-line no-console -- 1.x said so on the console, and kept its keyspace
        console.log("The keyspace is too long, falling back to default");
      }
    }
    return this;
  }

  /**
   * Generate the keyspace of the password generator using the character
   * groups
   *
   * @param sets Sets to be used for the generator
   * @returns The current instance of PasswordGen
   */
  generateKeyspace(sets: string = this.statics.default_sets): this {
    const groups = this.statics.character_sets;
    const letters = typeof sets === "string" ? sets.split("") : [];
    // Sets that name no group at all fall back to the default sets.
    const named = PasswordGen.arrayKeySearch(letters, groups)
      ? letters
      : this.statics.default_sets.split("");
    // A letter that names no group adds nothing.
    this.keyspace = named
      .map((letter) => (Object.hasOwn(groups, letter) ? groups[letter] : ""))
      .join("");
    if (this.keyspace.length > this.statics.maximum_random_integer) {
      // oxlint-disable-next-line no-console -- 1.x said so on the console, and went back to the default sets
      console.log("The keyspace is too long, falling back to default");
      this.generateKeyspace();
    }
    return this;
  }

  /**
   * Generate the password by selecting a random character from
   * the keyspace generated
   *
   * @returns The generated password
   */
  generatePassword(): string {
    let password = "";
    for (let i = 0; i < this.length; i++) {
      password += this.keyspace[this.statics.randomInteger(0, this.keyspace.length - 1)];
    }
    return password;
  }

  /**
   * The generated password - New one each time this is accessed
   *
   * @returns A new password
   */
  get password(): string {
    return this.generatePassword();
  }
}
