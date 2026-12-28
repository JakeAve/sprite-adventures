import { expect, test } from "vite-plus/test";
import { create, statsOf, type Creature } from "../creatures/creature";
import { SPECIES } from "../creatures/species";
import { BAG, withMore, without, type Bag } from "./bag";
import { GOODS, isItem, itemName, type ItemId } from "./items";
import { hold, useOn } from "./use";

const well = create("oakub", 50, () => 0.5);
const full = statsOf(well).hp;
const hurt: Creature = { ...well, hp: full - 30 };
const ill: Creature = { ...well, status: { kind: "sleep", turns: 2 } };
const fainted: Creature = { ...well, hp: 0 };

test.each<[ItemId, Partial<Record<"hurt" | "ill" | "fainted", Partial<Creature>>>]>([
  ["capsule", {}],
  ["fine-capsule", {}],
  ["grand-capsule", {}],
  ["dried-plum", {}],
  ["whetstone", {}],
  ["crumb-tin", {}],
  ["broom-swat-disc", {}],
  ["geode-gleam-disc", {}],
  ["moss-lump", {}],
  ["storm-glass", {}],
  ["fishing-rod", {}],
  ["rolling-pin-disc", {}],
  ["bandage", { hurt: { hp: full - 10 } }],
  ["big-bandage", { hurt: { hp: full } }],
  ["tea-bag", { ill: { status: null } }],
  ["wake-up-bell", { fainted: { hp: Math.ceil(full / 2) } }],
])("%s changes only those it helps", (item, helps) => {
  const before = structuredClone({ well, hurt, ill, fainted });
  expect(useOn(item, well)).toBeNull();
  for (const [key, creature] of Object.entries({ hurt, ill, fainted })) {
    const change = helps[key as keyof typeof helps];
    expect(useOn(item, creature)).toEqual(change ? { ...creature, ...change } : null);
  }
  expect({ well, hurt, ill, fainted }).toEqual(before);
});

test("no item does anything for an egg", () => {
  const egg: Creature = { ...fainted, egg: 0 };
  for (const item of Object.keys(GOODS) as ItemId[]) expect(useOn(item, egg)).toBeNull();
});

test("half of an odd full health is rounded up", () => {
  const odd = [1, 2, 3, 4, 5, 6, 7, 8]
    .map((level) => create("oakub", level, () => 0.5))
    .find(({ hp }) => hp % 2 === 1)!;
  expect(useOn("wake-up-bell", { ...odd, hp: 0 })?.hp).toBe((odd.hp + 1) / 2);
});

test("every name fits after “a”", () => {
  for (const { name } of Object.values(GOODS)) expect(name).toMatch(/^[B-DF-HJ-NP-TV-Z]/);
});

test("every item a species changes with is one, and each such item changes one", () => {
  const wanted = Object.values(SPECIES).flatMap(({ evolves }) =>
    evolves && "item" in evolves ? [evolves.item] : [],
  );
  const change = Object.keys(GOODS).filter((id) => GOODS[id as ItemId].kind === "change");
  expect(wanted.toSorted()).toEqual(change.toSorted());
});

test("only real items are items", () => {
  expect(itemName("tea-bag")).toBe("Tea Bag");
  for (const id of ["new-thing", "toString", "__proto__"]) {
    expect(isItem(id)).toBe(false);
    expect(itemName(id)).toBe("something new");
  }
});

test("counts go up to the most and down to nothing, in a new bag each time", () => {
  const bag: Bag = new Map([["bandage", 2]]);
  expect([...withMore(bag, "tea-bag", 1)]).toEqual([
    ["bandage", 2],
    ["tea-bag", 1],
  ]);
  expect(withMore(bag, "bandage", BAG.most).get("bandage")).toBe(BAG.most);
  expect(withMore(bag, "bandage", -2).size).toBe(0);
  expect(withMore(bag, "tea-bag", 0).size).toBe(1);
  expect(() => withMore(bag, "bandage", -3)).toThrow(RangeError);

  expect(without(bag, [])).toEqual(bag);
  expect(without(bag, ["bandage", "bandage"]).size).toBe(0);
  expect(() => without(bag, ["bandage", "tea-bag"])).toThrow(RangeError);
  expect([...bag]).toEqual([["bandage", 2]]);
});

test("giving, swapping and taking back lose and copy nothing", () => {
  const start: Bag = new Map([
    ["whetstone", 1],
    ["crumb-tin", BAG.buy],
  ]);
  const given = hold(start, well, "whetstone")!;
  expect(given.creature).toStrictEqual({ ...well, held: "whetstone" });
  expect([...given.bag]).toEqual([["crumb-tin", 99]]);
  const swapped = hold(given.bag, given.creature, "crumb-tin")!;
  expect(swapped.creature.held).toBe("crumb-tin");
  expect(Object.fromEntries(swapped.bag)).toEqual({ "crumb-tin": 98, whetstone: 1 });
  const taken = hold(swapped.bag, swapped.creature)!;
  expect(taken.creature).toStrictEqual(well);
  expect(Object.fromEntries(taken.bag)).toEqual({ "crumb-tin": 99, whetstone: 1 });
  expect(hold(start, { ...well, held: "crumb-tin" })?.bag.get("crumb-tin")).toBe(100);
  expect(() => hold(start, well, "dried-plum")).toThrow(RangeError);
});

test("an unknown item comes back too, and nothing comes back to a full bag", () => {
  const odd = { ...well, held: "new-thing" };
  const bag: Bag = new Map([["whetstone", 1]]);
  expect(hold(bag, odd, "whetstone")?.bag).toEqual(new Map([["new-thing", 1]]));
  const full: Bag = new Map([...bag, ["new-thing", BAG.most]]);
  expect([hold(full, odd), hold(full, odd, "whetstone")]).toEqual([null, null]);
});
