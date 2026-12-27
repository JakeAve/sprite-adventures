import { MOVES_A } from "./moves-a";
import { MOVES_B } from "./moves-b";
import type { BattleMove } from "./types";

const all = { ...MOVES_A, ...MOVES_B };

export type MoveId = keyof typeof all;

// Widened, so `first`, `highCrit` and `effects` can be read from any of them.
export const MOVES: Record<MoveId, BattleMove> = all;
