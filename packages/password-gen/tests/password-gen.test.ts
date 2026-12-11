import { expect, test } from "bun:test";

import { PasswordGen } from "../src/password-gen.js";
import { keyspaceOf } from "../src/sets.js";

test("starts at 16 characters from lowercase, uppercase, numbers and special characters", () => {
  const generator = new PasswordGen();
  expect(generator.length).toBe(16);
  expect(generator.keyspace).toBe(keyspaceOf("luns"));
  expect(generator.password).toHaveLength(16);
});

test("takes its options when made", () => {
  const generator = new PasswordGen({ length: 24, sets: "n" });
  expect(generator.password).toMatch(/^\d{24}$/u);
});

test("every character comes from the keyspace", () => {
  const generator = new PasswordGen({ length: 64 }).setKeyspace("ab");
  expect(generator.password).toMatch(/^[ab]{64}$/u);
});

test("a new password each time it is read", () => {
  const generator = new PasswordGen({ length: 32 });
  expect(generator.password).not.toBe(generator.password);
});

test("draws each character by its random byte", () => {
  let next = 0;
  const generator = new PasswordGen({ length: 8 }, (into) => {
    into[0] = next++;
    return into;
  }).setKeyspace("abcd");
  expect(generator.generatePassword()).toBe("abcdabcd");
});

test("setters chain", () => {
  const generator = new PasswordGen().setLength(10).generateKeyspace("u");
  expect(generator.password).toMatch(/^[A-Z]{10}$/u);
});

test("a length under 8, or not whole, is refused and the length kept", () => {
  const generator = new PasswordGen();
  expect(() => generator.setLength(7)).toThrow(RangeError);
  expect(() => generator.setLength(12.5)).toThrow(RangeError);
  expect(() => new PasswordGen({ length: 4 })).toThrow(RangeError);
  expect(generator.length).toBe(16);
});

test("an empty keyspace, or one of 256 characters or more, is refused and the keyspace kept", () => {
  const generator = new PasswordGen();
  expect(() => generator.setKeyspace("")).toThrow(RangeError);
  expect(() => generator.setKeyspace("a".repeat(256))).toThrow(RangeError);
  expect(generator.setKeyspace("a".repeat(255)).keyspace).toHaveLength(255);
});

test("sets naming no set are refused", () => {
  expect(() => new PasswordGen().generateKeyspace("q")).toThrow(RangeError);
});
