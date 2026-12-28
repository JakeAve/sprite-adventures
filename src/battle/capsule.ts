import { statsOf } from "../creatures/creature";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { STATS, type Status } from "../creatures/types";
import { reward } from "./growth";
import { activeOf, other, type Battle, type Choice, type SideId } from "./state";

export type CapsuleId = "capsule" | "fine-capsule" | "grand-capsule";

/** `times` multiplies the odds. */
export const CAPSULES: Record<CapsuleId, { name: string; text: string; times: number }> = {
  capsule: { name: "Capsule", text: "Catches a wild creature.", times: 1 },
  "fine-capsule": { name: "Fine Capsule", text: "Catches better than a capsule.", times: 1.5 },
  "grand-capsule": { name: "Grand Capsule", text: "The best at catching.", times: 2 },
};

/** Creatures whose stats alone would make them too easy to catch. */
const RATES: Partial<Record<SpeciesId, number>> = { ribbling: 45, prismite: 45 };

/** From 3, the hardest, to 255. */
export function catchRate(species: SpeciesId): number {
  const total = STATS.reduce((sum, stat) => sum + SPECIES[species].base[stat], 0);
  return RATES[species] ?? Math.min(255, Math.max(3, Math.round(255 - 0.8 * (total - 250))));
}

const CHECKS = 4;

/** The chance that all the checks hold, from 0 to 1. At 1 it is sure, and nothing is drawn. */
export function catchOdds(
  rate: number,
  hp: number,
  max: number,
  times: number,
  status: Status | null,
): number {
  const ease = status === null ? 1 : status === "sleep" || status === "freeze" ? 2.5 : 1.5;
  const x = Math.floor((rate * times * ease * (3 * max - 2 * hp)) / (3 * max));
  return (Math.min(255, Math.max(1, x)) / 255) ** 0.75;
}

export function throwCapsule(
  battle: Battle,
  side: SideId,
  { capsule }: Choice & { kind: "capsule" },
): void {
  const { state, random, emit } = battle;
  if (!state.canRun) throw new RangeError("Can’t catch another trainer’s creature");
  state.spent.push(capsule);

  const target = activeOf(state, other(side));
  const { hp: max } = statsOf(target);
  const status = target.status?.kind ?? null;
  const { times } = CAPSULES[capsule];
  const odds = catchOdds(catchRate(target.species), target.hp, max, times, status);
  let held = odds === 1 ? CHECKS : 0;
  while (held < CHECKS && random() < odds ** (1 / CHECKS)) held++;

  const caught = held === CHECKS;
  emit({ kind: "capsule", side, shakes: Math.min(held, 3), caught });
  if (!caught) return;
  state.over = "caught";
  // Only a foe can be caught.
  reward(battle);
}
