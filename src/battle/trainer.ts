import { create, statsOf, type Creature } from "../creatures/creature";
import { MOVES } from "../creatures/moves";
import { damage } from "../creatures/rules";
import { SPECIES, type SpeciesId } from "../creatures/species";
import type { BattleMove, Effect, Random, Status } from "../creatures/types";
import { EFFECTS, type Apply } from "./effects";
import { activeOf, bodyOf, newBattle, record, usable } from "./state";
import type { Choice, Side, State } from "./state";

export type SkillId = "new" | "able" | "sharp" | "guessing" | "eager";

/** `slip` is how often, in percent, any usable move is picked instead of the best. */
export const SKILLS: Record<SkillId, { slip: number; types: boolean; support: boolean }> = {
  new: { slip: 50, types: false, support: false },
  able: { slip: 20, types: true, support: false },
  sharp: { slip: 0, types: true, support: true },
  guessing: { slip: 100, types: false, support: false },
  eager: { slip: 50, types: false, support: true },
};

/** All a trainer knows of your creature: what the screen shows. */
export type Seen = {
  /** What it looks like. */
  species: SpeciesId;
  level: number;
  /** From 0 to 1. */
  health: number;
  status: Status | null;
  stages: Side["stages"];
};
export type View = { mine: Side; yours: Seen };

/** The middle of every draw: 16 in each hidden value, and no training. */
const guess = (species: SpeciesId, level: number): Creature => create(species, level, () => 0.5);

export function viewOf(state: State): View {
  const { you, foe } = state.sides;
  const { copy } = foe.marks;
  const yours = activeOf(state, "you");
  return {
    // A copy of your creature has its hidden values and training too.
    mine: copy
      ? {
          ...foe,
          marks: {
            ...foe.marks,
            copy: { ...guess(copy.species, copy.level), moves: copy.moves },
          },
        }
      : foe,
    yours: {
      species: bodyOf(state, "you").species,
      level: yours.level,
      health: yours.hp / statsOf(yours).hp,
      status: yours.status?.kind ?? null,
      stages: you.stages,
    },
  };
}

/** Draws once for a slip, then once more only if there are several moves to pick from. */
export function pickMove(view: View, skill: SkillId, random: Random): Choice & { kind: "move" } {
  const { slip, types, support } = SKILLS[skill];
  const { moves } = bodyIn(view);
  const left = usable(bodyIn(view));
  const slipped = random() * 100 < slip;

  const scores = left.map((at) => {
    const move = MOVES[moves[at].id];
    if (move.kind !== "support") return attackScore(view, move, types);
    return support ? supportScore(view, move) : 0;
  });
  const best = Math.max(...scores);
  const pool = slipped ? left : left.filter((_, i) => scores[i] === best);
  const pick = pool.length > 1 ? Math.floor(random() * pool.length) : 0;
  return { kind: "move", at: pool[pick] ?? 0 };
}

const bodyIn = ({ mine }: View): Creature => mine.marks.copy ?? mine.team[mine.active];

/** The share of your full health it should take, or 1 if that would finish it. */
function attackScore(view: View, move: BattleMove, types: boolean): number {
  const { mine, yours } = view;
  const body = bodyIn(view);
  const stats = statsOf(guess(yours.species, yours.level));
  const amount = damage(
    {
      level: mine.team[mine.active].level,
      types: SPECIES[body.species].types,
      stats: statsOf(body),
      stages: mine.stages,
    },
    {
      level: yours.level,
      types: types ? SPECIES[yours.species].types : [],
      stats,
      stages: yours.stages,
    },
    move,
    { crit: false, spread: 92.5 },
  );
  const share = amount / stats.hp;
  // Finishing it is worth the most, however little health is left, so the surest way to is best.
  return ((share < yours.health ? share : 1) * (move.accuracy ?? 100)) / 100;
}

const supportScore = (view: View, move: BattleMove): number =>
  Math.max(0, ...(move.effects ?? []).map((effect) => effectScore(view, move, effect)));

function effectScore(view: View, move: BattleMove, effect: Effect): number {
  const { mine, yours } = view;
  if (!works(view, move, effect)) return 0;
  if (effect.does === "status") return 0.35;
  if (effect.does === "heal") {
    const creature = mine.team[mine.active];
    return creature.hp / statsOf(creature).hp < 0.4 ? 0.5 : 0.1;
  }
  if (effect.does === "stage") {
    const { stages } = effect.who === "self" ? mine : yours;
    return stages[effect.stat] * effect.by > 0 ? 0.1 : 0.25;
  }
  return 0.1;
}

/** Tries the effect on a guess at your creature, to see if it would do anything. */
function works({ mine, yours }: View, move: BattleMove, effect: Effect): boolean {
  const target = guess(yours.species, yours.level);
  if (yours.status) target.status = { kind: yours.status, turns: 1 };
  const state = newBattle([target], []);
  state.sides.you.stages = yours.stages;
  state.sides.foe = mine;
  const apply = EFFECTS[effect.does] as Apply<Effect>;
  const { events } = record(
    state,
    () => 0,
    (battle) => apply(battle, "foe", effect, 0, move),
  );
  return events.some(({ kind }) => kind !== "noEffect");
}
