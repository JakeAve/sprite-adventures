import { EGG_STEPS, firstStage } from "../creatures/breeding";
import { create, healed, movesAt, nameOf, statsOf, type Creature } from "../creatures/creature";
import { MOVES, type MoveId } from "../creatures/moves";
import { expAt, HIDDEN_MAX, MAX_LEVEL, train, TRAINING_MAX } from "../creatures/rules";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { STATS, STATUSES, type Stats, type Status } from "../creatures/types";
import { isItem } from "../items/items";
import type { Game } from "./game";
import { isName } from "./lettering";
import { BadSave } from "./save";

type Raw = Record<string, unknown>;

export const PARTY_MAX = 6;

/** A place in the party, or a safe one once it is full. */
export function addCaught(
  { party, kept }: { party: Creature[]; kept: Creature[] },
  creature: Creature,
): "party" | "kept" {
  const to = party.length < PARTY_MAX ? "party" : "kept";
  (to === "party" ? party : kept).push(creature);
  return to;
}

/** The same every time, because `read` compares a save with a fresh game. */
export const starter = (): Creature => create("oakub", 5, () => 0.5);

/**
 * What `{starter}` is said as. With no choice in the save, or the starter released, the first in
 * the team that isn't an egg.
 */
export function starterName({
  world,
  party,
  kept,
  dayCare,
}: Pick<Game, "world" | "party" | "kept" | "dayCare">): string {
  const all = [...party, ...kept, ...dayCare.left.map(({ creature }) => creature)];
  const chosen =
    all.find(
      ({ species, egg }) => egg === undefined && world.flags.has(`chose-${firstStage(species)}`),
    ) ?? party.find(({ egg }) => egg === undefined);
  return chosen ? nameOf(chosen) : "team";
}

export const isObject = (v: unknown): v is Raw =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The nearest whole number in range, or `otherwise` if it isn't a number at all. */
export const whole = (v: unknown, low: number, high: number, otherwise: number) =>
  typeof v === "number" && !Number.isNaN(v)
    ? Math.max(low, Math.min(high, Math.round(v)))
    : otherwise;

/** A name nobody knows is from a newer version, so refuse it: skipping it would lose something. */
export function onlyKnows(raw: unknown, known: object, what: string) {
  if (!isObject(raw)) return;
  for (const key of Object.keys(raw))
    if (!Object.hasOwn(known, key)) throw new BadSave(`unknown ${what} ${key}`, true);
}

function readStats(raw: unknown, most: number): Stats {
  const stats: Stats = { hp: 0, attack: 0, defense: 0, spAttack: 0, spDefense: 0, speed: 0 };
  onlyKnows(raw, stats, "stat");
  if (isObject(raw)) for (const stat of STATS) stats[stat] = whole(raw[stat], 0, most, 0);
  return stats;
}

function readMoves(raw: unknown, { species, level }: Creature): Creature["moves"] {
  const moves = new Map<MoveId, number>();
  if (raw !== undefined && !Array.isArray(raw)) throw new BadSave("moves");
  for (const move of (raw ?? []) as unknown[]) {
    if (!isObject(move) || typeof move.id !== "string") throw new BadSave("move");
    onlyKnows(move, { id: 0, uses: 0 }, "field of a move");
    if (!Object.hasOwn(MOVES, move.id)) throw new BadSave(`no move called ${move.id}`, true);
    const id = move.id as MoveId;
    const { uses } = MOVES[id];
    if (!moves.has(id)) moves.set(id, whole(move.uses, 0, uses, uses));
  }
  if (!moves.size) for (const id of movesAt(species, level)) moves.set(id, MOVES[id].uses);
  return Array.from(moves, ([id, uses]) => ({ id, uses })).slice(0, 4);
}

function readStatus(raw: unknown, { hp }: Creature): Creature["status"] {
  onlyKnows(raw, { kind: 0, turns: 0 }, "field of a status");
  if (!isObject(raw) || typeof raw.kind !== "string") return null;
  const kind = raw.kind as Status;
  if (!STATUSES.includes(kind)) throw new BadSave(`no status called ${kind}`, true);
  if (hp === 0) return null;
  return kind === "sleep" ? { kind, turns: whole(raw.turns, 0, 3, 0) } : { kind };
}

/**
 * What each field becomes, given what the file has. In this order: each can use the ones above it
 * in `made`.
 */
