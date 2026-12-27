import { statsOf, type Creature } from "./creature";
import { MOVES, type MoveId } from "./moves";
import { expAt, MAX_LEVEL, train } from "./rules";
import { SPECIES, type SpeciesId } from "./species";
import { STATS, type Stats } from "./types";

/** Gyms to beat before these can evolve. */
const AFTER_GYM: Partial<Record<SpeciesId, number>> = { zapkin: 2, cobblet: 2 };

const total = (species: SpeciesId) =>
  STATS.reduce((sum, stat) => sum + SPECIES[species].base[stat], 0);

/** What a fallen creature is worth to one of this level. `part` is 0.5 for one that didn't fight. */
export function expFrom(
  fallen: Pick<Creature, "species" | "level">,
  level: number,
  part: 1 | 0.5,
): number {
  const worth = Math.round(total(fallen.species) ** 2 / 1250);
  const a = Math.floor(Math.floor((worth * fallen.level) / 5) * part);
  const r = (2 * fallen.level + 10) / (fallen.level + level + 10);
  // `sqrt`, not `** 2.5`: browsers must agree on the last digit.
  return Math.floor(a * r * r * Math.sqrt(r)) + 1;
}

/** Training points for beating one. */
export function pointsFrom(species: SpeciesId): Partial<Stats> {
  const { base } = SPECIES[species];
  const best = STATS.reduce((top, stat) => (base[stat] > base[top] ? stat : top));
  return { [best]: Math.min(3, Math.floor(total(species) / 170)) };
}

/** Current health moves as far as full health did. The fainted stay fainted. */
function changed(from: Creature, to: Creature): Creature {
  if (from.hp) to.hp = Math.max(1, from.hp + statsOf(to).hp - statsOf(from).hp);
  return to;
}

export function grow(creature: Creature, exp: number, points: Partial<Stats>): Creature {
  const { curve } = SPECIES[creature.species];
  const next = {
    ...creature,
    exp: Math.min(creature.exp + exp, expAt(curve, MAX_LEVEL)),
    training: train(creature.training, points),
  };
  while (next.level < MAX_LEVEL && next.exp >= expAt(curve, next.level + 1)) next.level++;
  return changed(creature, next);
}

/** The moves learned at exactly this level. */
export const movesAtLevel = (species: SpeciesId, level: number): MoveId[] =>
  SPECIES[species].learns.filter(([at]) => at === level).map(([, move]) => move);

/** What it is ready to evolve into by level. Items are not asked here. */
export function evolutionOf({ species, level }: Creature, gyms: number): SpeciesId | null {
  const { evolves } = SPECIES[species];
  if (!evolves || !("level" in evolves)) return null;
  if (level < evolves.level || gyms < (AFTER_GYM[species] ?? 0)) return null;
  return evolves.to as SpeciesId;
}

/** What this item makes it evolve into. */
export function becomes(species: SpeciesId, item: string): SpeciesId | null {
  const { evolves } = SPECIES[species];
  return evolves && "item" in evolves && evolves.item === item ? (evolves.to as SpeciesId) : null;
}

/** Whether a disc can teach it this: a move of a type it has, or already learns moves of. */
export function canLearn(species: SpeciesId, move: MoveId): boolean {
  const { types, learns } = SPECIES[species];
  const { type } = MOVES[move];
  return types.includes(type) || learns.some(([, id]) => MOVES[id].type === type);
}

export const evolved = (creature: Creature, to: SpeciesId): Creature =>
  changed(creature, { ...creature, species: to });

/** What the new form knows by this level that the old one was never offered. */
export function movesFromEvolving(from: SpeciesId, to: SpeciesId, level: number): MoveId[] {
  const by = (species: SpeciesId) =>
    SPECIES[species].learns.filter(([at]) => at <= level).map(([, move]) => move);
  const had = new Set(by(from));
  return [...new Set(by(to))].filter((move) => !had.has(move));
}
