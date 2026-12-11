import { afterEach, expect, spyOn, test } from "bun:test";

import PasswordGenDefault, { PasswordGen } from "../src/index.js";

const LUNS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890!@#$%&*?,./|[]{}()";

/** Has the browser's crypto hand out these bytes, one per draw, in order. */
function bytes(...values: number[]): void {
  const queue = [...values];
  spyOn(crypto, "getRandomValues").mockImplementation(
    <T extends ArrayBufferView | null>(into: T) => {
      (into as unknown as Uint8Array)[0] = queue.shift() ?? 0;
      return into;
    }
  );
}

afterEach(() => {
  // A spy made in one test is put back before the next.
  (crypto.getRandomValues as unknown as { mockRestore?: () => void }).mockRestore?.();
});

test("is the default export, as in 1.x", () => {
  expect(PasswordGenDefault).toBe(PasswordGen);
});

test("starts at 16 characters from lowercase, uppercase, numbers and special characters", () => {
  const generator = new PasswordGen();
  expect(generator.length).toBe(16);
  expect(generator.keyspace).toBe(LUNS);
  expect(generator.password).toHaveLength(16);
});

test("the statics are as in 1.x", () => {
  expect(PasswordGen.minimum_length).toBe(8);
  expect(PasswordGen.maximum_random_integer).toBe(256);
  expect(PasswordGen.default_length).toBe(16);
  expect(PasswordGen.default_sets).toBe("luns");
  expect(Object.keys(PasswordGen.character_sets)).toEqual(["l", "u", "n", "s", "w"]);
});

test("sets join in the order named", () => {
  expect(new PasswordGen().generateKeyspace("nw").keyspace).toBe("1234567890 ");
});

test("sets naming no group fall back to the default sets", () => {
  expect(new PasswordGen().generateKeyspace("xyz").keyspace).toBe(LUNS);
  expect(new PasswordGen().generateKeyspace("").keyspace).toBe(LUNS);
});

test("a letter that names no group adds nothing", () => {
  expect(new PasswordGen().generateKeyspace("nx").keyspace).toBe("1234567890");
});

test("a keyspace grown past the limit falls back to the default sets", () => {
  const log = spyOn(console, "log").mockImplementation(() => undefined);
  expect(new PasswordGen().generateKeyspace("l".repeat(10)).keyspace).toBe(LUNS);
  expect(log).toHaveBeenCalledTimes(1);
  log.mockRestore();
});

test("every character comes from the keyspace", () => {
  const generator = new PasswordGen().setLength(64).setKeyspace("ab");
  expect(generator.password).toMatch(/^[ab]{64}$/u);
});

test("a new password each time it is read", () => {
  const generator = new PasswordGen().setLength(32);
  expect(generator.password).not.toBe(generator.password);
});

test("setters chain", () => {
  const generator = new PasswordGen().setLength(10).generateKeyspace("u");
  expect(generator.password).toMatch(/^[A-Z]{10}$/u);
});

test("a length under 8, or not whole, is ignored", () => {
  const generator = new PasswordGen();
  generator.setLength(7).setLength(12.5).setLength();
  expect(generator.length).toBe(16);
});

test("an empty keyspace is ignored, and one of 256 characters or more is logged and ignored", () => {
  const log = spyOn(console, "log").mockImplementation(() => undefined);
  const generator = new PasswordGen().setKeyspace("").setKeyspace("a".repeat(256));
  expect(generator.keyspace).toBe(LUNS);
  expect(log).toHaveBeenCalledTimes(1);
  expect(generator.setKeyspace("a".repeat(255)).keyspace).toHaveLength(255);
  log.mockRestore();
});

test("a byte falls into the range by its remainder", () => {
  bytes(7, 13);
  expect(PasswordGen.randomInteger(0, 9)).toBe(7);
  expect(PasswordGen.randomInteger(0, 9)).toBe(3);
});

test("a byte past the last fair one is thrown away and another drawn", () => {
  // Ten numbers: bytes 250 to 255 would favour 0 to 5.
  bytes(250, 255, 4);
  expect(PasswordGen.randomInteger(0, 9)).toBe(4);
});

test("draws each character by its random byte", () => {
  bytes(0, 1, 2, 3, 4, 5, 6, 7);
  expect(new PasswordGen().setKeyspace("abcd").setLength(8).generatePassword()).toBe("abcdabcd");
});

test("every number of a range comes up", () => {
  const seen = new Set<number>();
  for (let draw = 0; draw < 2000; draw++) {
    seen.add(PasswordGen.randomInteger(0, 9));
  }
  expect([...seen].toSorted()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test("a maximum of 256 or more is thrown as a message, as in 1.x", () => {
  expect(() => PasswordGen.randomInteger(0, 256)).toThrow("Sorry the maximum is too large");
});
