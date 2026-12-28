import type { Creature } from "../creatures/creature";
import { expFrom, grow, movesAtLevel, pointsFrom } from "../creatures/growth";
import { expAt, MAX_LEVEL } from "../creatures/rules";
import { SPECIES } from "../creatures/species";
import { activeOf, type Battle } from "./state";

/** Everyone on your team with health grows from the foe that is active now. */
export function reward(battle: Battle): void {
  const { state, emit } = battle;
  const fallen = activeOf(state, "foe");
  const you = state.sides.you;
  const points = pointsFrom(fallen.species);
  /** Gives the training, and says how much experience there is room for. */
  const due = (at: number, part: 1 | 0.5) => {
    const creature = you.team[at];
    // In place, because a turn holds on to who is in it.
    Object.assign(creature, grow(creature, 0, points));
    const room = expAt(SPECIES[creature.species].curve, MAX_LEVEL) - creature.exp;
    return { at, amount: Math.min(room, expFrom(fallen, creature.level, part)) };
  };

  const healthy = you.team.flatMap(({ hp }, at) => (hp > 0 ? [at] : []));
  for (const at of healthy.filter((at) => you.fought.includes(at))) {
    const { amount } = due(at, 1);
    if (amount > 0) emit({ kind: "gained", creature: structuredClone(you.team[at]), amount });
    climb(battle, at, amount);
  }
  const rest = healthy.filter((at) => !you.fought.includes(at)).map((at) => due(at, 0.5));
  if (rest.some(({ amount }) => amount > 0)) emit({ kind: "restGained" });
  for (const { at, amount } of rest) climb(battle, at, amount);

  you.fought = [you.active];
}

/** One level at a time, so no move is skipped. */
function climb({ state, emit }: Battle, at: number, amount: number): void {
  const { team, active } = state.sides.you;
  const creature: Creature = team[at];
  const { curve } = SPECIES[creature.species];
  const out = at === active;
  while (amount > 0) {
    const { level } = creature;
    const part = Math.min(amount, expAt(curve, level + 1) - creature.exp);
    Object.assign(creature, grow(creature, part, {}));
    amount -= part;
    const up = creature.level > level;
    if (up || out) emit({ kind: "exp", creature: structuredClone(creature), out, up });
    if (!up) continue;
    for (const move of movesAtLevel(creature.species, creature.level))
      emit({ kind: "learns", at, move });
  }
}
