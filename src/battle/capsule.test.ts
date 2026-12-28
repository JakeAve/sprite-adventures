import { expect, test } from "vite-plus/test";
import { create, statsOf, type Creature } from "../creatures/creature";
import { SPECIES, type SpeciesId } from "../creatures/species";
import type { Status } from "../creatures/types";
import { CAPSULES, catchOdds, catchRate, throwCapsule, type CapsuleId } from "./capsule";
import { activeOf, newBattle, record } from "./state";
import { turn } from "./turn";

const make = (species: SpeciesId, level: number, hp?: number): Creature => {
  const creature = create(species, level, () => 0.5);
  return { ...creature, hp: hp ?? creature.hp };
};
const battle = (foe: Creature, canRun = true) => newBattle([make("oakub", 50)], [foe], canRun);
/** Throws at this creature with these draws, and gives how many it left. */
const thrown = (foe: Creature, draws: number[], capsule: CapsuleId = "capsule") => {
  const left = [...draws];
  const random = () => {
    if (left.length === 0) throw new Error("Out of numbers");
    return left.shift()!;
  };
  const { state, events } = record(battle(foe), random, (now) =>
    throwCapsule(now, "you", { kind: "capsule", capsule }),
  );
  return { over: state.over, events, left: left.length };
};

test.each<[SpeciesId, number, number, number[]]>([
  // Rate, then the chance in 100: full health; 1 health; that with a grand capsule, asleep, both.
  ["nibbin", 3, 253, [44, 96, 100, 100, 100]],
  ["zapquill", 25, 135, [27, 61, 100, 100, 100]],
  ["boltoro", 45, 23, [7, 16, 27, 33, 55]],
  ["leviafold", 50, 3, [1.6, 2.6, 5, 7, 11]],
])("%s at level %d has rate %d", (species, level, rate, chances) => {
  expect(catchRate(species)).toBe(rate);
  const max = statsOf(make(species, level)).hp;
  const grand = CAPSULES["grand-capsule"].times;
  const odds = [
    catchOdds(rate, max, max, 1, null),
    catchOdds(rate, 1, max, 1, null),
    catchOdds(rate, 1, max, grand, null),
    catchOdds(rate, 1, max, 1, "sleep"),
    catchOdds(rate, 1, max, grand, "sleep"),
  ];
  odds.forEach((chance, at) => {
    if (chances[at] === 100) expect(chance).toBe(1);
    else expect(Math.abs(chance * 100 - chances[at])).toBeLessThan(0.6);
  });
});

test("rates come from the stat total, but for two", () => {
  expect([catchRate("ribbling"), catchRate("prismite")]).toEqual([45, 45]);
  const rates = (Object.keys(SPECIES) as SpeciesId[]).map(catchRate);
  const between = (low: number, high: number) =>
    rates.filter((rate) => rate >= low && rate <= high).length;
  expect([
    between(200, 255),
    between(100, 199),
    between(50, 99),
    between(4, 49),
    between(3, 3),
  ]).toEqual([24, 20, 41, 8, 7]);
});

test.each<[Status, number]>([
  ["sleep", 2.5],
  ["freeze", 2.5],
  ["burn", 1.5],
  ["poison", 1.5],
  ["paralysis", 1.5],
])("%s multiplies by %d", (status, by) => {
  expect(catchOdds(60, 30, 30, 1, status)).toBeCloseTo(((20 * by) / 255) ** 0.75);
});

test("one draw for each check, up to the first that fails", () => {
  const foe = make("zapquill", 25);
  for (const shakes of [0, 1, 2, 3]) {
    const { over, events, left } = thrown(foe, [...Array<number>(shakes).fill(0), 0.99]);
    expect(events).toEqual([{ kind: "capsule", side: "you", shakes, caught: false }]);
    expect([over, left]).toEqual([null, 0]);
  }
  const { over, events, left } = thrown(foe, [0, 0, 0, 0]);
  expect(events[0]).toEqual({ kind: "capsule", side: "you", shakes: 3, caught: true });
  expect([over, left]).toEqual(["caught", 0]);
});

