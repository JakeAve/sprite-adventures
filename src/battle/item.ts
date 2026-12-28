import { GOODS } from "../items/items";
import { useOn } from "../items/use";
import { cure } from "./conditions";
import { stage } from "./effects";
import { setHealth, type Battle, type Choice, type SideId } from "./state";

export function useItem(
  battle: Battle,
  side: SideId,
  { item, at }: Choice & { kind: "item" },
): void {
  const { state, emit } = battle;
  const { team, active } = state.sides[side];
  const target = team[at];
  const changed = target && useOn(item, target);
  if (!changed) throw new RangeError(`Can’t use ${item} on ${at}`);

  state.spent.push(item);
  emit({ kind: "item", side, item, creature: structuredClone(changed) });
  // On the bench there is no panel to follow it.
  if (at !== active) return void Object.assign(target, changed);
  if (!changed.status) cure(battle, side);
  setHealth(battle, side, changed.hp);
  if (GOODS[item].rush)
    stage(battle, side, { does: "stage", who: "self", stat: "speed", by: 1, chance: 100 });
}
