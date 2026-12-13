import type { KeptStorage } from "../../src/state/kept.js";

/** A storage in memory, holding what it is started with, and showing all it holds. */
export function memoryStorage(
  start: Record<string, string> = {}
): KeptStorage & { all(): Record<string, string> } {
  const held = new Map(Object.entries(start));
  return {
    getItem: (key) => held.get(key) ?? null,
    setItem: (key, value) => void held.set(key, value),
    removeItem: (key) => void held.delete(key),
    all: () => Object.fromEntries(held),
  };
}
