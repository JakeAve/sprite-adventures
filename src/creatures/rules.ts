import {
  effectiveness,
  STATS,
  type BattleMove,
  type Curve,
  type Random,
  type StageStat,
  type Stats,
  type Type,
} from "./types";

/** No stat and no hit goes above this. Real ones never reach it. */
export const LIMIT = 9999;
export const MAX_LEVEL = 100;
export const HIDDEN_MAX = 31;
export const TRAINING_MAX = 252;
export const TRAINING_TOTAL = 510;

// Everywhere below, multiply before dividing: whole numbers stay exact, so each floor is right.
const { floor, max, min } = Math;

export function statsAt(base: Stats, level: number, hidden: Stats, training: Stats): Stats {
  const stats = { ...base };
  for (const stat of STATS) {
    const sum = 2 * base[stat] + hidden[stat] + floor(training[stat] / 4);
    stats[stat] = min(LIMIT, floor((sum * level) / 100) + (stat === "hp" ? level + 10 : 5));
  }
  return stats;
}

/** Adds training points until a stat or the whole set is full. */
export function train(training: Stats, gains: Partial<Stats>): Stats {
  const next = { ...training };
  let room = TRAINING_TOTAL - STATS.reduce((sum, stat) => sum + training[stat], 0);
  for (const stat of STATS) {
    const gain = min(gains[stat] ?? 0, TRAINING_MAX - next[stat], room);
    next[stat] += gain;
    room -= gain;
  }
  return next;
}

/** A battle stat raised or lowered by up to six stages. */
export function staged(stat: number, stage: number): number {
  const up = 2 + min(6, max(0, stage));
  const down = 2 + min(6, max(0, -stage));
  return min(LIMIT, floor((stat * up) / down));
}

/** `stats` are the ones before stages. */
export type Fighter = {
  level: number;
  types: readonly Type[];
  stats: Stats;
  stages?: Partial<Record<StageStat, number>>;
};

/** What one hit does. `spread` is a percentage from `rollSpread`. */
export function damage(
  attacker: Fighter,
  defender: Fighter,
  move: BattleMove,
  { crit, spread }: { crit: boolean; spread: number },
): number {
  const by = effectiveness(move.type, defender.types);
  if (move.kind === "support" || move.power === null || by === 0) return 0;

  const [hit, guard] =
    move.kind === "physical"
      ? (["attack", "defense"] as const)
      : (["spAttack", "spDefense"] as const);
  const up = attacker.stages?.[hit] ?? 0;
  const down = defender.stages?.[guard] ?? 0;
  // A critical hit ignores stages that would weaken it.
  const attack = staged(attacker.stats[hit], crit ? max(0, up) : up);
  const defense = staged(defender.stats[guard], crit ? min(0, down) : down);

  const strength = floor((2 * attacker.level) / 5) + 2;
  let sum = floor(floor((strength * move.power * attack) / defense) / 50) + 2;
  if (crit) sum = floor((sum * 3) / 2);
  sum = floor((sum * spread) / 100);
  if (attacker.types.includes(move.type)) sum = floor((sum * 3) / 2);
  return min(LIMIT, max(1, floor(sum * by)));
}

export const rollCrit = (move: BattleMove, random: Random): boolean =>
  random() < 1 / (move.highCrit ? 8 : 24);

/** A whole percentage from 85 to 100. */
export const rollSpread = (random: Random): number => 85 + floor(random() * 16);

/** All the experience a creature has on reaching this level. */
export function expAt(curve: Curve, level: number): number {
  if (level <= 1) return 0;
  const cube = level ** 3;
  switch (curve) {
    case "medium":
      return cube;
    case "fast":
      return floor((4 * cube) / 5);
    case "slow":
      return floor((5 * cube) / 4);
    case "mediumSlow":
      return floor((6 * cube) / 5) - 15 * level ** 2 + 100 * level - 140;
  }
}
