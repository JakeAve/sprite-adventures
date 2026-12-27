import { expect, test } from "vite-plus/test";
import { create, statsOf, type Ailment, type Creature } from "../creatures/creature";
import type { MoveId } from "../creatures/moves";
import type { SpeciesId } from "../creatures/species";
import type { Status } from "../creatures/types";
import { activeOf, enter, newBattle, type Choice, type Event, type State } from "./state";
import { STEPS } from "./steps";
import { turn } from "./turn";

/** At full health it does nothing and draws nothing. */
const IDLE: MoveId = "broth-bowl";
const FIRST: Choice = { kind: "move", at: 0 };
const BOTH = { you: FIRST, foe: FIRST };
/** Accuracy, critical and spread of a plain hit. */
const HIT = [0.5, 0.5, 0.5];

const knows = (
  move: MoveId,
  level = 30,
  species: SpeciesId = "oakub",
  status: Ailment | null = null,
): Creature => ({
  ...create(species, level, () => 0.5),
  moves: [{ id: move, uses: 9 }],
  status,
});
/** You are faster. */
const against = (id: MoveId, foe: Partial<Creature> = {}) =>
  newBattle([knows(id)], [{ ...knows(IDLE, 20), ...foe }]);
const ailing = (status: Ailment, id: MoveId = IDLE) =>
  newBattle([knows(id, 30, "oakub", status)], [knows(IDLE, 20)]);

/** One turn with exactly these draws. */
function play(state: State, draws: number[], choices: Record<"you" | "foe", Choice> = BOTH) {
  const left = [...draws];
  const result = turn(state, choices, () => {
    if (left.length === 0) throw new Error("Out of numbers");
    return left.shift()!;
  });
  expect(left).toEqual([]);
  return result;
}
const of = (events: Event[], ...kinds: Event["kind"][]) =>
  events.filter(({ kind }) => kinds.includes(kind));
const youUsed = (events: Event[]) => events.some((e) => e.kind === "used" && e.side === "you");
const kinds = (events: Event[]) => events.map(({ kind }) => kind);
const max = (creature: Creature) => statsOf(creature).hp;

test.each<[MoveId, Status]>([
  ["candle-drip", "burn"],
  ["spoiled-milk", "poison"],
  ["carpet-shuffle", "paralysis"],
])("%s gives a %s once", (id, status) => {
  // Numb, the foe draws to move.
  const numb = status === "paralysis" ? [0.5] : [];
  const { state, events } = play(against(id), [0, 0, ...numb]);
  expect(events[1]).toEqual({ kind: "status", side: "foe", status });
  expect(activeOf(state, "foe").status).toEqual({ kind: status });
  expect(play(state, [0, 0, ...numb]).events[1]).toEqual({ kind: "nothing", side: "you" });
});

test("a hit that freezes draws once for it", () => {
  const { events } = play(against("shaken-flurry"), [...HIT, 0.09, 0.5]);
  expect(of(events, "status", "held")).toEqual([
    { kind: "status", side: "foe", status: "freeze" },
    { kind: "held", side: "foe", by: "freeze" },
  ]);
});

test.each<[MoveId, SpeciesId]>([
  ["candle-drip", "wickling"],
  ["spoiled-milk", "fumox"],
  ["spoiled-milk", "tinpan"],
  ["carpet-shuffle", "zapkin"],
])("%s says it can't touch %s", (id, species) => {
  const { state, events } = play(against(id, knows(IDLE, 5, species)), [0, 0]);
  expect(events[1]).toEqual({ kind: "noEffect", side: "foe" });
  expect(events).not.toContainEqual({ kind: "nothing", side: "you" });
  expect(activeOf(state, "foe").status).toBeNull();
});

test.each<[MoveId, SpeciesId]>([
  ["stovepipe", "wickling"],
  ["shaken-flurry", "flurrit"],
  ["hatpin-sting", "fumox"],
  ["hatpin-sting", "tinpan"],
  ["fuse-pop", "zapkin"],
])("the side effect of %s skips %s without a word", (id, species) => {
  const state = against(id, knows(IDLE, 28, species));
  state.sides.foe.stages.speed = -6;
  const { state: after, events } = play(state, [...HIT, 0]);
  expect(of(events, "status", "noEffect")).toEqual([]);
  expect(activeOf(after, "foe").status).toBeNull();
});

test.each([
  [0, 1],
  [0.999, 3],
])("sleep with a draw of %d loses %d turns, then wakes and moves", (draw, turns) => {
  let { state, events } = play(against("chamomile"), [0, 0, draw]);
  const seen = [...events];
  state.sides.you.team[0].moves[0].id = IDLE;
  for (let i = 0; i < turns; i++) {
    ({ state, events } = play(state, []));
    seen.push(...events);
  }
  expect(of(seen, "held")).toEqual(
    Array.from({ length: turns }, () => ({ kind: "held", side: "foe", by: "sleep" })),
  );
  expect(kinds(events).slice(-3)).toEqual(["cured", "used", "nothing"]);
  expect(activeOf(state, "foe").status).toBeNull();
});

