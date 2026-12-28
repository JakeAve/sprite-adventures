import { expect, test } from "vite-plus/test";
import { create, statsOf, type Creature } from "../creatures/creature";
import { MOVES, type MoveId } from "../creatures/moves";
import type { SpeciesId } from "../creatures/species";
import type { StageStat } from "../creatures/types";
import { LAST_RESORT } from "./move";
import { activeOf, newBattle, type Choice, type Event, type SideId, type State } from "./state";
import { STEPS } from "./steps";
import { turn } from "./turn";
import { choose } from "./wild";

/** Gives these numbers in turn, and throws if asked for more. */
const from = (...list: number[]) => {
  const left = [...list];
  const random = () => {
    if (left.length === 0) throw new Error("Out of numbers");
    return left.shift()!;
  };
  return { random, left };
};
const knows = (move: MoveId, level = 30, species: SpeciesId = "oakub"): Creature => ({
  ...create(species, level, () => 0.5),
  moves: [{ id: move, uses: 5 }],
});
const FIRST: Choice = { kind: "move", at: 0 };
const BOTH = { you: FIRST, foe: FIRST };
/** You move, with these draws. The foe is slower and only raises its own attack. */
const move = (state: State, ...draws: number[]) => {
  const { random, left } = from(...draws, 0.5);
  const result = turn(state, BOTH, random);
  expect(left.length).toBeLessThanOrEqual(1);
  const at = result.events.findIndex((e) => e.kind === "used" && e.side === "foe");
  return { ...result, yours: at < 0 ? result.events : result.events.slice(0, at), left };
};
const against = (id: MoveId, foe = knows("sleeves-up", 20)) => newBattle([knows(id)], [foe]);
const kinds = (events: Event[]) => events.map(({ kind }) => kind);
const HIT = [0.5, 0.5, 0.5];

test("the order of draws", () => {
  const you = knows("squeezebox");
  const foe = knows("raise-bunting");
  // The tie; accuracy, critical, spread and effect; then one for each of the foe's two effects.
  const { random, left } = from(0, 0.99, 0.5, 0.5, 0.19, 0.99, 0.99);
  const { events } = turn(newBattle([you], [foe]), BOTH, random);
  expect(left).toEqual([]);
  expect(events).toEqual([
    { kind: "used", side: "you", move: "squeezebox", uses: 4 },
    { kind: "health", side: "foe", hp: expect.any(Number) },
    { kind: "stage", side: "foe", stat: "attack", by: -1, stages: -1 },
    { kind: "used", side: "foe", move: "raise-bunting", uses: 4 },
    { kind: "stage", side: "foe", stat: "attack", by: 1, stages: 0 },
    { kind: "stage", side: "foe", stat: "speed", by: 1, stages: 1 },
  ]);
});

test("an effect that isn't drawn does nothing", () => {
  const { yours, left } = move(against("stovepipe"), ...HIT, 0.1);
  expect(kinds(yours)).toEqual(["used", "effective", "health"]);
  expect(left).toEqual([]);
});

test("an effect on a fainted target is drawn and skipped", () => {
  const state = against("squeezebox");
  state.sides.foe.team[0].hp = 1;
  const { yours, left } = move(state, ...HIT, 0);
  expect(kinds(yours)).toEqual(["used", "health", "fainted", "gained", "exp", "over"]);
  expect(left).toEqual([0.5]);
});

test("a hit that is stopped has no effect on the target", () => {
  STEPS.damage.push(() => 0);
  try {
    expect(kinds(move(against("squeezebox"), ...HIT, 0).yours)).toEqual(["used"]);
  } finally {
    STEPS.damage.pop();
  }
});

test("a step can stop a move before it costs a use", () => {
  STEPS.beforeMove.push((_, side) => side === "foe");
  try {
    const { state, yours } = move(against("button-bop"));
    expect(yours).toEqual([]);
    expect(activeOf(state, "you").moves[0].uses).toBe(5);
  } finally {
    STEPS.beforeMove.pop();
  }
});

test.each([
  // Accuracy, evasion, and the chance in 100 of a move that says 95.
  [0, 0, 95],
  [1, 0, 126],
  [0, 1, 71],
  [-6, 0, 31],
  [-6, 6, 31],
  [6, 6, 95],
  [6, -6, 285],
])("accuracy %d against evasion %d hits %d times in 100", (accuracy, evasion, chance) => {
  const state = against("rolling-pin");
  state.sides.you.stages.accuracy = accuracy;
  state.sides.foe.stages.evasion = evasion;
  const last = Math.min(chance, 100) - 1;
  expect(kinds(move(state, (last + 0.5) / 100, 0.5, 0.5).yours)).toEqual(["used", "health"]);
  if (chance < 100)
    expect(move(state, (chance + 0.5) / 100).yours).toEqual([
      { kind: "used", side: "you", move: "rolling-pin", uses: 4 },
      { kind: "missed", side: "foe" },
    ]);
});

test("a move that never misses doesn't draw for it", () => {
  const state = against("sleeves-up");
  state.sides.foe.stages.evasion = 6;
  expect(kinds(move(state, 0.5).yours)).toEqual(["used", "stage"]);
});

