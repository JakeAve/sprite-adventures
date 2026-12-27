import { statsOf, type Creature } from "../creatures/creature";
import { BAG, withMore, type Bag } from "./bag";
import { GOODS, type ItemId } from "./items";

/** A changed copy, or null if the item would do nothing for this creature. */
export function useOn(item: ItemId, creature: Creature): Creature | null {
  if (creature.egg !== undefined) return null;
  const { heals, cures, wakes } = GOODS[item];
  const { hp, status } = creature;
  const full = statsOf(creature).hp;
  if (hp === 0) return wakes ? { ...creature, hp: Math.ceil(full / 2) } : null;
  if (heals && hp < full) return { ...creature, hp: Math.min(full, hp + heals) };
  if (cures && status) return { ...creature, status: null };
  return null;
}

/**
 * Gives it an item from the bag to hold, or nothing, and puts what it held in the bag. Null if the
 * bag has no room for that.
 */
export function hold(
  bag: Bag,
  creature: Creature,
  item?: ItemId,
): { bag: Bag; creature: Creature } | null {
  const { held, ...rest } = creature;
  if (held !== undefined && (bag.get(held) ?? 0) >= BAG.most) return null;
  const left = item ? withMore(bag, item, -1) : bag;
  return {
    bag: held === undefined ? left : withMore(left, held, 1),
    creature: item ? { ...rest, held: item } : rest,
  };
}
