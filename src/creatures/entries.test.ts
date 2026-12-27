import { expect, test } from "vite-plus/test";
import { canWrite, wrap } from "../play/lettering";
import { ENTRIES } from "./entries";
import { SPECIES } from "./species";

const entries = Object.entries(ENTRIES);

test("every creature has an entry, in number order", () => {
  const byNo = Object.entries(SPECIES).sort(([, a], [, b]) => a.no - b.no);
  expect(Object.keys(ENTRIES)).toEqual(byNo.map(([id]) => id));
});

test.each(entries)("%s’s entry fits its page", (_, entry) => {
  expect(wrap(entry, 140).length).toBeLessThanOrEqual(2);
  expect(canWrite(entry)).toBe(true);
  expect(entry).toMatch(/\.$/);
});

test("no two entries are the same", () => {
  expect(new Set(entries.map(([, entry]) => entry)).size).toBe(entries.length);
});
