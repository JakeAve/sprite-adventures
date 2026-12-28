import { statsOf } from "../creatures/creature";
import type { BattleMove } from "../creatures/types";
import { activeOf, other, setHealth, type Battle, type Event, type SideId } from "./state";

/** Not rounded, like `weakened`. */
export function honed({ state }: Battle, side: SideId, { kind }: BattleMove, amount: number) {
  // Not from `bodyOf`: a copy carries what the other one holds.
  const sharp = activeOf(state, side).held === "whetstone";
  return sharp && kind === "physical" ? amount * 1.1 : amount;
}

/** `side` is the attacker: the band is on the other one. Not rounded either. */
export function shielded({ state }: Battle, side: SideId, _move: BattleMove, amount: number) {
  const hit = activeOf(state, other(side));
  return hit.held === "night-band" && hit.hp === statsOf(hit).hp ? amount * 0.75 : amount;
}

export function eatPlum(battle: Battle, side: SideId): void {
  const creature = activeOf(battle.state, side);
  if (creature.held !== "dried-plum" || creature.hp * 2 > statsOf(creature).hp) return;
  // No field at all, as in a save.
  delete creature.held;
  eat(battle, side, "dried-plum", 1 / 4);
}

export function nibble(battle: Battle, side: SideId): void {
  const creature = activeOf(battle.state, side);
  if (creature.held !== "crumb-tin" || creature.hp === statsOf(creature).hp) return;
  eat(battle, side, "crumb-tin", 1 / 16);
}

function eat(
  battle: Battle,
  side: SideId,
  item: (Event & { kind: "eats" })["item"],
  part: number,
): void {
  const creature = activeOf(battle.state, side);
  battle.emit({ kind: "eats", side, item });
  setHealth(battle, side, creature.hp + Math.max(1, Math.floor(statsOf(creature).hp * part)));
}
