import { expect, test } from "vite-plus/test";
import { EGG_STEPS } from "../creatures/breeding";
import { create, type Creature } from "../creatures/creature";
import { noDayCare, readDayCare } from "./day-care";
import { BadSave } from "./save";

const one = (level: number): Creature => create("minnet", level, () => 0.5);
const egg = (steps = 9): Creature => ({ ...one(1), hp: 0, egg: steps });
const [a, b, c] = [one(5), one(6), one(7)];
const at = (creature: unknown, steps: unknown = 3) => ({ creature, steps });

test("each empty day care is its own", () => {
  noDayCare().left.push({ creature: a, steps: 0 });
  expect(noDayCare()).toEqual({ left: [], egg: null });
});

test.each<[string, object, object, Creature[], number]>([
  ["two and an egg", { left: [at(a), at(b)], egg: egg() }, {}, [], 0],
  ["nobody", { left: [], egg: null }, {}, [], 0],
  ["no egg field", { left: [at(a)] }, { egg: null }, [], 0],
  ["a third", { left: [at(a), at(b), at(c)], egg: null }, { left: [at(a), at(b)] }, [c], 1],
  [
    "an egg among those left",
    { left: [at(egg()), at(a), at(b)], egg: null },
    { left: [at(a), at(b)] },
    [egg()],
    1,
  ],
  ["an egg that isn’t one", { left: [at(a)], egg: b }, { egg: null }, [b], 1],
  [
    "all of these at once",
    { left: [at(a), at(egg()), at(b), at(c)], egg: one(8) },
    { left: [at(a), at(b)], egg: null },
    [egg(), c, one(8)],
    1,
  ],
  [
    "damaged creatures",
    { left: [at({ ...a, hp: 5000 })], egg: { ...egg(), egg: "x", hp: 4 } },
    { left: [at(a)], egg: egg(EGG_STEPS) },
    [],
    3,
  ],
])("reads %s", (_, raw, change, extra, right) => {
  const repairs: string[] = [];
  const read = readDayCare(raw, repairs);
  expect(read).toStrictEqual({ dayCare: { ...raw, ...change }, extra });
  expect(repairs).toHaveLength(right);
  const again: string[] = [];
  expect(readDayCare(JSON.parse(JSON.stringify(read.dayCare)), again).dayCare).toEqual(
    read.dayCare,
  );
  expect(again).toEqual([]);
});

test.each<[unknown, number]>([
  [undefined, 0],
  [null, 0],
  ["5", 0],
  [NaN, 0],
  [-1, 0],
  [2.6, 3],
  [Infinity, Number.MAX_SAFE_INTEGER],
])("steps of %j become %d", (steps, right) => {
  const repairs: string[] = [];
  const { left } = readDayCare({ left: [{ creature: a, steps }] }, repairs).dayCare;
  expect([left, repairs]).toEqual([[at(a, right)], ["steps of minnet"]]);
});

test.each<[string, unknown, boolean]>([
  ["null", null, false],
  ["a list", [], false],
  ["no list of who is left", { egg: null }, false],
  ["nobody in a place", { left: [null] }, false],
  ["a place with no creature", { left: [{ steps: 1 }] }, false],
  ["an egg that isn’t a creature", { left: [], egg: 5 }, false],
  ["an unknown field", { left: [], egg: null, price: 1 }, true],
  ["an unknown field of a place", { left: [{ ...at(a), since: 1 }] }, true],
  ["an unknown species", { left: [at({ ...a, species: "moonling" })] }, true],
])("refuses %s", (_, raw, newer) => {
  let error: unknown;
  try {
    readDayCare(raw, []);
  } catch (e) {
    error = e;
  }
  expect(error).toBeInstanceOf(BadSave);
  expect(error).toMatchObject({ newer });
});
