import { statsOf } from "../creatures/creature";
import { bodyOf, other, type Battle, type SideId } from "./state";

export function run(battle: Battle, side: SideId): void {
  const { state, random, emit } = battle;
  if (!state.canRun) return emit({ kind: "stuck", side });

  state.runs++;
  const mine = statsOf(bodyOf(state, side)).speed;
  const theirs = statsOf(bodyOf(state, other(side))).speed;
  const away =
    mine >= theirs ||
    Math.floor((mine * 128) / theirs) + 30 * state.runs > Math.floor(random() * 256);
  if (away) state.over = "ran";
  else emit({ kind: "stuck", side });
}
