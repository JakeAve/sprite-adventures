export const TYPES = [
  "normal",
  "fire",
  "water",
  "electric",
  "grass",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
] as const;
export type Type = (typeof TYPES)[number];

/** By attacking type: who takes double, half and nothing. Every other pairing is normal. */
const CHART: Record<Type, { double?: Type[]; half?: Type[]; none?: Type[] }> = {
  normal: { half: ["rock", "steel"], none: ["ghost"] },
  fire: {
    double: ["grass", "ice", "bug", "steel"],
    half: ["fire", "water", "rock", "dragon"],
  },
  water: { double: ["fire", "ground", "rock"], half: ["water", "grass", "dragon"] },
  electric: {
    double: ["water", "flying"],
    half: ["electric", "grass", "dragon"],
    none: ["ground"],
  },
  grass: {
    double: ["water", "ground", "rock"],
    half: ["fire", "grass", "poison", "flying", "bug", "dragon", "steel"],
  },
  ice: { double: ["grass", "ground", "flying", "dragon"], half: ["fire", "water", "ice", "steel"] },
  fighting: {
    double: ["normal", "ice", "rock", "dark", "steel"],
    half: ["poison", "flying", "psychic", "bug"],
    none: ["ghost"],
  },
  poison: { double: ["grass"], half: ["poison", "ground", "rock", "ghost"], none: ["steel"] },
  ground: {
    double: ["fire", "electric", "poison", "rock", "steel"],
    half: ["grass", "bug"],
    none: ["flying"],
  },
  flying: { double: ["grass", "fighting", "bug"], half: ["electric", "rock", "steel"] },
  psychic: { double: ["fighting", "poison"], half: ["psychic", "steel"], none: ["dark"] },
  bug: {
    double: ["grass", "psychic", "dark"],
    half: ["fire", "fighting", "poison", "flying", "ghost", "steel"],
  },
  rock: { double: ["fire", "ice", "flying", "bug"], half: ["fighting", "ground", "steel"] },
  ghost: { double: ["psychic", "ghost"], half: ["dark", "steel"], none: ["normal"] },
  dragon: { double: ["dragon"], half: ["steel"] },
  dark: { double: ["psychic", "ghost"], half: ["fighting", "dark", "steel"] },
  steel: { double: ["ice", "rock"], half: ["fire", "water", "electric", "steel"] },
};

export function effectiveness(attack: Type, against: readonly Type[]): number {
  const { double, half, none } = CHART[attack];
  return against.reduce(
    (by, type) =>
      by * (none?.includes(type) ? 0 : double?.includes(type) ? 2 : half?.includes(type) ? 0.5 : 1),
    1,
  );
}

export const STATS = ["hp", "attack", "defense", "spAttack", "spDefense", "speed"] as const;
export type Stat = (typeof STATS)[number];
export type Stats = Record<Stat, number>;
export type StageStat = Exclude<Stat, "hp"> | "accuracy" | "evasion";
export type Random = () => number;

export const STATUSES = ["burn", "poison", "paralysis", "sleep", "freeze"] as const;
export type Status = (typeof STATUSES)[number];

/** `chance` is a percentage. */
export type Effect =
  | { does: "stage"; who: "self" | "foe"; stat: StageStat; by: number; chance: number }
  | { does: "status"; status: Status; chance: number }
  | { does: "confuse" | "flinch"; chance: number }
  | { does: "drain" | "recoil" | "heal"; part: number }
  | { does: "hits"; min: number; max: number }
  | { does: "protect" | "recharge" | "copy" };

export type BattleMove = {
  name: string;
  text: string;
  type: Type;
  kind: "physical" | "special" | "support";
  power: number | null;
  /** null never misses. */
  accuracy: number | null;
  uses: number;
  first?: true;
  highCrit?: true;
  effects?: Effect[];
};

export type Curve = "medium" | "fast" | "slow" | "mediumSlow";
export type EggGroup =
  | "beast"
  | "sky"
  | "bug"
  | "plant"
  | "fish"
  | "shell"
  | "stone"
  | "spirit"
  | "scaled"
  | "folk";
export type Gender = "female" | "male" | "none";

export type Species<M extends string = string> = {
  no: number;
  name: string;
  types: readonly [Type] | readonly [Type, Type];
  base: Stats;
  curve: Curve;
  femaleIn8: number | null;
  eggs: readonly EggGroup[] | readonly ["any"];
  learns: readonly (readonly [level: number, move: M])[];
  evolves?: { to: string } & ({ level: number } | { item: string });
};
