import { expect, test } from "vite-plus/test";
import { create, statsOf, type Creature } from "../creatures/creature";
import type { MoveId } from "../creatures/moves";
import { activeOf, newBattle, type Choice, type Event, type State } from "./state";
import { turn } from "./turn";

/** At full health it does nothing and draws nothing. */
const IDLE: MoveId = "raise-bunting";
const FIRST: Choice = { kind: "move", at: 0 };

const knows = (move: MoveId, change: Partial<Creature> = {}, level = 30): Creature => ({
  ...create("oakub", level, () => 0.5),
  moves: [{ id: move, uses: 9 }],
  ...change,
});
const FULL = statsOf(knows(IDLE)).hp;
const HALF = Math.floor(FULL / 2);
const [QUARTER, CRUMBS] = [Math.floor(FULL / 4), Math.floor(FULL / 16)];

const play = (state: State, you: Choice = FIRST) => turn(state, { you, foe: FIRST }, () => 0.5);
/** A turn in which nobody hits, and what your creature had to do with its end. */
function rest(change: Partial<Creature>) {
  const { state, events } = play(newBattle([knows(IDLE, change)], [knows(IDLE, {}, 20)]));
  const mine = events.filter((event) =>
    ["hurt", "eats", "health", "healed", "fainted"].includes(event.kind),
  );
  return { creature: activeOf(state, "you"), mine };
}

test("a plum is eaten at half health or less, once", () => {
  expect(rest({ hp: HALF + 1, held: "dried-plum" })).toMatchObject({
    creature: { hp: HALF + 1, held: "dried-plum" },
    mine: [],
  });
  const { creature, mine } = rest({ hp: HALF, held: "dried-plum" });
  expect(mine).toEqual([
    { kind: "eats", side: "you", item: "dried-plum" },
    { kind: "health", side: "you", hp: HALF + QUARTER },
  ]);
  // Not a field that holds undefined.
  expect(creature).toStrictEqual({
    ...knows(IDLE, { hp: HALF + QUARTER }),
    moves: [{ id: IDLE, uses: 8 }],
  });
});

test("exactly half counts, and just over doesn't", () => {
  // One of these levels has an even full health, and one an odd.
  for (const level of [10, 11, 12, 13, 14, 15]) {
    const full = statsOf(knows(IDLE, {}, level)).hp;
    for (const hp of [Math.floor(full / 2), Math.floor(full / 2) + 1]) {
      const state = newBattle([knows(IDLE, { hp, held: "dried-plum" }, level)], [knows(IDLE)]);
      expect(activeOf(play(state).state, "you").held === undefined).toBe(hp <= full / 2);
    }
  }
});

test("crumbs heal a sixteenth each turn, up to full, and then say nothing", () => {
  const held = "crumb-tin";
  const eats = { kind: "eats", side: "you", item: held };
  expect(rest({ hp: 5, held })).toMatchObject({
    creature: { hp: 5 + CRUMBS, held },
    mine: [eats, { kind: "health", hp: 5 + CRUMBS }],
  });
  expect(rest({ hp: FULL - 1, held })).toMatchObject({
    creature: { hp: FULL, held },
    mine: [eats, { kind: "health", hp: FULL }],
  });
  expect(rest({ hp: FULL, held }).mine).toEqual([]);
  // A sixteenth of so little would be nothing.
  const small = newBattle([knows(IDLE, { hp: 1, held }, 1)], [knows(IDLE)]);
  expect(activeOf(play(small).state, "you").hp).toBe(2);
});

test("poison comes first, and one that faints from it eats nothing", () => {
  const status = { kind: "poison" } as const;
  for (const held of ["dried-plum", "crumb-tin"]) {
    const { creature, mine } = rest({ hp: 1, status, held });
    expect(creature).toMatchObject({ hp: 0, held });
    expect(mine.map(({ kind }) => kind)).toEqual(["hurt", "health", "fainted"]);
  }
  // Over half until the poison.
  const { creature, mine } = rest({ hp: HALF + 1, status, held: "dried-plum" });
  expect(mine.map(({ kind }) => kind)).toEqual(["hurt", "health", "eats", "health"]);
  expect(creature.held).toBeUndefined();
});

const lost = (events: Event[], from: number, side = "foe") => {
  const hit = events.find((event) => event.kind === "health" && event.side === side);
  return from - (hit?.kind === "health" ? hit.hp : from);
};

