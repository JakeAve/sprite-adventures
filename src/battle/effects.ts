import type { Effect } from "../creatures/types";
import type { Battle, SideId } from "./state";

export type Apply<E> = (battle: Battle, side: SideId, effect: E, dealt: number) => void;

/**
 * Table 2: what a move does besides damage, by `does` in the move data. An effect with no entry
 * does nothing yet. `side` is who used the move, and `dealt` is the health it took.
 */
export const EFFECTS: { [Does in Effect["does"]]?: Apply<Effect & { does: Does }> } = {};
