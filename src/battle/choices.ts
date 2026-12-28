import type { Creature } from "../creatures/creature";
import { throwCapsule } from "./capsule";
import { useItem } from "./item";
import { moveAt, useMove } from "./move";
import { run } from "./run";
import type { Battle, Choice, SideId } from "./state";
import { switchTo } from "./switch";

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
  capsule: { order: () => 1, act: throwCapsule },
  switch: { order: () => 1, act: switchTo },
  item: { order: () => 1, act: useItem },
  move: {
    order: (creature, { at }) => (moveAt(creature, at).first ? 2 : 3),
    act: (battle, side, { at }) => useMove(battle, side, at),
  },
};