test("sleep can't be renewed, and draws no length then", () => {
  const state = against("chamomile", { status: { kind: "sleep", turns: 2 } });
  const { events, state: after } = play(state, [0, 0]);
  expect(events[1]).toEqual({ kind: "nothing", side: "you" });
  expect(activeOf(after, "foe").status).toEqual({ kind: "sleep", turns: 1 });
});

test("a frozen creature thaws and moves 1 time in 5", () => {
  const thawed = play(ailing({ kind: "freeze" }), [0.199]);
  expect(thawed.events[0]).toEqual({ kind: "cured", side: "you", status: "freeze" });
  expect(youUsed(thawed.events)).toBe(true);
  const { state, events } = play(ailing({ kind: "freeze" }), [0.2]);
  expect(events[0]).toEqual({ kind: "held", side: "you", by: "freeze" });
  expect(activeOf(state, "you").moves[0].uses).toBe(9);
});

test("a Fire hit thaws, then can burn", () => {
  const ice = { status: { kind: "freeze" } } as const;
  const { state, events } = play(against("stovepipe", ice), [...HIT, 0]);
  expect(kinds(events).slice(0, 5)).toEqual(["used", "effective", "health", "cured", "status"]);
  expect(activeOf(state, "foe").status).toEqual({ kind: "burn" });

  // Another type's hit doesn't.
  expect(kinds(play(against("button-bop", ice), [...HIT, 0.5]).events)).not.toContain("cured");
});

test("a Fire hit that is stopped or makes it faint doesn't thaw", () => {
  const ice = { status: { kind: "freeze" } } as const;
  expect(kinds(play(against("stovepipe", { ...ice, hp: 1 }), [...HIT, 0]).events)).toEqual([
    "used",
    "effective",
    "health",
    "fainted",
    "over",
  ]);
  STEPS.damage.push(() => 0);
  try {
    const { state } = play(against("stovepipe", ice), [...HIT, 0, 0.5]);
    expect(activeOf(state, "foe").status).toEqual({ kind: "freeze" });
  } finally {
    STEPS.damage.pop();
  }
});

test("a numb creature is half as fast and loses 1 turn in 4", () => {
  expect(play(ailing({ kind: "paralysis" }), [0.249]).events).toContainEqual({
    kind: "held",
    side: "you",
    by: "paralysis",
  });
  const { events } = play(ailing({ kind: "paralysis" }), [0.25]);
  expect(of(events, "used").map((e) => "side" in e && e.side)).toEqual(["foe", "you"]);
});

test("a burn halves physical damage only", () => {
  const taken = (id: MoveId, status: Ailment | null) => {
    const state = against(id, knows(IDLE, 29));
    state.sides.you.team[0].status = status;
    const { events } = play(state, id === "squeezebox" ? [...HIT, 0.9] : HIT);
    const [hit] = of(events, "health");
    return max(state.sides.foe.team[0]) - ("hp" in hit ? hit.hp : 0);
  };
  const burn: Ailment = { kind: "burn" };
  expect(taken("button-bop", burn)).toBe(Math.floor(taken("button-bop", null) / 2));
  expect(taken("squeezebox", burn)).toBe(taken("squeezebox", null));
});

test.each([
  [0, 2],
  [0.999, 5],
])("confusion with a draw of %d lasts %d turns, then ends", (draw, turns) => {
  // The foe moves after it is confused, so its first turn is this one.
  let { state, events } = play(against("wrong-turning"), [0, 0, draw, 0.5]);
  const seen = [...events];
  state.sides.you.team[0].moves[0].id = IDLE;
  for (let i = 1; i < turns; i++) {
    ({ state, events } = play(state, [0.5]));
    seen.push(...events);
  }
  seen.push(...play(state, []).events);
  const now = of(seen, "confusion").map((e) => "now" in e && e.now);
  expect(now).toEqual(["starts", ...Array(turns).fill("goesOn"), "ends"]);
  expect(of(seen, "used").filter((e) => "side" in e && e.side === "foe")).toHaveLength(turns + 1);
});

test("confusion can't be renewed, and draws no length then", () => {
  const state = against("wrong-turning");
  state.sides.foe.marks.confused = 3;
  const { state: after, events } = play(state, [0, 0, 0.5]);
  expect(events[1]).toEqual({ kind: "nothing", side: "you" });
  expect(after.sides.foe.marks.confused).toBe(2);
});

