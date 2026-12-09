import { describe, expect, test } from "bun:test";

import { ExampleRunner, type LoadEntry } from "../../src/utils/example-runner.js";

/** Entries that hand the runner one start each as they load, logging what runs. */
function entries(runner: ExampleRunner, log: string[]): LoadEntry & { loads: string[] } {
  const loads: string[] = [];
  const load = async (entry: string): Promise<void> => {
    loads.push(entry);
    await Promise.resolve();
    runner.host(() => {
      log.push(`start ${entry}`);
      return () => log.push(`stop ${entry}`);
    });
  };
  return Object.assign(load, { loads });
}

describe("ExampleRunner", () => {
  test("starts a page's entries in order once they have loaded", async () => {
    const runner = new ExampleRunner();
    const log: string[] = [];
    await runner.arrive(["a", "b"], entries(runner, log));
    expect(log).toEqual(["start a", "start b"]);
  });

  test("stops what runs before the next page starts, the last started first", async () => {
    const runner = new ExampleRunner();
    const log: string[] = [];
    const load = entries(runner, log);
    await runner.arrive(["a", "b"], load);
    await runner.arrive(["c"], load);
    expect(log).toEqual(["start a", "start b", "stop b", "stop a", "start c"]);
  });

  test("loads an entry once, and starts it again on every visit", async () => {
    const runner = new ExampleRunner();
    const log: string[] = [];
    const load = entries(runner, log);
    await runner.arrive(["a"], load);
    runner.leave();
    await runner.arrive(["a"], load);
    expect([load.loads, log]).toEqual([["a"], ["start a", "stop a", "start a"]]);
  });

  test("starts nothing for a page left before its entry loaded", async () => {
    const runner = new ExampleRunner();
    const log: string[] = [];
    const load = entries(runner, log);
    const first = runner.arrive(["a"], load);
    const second = runner.arrive(["b"], load);
    await Promise.all([first, second]);
    expect(log).toEqual(["start b"]);
  });

  test("refuses a start handed over while no entry loads", () => {
    const runner = new ExampleRunner();
    expect(() => runner.host(() => () => {})).toThrow(Error);
  });
});
