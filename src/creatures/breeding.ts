import { create, healed, type Creature } from "./creature";
import { canLearn, grow, movesAtLevel } from "./growth";
import { MOVES, type MoveId } from "./moves";
import { SPECIES, type SpeciesId } from "./species";
import { STATS, type Random } from "./types";

/** ponytail: one length for all. Give each species its own number if that feels wrong. */
export const EGG_STEPS = 5120;
/** How many steps apart the day care checks for an egg. */
export const EGG_EVERY = 256;

/** Breeds with anything that has an egg group. */
const breedsWithAny = ({ species }: Creature) => SPECIES[species].eggs[0] === "any";

/** The chance of an egg at each check, as a percentage. */
export function eggChance(a: Creature, b: Creature): 0 | 20 | 50 {
  const groups: readonly string[] = SPECIES[a.species].eggs;
  const others: readonly string[] = SPECIES[b.species].eggs;
  if (!groups.length || !others.length) return 0;
  if (breedsWithAny(a) || breedsWithAny(b)) return breedsWithAny(a) && breedsWithAny(b) ? 0 : 20;
  if (a.gender === "none" || b.gender === "none" || a.gender === b.gender) return 0;
  if (!groups.some((group) => others.includes(group))) return 0;
  return a.species === b.species ? 50 : 20;
}

/** An egg that has only just been laid. */
export const newEgg = (species: SpeciesId, random: Random): Creature => ({
  ...create(species, 1, random),
  hp: 0,
  egg: EGG_STEPS,
});

/** Who decides the species, and whose own moves pass. A partner of "any" can be both. */
function rolesOf(a: Creature, b: Creature): { mother: Creature; father: Creature } {
  const any = [a, b].find(breedsWithAny);
  if (!any) return a.gender === "female" ? { mother: a, father: b } : { mother: b, father: a };
  const mother = any === a ? b : a;
  return { mother, father: mother.gender === "female" ? any : mother };
}

export function firstStage(species: SpeciesId): SpeciesId {
  const before = (Object.keys(SPECIES) as SpeciesId[]).find(
    (id) => SPECIES[id].evolves?.to === species,
  );
  return before ? firstStage(before) : species;
}

/** With this move too, in place of the first of four. */
function withMove(moves: Creature["moves"], id: MoveId): Creature["moves"] {
  if (moves.some((move) => move.id === id)) return moves;
  return [...moves, { id, uses: MOVES[id].uses }].slice(-4);
}

export function layEgg(a: Creature, b: Creature, random: Random): Creature {
  if (!eggChance(a, b)) throw new RangeError(`No egg from ${a.species} and ${b.species}`);
  const { mother, father } = rolesOf(a, b);
  const species = firstStage(mother.species);
  const egg = newEgg(species, random);

  const stats = [...STATS];
  for (let i = 0; i < 3; i++) {
    const [stat] = stats.splice(Math.floor(random() * stats.length), 1);
    egg.hidden[stat] = (random() < 0.5 ? a : b).hidden[stat];
  }

  const other = father === a ? b : a;
  const byLevel = new Set(SPECIES[species].learns.map(([, move]) => move));
  const known = father.moves.map(({ id }) => id);
  const passed = [
    // Only its own species may know the copying move.
    ...known.filter((id) => id !== "borrowed-shape" && !byLevel.has(id) && canLearn(species, id)),
    ...known.filter((id) => byLevel.has(id) && other.moves.some((move) => move.id === id)),
  ];
  egg.moves = passed.reduce(withMove, egg.moves);
  return egg;
}

export function hatched(egg: Creature): Creature {
  const { egg: _, ...creature } = egg;
  return healed(creature);
}

/** What it is after this many steps at the day care. It learns by itself, and never evolves. */
export function raised(creature: Creature, steps: number): Creature {
  const next = grow(creature, steps, {});
  for (let level = creature.level + 1; level <= next.level; level++)
    next.moves = movesAtLevel(next.species, level).reduce(withMove, next.moves);
  return next;
}
