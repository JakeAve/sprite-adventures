import { statsOf, type Creature } from "../creatures/creature";
import type { MoveId } from "../creatures/moves";
import type { SpeciesId } from "../creatures/species";
import type { Random, StageStat, Status } from "../creatures/types";
import type { ItemId } from "../items/items";
import type { CapsuleId } from "./capsule";
import type { LAST_RESORT } from "./move";

export type SideId = "you" | "foe";
/** What wears off when a creature leaves. The numbers are turns left, and 0 is none. */
export type Marks = {
  /** Counts the turn it recovers on. */
  confused: number;
  flinched: number;
  /** 2 is safe now, and 1 was safe last turn. */
  protect: number;
  recharge: number;
  /** The creature it has turned into. */
  copy: Creature | null;
};
export type Side = {
  team: Creature[];
  active: number;
  /** Who has been in since the last foe fell. */
  fought: number[];
  stages: Record<StageStat, number>;
  marks: Marks;
};
export type Ending = "won" | "lost" | "ran" | "caught";

export type State = {
  sides: Record<SideId, Side>;
  canRun: boolean;
  runs: number;
  /** What has been used up, in order. */
  spent: ItemId[];
  over: Ending | null;
};

export type Choice =
  | { kind: "move"; at: number }
  | { kind: "run" }
  | { kind: "capsule"; capsule: CapsuleId }
  | { kind: "switch"; to: number }
  /** `at` is a place in the team, active or not. */
  | { kind: "item"; item: ItemId; at: number };

export type Event =
  | { kind: "used"; side: SideId; move: MoveId | typeof LAST_RESORT; uses: number }
  | { kind: "missed"; side: SideId }
  | { kind: "noEffect"; side: SideId }
  | { kind: "critical"; side: SideId }
  | { kind: "effective"; side: SideId; times: number }
  | { kind: "health"; side: SideId; hp: number }
  | { kind: "stage"; side: SideId; stat: StageStat; by: number; stages: number }
  | { kind: "status"; side: SideId; status: Status }
  | { kind: "cured"; side: SideId; status: Status }
  | { kind: "held"; side: SideId; by: "sleep" | "freeze" | "paralysis" | "flinch" | "recharge" }
  | { kind: "confusion"; side: SideId; now: "starts" | "goesOn" | "hitsSelf" | "ends" }
  | { kind: "hurt"; side: SideId; by: "burn" | "poison" | "recoil" }
  | { kind: "healed"; side: SideId; by: "drain" | "heal" }
  | { kind: "eats"; side: SideId; item: "crumb-tin" | "dried-plum" }
  | { kind: "hits"; side: SideId; count: number }
  | { kind: "protected"; side: SideId }
  | { kind: "blocked"; side: SideId }
  | { kind: "copied"; side: SideId; species: SpeciesId }
  | { kind: "cost"; side: SideId }
  | { kind: "nothing"; side: SideId }
  | { kind: "fainted"; side: SideId }
  | { kind: "stuck"; side: SideId }
  /** `side` threw it. */
  | { kind: "capsule"; side: SideId; shakes: number; caught: boolean }
  /** `creature` is a copy, as it is after use. */
  | { kind: "item"; side: SideId; item: ItemId; creature: Creature }
  /** `creature` is a copy, as it was on entering. */
  | { kind: "sent"; side: SideId; creature: Creature }
  // Each `creature` is a copy, as it is at that moment. `out` means it is the one in battle.
  | { kind: "gained"; creature: Creature; amount: number }
  | { kind: "restGained" }
  | { kind: "exp"; creature: Creature; out: boolean; up: boolean }
  | { kind: "learns"; at: number; move: MoveId }
  | { kind: "over"; how: Ending };

export type Battle = { state: State; random: Random; emit: (event: Event) => void; fell: SideId[] };

const NO_STAGES: Side["stages"] = {
  attack: 0,
  defense: 0,
  spAttack: 0,
  spDefense: 0,
  speed: 0,
  accuracy: 0,
  evasion: 0,
};

const NO_MARKS: Marks = { confused: 0, flinched: 0, protect: 0, recharge: 0, copy: null };

/** Starts with the first creature that has health. */
function sideOf(team: Creature[]): Side {
  const active = Math.max(
    0,
    team.findIndex(({ hp }) => hp > 0),
  );
  return { team, active, fought: [active], stages: { ...NO_STAGES }, marks: { ...NO_MARKS } };
}

export const newBattle = (you: Creature[], foe: Creature[], canRun = true): State => ({
  sides: { you: sideOf(you), foe: sideOf(foe) },
  canRun,
  runs: 0,
  spent: [],
  over: null,
});

export function enter(side: Side, at: number): void {
  side.active = at;
  if (!side.fought.includes(at)) side.fought.push(at);
  side.stages = { ...NO_STAGES };
  side.marks = { ...NO_MARKS };
}

export const other = (side: SideId): SideId => (side === "you" ? "foe" : "you");

export const activeOf = ({ sides }: State, side: SideId): Creature =>
  sides[side].team[sides[side].active];

/** What it looks like and fights as. Its health, status and level stay those of `activeOf`. */
export const bodyOf = (state: State, side: SideId): Creature =>
  state.sides[side].marks.copy ?? activeOf(state, side);

export const usable = (creature: Creature): number[] =>
  creature.moves.flatMap(({ uses }, at) => (uses > 0 ? [at] : []));

export function setHealth(battle: Battle, side: SideId, hp: number): void {
  const creature = activeOf(battle.state, side);
  const next = Math.min(statsOf(creature).hp, Math.max(0, Math.round(hp)));
  if (next === creature.hp) return;
  creature.hp = next;
  battle.emit({ kind: "health", side, hp: next });
  if (next > 0) return;
  creature.status = null;
  battle.fell.push(side);
}

export function record(
  state: State,
  random: Random,
  act: (battle: Battle) => void,
): { state: State; events: Event[] } {
  const events: Event[] = [];
  const copy = structuredClone(state);
  act({ state: copy, random, emit: (event) => void events.push(event), fell: [] });
  return { state: copy, events };
}
