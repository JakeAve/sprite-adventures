import type { BattleMove, Effect } from "../creatures/types";
import { afflict, confuse, drain, flinch, heal, protect, recharge, recoil } from "./conditions";
// `move.ts` imports this file too. That is safe while neither uses the other outside a function.
import { strike } from "./move";
import { activeOf, other, type Battle, type SideId } from "./state";

export type Apply<E> = (
  battle: Battle,
  side: SideId,
  effect: E,
  dealt: number,
  move: BattleMove,
) => void;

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
  drain,
  recoil,
  heal,
  protect,
  hits,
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

/** The first hit has already landed, and took `dealt`. */
function hits(
  battle: Battle,
  side: SideId,
  { min, max }: Effect & { does: "hits" },
  dealt: number,
  move: BattleMove,
): void {
  const foe = other(side);
  const draw = battle.random();
  const most = Math.min(max, min + [0.35, 0.7, 0.85].filter((edge) => draw >= edge).length);
  // How well it works is said once, by the first hit.
  const emit: Battle["emit"] = (event) => {
    if (event.kind !== "effective") battle.emit(event);
  };
  let count = 0;
  let taken = dealt;
  while (taken > 0) {
    count++;
    if (count === most || activeOf(battle.state, foe).hp === 0) break;
    taken = strike({ ...battle, emit }, side, move);
  }
  if (count > 1) battle.emit({ kind: "hits", side: foe, count });
}
