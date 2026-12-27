import { statsOf } from "../creatures/creature";
import { damage, rollSpread } from "../creatures/rules";
import { SPECIES } from "../creatures/species";
import type { BattleMove, Effect, Status, Type } from "../creatures/types";
import { activeOf, bodyOf, other, setHealth, type Battle, type SideId } from "./state";

type Part = Effect & { does: "drain" | "recoil" | "heal" };

/** Who can never have it. */
const IMMUNE: Record<Status, readonly Type[]> = {
  burn: ["fire"],
  poison: ["poison", "steel"],
  paralysis: ["electric"],
  sleep: [],
  freeze: ["ice"],
};

const SELF_HIT: BattleMove = {
  name: "",
  text: "",
  type: "normal",
  kind: "physical",
  power: 40,
  accuracy: null,
  uses: 1,
};

export function afflict(
  battle: Battle,
  side: SideId,
  { status }: Effect & { does: "status" },
  dealt: number,
): void {
  const foe = other(side);
  const target = activeOf(battle.state, foe);
  const { types } = SPECIES[bodyOf(battle.state, foe).species];
  if (types.some((type) => IMMUNE[status].includes(type))) {
    // Only a support move gets here without taking health. A hit's side effect fails silently.
    if (dealt === 0) battle.emit({ kind: "noEffect", side: foe });
    return;
  }
  if (target.status) return;
  target.status =
    status === "sleep"
      ? { kind: status, turns: 1 + Math.floor(battle.random() * 3) }
      : { kind: status };
  battle.emit({ kind: "status", side: foe, status });
}

export function cure(battle: Battle, side: SideId): void {
  const creature = activeOf(battle.state, side);
  if (!creature.status) return;
  const status = creature.status.kind;
  creature.status = null;
  battle.emit({ kind: "cured", side, status });
}

export function confuse(battle: Battle, side: SideId): void {
  const foe = other(side);
  const { marks } = battle.state.sides[foe];
  if (marks.confused > 0) return;
  // 2 to 5 turns, and the one it recovers on.
  marks.confused = 3 + Math.floor(battle.random() * 4);
  battle.emit({ kind: "confusion", side: foe, now: "starts" });
}

export function flinch({ state }: Battle, side: SideId): void {
  state.sides[other(side)].marks.flinched = 1;
}

export function recharge({ state }: Battle, side: SideId, _: Effect, dealt: number): void {
  if (dealt > 0) state.sides[side].marks.recharge = 2;
}

export function drain(battle: Battle, side: SideId, { part }: Part, dealt: number): void {
  if (dealt > 0) restore(battle, side, dealt * part, "drain");
}

export function heal(battle: Battle, side: SideId, { part }: Part): void {
  restore(battle, side, statsOf(activeOf(battle.state, side)).hp * part, "heal");
}

function restore(battle: Battle, side: SideId, amount: number, by: "drain" | "heal"): void {
  const creature = activeOf(battle.state, side);
  if (creature.hp === statsOf(creature).hp) return;
  battle.emit({ kind: "healed", side, by });
  setHealth(battle, side, creature.hp + amount);
}

export function recoil(battle: Battle, side: SideId, { part }: Part, dealt: number): void {
  if (dealt === 0) return;
  battle.emit({ kind: "hurt", side, by: "recoil" });
  const { hp } = activeOf(battle.state, side);
  setHealth(battle, side, hp - Math.max(1, Math.floor(dealt * part)));
}

export function protect({ state, emit }: Battle, side: SideId): void {
  const { marks } = state.sides[side];
  if (marks.protect > 0) return;
  marks.protect = 2;
  emit({ kind: "protected", side });
}

export function copy({ state, emit }: Battle, side: SideId): void {
  const mine = state.sides[side];
  // Otherwise two of these could give each other new uses for ever.
  if (mine.marks.copy) return;
  const foe = other(side);
  const body = structuredClone(bodyOf(state, foe));
  for (const slot of body.moves) slot.uses = 5;
  mine.marks.copy = { ...body, status: null };
  mine.stages = { ...state.sides[foe].stages };
  emit({ kind: "copied", side, species: body.species });
}

export function resting({ state, emit }: Battle, side: SideId): boolean {
  if (state.sides[side].marks.recharge === 0) return true;
  emit({ kind: "held", side, by: "recharge" });
  return false;
}

export function asleep(battle: Battle, side: SideId): boolean {
  const { status } = activeOf(battle.state, side);
  if (status?.kind !== "sleep") return true;
  if (status.turns === 0) {
    cure(battle, side);
    return true;
  }
  status.turns--;
  battle.emit({ kind: "held", side, by: "sleep" });
  return false;
}

export function frozen(battle: Battle, side: SideId): boolean {
  if (activeOf(battle.state, side).status?.kind !== "freeze") return true;
  if (battle.random() < 0.2) {
    cure(battle, side);
    return true;
  }
  battle.emit({ kind: "held", side, by: "freeze" });
  return false;
}

export function flinching({ state, emit }: Battle, side: SideId): boolean {
  if (state.sides[side].marks.flinched === 0) return true;
  emit({ kind: "held", side, by: "flinch" });
  return false;
}

export function dazed(battle: Battle, side: SideId): boolean {
  const { state, random, emit } = battle;
  const { marks, stages } = state.sides[side];
  if (marks.confused === 0) return true;
  marks.confused--;
  if (marks.confused === 0) {
    emit({ kind: "confusion", side, now: "ends" });
    return true;
  }
  emit({ kind: "confusion", side, now: "goesOn" });
  if (random() >= 1 / 3) return true;

  const creature = activeOf(state, side);
  const self = { level: creature.level, types: [], stats: statsOf(bodyOf(state, side)), stages };
  const amount = damage(self, self, SELF_HIT, { crit: false, spread: rollSpread(random) });
  emit({ kind: "confusion", side, now: "hitsSelf" });
  setHealth(battle, side, creature.hp - amount);
  return false;
}

export function numb({ state, random, emit }: Battle, side: SideId): boolean {
  if (activeOf(state, side).status?.kind !== "paralysis" || random() >= 1 / 4) return true;
  emit({ kind: "held", side, by: "paralysis" });
  return false;
}

export function slowed({ state }: Battle, side: SideId, speed: number): number {
  return activeOf(state, side).status?.kind === "paralysis" ? speed / 2 : speed;
}

/** Not rounded, because 0 would stop the hit. */
export function weakened(
  { state }: Battle,
  side: SideId,
  { kind }: BattleMove,
  amount: number,
): number {
  const burned = activeOf(state, side).status?.kind === "burn";
  return burned && kind === "physical" ? amount / 2 : amount;
}

export function ache(battle: Battle, side: SideId): void {
  const creature = activeOf(battle.state, side);
  const by = creature.status?.kind;
  if (by !== "burn" && by !== "poison") return;
  const part = Math.floor(statsOf(creature).hp / (by === "burn" ? 16 : 8));
  battle.emit({ kind: "hurt", side, by });
  setHealth(battle, side, creature.hp - Math.max(1, part));
}

export function countDown({ state }: Battle, side: SideId): void {
  const { marks } = state.sides[side];
  for (const mark of ["flinched", "protect", "recharge"] as const)
    marks[mark] = Math.max(0, marks[mark] - 1);
}
