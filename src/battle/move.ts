import { statsOf, type Creature } from "../creatures/creature";
import { MOVES } from "../creatures/moves";
import { damage, rollCrit, rollSpread, type Fighter } from "../creatures/rules";
import { SPECIES } from "../creatures/species";
import { effectiveness, type BattleMove, type Effect } from "../creatures/types";
import { cure } from "./conditions";
import { EFFECTS, type Apply } from "./effects";
import { activeOf, bodyOf, other, setHealth, usable, type Battle, type SideId } from "./state";
import { STEPS } from "./steps";

export const LAST_RESORT = "last-straw";

export const LAST_STRAW: BattleMove = {
  name: "Last Straw",
  text: "All that is left to try. It hurts the user too.",
  type: "normal",
  kind: "physical",
  power: 50,
  accuracy: null,
  uses: 1,
};

function slotAt(creature: Creature, at: number): Creature["moves"][number] | null {
  const left = usable(creature);
  if (left.length === 0) return null;
  if (!left.includes(at)) throw new RangeError(`No uses left in move ${at}`);
  return creature.moves[at];
}

export function moveAt(creature: Creature, at: number): BattleMove {
  const slot = slotAt(creature, at);
  return slot ? MOVES[slot.id] : LAST_STRAW;
}

export function useMove(battle: Battle, side: SideId, at: number): void {
  const body = bodyOf(battle.state, side);
  const slot = slotAt(body, at);
  const move = moveAt(body, at);
  if (!STEPS.beforeMove.every((step) => step(battle, side, move))) return;

  if (slot) slot.uses--;
  battle.emit({ kind: "used", side, move: slot?.id ?? LAST_RESORT, uses: slot?.uses ?? 0 });

  const foe = other(side);
  // Nobody left to aim at. The use is spent, but not the user's health.
  const needsFoe =
    move.kind !== "support" ||
    (move.effects ?? []).every((effect) => onFoe(effect) || effect.does === "copy");
  if (needsFoe && activeOf(battle.state, foe).hp === 0)
    return battle.emit({ kind: "nothing", side });

  const aimed = move.kind !== "support" || move.effects?.some(onFoe);
  if (aimed && battle.state.sides[foe].marks.protect === 2)
    battle.emit({ kind: "blocked", side: foe });
  else if (move.kind !== "support" && timesOn(battle, foe, move) === 0)
    battle.emit({ kind: "noEffect", side: foe });
  else if (!hits(battle, side, move)) battle.emit({ kind: "missed", side: foe });
  else if (move.kind === "support") support(battle, side, move);
  else applyEffects(battle, side, move, strike(battle, side, move));

  if (move === LAST_STRAW) {
    battle.emit({ kind: "cost", side });
    const creature = activeOf(battle.state, side);
    const quarter = Math.max(1, Math.round(statsOf(creature).hp / 4));
    setHealth(battle, side, creature.hp - quarter);
  }
}

function hits({ state, random }: Battle, side: SideId, { accuracy }: BattleMove): boolean {
  if (accuracy === null) return true;
  const by = state.sides[side].stages.accuracy - state.sides[other(side)].stages.evasion;
  const up = 3 + Math.min(6, Math.max(0, by));
  const down = 3 + Math.min(6, Math.max(0, -by));
  return Math.floor(random() * 100) < Math.floor((accuracy * up) / down);
}

export function strike(battle: Battle, side: SideId, move: BattleMove): number {
  const { state, random, emit } = battle;
  const foe = other(side);
  const crit = rollCrit(move, random);
  const spread = rollSpread(random);
  const full = damage(fighterOf(battle, side, move), fighterOf(battle, foe, move), move, {
    crit,
    spread,
  });
  const amount = STEPS.damage.reduce((now, step) => step(battle, side, move, now), full);
  if (amount <= 0) return 0;

  const times = timesOn(battle, foe, move);
  if (crit) emit({ kind: "critical", side: foe });
  if (times !== 1) emit({ kind: "effective", side: foe, times });
  const target = activeOf(state, foe);
  const before = target.hp;
  setHealth(battle, foe, before - Math.max(1, Math.floor(amount)));
  if (move.type === "fire" && target.status?.kind === "freeze") cure(battle, foe);
  return before - target.hp;
}

function fighterOf({ state }: Battle, side: SideId, move: BattleMove): Fighter {
  const body = bodyOf(state, side);
  return {
    level: activeOf(state, side).level,
    types: move === LAST_STRAW ? [] : SPECIES[body.species].types,
    stats: statsOf(body),
    stages: state.sides[side].stages,
  };
}

const timesOn = (battle: Battle, side: SideId, move: BattleMove): number =>
  effectiveness(move.type, fighterOf(battle, side, move).types);

function support(battle: Battle, side: SideId, move: BattleMove): void {
  let quiet = true;
  const emit: Battle["emit"] = (event) => {
    quiet = false;
    battle.emit(event);
  };
  applyEffects({ ...battle, emit }, side, move, 0);
  if (quiet) battle.emit({ kind: "nothing", side });
}

export const onFoe = (effect: Effect): boolean =>
  "who" in effect
    ? effect.who === "foe"
    : effect.does === "status" || effect.does === "confuse" || effect.does === "flinch";

function applyEffects(battle: Battle, side: SideId, move: BattleMove, dealt: number): void {
  for (const effect of move.effects ?? []) {
    const apply = EFFECTS[effect.does] as Apply<Effect>;
    if ("chance" in effect && battle.random() * 100 >= effect.chance) continue;
    const spared =
      activeOf(battle.state, other(side)).hp === 0 || (move.kind !== "support" && dealt === 0);
    if (onFoe(effect) && spared) continue;
    apply(battle, side, effect, dealt, move);
  }
}
