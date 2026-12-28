import { expect, test } from "vite-plus/test";
import { create, statsOf, type Creature } from "../creatures/creature";
import type { MoveId } from "../creatures/moves";
import type { SpeciesId } from "../creatures/species";
import { newBattle, type State } from "./state";
import { pickMove, SKILLS, viewOf, type SkillId } from "./trainer";
import { turn } from "./turn";

const knows = (species: SpeciesId, level: number, ...moves: MoveId[]): Creature => ({
  ...create(species, level, () => 0.5),
  moves: moves.map((id) => ({ id, uses: 5 })),
});
const against = (you: Creature, ...moves: MoveId[]) =>
  newBattle([you], [knows("oakub", 20, ...moves)]);

/** The pick with exactly these draws. */
function pick(state: State, skill: SkillId, ...draws: number[]): number {
  const left = [...draws];
  const { at } = pickMove(viewOf(state), skill, () => {
    if (left.length === 0) throw new Error("Out of numbers");
    return left.shift()!;
  });
  expect(left).toEqual([]);
  return at;
}
const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** Poison is the bigger number, but can't touch steel. Ground does double. */
const steel = () => against(knows("tinpan", 20, "ladle-clonk"), "pigswill-pail", "plow-through");

test("double damage goes before none, except for the new", () => {
  expect(pick(steel(), "sharp", 0)).toBe(1);
  expect(pick(steel(), "able", 0.99)).toBe(1);
  expect(pick(steel(), "new", 0.99)).toBe(0);
});

test.each<[SkillId, number, number]>([
  ["new", 0.499, 0.5],
  ["able", 0.199, 0.2],
])("%s slips at %d and not at %d", (skill, slips, holds) => {
  expect(pick(steel(), skill, slips, 0)).toBe(0);
  expect(pick(steel(), skill, slips, 0.999)).toBe(1);
  expect(pick(steel(), skill, holds)).toBe(skill === "new" ? 0 : 1);
});

test("a tie is drawn for", () => {
  const state = against(knows("wickling", 20), "mop-slap", "sour-nip", "mop-slap");
  expect(pick(state, "sharp", 0, 0.499)).toBe(0);
  expect(pick(state, "sharp", 0, 0.5)).toBe(2);
});

test("of two moves that would finish it, the surer one", () => {
  const state = against(knows("wickling", 20), "cellar-drop", "plow-through");
  expect(pick(state, "sharp", 0)).toBe(0);
  state.sides.you.team[0].hp = 1;
  expect(pick(state, "sharp", 0)).toBe(1);
});

test("sharp finishes a creature that is nearly out before anything else", () => {
  const state = against(knows("tinpan", 60), "candle-drip", "feather-flick");
  expect(pick(state, "sharp", 0)).toBe(0);
  state.sides.you.team[0].hp = 1;
  expect(pick(state, "sharp", 0)).toBe(1);
});

const nothing = () => {};
const half = ({ sides }: State) => void (sides.foe.team[0].hp /= 2);

test.each<[MoveId, string, (state: State) => void, (state: State) => void]>([
  [
    "candle-drip",
    "a status",
    nothing,
    ({ sides }) => (sides.you.team[0].status = { kind: "burn" }),
  ],
  [
    "candle-drip",
    "a type that can't have it",
    nothing,
    ({ sides }) => (sides.you.team[0].species = "wickling"),
  ],
  ["broth-bowl", "full health", half, nothing],
  ["sleeves-up", "the most stages", nothing, ({ sides }) => (sides.foe.stages.attack = 6)],
  ["tied-laces", "the least stages", nothing, ({ sides }) => (sides.you.stages.speed = -6)],
  ["storm-shutters", "protection last turn", nothing, ({ sides }) => (sides.foe.marks.protect = 1)],
])("sharp uses %s, but not with %s", (id, _, useful, useless) => {
  // Far above the trainer's level, so the attack does very little.
  const state = () => against(knows("tinpan", 60), id, "feather-flick");
  const good = state();
  useful(good);
  expect(pick(good, "sharp", 0)).toBe(0);
  expect(pick(good, "able", 0.99)).toBe(1);
  const bad = state();
  useless(bad);
  expect(pick(bad, "sharp", 0)).toBe(1);
});

