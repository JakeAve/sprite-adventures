import { expect, test } from "vite-plus/test";
import { create, statsOf, type Creature } from "../creatures/creature";
import type { MoveId } from "../creatures/moves";
import type { ItemId } from "../items/items";
import { useItem } from "./item";
import { activeOf, newBattle, type Choice, type State } from "./state";
import { turn } from "./turn";

/** At full health it does nothing and draws nothing. */
const IDLE: MoveId = "broth-bowl";
const MOVE: Choice = { kind: "move", at: 0 };

const knows = (move: MoveId, level = 30, change: Partial<Creature> = {}): Creature => ({
  ...create("oakub", level, () => 0.5),
  moves: [{ id: move, uses: 9 }],
  ...change,
});
const full = statsOf(knows(IDLE)).hp;
const never = () => {
  throw new Error("Drew a number");
};
const use = (state: State, item: ItemId, at = 0, random: () => number = never) =>
  turn(state, { you: { kind: "item", item, at }, foe: MOVE }, random);

test("an item goes before a faster foe's first move, and shows on the panel", () => {
  const state = newBattle([knows(IDLE, 30, { hp: 5 })], [knows("first-dibs", 40)]);
  const { state: after, events } = use(state, "bandage", 0, () => 0.5);
  expect(events.slice(0, 3)).toEqual([
    { kind: "item", side: "you", item: "bandage", creature: knows(IDLE, 30, { hp: 25 }) },
    { kind: "health", side: "you", hp: 25 },
    expect.objectContaining({ kind: "used", side: "foe" }),
  ]);
  expect(after.spent).toEqual(["bandage"]);
  expect(state.spent).toEqual([]);
});

test("an item is spent once, also if its creature then faints", () => {
  const state = newBattle(
    [knows(IDLE, 5, { hp: 1 }), knows(IDLE, 30, { hp: 1 })],
    [knows("button-bop", 100)],
  );
  const fell = use(state, "bandage", 0, () => 0.5).state;
  expect([activeOf(fell, "you").hp, fell.over]).toEqual([0, null]);
  expect(fell.spent).toEqual(["bandage"]);
});

test("the battle remembers every item, and draws nothing for any", () => {
  const state = newBattle([knows(IDLE, 30, { hp: 1 })], [knows(IDLE, 20)]);
  const once = use(state, "bandage").state;
  expect(use(once, "big-bandage").state.spent).toEqual(["bandage", "big-bandage"]);
});

test("discs and what changes a shape can't be used in a battle", () => {
  const ringcap: Creature = { ...create("ringcap", 30, () => 0.5), hp: 1 };
  for (const item of ["broom-swat-disc", "moss-lump"] as const)
    expect(() => use(newBattle([ringcap], [knows(IDLE)]), item)).toThrow(RangeError);
});

test("a transformed creature is healed by its own full health and stays transformed", () => {
  const state = newBattle([knows(IDLE, 30, { hp: full - 10 })], [knows(IDLE, 20)]);
  const copy = knows(IDLE, 3);
  state.sides.you.marks.copy = copy;
  const after = use(state, "big-bandage").state;
  expect(activeOf(after, "you").hp).toBe(full);
  expect(after.sides.you.marks.copy).toEqual(copy);
});

test("a bell wakes one on the bench, and the battle isn't lost while it stands", () => {
  const state = newBattle(
    [knows(IDLE, 5, { hp: 1 }), knows(IDLE, 30, { hp: 0 })],
    [knows("button-bop", 100)],
  );
  const { state: after, events } = use(state, "wake-up-bell", 1, () => 0.5);
  const half = Math.ceil(full / 2);
  // No health event: it would move the bar of the one in battle.
  expect(events.slice(0, 2)).toEqual([
    { kind: "item", side: "you", item: "wake-up-bell", creature: knows(IDLE, 30, { hp: half }) },
    expect.objectContaining({ kind: "used", side: "foe" }),
  ]);
  expect(after.sides.you.team.map(({ hp }) => hp)).toEqual([0, half]);
  expect(after.over).toBeNull();
});

test("a cure shows on the panel and leaves confusion, and healing leaves a status", () => {
  const burned = knows(IDLE, 30, { hp: 5, status: { kind: "burn" } });
  const state = newBattle([burned], [knows(IDLE, 20)]);
  state.sides.you.marks.confused = 3;
  const cured = use(state, "tea-bag");
  expect(cured.events.slice(0, 2)).toEqual([
    { kind: "item", side: "you", item: "tea-bag", creature: { ...burned, status: null } },
    { kind: "cured", side: "you", status: "burn" },
  ]);
  expect(activeOf(cured.state, "you").status).toBeNull();
  expect(cured.state.sides.you.marks.confused).toBeGreaterThan(0);
  expect(() => use(cured.state, "tea-bag")).toThrow(RangeError);

  expect(activeOf(use(state, "bandage").state, "you").status).toEqual({ kind: "burn" });
});

test.each<[string, ItemId, number]>([
  ["a healthy creature", "bandage", 0],
  ["a fainted one that needs a bell", "bandage", 1],
  ["nobody", "bandage", 2],
  ["nobody, before the first", "bandage", -1],
  ["a capsule", "capsule", 0],
  ["something to hold", "dried-plum", 3],
])("%s: throws and spends nothing", (_, item, at) => {
  const state = newBattle([knows(IDLE), knows(IDLE, 30, { hp: 0 })], [knows(IDLE, 20)]);
  state.sides.you.team[3] = knows(IDLE, 30, { hp: 1 });
  const before = structuredClone(state);
  expect(() => use(state, item, at)).toThrow(RangeError);
  // Straight at the state, since a turn changes a copy.
  const now = { state, random: never, emit: never, fell: [] };
  expect(() => useItem(now, "you", { kind: "item", item, at })).toThrow(RangeError);
  expect(state).toEqual(before);
});

test("honey heals, and gives the one that is out a sugar rush", () => {
  const state = newBattle([knows(IDLE, 30, { hp: 5 })], [knows(IDLE, 20)]);
  const after = use(state, "honey").state;
  expect([activeOf(after, "you").hp, after.sides.you.stages.speed]).toEqual([35, 1]);
});