const FIELDS: {
  [K in keyof Creature]-?: (value: unknown, made: Creature, raw: Raw) => Creature[K];
} = {
  species: (_, { species }) => species,
  level(value, { species }, { exp }) {
    const known = whole(exp, 0, Infinity, 0);
    let level = MAX_LEVEL;
    while (level > 1 && expAt(SPECIES[species].curve, level) > known) level--;
    return whole(value, 1, MAX_LEVEL, level);
  },
  exp(value, { species, level }) {
    const { curve } = SPECIES[species];
    const from = expAt(curve, level);
    return whole(value, from, level === MAX_LEVEL ? from : expAt(curve, level + 1) - 1, from);
  },
  gender(value, { species }) {
    const { femaleIn8 } = SPECIES[species];
    if (femaleIn8 === null) return "none";
    if ((value === "female" && femaleIn8 > 0) || (value === "male" && femaleIn8 < 8)) return value;
    return femaleIn8 > 4 ? "female" : "male";
  },
  hidden: (value) => readStats(value, HIDDEN_MAX),
  training: (value) => train(readStats(null, 0), readStats(value, TRAINING_MAX)),
  moves: readMoves,
  egg: (value) => (value === undefined ? value : whole(value, 0, EGG_STEPS, EGG_STEPS)),
  hp(value, made) {
    if (made.egg !== undefined) return 0;
    const full = statsOf(made).hp;
    return whole(value, 0, full, full);
  },
  status: readStatus,
  name: (value) => (isName(value) ? value : undefined),
  held: (value) => (typeof value === "string" ? value : undefined),
};

/** Only as deep as `made`, so nothing in a file can be too deep for it. */
const same = (made: unknown, raw: unknown): boolean => {
  if (typeof made !== "object" || made === null) return made === raw;
  if (typeof raw !== "object" || raw === null) return false;
  const keys = Object.keys(made);
  return (
    keys.length === Object.keys(raw).length &&
    keys.every((key) => same((made as Raw)[key], (raw as Raw)[key]))
  );
};

export function readCreature(raw: unknown, repairs: string[]): Creature {
  if (!isObject(raw)) throw new BadSave("a creature");
  onlyKnows(raw, FIELDS, "field of a creature");
  const { species } = raw;
  if (typeof species !== "string") throw new BadSave("species");
  if (!Object.hasOwn(SPECIES, species)) throw new BadSave(`no creature called ${species}`, true);
  const made = create(species as SpeciesId, 1, () => 0);
  for (const key of Object.keys(FIELDS) as (keyof Creature)[]) {
    const value = FIELDS[key](raw[key], made, raw);
    // No name or item is no field at all: one holding undefined would not match its own save.
    if (value !== undefined) Object.assign(made, { [key]: value });
    // Saves from before statuses have none, which is healthy and not damage.
    if (value !== raw[key] && !same(value, raw[key] ?? null)) repairs.push(`${key} of ${species}`);
  }
  // Kept even if unknown, as in the bag.
  if (made.held !== undefined && !isItem(made.held)) repairs.push(`no item called ${made.held}`);
  return made;
}

/**
 * Puts right what is damaged, or throws `BadSave`. Never leaves a creature out.
 * `extra` are creatures already read that go to `kept`.
 */
export function readParty(
  rawParty: unknown[],
  rawKept: unknown[] = [],
  mayBeEmpty = false,
  extra: Creature[] = [],
): { party: Creature[]; kept: Creature[]; repairs: string[] } {
  const repairs: string[] = [];
  const readAll = (raw: unknown[]) => raw.map((creature) => readCreature(creature, repairs));
  let party = readAll(rawParty);
  const kept = [...readAll(rawKept), ...extra];
  if (party.length > PARTY_MAX) {
    kept.push(...party.splice(PARTY_MAX));
    repairs.push("kept those past the sixth in the party");
  }
  if (!party.length && !kept.length && mayBeEmpty) return { party, kept, repairs };
  const isReal = ({ egg }: Creature) => egg === undefined;
  if (!party.some(isReal)) {
    const what = party.length ? "a party of only eggs" : "an empty party";
    const at = kept.findIndex(isReal);
    const [real] = at < 0 ? [starter()] : kept.splice(at, 1);
    if (party.length === PARTY_MAX) kept.push(...party.splice(-1));
    party.push(real);
    repairs.push(`a ${at < 0 ? "starter" : "kept creature"} for ${what}`);
  }
  // After the moves above, so reading the result again finds nothing to heal.
  if (party.every(({ hp }) => hp === 0)) {
    party = party.map(healed);
    repairs.push("healed the party");
  }
  return { party, kept, repairs };
}
