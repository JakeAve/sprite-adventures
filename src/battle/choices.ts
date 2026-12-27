import type { Creature } from "../creatures/creature";
import { MOVES } from "../creatures/moves";
import { run } from "./run";
import { activeOf, type Battle, type Choice, type SideId } from "./state";

export type Kind<C> = {
  order(creature: Creature, choice: C): number;
  act(battle: Battle, side: SideId, choice: C): void;
};

/**
 * Table 1: what a side can choose. The lower `order` goes first, then the faster creature:
 * 0 run; 1 capsule, switch and item; 2 a move that goes first; 3 any other move.
 */
export const KINDS: { [K in Choice["kind"]]: Kind<Choice & { kind: K }> } = {
  run: { order: () => 0, act: run },
  move: {
    order: ({ moves }, { at }) => (MOVES[moves[at].id].first ? 2 : 3),
    act({ state, emit }, side, { at }) {
      const slot = activeOf(state, side).moves[at];
      slot.uses--;
      emit({ kind: "used", side, move: slot.id, uses: slot.uses });
    },
  },
};
