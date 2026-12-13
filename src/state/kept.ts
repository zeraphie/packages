/**
 * ─ What the store kept ─
 *
 * What a browser kept of the store is read back into the slices as they
 * are now: a value is taken only where the slice still holds one of its
 * kind, so a setting since added keeps its start, and one since gone is
 * left behind. Before the store, each package's knob panel kept its own
 * values, by knob key; those are read the same way, once.
 */

/** The part of the browser's storage the store uses, so a test can hand in its own. */
export type KeptStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type Fields = Readonly<Record<string, unknown>>;

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * What is held now with what was kept laid over it: each kept value where what is held is of its
 * kind, at any depth. Nothing is added that is not held now, and an action is never replaced.
 */
export function fitted<T>(held: T, kept: unknown): T {
  if (!isFields(held) || !isFields(kept)) {
    return held;
  }
  return Object.fromEntries(
    Object.entries(held).map(([key, value]) => {
      const was = kept[key];
      if (isFields(value)) {
        return [key, fitted(value, was)];
      }
      return [key, typeof value !== "function" && typeof was === typeof value ? was : value];
    })
  ) as T;
}

/** A package's knob panel as it kept values before the store: its name, and where each key went. */
interface Earlier {
  /** The name the panel kept its values under. */
  readonly name: string;
  /** The slice's field in the store. */
  readonly field: string;
  /** Where a knob's key sits in that field. */
  path(key: string): readonly string[];
}

const EARLIER: readonly Earlier[] = [
  {
    name: "z-page-turner",
    field: "pageTurner",
    path: (key) => [key.replace("turnAnimation.", "")],
  },
  {
    name: "z-infinite-canvas",
    field: "infiniteCanvas",
    // The switch for the keys was kept as "keys", beside "keys.panPx".
    path: (key) => (key === "keys" ? ["keys", "isOn"] : key.split(".")),
  },
  { name: "z-password-gen", field: "passwordGen", path: (key) => [key] },
  { name: "z-browser-sniffer", field: "browserSniffer", path: (key) => [key] },
  { name: "api-reader", field: "apiReader", path: (key) => ["tags", key] },
  { name: "knobs", field: "knobs", path: (key) => [key === "ringing" ? "isRinging" : key] },
];

// The storage key a panel kept a package's values under.
function earlierKey(name: string): string {
  return `knobs:${name}`;
}

// A value nested under a path: { a: { b: value } } for ["a", "b"].
function nested(path: readonly string[], value: unknown): unknown {
  return path.reduceRight((inner, key) => ({ [key]: inner }), value);
}

// What a panel kept for a package, by knob key; nothing when it kept none or it cannot be read.
function earlierValues(storage: KeptStorage, name: string): Fields {
  try {
    const kept: unknown = JSON.parse(storage.getItem(earlierKey(name)) ?? "{}");
    return isFields(kept) ? kept : {};
  } catch {
    return {};
  }
}

/**
 * What is held now with what the knob panels kept before the store laid over it. A choice of
 * numbers was kept as text, so a number held now takes text that reads as one.
 */
export function withEarlier<T>(held: T, storage: KeptStorage): T {
  return EARLIER.reduce((state, { name, field, path }) => {
    return Object.entries(earlierValues(storage, name)).reduce((taken, [key, value]) => {
      const asNumber = typeof value === "string" && value !== "" ? Number(value) : Number.NaN;
      const once = fitted(taken, { [field]: nested(path(key), value) });
      return Number.isNaN(asNumber) ? once : fitted(once, { [field]: nested(path(key), asNumber) });
    }, state);
  }, held);
}

/** Clears what the knob panels kept before the store, once it has been read. */
export function clearEarlier(storage: KeptStorage): void {
  for (const { name } of EARLIER) {
    storage.removeItem(earlierKey(name));
  }
}
