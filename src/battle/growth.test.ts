import { expect, test } from "vite-plus/test";
import { create, statsOf, type Creature } from "../creatures/creature";
import { expFrom, pointsFrom } from "../creatures/growth";
import type { MoveId } from "../creatures/moves";
import { expAt, train } from "../creatures/rules";
import type { SpeciesId } from "../creatures/species";
import { activeOf, enter, newBattle, type Choice, type Event, type State } from "./state";
import { turn } from "./turn";

const knows = (move: MoveId, level: number, species: SpeciesId = "oakub"): Creature => ({
  ...create(species, level, () => 0.5),
  moves: [{ id: move, uses: 5 }],
});
/** About to fall, and does no harm. */
const weak = (level: number, species: SpeciesId = "wickling"): Creature => ({
  ...knows("sleeves-up", level, species),
  hp: 1,
});
const FIRST: Choice = { kind: "move", at: 0 };
const play = (state: State) => turn(state, { you: FIRST, foe: FIRST }, () => 0.5);
const grown = (events: Event[]) =>
  events.filter(({ kind }) => ["gained", "restGained", "exp", "learns"].includes(kind));
const team = ({ sides }: State) => sides.you.team;
const gains = (from: State, to: State) => team(to).map(({ exp }, at) => exp - team(from)[at].exp);

test("the fighter gets all of it, a healthy one half, and a fainted one nothing", () => {
  const out = { ...knows("button-bop", 20), hp: 0 };
  const start = newBattle([knows("button-bop", 30), knows("button-bop", 25), out], [weak(20)]);
  const { state, events } = play(start);
  const [full, half] = [expFrom(weak(20), 30, 1), expFrom(weak(20), 25, 0.5)];
  expect(gains(start, state)).toEqual([full, half, 0]);
  const points = train(out.training, pointsFrom("wickling"));
  expect(team(state).map(({ training }) => training)).toEqual([points, points, out.training]);
  expect(grown(events)).toEqual([
    { kind: "gained", creature: expect.objectContaining({ level: 30 }), amount: full },
    { kind: "exp", creature: team(state)[0], out: true, up: false },
    { kind: "restGained" },
  ]);
  expect(events.slice(-5).map(({ kind }) => kind)).toEqual([
    "fainted",
    "gained",
    "exp",
    "restGained",
    "over",
  ]);
});

test("a catch gives what a win gives", () => {
  const you = [
    { ...knows("button-bop", 9), hp: 0 },
    knows("button-bop", 9),
    knows("button-bop", 9),
  ];
  const start = newBattle(you, [weak(20)]);
  const won = play(start);
  const capsule: Choice = { kind: "capsule", capsule: "capsule" };
  const caught = turn(start, { you: capsule, foe: FIRST }, () => 0);
  expect([won.state.over, caught.state.over]).toEqual(["won", "caught"]);
  expect(grown(caught.events).length).toBeGreaterThan(3);
  expect(grown(caught.events).map(({ kind }) => kind)).toEqual(
    grown(won.events).map(({ kind }) => kind),
  );
  expect(gains(start, caught.state)).toEqual(gains(start, won.state));
  expect(gains(start, won.state)[0]).toBe(0);
});

test("everyone who fought this foe gets all of it, and the next foe starts again", () => {
  const you = [knows("button-bop", 30), knows("button-bop", 30), knows("button-bop", 30)];
  const start = newBattle(you, [weak(20), weak(20)]);
  enter(start.sides.you, 1);
  enter(start.sides.you, 0);
  enter(start.sides.you, 1);
  const { state } = play(start);
  const [full, half] = [expFrom(weak(20), 30, 1), expFrom(weak(20), 30, 0.5)];
  expect(gains(start, state)).toEqual([full, full, half]);
  expect([state.over, state.sides.you.fought]).toEqual([null, [1]]);

  enter(state.sides.foe, 1);
  expect(gains(state, play(state).state)).toEqual([half, full, half]);
});

test("nothing for yours if it faints too, or if only yours faints", () => {
  const recoil = { ...knows("headlong-stoop", 30), hp: 1 };
  const both = newBattle([recoil, knows("button-bop", 30)], [weak(20)]);
  const { state, events } = play(both);
  expect(gains(both, state)).toEqual([0, expFrom(weak(20), 30, 0.5)]);
  expect(grown(events)).toEqual([{ kind: "restGained" }]);

  const lost = newBattle([weak(5), knows("button-bop", 30)], [knows("button-bop", 40)]);
  const after = play(lost);
  expect(activeOf(after.state, "you").hp).toBe(0);
  expect([gains(lost, after.state), grown(after.events)]).toEqual([[0, 0], []]);
});

