import { MOVES_A } from "./moves-a";
import { MOVES_B } from "./moves-b";

export const MOVES = { ...MOVES_A, ...MOVES_B };

export type MoveId = keyof typeof MOVES;