test("a whetstone sharpens physical moves only", () => {
  const taken = (move: MoveId, change: Partial<Creature>) =>
    lost(play(newBattle([knows(move, change, 60)], [knows(IDLE, {}, 60)])).events, foeFull);
  const foeFull = statsOf(knows(IDLE, {}, 60)).hp;
  const held = "whetstone";
  const plain = taken("button-bop", {});
  expect(plain).toBeGreaterThanOrEqual(10);
  expect(taken("button-bop", { held })).toBe(Math.floor(plain * 1.1));
  expect(taken("squeezebox", { held })).toBe(taken("squeezebox", {}));
  // Rounded once, after both.
  const status = { kind: "burn" } as const;
  expect(taken("button-bop", { held, status })).toBe(Math.floor((plain / 2) * 1.1));
});

test("a whetstone leaves a hit of 1 at 1, and can't help one with no effect", () => {
  const tough = create("tinpan", 100, () => 0.5);
  tough.moves = [{ id: IDLE, uses: 9 }];
  const weak = knows("button-bop", { held: "whetstone" }, 1);
  expect(lost(play(newBattle([weak], [tough])).events, tough.hp)).toBe(1);
});

test("a band takes a quarter off a hit at full health, on either side", () => {
  const full = statsOf(knows(IDLE, {}, 60)).hp;
  const held = "night-band";
  const taken = (mine: Partial<Creature>, theirs: Partial<Creature>) =>
    lost(
      play(newBattle([knows("button-bop", mine, 60)], [knows(IDLE, theirs, 60)])).events,
      theirs.hp ?? full,
    );
  const plain = taken({}, {});
  // Or the rounding down goes untested.
  expect(plain % 4).not.toBe(0);
  expect(taken({}, { held })).toBe(Math.floor(plain * 0.75));
  expect(taken({}, { held, hp: full - 1 })).toBe(plain);
  // The holder's own hits are unchanged.
  expect(taken({ held }, {})).toBe(plain);
  // Rounded once, after both.
  expect(taken({ held: "whetstone" }, { held })).toBe(Math.floor(plain * 1.1 * 0.75));

  const yours = (change: Partial<Creature>) =>
    lost(
      play(newBattle([knows(IDLE, change, 60)], [knows("button-bop", {}, 60)])).events,
      full,
      "you",
    );
  expect(yours({ held })).toBe(Math.floor(yours({}) * 0.75));
});

test("a band leaves a hit of 1 at 1", () => {
  const tough = create("tinpan", 100, () => 0.5);
  tough.moves = [{ id: IDLE, uses: 9 }];
  tough.held = "night-band";
  expect(lost(play(newBattle([knows("button-bop", {}, 1)], [tough])).events, tough.hp)).toBe(1);
});

test("one that copied the foe uses what it holds itself, not what the foe does", () => {
  const copying = (mine: string | undefined, theirs: string | undefined) => {
    const you = create("prismite", 30, () => 0.5);
    you.moves = [{ id: "borrowed-shape", uses: 9 }];
    const foe = knows("button-bop", {});
    if (mine) you.held = mine;
    if (theirs) foe.held = theirs;
    const state = newBattle([you], [foe]);
    state.sides.you.marks.copy = structuredClone(foe);
    return play(state);
  };
  const dealt = (mine?: string, theirs?: string) => lost(copying(mine, theirs).events, FULL);
  expect(dealt("whetstone")).toBeGreaterThan(dealt());
  expect(dealt(undefined, "whetstone")).toBe(dealt());
});

test("a copy of a plum holder eats its own plum, and leaves the foe's", () => {
  const you = knows(IDLE, { hp: 5, held: "dried-plum" });
  const foe = knows(IDLE, { held: "crumb-tin" }, 20);
  const state = newBattle([you], [foe]);
  state.sides.you.marks.copy = structuredClone(foe);
  const after = play(state).state;
  expect(activeOf(after, "you")).toMatchObject({ hp: 5 + QUARTER });
  expect(activeOf(after, "you").held).toBeUndefined();
  expect(activeOf(after, "foe").held).toBe("crumb-tin");
});

test("an unknown item, or a known one that isn't for holding, does nothing", () => {
  for (const held of ["new-thing", "bandage", "toString"])
    expect(rest({ hp: 1, held })).toMatchObject({ creature: { hp: 1, held }, mine: [] });
});

test("a caught creature keeps what it held", () => {
  const foe = knows(IDLE, { hp: 1, held: "whetstone" }, 5);
  const { state } = turn(
    newBattle([knows(IDLE)], [foe]),
    { you: { kind: "capsule", capsule: "grand-capsule" }, foe: FIRST },
    () => 0,
  );
  expect(state.over).toBe("caught");
  expect(activeOf(state, "foe").held).toBe("whetstone");
});
