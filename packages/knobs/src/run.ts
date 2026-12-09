/**
 * ─ Running an example ─
 *
 * An example hands its start to runExample, and its start returns what
 * stops it. On the example's own page it starts at once. A page that runs
 * examples itself, and may show one many times without loading its script
 * again, offers a host first: the host is handed each start, and calls it
 * when the example shows and its stop when the example goes.
 */

/** What sets an example going, returning what stops it: every listener, panel and attachment gone. */
export type ExampleStart = () => () => void;

/** What a page that runs examples offers them: it is handed each example's start, to call itself. */
export type ExampleHost = (start: ExampleStart) => void;

// Kept on the global under a shared symbol, so a host and an example built apart still meet.
const HOST = Symbol.for("z-internal-knobs:example-host");

interface WithHost {
  [HOST]?: ExampleHost;
}

/** Runs an example: at once on its own page, or through the host the page offers. */
export function runExample(start: ExampleStart): void {
  const host = (globalThis as WithHost)[HOST];
  if (host === undefined) {
    start();
  } else {
    host(start);
  }
}

/** Offers a page's host to the examples it loads from now on; each example's start goes to it. */
export function offerExampleHost(host: ExampleHost): void {
  (globalThis as WithHost)[HOST] = host;
}