test("a confused creature hits itself 1 time in 3, burned or not", () => {
  const confused = (status: Ailment | null, ...draws: number[]) => {
    const state = newBattle([knows("button-bop", 30, "oakub", status)], [knows(IDLE, 20)]);
    state.sides.you.marks.confused = 3;
    return play(state, draws);
  };
  const { state, events } = confused(null, 0.333, 0.5);
  const hp = activeOf(state, "you").hp;
  expect(hp).toBeLessThan(max(knows(IDLE)));
  expect(events.slice(0, 3)).toEqual([
    { kind: "confusion", side: "you", now: "goesOn" },
    { kind: "confusion", side: "you", now: "hitsSelf" },
    { kind: "health", side: "you", hp },
  ]);
  expect(youUsed(events)).toBe(false);
  expect(confused({ kind: "burn" }, 0.333, 0.5).events).toContainEqual(events[2]);
  expect(youUsed(confused(null, 0.334, ...HIT).events)).toBe(true);
});

test("a creature can lose the battle by hitting itself", () => {
  const state = newBattle([{ ...knows(IDLE), hp: 1 }], [knows(IDLE, 20)]);
  state.sides.you.marks.confused = 3;
  expect(play(state, [0, 0]).events.at(-1)).toEqual({ kind: "over", how: "lost" });
});

test("the order before a move", () => {
  const asleep = ailing({ kind: "sleep", turns: 1 });
  asleep.sides.you.marks.confused = 3;
  const { state } = play(asleep, []);
  expect(state.sides.you.marks.confused).toBe(3);

  // The confusion doesn't hit, and then the numbness holds it.
  const numb = ailing({ kind: "paralysis" });
  numb.sides.you.marks.confused = 3;
  const { events } = play(numb, [0.9, 0]);
  expect(of(events, "confusion", "held")).toEqual([
    { kind: "confusion", side: "you", now: "goesOn" },
    { kind: "held", side: "you", by: "paralysis" },
  ]);
});

test("a flinch stops a slower creature, and is gone next turn for a faster one", () => {
  const flinch = { kind: "held", side: "foe", by: "flinch" };
  expect(play(against("skillet-swing"), [...HIT, 0]).events).toContainEqual(flinch);

  const state = against("skillet-swing");
  state.sides.foe.stages.speed = 6;
  const after = play(state, [...HIT, 0]).state;
  after.sides.you.team[0].moves[0].id = IDLE;
  expect(play(after, []).events).not.toContainEqual(flinch);
});

test("a creature rests for one turn after the hit, even if that turn was a failed run", () => {
  const rest = { kind: "held", side: "you", by: "recharge" };
  const sturdy = () => against("last-firework", knows(IDLE, 60));
  const tired = () => {
    const state = sturdy();
    state.sides.foe.stages.speed = -6;
    return play(state, HIT).state;
  };
  const { state, events } = play(tired(), []);
  expect(events).toContainEqual(rest);
  expect(youUsed(play(state, HIT).events)).toBe(true);

  const failed = play({ ...tired(), canRun: false }, [], { you: { kind: "run" }, foe: FIRST });
  expect(youUsed(play(failed.state, HIT).events)).toBe(true);

  const missed = sturdy();
  missed.sides.foe.stages.speed = -6;
  expect(play(missed, [0.95]).state.sides.you.marks.recharge).toBe(0);
});

test("the order of a turn's ends", () => {
  const you = knows(IDLE, 30, "oakub", { kind: "burn" });
  const foe = knows(IDLE, 40, "oakub", { kind: "poison" });
  // Hurt creatures would heal, so both are kept from moving.
  const state = newBattle([you], [foe]);
  for (const side of ["you", "foe"] as const) state.sides[side].marks.flinched = 1;
  const { state: after, events } = play(state, []);
  expect(events).toEqual([
    { kind: "held", side: "foe", by: "flinch" },
    { kind: "held", side: "you", by: "flinch" },
    { kind: "hurt", side: "foe", by: "poison" },
    { kind: "health", side: "foe", hp: max(foe) - Math.floor(max(foe) / 8) },
    { kind: "hurt", side: "you", by: "burn" },
    { kind: "health", side: "you", hp: max(you) - Math.floor(max(you) / 16) },
  ]);
  for (const side of ["you", "foe"] as const) expect(after.sides[side].marks.flinched).toBe(0);
});

test("a status that takes the last health is gone, without a word", () => {
  const state = ailing({ kind: "poison" });
  state.sides.you.team[0].hp = 1;
  state.sides.you.marks.flinched = 1;
  const { state: after, events } = play(state, []);
  expect(kinds(events).slice(-4)).toEqual(["hurt", "health", "fainted", "over"]);
  expect(kinds(events)).not.toContain("cured");
  expect(activeOf(after, "you").status).toBeNull();
});

test("a creature sent back in keeps its sleep, but no marks", () => {
  const { sides } = ailing({ kind: "sleep", turns: 2 });
  sides.you.marks = { ...sides.you.marks, confused: 3, recharge: 2 };
  enter(sides.you, 0);
  expect(sides.you.team[0].status).toEqual({ kind: "sleep", turns: 2 });
  expect(sides.you.marks).toEqual({
    confused: 0,
    flinched: 0,
    protect: 0,
    recharge: 0,
    copy: null,
  });
});
