/**
 * ─ Running examples from page to page ─
 *
 * The explorer swaps one page's main for the next without loading the page
 * again, so an example's script runs once however often it shows. The
 * runner is the host the examples are offered: it keeps each entry's start
 * from the one time the entry loads, starts them whenever the entry's page
 * shows, and stops them before the page goes.
 */

// The example helper is not a dependency of the site, which takes its file from the repo.
import type { ExampleStart } from "../../packages/z-packages-example-helper/src/run.js";

/** Loads an example's entry script, given its path. */
export type LoadEntry = (entry: string) => Promise<unknown>;

/** Starts and stops the examples on each page the explorer shows, loading each entry only once. */
export class ExampleRunner {
  private readonly starts = new Map<string, ExampleStart[]>();
  private readonly stops: (() => void)[] = [];
  private loading: string | undefined;
  private turn = 0;
  private queue: Promise<void> = Promise.resolve();

  /**
   * Takes an example's start as its entry loads; the host offered to the examples.
   *
   * @throws {Error} When no entry is loading, so the start cannot be told apart from another's.
   */
  readonly host = (start: ExampleStart): void => {
    if (this.loading === undefined) {
      throw new Error("An example handed over its start while no entry was loading.");
    }
    this.starts.get(this.loading)?.push(start);
  };

  /**
   * Stops what runs, then starts the examples of the page that shows, loading an entry the first
   * time only. A page that goes before its entries have loaded starts nothing.
   */
  arrive(entries: readonly string[], load: LoadEntry): Promise<void> {
    this.leave();
    const turn = this.turn;
    this.queue = this.queue.then(async () => {
      for (const entry of entries) {
        if (!this.starts.has(entry)) {
          this.starts.set(entry, []);
          this.loading = entry;
          try {
            await load(entry);
          } finally {
            this.loading = undefined;
          }
        }
        if (turn !== this.turn) {
          return;
        }
        for (const start of this.starts.get(entry) ?? []) {
          this.stops.push(start());
        }
      }
    });
    return this.queue;
  }

  /** Stops every example that runs, the last started first. */
  leave(): void {
    this.turn += 1;
    for (const stop of this.stops.splice(0).reverse()) {
      stop();
    }
  }
}
