/**
 * ─ A lamp ─
 *
 * A small package's source for the reader's tests to read: a type, its
 * nested group, a union, a class with every kind of member, and a function.
 */

/** How the light falls. */
export type Beam = "wide" | "narrow";

/** How the light fades. */
export interface Fade {
  /**
   * How long a fade takes, in milliseconds.
   *
   * @default 300
   */
  readonly duration: number;
}

/** What a lamp is made with. */
export interface LampConfig {
  /**
   * How the light falls.
   *
   * @default "wide"
   */
  readonly beam?: Beam;
  /** How the light fades. */
  readonly fade?: Partial<Fade>;
  /** The colours it cycles through. */
  readonly colours: readonly string[];
  /** Where it shines. */
  target?: HTMLElement;
  /** Called once it lights. */
  lit(after: number): void;
}

/**
 * A lamp that turns on and off.
 *
 * @fires lamp-on When it lights, with no detail.
 * @fires lamp-off When it goes out.
 */
export class Lamp {
  /** How bright a lamp starts. */
  static readonly brightness = 1;

  private readonly config: LampConfig;

  /**
   * Makes a lamp.
   *
   * @param config - What it is made with.
   */
  constructor(config: LampConfig) {
    this.config = config;
  }

  /**
   * Whether it is lit.
   *
   * @throws With no target.
   */
  get isLit(): boolean {
    return this.config.target !== undefined;
  }

  /**
   * Turns it on.
   *
   * @param after - How long to wait first, in milliseconds.
   */
  on(after?: number): void {
    this.wait(after ?? 0);
  }

  private wait(time: number): number {
    return time;
  }
}

/**
 * Makes a lamp with the usual config.
 *
 * @example lamp().on(200);
 */
export function lamp(): Lamp {
  return new Lamp({ colours: [], lit: () => undefined });
}

/** How many lamps a room holds. */
export const LAMPS_PER_ROOM = 4;
