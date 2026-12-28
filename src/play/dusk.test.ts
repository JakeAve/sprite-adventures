import { expect, test } from "vite-plus/test";
import { DUSK, makeDusk } from "./dusk";

const day = { want: "day", entries: 0, clock: 0, calm: false } as const;
const night = { ...day, want: "night" } as const;
const ready = "night";

test("the first light and an arrival's light show at once", () => {
  const dusk = makeDusk();
  expect(dusk(night)).toEqual({ light: "night", part: 0 });
  expect(dusk({ ...day, entries: 1 })).toEqual({ light: "day", part: 0 });
  // Also in the middle of a fade.
  dusk({ ...night, entries: 1, ready });
  expect(dusk({ ...night, entries: 1, clock: 1000 }).part).toBeGreaterThan(0);
  expect(dusk({ ...night, entries: 2, clock: 1000 })).toEqual({ light: "night", part: 0 });
});

test("the next light waits until it is ready, then takes 4 seconds", () => {
  const dusk = makeDusk();
  dusk(day);
  const waiting = { light: "day", next: "night", part: 0 };
  expect(dusk({ ...night, clock: 9000 })).toEqual(waiting);
  expect(dusk({ ...night, clock: 9000, ready: "morning" })).toEqual(waiting);
  expect(dusk({ ...night, clock: 9000, ready })).toEqual(waiting);
  expect(dusk({ ...night, clock: 10000 })).toEqual({ ...waiting, part: 0.25 });
  expect(dusk({ ...night, clock: 11000 })).toEqual({ ...waiting, part: 0.5 });
  expect(dusk({ ...night, clock: 9000 + DUSK })).toEqual({ light: "night", part: 0 });
  expect(DUSK).toBe(4000);
});

test("a change during a fade waits for it to end", () => {
  const dusk = makeDusk();
  dusk(day);
  dusk({ ...night, ready });
  expect(dusk({ ...day, clock: 1000 })).toEqual({ light: "day", next: "night", part: 0.25 });
  expect(dusk({ ...day, clock: 4000 })).toEqual({ light: "night", next: "day", part: 0 });
});

test("a change back before the fade starts drops it", () => {
  const dusk = makeDusk();
  dusk(day);
  dusk(night);
  expect(dusk({ ...day, clock: 100, ready })).toEqual({ light: "day", part: 0 });
});

test("with less motion the next light shows as soon as it is ready", () => {
  const dusk = makeDusk();
  dusk({ ...day, calm: true });
  expect(dusk({ ...night, calm: true })).toEqual({ light: "day", next: "night", part: 0 });
  expect(dusk({ ...night, calm: true, ready })).toEqual({ light: "night", part: 0 });
});
