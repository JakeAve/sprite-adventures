import { statsOf } from "../creatures/creature";
import { activeOf, other, type Battle, type SideId } from "./state";

/** Always works for a creature at least as fast. For a slower one, each try is likelier. */
export function run(battle: Battle, side: SideId): void {
  const { state, random, emit } = battle;
  if (!state.canRun) return emit({ kind: "stuck", side });

  state.runs++;
  const mine = statsOf(activeOf(state, side)).speed;
  const theirs = statsOf(activeOf(state, other(side))).speed;
  const away =
    mine >= theirs ||
    Math.floor((mine * 128) / theirs) + 30 * state.runs > Math.floor(random() * 256);
  if (away) state.over = "ran";
  else emit({ kind: "stuck", side });
}