test("a foe that dies of poison counts", () => {
  const foe: Creature = { ...weak(20), status: { kind: "poison" } };
  const start = newBattle([knows("sleeves-up", 30)], [foe]);
  const { state, events } = play(start);
  expect(events).toContainEqual({ kind: "hurt", side: "foe", by: "poison" });
  expect(gains(start, state)).toEqual([expFrom(foe, 30, 1)]);
});

test("a foe that copied you is worth its own species", () => {
  const start = newBattle([knows("button-bop", 30, "bruinut")], [weak(20, "prismite")]);
  start.sides.foe.marks.copy = structuredClone(activeOf(start, "you"));
  expect(gains(start, play(start).state)).toEqual([expFrom(weak(20, "prismite"), 30, 1)]);
});

test("a gain of many levels stops at each one, and skips no move", () => {
  const start = newBattle([knows("button-bop", 5)], [weak(40)]);
  const stages = { ...start.sides.you.stages, speed: 6, attack: 2 };
  start.sides.you.stages = stages;
  start.sides.you.team[0].status = { kind: "burn" };
  const { state, events } = play(start);
  const [you] = team(state);
  expect(you.level).toBeGreaterThan(10);

  const steps = grown(events).slice(1);
  const ups = steps.flatMap((e) => (e.kind === "exp" && e.up ? [e.creature] : []));
  expect(ups.map(({ level }) => level)).toEqual(
    Array.from({ length: you.level - 5 }, (_, i) => 6 + i),
  );
  for (const { exp, level } of ups) expect(exp).toBe(expAt("mediumSlow", level));
  expect(steps.at(-1)).toEqual({ kind: "exp", creature: you, out: true, up: false });
  const levelBefore = (at: number) =>
    steps.slice(0, at).flatMap((e) => (e.kind === "exp" ? [e.creature.level] : []))[at - 1];
  expect(steps[1]).toEqual({ kind: "learns", at: 0, move: "burr-toss" });
  expect(levelBefore(1)).toBe(6);
  expect(steps.flatMap((e) => (e.kind === "learns" ? [e.move] : [])).slice(0, 2)).toEqual([
    "burr-toss",
    "soft-blanket",
  ]);

  // Only the experience, training and health moved.
  expect(you.moves).toEqual([{ id: "button-bop", uses: 4 }]);
  expect([you.status, state.sides.you.stages]).toEqual([{ kind: "burn" }, stages]);
  const lost = statsOf(team(start)[0]).hp - team(start)[0].hp;
  expect(statsOf(you).hp - you.hp).toBe(lost);
});

test("one on the bench says its levels and moves, and nothing else", () => {
  const bench = knows("button-bop", 5);
  const { events } = play(newBattle([knows("button-bop", 90), bench], [weak(30)]));
  const after = grown(events).slice(grown(events).findIndex(({ kind }) => kind === "restGained"));
  expect(after[1]).toMatchObject({ kind: "exp", out: false, up: true, creature: { level: 6 } });
  expect(after[2]).toEqual({ kind: "learns", at: 1, move: "burr-toss" });
  expect(after).not.toContainEqual(expect.objectContaining({ kind: "exp", up: false }));
});

test("nothing goes past level 100, where only training counts", () => {
  const near = { ...knows("button-bop", 99), exp: expAt("mediumSlow", 100) - 3 };
  const start = newBattle([near], [weak(90)]);
  const { state, events } = play(start);
  const [you] = team(state);
  expect([you.level, you.exp]).toEqual([100, expAt("mediumSlow", 100)]);
  expect(grown(events)).toEqual([
    { kind: "gained", creature: expect.objectContaining({ level: 99 }), amount: 3 },
    { kind: "exp", creature: you, out: true, up: true },
  ]);

  const full = newBattle([knows("button-bop", 100), knows("button-bop", 100)], [weak(90)]);
  const after = play(full);
  expect([gains(full, after.state), grown(after.events)]).toEqual([[0, 0], []]);
  for (const { training } of team(after.state))
    expect(training).toMatchObject(pointsFrom("wickling"));
});