test("healing when low, then a status, then a new stage, then the rest", () => {
  const state = against(
    knows("tinpan", 60),
    "storm-shutters",
    "sleeves-up",
    "candle-drip",
    "broth-bowl",
  );
  const [foe] = state.sides.foe.team;
  const full = statsOf(foe).hp;
  foe.hp = Math.ceil(full * 0.4) - 1;
  expect(pick(state, "sharp", 0)).toBe(3);
  foe.hp = Math.ceil(full * 0.4);
  expect(pick(state, "sharp", 0)).toBe(2);
  state.sides.you.team[0].status = { kind: "sleep", turns: 2 };
  expect(pick(state, "sharp", 0)).toBe(1);
  state.sides.foe.stages.attack = 1;
  expect(pick(state, "sharp", 0, 0)).toBe(0);
});

test("with nothing worth using, any usable move", () => {
  const state = against(knows("tinpan", 20), "broth-bowl", "sour-nip");
  expect(pick(state, "sharp", 0, 0)).toBe(0);
  expect(pick(state, "sharp", 0, 0.999)).toBe(1);
});

test("a spent move is never picked", () => {
  const state = steel();
  const { moves } = state.sides.foe.team[0];
  moves[1].uses = 0;
  expect(pick(state, "sharp", 0)).toBe(0);
  expect(pick(state, "new", 0)).toBe(0);
  moves[0].uses = 0;
  for (const skill of SKILL_IDS) expect(pick(state, skill, 0)).toBe(0);
});

/** The trainer's creature turns into yours. */
function copied(you: Creature): State {
  const state = newBattle([you], [knows("oakub", 20, "borrowed-shape")]);
  const move = { kind: "move", at: 0 } as const;
  return turn(state, { you: move, foe: move }, () => 0.5).state;
}

test("a copy picks from the moves it copied", () => {
  const state = copied(knows("tinpan", 20, "broth-bowl", "sour-nip", "plow-through"));
  expect(pick(state, "sharp", 0)).toBe(2);
});

test("what you can't see changes nothing", () => {
  const plain = knows("tinpan", 20, "broth-bowl", "plow-through");
  const strong: Creature = {
    ...structuredClone(plain),
    hidden: { hp: 31, attack: 31, defense: 31, spAttack: 31, spDefense: 31, speed: 31 },
    training: { hp: 252, attack: 252, defense: 0, spAttack: 0, spDefense: 0, speed: 0 },
  };
  strong.hp = statsOf(strong).hp;
  strong.held = "whetstone";
  // A copy has your moves, so only a trainer that hasn't copied you is given other ones.
  const other = structuredClone(strong);
  other.moves = [{ id: "mop-slap", uses: 1 }];
  const bench = [knows("wickling", 50, "stovepipe")];
  const foe = () => [knows("oakub", 20, "pigswill-pail", "plow-through", "candle-drip")];

  for (const [one, two] of [
    [newBattle([plain], foe()), newBattle([other, ...bench], foe())],
    [copied(plain), copied(strong)],
  ]) {
    expect(viewOf(two)).toEqual(viewOf(one));
    for (const skill of SKILL_IDS)
      for (const draw of [0, 0.3, 0.999]) {
        const random = () => draw;
        expect(pickMove(viewOf(two), skill, random)).toEqual(pickMove(viewOf(one), skill, random));
      }
  }
});

test("sleep doesn't say how long is left", () => {
  const state = steel();
  state.sides.you.team[0].status = { kind: "sleep", turns: 2 };
  expect(viewOf(state).yours.status).toBe("sleep");
});