test("some moves are critical 1 time in 8, the rest 1 in 24", () => {
  const critical = (id: MoveId, draw: number) =>
    kinds(move(against(id), 0, draw, 0.5).yours).includes("critical");
  expect(critical("pruning-snip", 0.124)).toBe(true);
  expect(critical("pruning-snip", 0.125)).toBe(false);
  expect(critical("rolling-pin", 0.041)).toBe(true);
  expect(critical("rolling-pin", 0.042)).toBe(false);
});

test("a strong or weak hit says so, and a type it can't touch draws nothing", () => {
  const hit = (id: MoveId, foe: SpeciesId, ...draws: number[]) =>
    move(against(id, knows("sleeves-up", 5, foe)), ...draws).yours;
  expect(hit("rolling-pin", "cobblet", ...HIT)[1]).toEqual({
    kind: "effective",
    side: "foe",
    times: 0.5,
  });
  expect(hit("rolling-pin", "boo-let")).toEqual([
    { kind: "used", side: "you", move: "rolling-pin", uses: 4 },
    { kind: "noEffect", side: "foe" },
  ]);
  expect(kinds(hit("soft-blanket", "boo-let", 0, 0))).toEqual(["used", "stage"]);
});

test.each<[MoveId, SideId, StageStat, number, number]>([
  ["chalked-hands", "you", "attack", 5, 6],
  ["slushy-path", "foe", "speed", -5, -6],
])("%s stops at the limit, then does nothing", (id, side, stat, before, limit) => {
  const state = against(id);
  state.sides[side].stages[stat] = before;
  const draws = MOVES[id].accuracy === null ? [0.5] : [0.5, 0.5];
  const once = move(state, ...draws);
  expect(once.yours[1]).toEqual({ kind: "stage", side, stat, by: limit - before, stages: limit });
  expect(once.state.sides[side].stages[stat]).toBe(limit);
  expect(move(once.state, ...draws).yours[1]).toEqual({ kind: "nothing", side: "you" });
});

test("a support move that changes nothing says so", () => {
  expect(kinds(move(against("broth-bowl")).yours)).toEqual(["used", "nothing"]);
});

test("a move with no uses left can't be picked while another has some", () => {
  const you = knows("button-bop");
  you.moves = [
    { id: "button-bop", uses: 0 },
    { id: "sleeves-up", uses: 1 },
  ];
  const state = newBattle([you], [knows("sleeves-up", 20)]);
  for (const at of [0, 2, -1])
    expect(() => turn(state, { you: { kind: "move", at }, foe: FIRST }, () => 0.5)).toThrow(
      RangeError,
    );
});

const worn = (foe: Creature) => {
  const state = against("button-bop", foe);
  state.sides.you.team[0].moves[0].uses = 0;
  return state;
};
const QUARTER = Math.round(statsOf(knows("button-bop")).hp / 4);

test("with nothing left, any pick is the last resort, and it costs a quarter", () => {
  const state = worn(knows("sleeves-up", 5, "boo-let"));
  const full = activeOf(state, "you").hp;
  const { events } = turn(
    state,
    { you: { kind: "move", at: 9 }, foe: FIRST },
    from(0.5, 0.5, 0.5).random,
  );
  const cost = events.findIndex(({ kind }) => kind === "cost");
  expect(events[0]).toEqual({ kind: "used", side: "you", move: LAST_RESORT, uses: 0 });
  expect(kinds(events.slice(0, cost))).not.toContain("noEffect");
  expect(kinds(events.slice(0, cost))).toContain("health");
  expect(events.slice(cost, cost + 2)).toEqual([
    { kind: "cost", side: "you" },
    { kind: "health", side: "you", hp: full - QUARTER },
  ]);
});

test("nothing resists the last resort", () => {
  const { events } = turn(worn(knows("sleeves-up", 20, "cobblet")), BOTH, () => 0.5);
  expect(kinds(events)).not.toContain("effective");
});

test("the last resort costs the user even when it wins, and can lose the battle", () => {
  for (const [hp, how] of [
    [QUARTER + 1, "won"],
    [QUARTER, "lost"],
  ] as const) {
    const state = worn(knows("sleeves-up", 20));
    state.sides.foe.team[0].hp = 1;
    state.sides.you.team[0].hp = hp;
    const { events } = turn(state, BOTH, () => 0.5);
    expect(kinds(events)).toContain("cost");
    expect(events.at(-1)).toEqual({ kind: "over", how });
  }
});

test("a wild creature picks evenly from the moves with uses left, with one draw", () => {
  const foe = create("oakub", 10, () => 0.5);
  foe.moves[1].uses = 0;
  const state = newBattle([knows("button-bop")], [foe]);
  const picks = [0, 0.34, 0.67, 0.999].map((n) => choose(state, from(n).random));
  expect(picks).toEqual([0, 2, 3, 3].map((at) => ({ kind: "move", at })));

  for (const slot of foe.moves) slot.uses = 0;
  expect(choose(state, () => 0.9)).toEqual({ kind: "move", at: 0 });
});
