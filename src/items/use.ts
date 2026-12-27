import { statsOf, type Creature } from "../creatures/creature";
import { GOODS, type ItemId } from "./items";

/** A changed copy, or null if the item would do nothing for this creature. */
export function useOn(item: ItemId, creature: Creature): Creature | null {
  const { heals, cures, wakes } = GOODS[item];
  const { hp, status } = creature;
  const full = statsOf(creature).hp;
  if (hp === 0) return wakes ? { ...creature, hp: Math.ceil(full / 2) } : null;
  if (heals && hp < full) return { ...creature, hp: Math.min(full, hp + heals) };
  if (cures && status) return { ...creature, status: null };
  return null;
}
