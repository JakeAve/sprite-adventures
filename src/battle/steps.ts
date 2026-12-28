import type { BattleMove } from "../creatures/types";
import {
  ache,
  asleep,
  countDown,
  dazed,
  flinching,
  frozen,
  numb,
  resting,
  slowed,
  weakened,
} from "./conditions";
import { reward } from "./growth";
import { eatPlum, honed, nibble, shielded } from "./held";
import type { Battle, SideId } from "./state";

/**
 * Table 3: what else happens at fixed points of a turn. Each list runs in the order written here.
 * `side` is whose creature is moving, being timed, hitting, fainting or ending its turn.
 */
export const STEPS: {
  /** Before a use is spent. False stops the move, and the step says why. */
  beforeMove: ((battle: Battle, side: SideId, move: BattleMove) => boolean)[];
  /** Changes the speed that decides who goes first, after stages. Not used for running away. */
  speed: ((battle: Battle, side: SideId, speed: number) => number)[];
  /** Changes what one hit does. 0 stops it. */
  damage: ((battle: Battle, side: SideId, move: BattleMove, amount: number) => number)[];
  /** Before the battle can end, so the last faint counts too. */
  afterFaint: ((battle: Battle, side: SideId) => void)[];
  /**
   * Each step runs for the faster side, then the other, before the next step starts.
   * Equal speeds go to you. A fainted creature is skipped.
   */
  endOfTurn: ((battle: Battle, side: SideId) => void)[];
} = {
  beforeMove: [resting, asleep, frozen, flinching, dazed, numb],
  speed: [slowed],
  damage: [weakened, honed, shielded],
  afterFaint: [(battle, side) => side === "foe" && reward(battle)],
  endOfTurn: [ache, eatPlum, nibble, countDown],
};
