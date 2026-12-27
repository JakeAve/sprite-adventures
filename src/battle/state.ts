import { statsOf, type Creature } from "../creatures/creature";
import type { MoveId } from "../creatures/moves";
import type { Random, StageStat } from "../creatures/types";
import type { LAST_RESORT } from "./move";

export type SideId = "you" | "foe";
export type Side = { team: Creature[]; active: number; stages: Record<StageStat, number> };
export type Ending = "won" | "lost" | "ran";

/** Plain JSON. `runs` counts the tries to run away. */
export type State = {
  sides: Record<SideId, Side>;
  canRun: boolean;
  runs: number;
  over: Ending | null;
};

/** What a side can do with its turn. Each kind has an entry in `KINDS`. */
export type Choice = { kind: "move"; at: number } | { kind: "run" };

/**
 * What happened, in order, for the screen to play. Numbers are the ones after the change.
 * `side` is who it happened to: for `missed`, `noEffect`, `critical` and `effective`, the target.
 */
export type Event =
  | { kind: "used"; side: SideId; move: MoveId | typeof LAST_RESORT; uses: number }
  | { kind: "missed"; side: SideId }
  | { kind: "noEffect"; side: SideId }
  | { kind: "critical"; side: SideId }
  | { kind: "effective"; side: SideId; times: number }
  | { kind: "health"; side: SideId; hp: number }
  | { kind: "stage"; side: SideId; stat: StageStat; by: number; stages: number }
  | { kind: "cost"; side: SideId }
  | { kind: "nothing"; side: SideId }
  | { kind: "fainted"; side: SideId }
  | { kind: "stuck"; side: SideId }
  | { kind: "over"; how: Ending };

/**
 * The working copy every table entry gets, free to change. `fell` holds the sides whose
 * creature fainted since the last action. Set `state.over` to end the battle.
 */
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

const sideOf = (team: Creature[]): Side => ({ team, active: 0, stages: { ...NO_STAGES } });

/** The first creature of each team starts. */
export const newBattle = (you: Creature[], foe: Creature[], canRun = true): State => ({
  sides: { you: sideOf(you), foe: sideOf(foe) },
  canRun,
  runs: 0,
  over: null,
});

export function enter(side: Side, at: number): void {
  side.active = at;
  side.stages = { ...NO_STAGES };
}

export const other = (side: SideId): SideId => (side === "you" ? "foe" : "you");

export const activeOf = ({ sides }: State, side: SideId): Creature =>
  sides[side].team[sides[side].active];

/** Where the moves with uses left are in the creature's list. */
export const usable = (creature: Creature): number[] =>
  creature.moves.flatMap(({ uses }, at) => (uses > 0 ? [at] : []));

/** The only way health changes. Says nothing if it stays the same. */
export function setHealth(battle: Battle, side: SideId, hp: number): void {
  const creature = activeOf(battle.state, side);
  const next = Math.min(statsOf(creature).hp, Math.max(0, Math.round(hp)));
  if (next === creature.hp) return;
  creature.hp = next;
  battle.emit({ kind: "health", side, hp: next });
  if (next > 0) return;
  battle.fell.push(side);
  battle.emit({ kind: "fainted", side });
}

/** Runs `act` on a copy of the state. Use it alone for a change that isn't a turn. */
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
