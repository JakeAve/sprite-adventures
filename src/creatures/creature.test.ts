import { expect, test } from "vite-plus/test";
import { create, healed, movesAt, nameOf, statsOf } from "./creature";
import type { MoveId } from "./moves";
import type { SpeciesId } from "./species";
import type { Gender } from "./types";

/** Gives these numbers in turn, and throws if asked for more. */
const from = (...list: number[]) => {
  const left = [...list];
  const random = () => {
    if (left.length === 0) throw new Error("Out of numbers");
    return left.shift()!;
  };
  return { random, left };
};
const DRAWS = [1 / 32, 2 / 32, 3 / 32, 4 / 32, 5 / 32, 6 / 32];
const HIDDEN = { hp: 1, attack: 2, defense: 3, spAttack: 4, spDefense: 5, speed: 6 };
const NONE = { hp: 0, attack: 0, defense: 0, spAttack: 0, spDefense: 0, speed: 0 };

test("a new creature, the same every time from the same numbers", () => {
  const oakub = {
    species: "oakub",
    level: 10,
    exp: 560,
    gender: "male",
    hidden: HIDDEN,
    training: NONE,
    moves: [
      { id: "button-bop", uses: 35 },
      { id: "sleeves-up", uses: 30 },
      { id: "burr-toss", uses: 35 },
      { id: "soft-blanket", uses: 30 },
    ],
    hp: 31,
    status: null,
  };
  for (let i = 0; i < 2; i++) {
    const { random, left } = from(0.5, ...DRAWS);
    expect(create("oakub", 10, random)).toStrictEqual(oakub);
    expect(left).toEqual([]);
  }
});

test("no gender, no draw for it", () => {
  const { random, left } = from(...DRAWS);
  expect(create("leviafold", 50, random)).toMatchObject({ gender: "none", hidden: HIDDEN });
  expect(left).toEqual([]);
});

test.each<[SpeciesId, number, Gender]>([
  ["oakub", 0, "female"],
  ["oakub", 0.124, "female"],
  ["oakub", 0.125, "male"],
  ["pomlet", 0.499, "female"],
  ["pomlet", 0.5, "male"],
  ["boltoro", 0, "male"],
  ["bellowmoo", 0.999, "female"],
])("%s drawing %d is %s", (species, draw, gender) => {
  expect(create(species, 5, from(draw, ...DRAWS).random).gender).toBe(gender);
});

test("hidden values run from 0 to 31", () => {
  const all = (value: number) => Object.fromEntries(Object.keys(NONE).map((stat) => [stat, value]));
  expect(create("oakub", 5, () => 0).hidden).toEqual(all(0));
  expect(create("oakub", 5, () => 0.9999).hidden).toEqual(all(31));
});

test("stats come from the species, level, hidden values and training", () => {
  const oakub = create("oakub", 50, () => 0.9999);
  const stats = { hp: 132, attack: 92, defense: 84, spAttack: 55, spDefense: 66, speed: 56 };
  expect(statsOf(oakub)).toEqual(stats);
  expect(oakub.hp).toBe(132);
  oakub.training.speed = 252;
  expect(statsOf(oakub)).toEqual({ ...stats, speed: 88 });
});

test("a creature survives being saved", () => {
  const creature = create("boo-let", 30, () => 0.3);
  expect(JSON.parse(JSON.stringify(creature))).toStrictEqual(creature);
});

test("an egg doesn’t say what is inside, and isn’t healed", () => {
  const egg = { ...create("oakub", 1, () => 0), hp: 0, egg: 0 };
  expect(nameOf({ ...egg, name: "Moss" })).toBe("Egg");
  expect(healed(egg)).toBe(egg);
});

test.each([0, 101, 2.5, -1, NaN])("level %d throws", (level) => {
  expect(() => create("oakub", level, () => 0)).toThrow(RangeError);
});

test("levels 1 and 100 are allowed", () => {
  expect(create("oakub", 1, () => 0).exp).toBe(0);
  expect(create("oakub", 100, () => 0).exp).toBe(1_059_860);
});

test.each<[SpeciesId, number, MoveId[]]>([
  ["oakub", 1, ["button-bop", "sleeves-up"]],
  ["oakub", 5, ["button-bop", "sleeves-up"]],
  ["oakub", 6, ["button-bop", "sleeves-up", "burr-toss"]],
  // Two moves share level 1, and only the first is forgotten.
  ["oakub", 15, ["sleeves-up", "burr-toss", "soft-blanket", "pruning-snip"]],
  ["oakub", 100, ["pruning-snip", "syrup-siphon", "chamomile", "trellis-topple"]],
  ["prismite", 100, ["borrowed-shape"]],
])("%s at level %d knows its last four moves", (species, level, moves) => {
  expect(movesAt(species, level)).toEqual(moves);
});
