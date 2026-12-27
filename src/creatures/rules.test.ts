import { expect, test } from "vite-plus/test";
import {
  damage,
  expAt,
  HIDDEN_MAX,
  LIMIT,
  MAX_LEVEL,
  rollCrit,
  rollSpread,
  staged,
  statsAt,
  train,
  TRAINING_MAX,
  TRAINING_TOTAL,
  type Fighter,
} from "./rules";
import { STATS, type BattleMove, type Curve, type Stats } from "./types";

const all = (n: number): Stats => ({
  hp: n,
  attack: n,
  defense: n,
  spAttack: n,
  spDefense: n,
  speed: n,
});
const total = (stats: Stats) => STATS.reduce((sum, stat) => sum + stats[stat], 0);
const hit = (more: Partial<BattleMove> = {}): BattleMove => ({
  name: "Test",
  text: "A test.",
  type: "normal",
  kind: "physical",
  power: 50,
  accuracy: 100,
  uses: 10,
  ...more,
});
const fighter = (more: Partial<Fighter> = {}): Fighter => ({
  level: 50,
  types: ["water"],
  stats: all(100),
  ...more,
});
const full = { crit: false, spread: 100 };
const crit = { crit: true, spread: 100 };

test("stats grow from base, hidden values, training and level", () => {
  const stats = statsAt(
    { ...all(50), hp: 108, attack: 130 },
    78,
    { ...all(0), hp: 24, attack: 12 },
    { ...all(0), hp: 74, attack: 190 },
  );
  expect(stats).toEqual({ ...all(83), hp: 289, attack: 253 });
  const best = statsAt(all(255), MAX_LEVEL, all(HIDDEN_MAX), all(TRAINING_MAX));
  expect(best).toEqual({ ...all(609), hp: 714 });
  expect(statsAt(all(6000), MAX_LEVEL, all(0), all(0))).toEqual(all(LIMIT));
});

test("training stops at each stat's cap and at the total, in order", () => {
  const start = { ...all(0), hp: 250 };
  const one = train(start, { hp: 3, speed: 2 });
  expect(one).toEqual({ ...all(0), hp: 252, speed: 2 });
  expect(start).toEqual({ ...all(0), hp: 250 });
  const two = train(all(0), all(300));
  expect(two).toEqual({ ...all(0), hp: 252, attack: 252, defense: 6 });
  expect(total(two)).toBe(TRAINING_TOTAL);
  expect(train(two, { speed: 1 })).toEqual(two);
});

test("stages raise and lower a stat, rounding down, up to six", () => {
  expect([-7, -6, -2, -1, 0, 1, 2, 6, 7].map((stage) => staged(101, stage))).toEqual([
    25, 25, 50, 67, 101, 151, 202, 404, 404,
  ]);
  expect(staged(609, 6)).toBe(2436);
  expect(staged(5000, 6)).toBe(LIMIT);
});

test("damage rounds down after every step", () => {
  const attacker = fighter({ level: 75, types: ["ice"], stats: { ...all(1), attack: 123 } });
  const defender = fighter({ types: ["dragon", "ground"], stats: { ...all(1), defense: 163 } });
  const move = hit({ type: "ice", power: 65 });
  const at = (crit: boolean, spread: number) => damage(attacker, defender, move, { crit, spread });
  expect([at(false, 85), at(false, 100), at(true, 85), at(true, 100)]).toEqual([
    168, 196, 244, 292,
  ]);
});

test("special moves use the special stats", () => {
  const attacker = fighter({ stats: { ...all(100), spAttack: 200 } });
  const defender = fighter({ stats: { ...all(100), spDefense: 50 } });
  expect(damage(attacker, fighter(), hit(), full)).toBe(24);
  expect(damage(attacker, fighter(), hit({ kind: "special" }), full)).toBe(46);
  expect(damage(fighter(), defender, hit({ kind: "special" }), full)).toBe(46);
});

test("a hit does 1 to the limit, and nothing if it cannot hurt", () => {
  const weak = fighter({ level: 1, stats: all(5) });
  const tough = fighter({ types: ["rock", "steel"], stats: all(609) });
  expect(damage(weak, tough, hit({ power: 10 }), { crit: false, spread: 85 })).toBe(1);
  expect(damage(fighter(), fighter(), hit({ power: 99999 }), full)).toBe(LIMIT);
  expect(damage(fighter(), fighter({ types: ["ghost"] }), hit(), crit)).toBe(0);
  expect(damage(fighter(), fighter(), hit({ kind: "support", power: null }), full)).toBe(0);
});

test("a critical hit ignores only the stages that would weaken it", () => {
  const at = (attack: number, defense: number, roll = crit) =>
    damage(fighter({ stages: { attack } }), fighter({ stages: { defense } }), hit(), roll);
  expect([at(0, 0), at(-2, 0), at(0, 2), at(2, 0), at(0, -2)]).toEqual([36, 36, 36, 69, 69]);
  expect([at(-2, 0, full), at(0, 2, full)]).toEqual([13, 13]);
});

test("critical hits come 1 time in 24, or 1 in 8", () => {
  const under = 1 - Number.EPSILON;
  for (const [move, odds] of [
    [hit(), 24],
    [hit({ highCrit: true }), 8],
  ] as const) {
    expect(rollCrit(move, () => 0)).toBe(true);
    expect(rollCrit(move, () => under / odds)).toBe(true);
    expect(rollCrit(move, () => 1 / odds)).toBe(false);
  }
});

test("spread is each whole percentage from 85 to 100", () => {
  const rolls = Array.from({ length: 16 }, (_, i) => rollSpread(() => i / 16));
  expect(rolls).toEqual(Array.from({ length: 16 }, (_, i) => 85 + i));
  expect(rollSpread(() => 1 - Number.EPSILON)).toBe(100);
});

test("experience follows each curve and rises at every level", () => {
  const curves: Record<Curve, number[]> = {
    medium: [0, 8, 125000, 1000000],
    fast: [0, 6, 100000, 800000],
    slow: [0, 10, 156250, 1250000],
    mediumSlow: [0, 9, 117360, 1059860],
  };
  for (const [curve, want] of Object.entries(curves) as [Curve, number[]][]) {
    expect([1, 2, 50, 100].map((level) => expAt(curve, level))).toEqual(want);
    for (let level = 2; level <= MAX_LEVEL; level++)
      expect(expAt(curve, level), `${curve} ${level}`).toBeGreaterThan(expAt(curve, level - 1));
  }
});
