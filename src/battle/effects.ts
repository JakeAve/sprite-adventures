import type { Effect } from "../creatures/types";
import { afflict, confuse, flinch, recharge } from "./conditions";
import { other, type Battle, type SideId } from "./state";

export type Apply<E> = (battle: Battle, side: SideId, effect: E, dealt: number) => void;

/**
 * Table 2: what a move does besides damage, by `does` in the move data. An effect with no entry
 * does nothing yet. `side` is who used the move, and `dealt` is the health it took. The chance
 * is already drawn. An effect on the other side is skipped if it fainted or a hit took nothing.
 */
export const EFFECTS: { [Does in Effect["does"]]?: Apply<Effect & { does: Does }> } = {
  stage,
  status: afflict,
  confuse,
  flinch,
  recharge,
};

function stage(battle: Battle, side: SideId, effect: Effect & { does: "stage" }): void {
  const { who, stat, by } = effect;
  const target = who === "self" ? side : other(side);
  const { stages } = battle.state.sides[target];
  const before = stages[stat];
  stages[stat] = Math.min(6, Math.max(-6, before + by));
  if (stages[stat] === before) return;
  battle.emit({
    kind: "stage",
    side: target,
    stat,
    by: stages[stat] - before,
    stages: stages[stat],
  });
}
