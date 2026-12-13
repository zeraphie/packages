/**
 * ─ Running an example ─
 *
 * An example hands its start to runExample, and its start returns what
 * stops it. On the example's own page it starts at once. A page that runs
 * examples itself, and may show one many times without loading its script
 * again, offers a host first: the host is handed each start, and calls it
 * when the example shows and its stop when the example goes. A start
 * that throws leaves a notice on the page in place of nothing.
 */

import { showFailure } from "./failure.js";

/** What sets an example going, returning what stops it: every listener, panel and attachment gone. */
export type ExampleStart = () => () => void;

/** What a page that runs examples offers them: it is handed each example's start, to call itself. */
export type ExampleHost = (start: ExampleStart) => void;

// Kept on the global under a shared symbol, so a host and an example built apart still meet.
const HOST = Symbol.for("z-packages-example-helper:example-host");

interface WithHost {
  [HOST]?: ExampleHost;
}

/** What is told of a start that threw: it says so somewhere, and returns what takes that away. */
export type FailureReport = (error: unknown) => () => void;

/**
 * A start that cannot throw: when the start does, the error is reported in its place, and what
 * the report returns stands in for the example's stop. Whatever the start had set going before
 * it threw is not undone, since only a start that finishes says how.
 */
export function guarded(start: ExampleStart, report: FailureReport): ExampleStart {
  return () => {
    try {
      return start();
    } catch (error) {
      return report(error);
    }
  };
}

// A start that threw still reaches the console, and the page says so where the panel would be.
const onPage: FailureReport = (error) => {
  reportError(error);
  return showFailure(error);
};

/**
 * Runs an example: at once on its own page, or through the host the page offers. A start that
 * throws leaves a notice on the page with the error's words, and the error in the console.
 */
export function runExample(start: ExampleStart): void {
  const host = (globalThis as WithHost)[HOST];
  const safe = guarded(start, onPage);
  if (host === undefined) {
    safe();
  } else {
    host(safe);
  }
}

/** Offers a page's host to the examples it loads from now on; each example's start goes to it. */
export function offerExampleHost(host: ExampleHost): void {
  (globalThis as WithHost)[HOST] = host;
}