test("a check holds below the chance to the power 3/16", () => {
  const foe = make("zapquill", 25);
  const edge = (45 / 255) ** (3 / 16);
  expect(thrown(foe, [edge - 0.001, 0.99]).events).toMatchObject([{ shakes: 1 }]);
  expect(thrown(foe, [edge + 0.001]).events).toMatchObject([{ shakes: 0 }]);
});

test.each<[CapsuleId, number]>([
  ["capsule", 1],
  ["fine-capsule", 1.5],
  ["grand-capsule", 2],
])("a %s multiplies by %d", (capsule, by) => {
  // Zapquill's 45 at full health, just either side of each check.
  const edge = (Math.floor(45 * by) / 255) ** (3 / 16);
  const foe = make("zapquill", 25);
  expect(thrown(foe, Array<number>(4).fill(edge - 0.001), capsule).over).toBe("caught");
  expect(thrown(foe, [edge + 0.001], capsule).events).toMatchObject([{ shakes: 0 }]);
});

test("a sleeping creature is easier to catch, and stays asleep", () => {
  const foe = make("zapquill", 25);
  // Between the edges for awake, (45 / 255) ** (3 / 16), and asleep, (112 / 255) ** (3 / 16).
  const draws = [0.8, 0.8, 0.8, 0.8];
  expect(thrown(foe, draws.slice(0, 1)).over).toBeNull();
  foe.status = { kind: "sleep", turns: 2 };
  expect(thrown(foe, draws).over).toBe("caught");
});

test("a creature that looks like another is caught as itself", () => {
  const start = battle(make("leviafold", 50));
  start.sides.foe.marks.copy = make("nibbin", 3);
  const { state, events } = record(
    start,
    () => 0.5,
    (now) => throwCapsule(now, "you", { kind: "capsule", capsule: "capsule" }),
  );
  // Nibbin's chance would hold every check here.
  expect(events).toMatchObject([{ shakes: 0 }]);
  expect(activeOf(state, "foe").species).toBe("leviafold");
});

test("a sure catch draws nothing", () => {
  const { over, events } = thrown(make("nibbin", 3, 1), [], "grand-capsule");
  expect(events[0]).toEqual({ kind: "capsule", side: "you", shakes: 3, caught: true });
  expect(over).toBe("caught");
});

const THROW = {
  you: { kind: "capsule", capsule: "capsule" },
  foe: { kind: "move", at: 0 },
} as const;

test("a catch ends the battle before the foe acts, and leaves it as it was", () => {
  const foe = make("zapquill", 60, 7);
  foe.moves[0].uses = 2;
  const { state, events } = turn(battle(foe), THROW, () => 0);
  expect(events.map(({ kind }) => kind)).toEqual(["capsule", "gained", "exp", "over"]);
  expect(events[0]).toEqual({ kind: "capsule", side: "you", shakes: 3, caught: true });
  expect(state.over).toBe("caught");
  expect(activeOf(state, "foe")).toEqual(foe);
});

test("after a failure the foe acts", () => {
  const { state, events } = turn(battle(make("zapquill", 60)), THROW, () => 0.99);
  expect(events[0]).toMatchObject({ kind: "capsule", caught: false });
  expect(events[1]).toMatchObject({ kind: "used", side: "foe" });
  expect(state.over).toBeNull();
});

test("another trainer's creature can't be caught", () => {
  const state = battle(make("nibbin", 3), false);
  expect(() => turn(state, THROW, () => 0)).toThrow(RangeError);
  // Straight at the state, since a turn changes a copy.
  const now = { state, random: () => 0, emit() {}, fell: [] };
  expect(() => throwCapsule(now, "you", THROW.you)).toThrow(RangeError);
  expect(state.spent).toEqual([]);
});

test.each([0, 0.99])("a capsule is spent whether it holds or not, drawing %d", (draw) => {
  const foe = make("zapquill", 25);
  const you = { kind: "capsule", capsule: "fine-capsule" } as const;
  const { state } = turn(battle(foe), { ...THROW, you }, () => draw);
  expect(state.over).toBe(draw === 0 ? "caught" : null);
  expect(state.spent).toEqual(["fine-capsule"]);
});
