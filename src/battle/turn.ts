import { statsOf } from "../creatures/creature";
import { staged } from "../creatures/rules";
import type { Random } from "../creatures/types";
import { KINDS, type Kind } from "./choices";
import {
  activeOf,
  bodyOf,
  other,
  record,
  type Battle,
  type Choice,
  type Event,
  type SideId,
  type State,
} from "./state";
import { STEPS } from "./steps";

/*
 * The order of random draws in a turn. Tests count them, so a new draw goes in this list.
 * 1. Who goes first, only if the order and the speed are both equal.
 * 2. Running away, only for the slower creature.
 * 3. Before each move, only if it gets that far: one for a frozen creature to thaw; one for a
 *    confused creature to hit itself, unless it recovers, and one for the spread if it does; one
 *    for a numb creature to lose its turn. Resting, sleep and flinching draw nothing.
 * 4. For each move: accuracy, unless it never misses; then critical and spread, unless it is a
 *    support move; then one for each effect with a chance, in the data's order, even at 100% or
 *    if the target has fainted. A target the move's type can't touch draws nothing, and neither
 *    does a blocked move or one aimed at a creature that had already fainted.
 * 5. Right after its effect's own draw, one for the length of a new sleep or confusion, only if
 *    it takes hold.
 * 6. After the first of several hits: one for how many, even if the target has fainted, then
 *    critical and spread for each extra hit.
 * 7. A capsule: one for each check, up to the first that fails. None if it is sure.
 * A switch, an item and `sendIn` draw nothing.
 * The other side's choice is drawn before the turn, by whoever calls it.
 */

export const turn = (
  state: State,
  choices: Record<SideId, Choice>,
  random: Random,
): { state: State; events: Event[] } =>
  record(state, random, (battle) => {
    const first = firstToAct(battle, choices);
    // Read now, so a creature sent in for a fainted one doesn't get its action.
    const actors = [first, other(first)].map((side) => ({
      side,
      creature: activeOf(battle.state, side),
    }));
    for (const { side, creature } of actors) {
      if (creature.hp === 0) continue;
      kindOf(choices[side]).act(battle, side, choices[side]);
      if (settle(battle)) return;
    }

    for (const step of STEPS.endOfTurn) {
      const faster = speedOf(battle, "you") >= speedOf(battle, "foe") ? "you" : "foe";
      for (const side of [faster, other(faster)] as const) {
        if (activeOf(battle.state, side).hp === 0) continue;
        step(battle, side);
        if (settle(battle)) return;
      }
    }
  });

const kindOf = (choice: Choice) => KINDS[choice.kind] as Kind<Choice>;

function firstToAct(battle: Battle, choices: Record<SideId, Choice>): SideId {
  const order = (side: SideId) =>
    kindOf(choices[side]).order(bodyOf(battle.state, side), choices[side]);
  const by = order("foe") - order("you") || speedOf(battle, "you") - speedOf(battle, "foe");
  return by > 0 || (by === 0 && battle.random() < 0.5) ? "you" : "foe";
}

function speedOf(battle: Battle, side: SideId): number {
  const { speed } = statsOf(bodyOf(battle.state, side));
  return STEPS.speed.reduce(
    (now, step) => step(battle, side, now),
    staged(speed, battle.state.sides[side].stages.speed),
  );
}

/** After every action and every end-of-turn step: faints first, then whether it is over. */
function settle(battle: Battle): boolean {
  const { state, fell, emit } = battle;
  for (let side = fell.shift(); side; side = fell.shift()) {
    emit({ kind: "fainted", side });
    for (const step of STEPS.afterFaint) step(battle, side);
  }

  const beaten = (side: SideId) => state.sides[side].team.every(({ hp }) => hp === 0);
  // Yours is checked first: with nobody left on either side, you lose.
  state.over ??= beaten("you") ? "lost" : beaten("foe") ? "won" : null;
  if (state.over) emit({ kind: "over", how: state.over });
  return state.over !== null;
}
