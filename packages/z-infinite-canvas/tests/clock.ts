import type { CameraClock } from "../src/motion.js";

/** A clock of a test's own: it holds the callbacks asked for, and runs them at a time it is given. */
export class TestClock implements CameraClock {
  isReduced = false;
  private waiting: ((time: number) => void)[] = [];

  readonly frame = (callback: (time: number) => void): void => {
    this.waiting.push(callback);
  };

  readonly isMotionReduced = (): boolean => this.isReduced;

  /** Whether a frame has been asked for and not yet run. */
  get isWaiting(): boolean {
    return this.waiting.length > 0;
  }

  /** Runs every callback asked for so far, as one frame at a time. */
  tick(time: number): void {
    const due = this.waiting;
    this.waiting = [];
    for (const callback of due) {
      callback(time);
    }
  }

  /** Runs frames a sixtieth of a second apart from a time until none is asked for; says how many it ran. */
  run(from = 0, most = 2000): number {
    let frames = 0;
    while (this.isWaiting && frames < most) {
      this.tick(from + frames * 16);
      frames += 1;
    }
    return frames;
  }
}
