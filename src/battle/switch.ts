import {
  enter,
  record,
  type Battle,
  type Choice,
  type Event,
  type Side,
  type SideId,
  type State,
} from "./state";

/** Why this one can't go in. The active one may have fainted, and then that is the reason. */
export function whyNot({ team, active }: Side, at: number): "fainted" | "active" | null {
  if (team[at].hp === 0) return "fainted";
  return at === active ? "active" : null;
}

/** Every entry into a battle that has started comes through here. */
function goIn({ state, emit }: Battle, side: SideId, at: number): void {
  const { team } = state.sides[side];
  const no = team[at] ? whyNot(state.sides[side], at) : "not there";
  if (no) throw new RangeError(`Can’t send in ${at}: ${no}`);
  enter(state.sides[side], at);
  // A copy, since the foe may still hit it this turn.
  emit({ kind: "sent", side, creature: structuredClone(team[at]) });
}

export const switchTo = (battle: Battle, side: SideId, { to }: Choice & { kind: "switch" }): void =>
  goIn(battle, side, to);

/** Replaces a fainted creature between turns, so the other side doesn't act. */
export const sendIn = (state: State, side: SideId, at: number): { state: State; events: Event[] } =>
  record(
    state,
    () => {
      throw new Error("Sending in draws nothing");
    },
    (battle) => goIn(battle, side, at),
  );
