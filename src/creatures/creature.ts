import { MOVES, type MoveId } from "./moves";
import { expAt, HIDDEN_MAX, MAX_LEVEL, statsAt } from "./rules";
import { SPECIES, type SpeciesId } from "./species";
import { STATS, type Gender, type Random, type Stats, type Status } from "./types";

/** A lasting status. `turns` is how many more turns sleep will lose: at 0 it wakes. */
export type Ailment = { kind: Exclude<Status, "sleep"> } | { kind: "sleep"; turns: number };

/** One individual. Plain JSON, so a save can hold it as it is. */
export type Creature = {
  species: SpeciesId;
  level: number;
  exp: number;
  gender: Gender;
  hidden: Stats;
  training: Stats;
  moves: { id: MoveId; uses: number }[];
  hp: number;
  status: Ailment | null;
  /** Given by the player, and left out if they gave none. Show `nameOf`. */
  name?: string;
  /** An item's id, and left out if it holds nothing. This version may not know it. */
  held?: string;
  /** Steps until it hatches, and left out once it has. An egg has 0 health and no status. */
  egg?: number;
};

const NONE: Stats = { hp: 0, attack: 0, defense: 0, spAttack: 0, spDefense: 0, speed: 0 };

/** A new creature at full health. Draws its gender, if it has one, then its hidden values. */
export function create(species: SpeciesId, level: number, random: Random): Creature {
  if (!Number.isInteger(level) || level < 1 || level > MAX_LEVEL)
    throw new RangeError(`No such level: ${level}`);

  const { curve, femaleIn8 } = SPECIES[species];
  const gender = femaleIn8 === null ? "none" : random() * 8 < femaleIn8 ? "female" : "male";
  const hidden = { ...NONE };
  for (const stat of STATS) hidden[stat] = Math.floor(random() * (HIDDEN_MAX + 1));

  const creature: Creature = {
    species,
    level,
    exp: expAt(curve, level),
    gender,
    hidden,
    training: { ...NONE },
    moves: movesAt(species, level).map((id) => ({ id, uses: MOVES[id].uses })),
    hp: 0,
    status: null,
  };
  creature.hp = statsOf(creature).hp;
  return creature;
}

export const nameOf = ({ name, species, egg }: Creature): string =>
  egg === undefined ? (name ?? SPECIES[species].name) : "Egg";

export const statsOf = ({ species, level, hidden, training }: Creature): Stats =>
  statsAt(SPECIES[species].base, level, hidden, training);

/** The same creature with full health and uses. An egg stays as it is. */
export const healed = (creature: Creature): Creature =>
  creature.egg === undefined
    ? {
        ...creature,
        moves: creature.moves.map(({ id }) => ({ id, uses: MOVES[id].uses })),
        hp: statsOf(creature).hp,
        status: null,
      }
    : creature;

/** The last four moves learned by this level, oldest first. */
export const movesAt = (species: SpeciesId, level: number): MoveId[] =>
  SPECIES[species].learns
    .filter(([at]) => at <= level)
    .slice(-4)
    .map(([, move]) => move);
