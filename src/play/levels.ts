import { activeOf, bodyOf, newBattle, usable, type State } from "../battle/state";
import { sendIn } from "../battle/switch";
import { pickMove, viewOf } from "../battle/trainer";
import { turn } from "../battle/turn";
import { create, healed, statsOf, type Creature } from "../creatures/creature";
import { evolutionOf, evolved, movesFromEvolving } from "../creatures/growth";
import { MOVES, type MoveId } from "../creatures/moves";
import { damage, type Fighter } from "../creatures/rules";
import { SPECIES } from "../creatures/species";
import type { Random } from "../creatures/types";
import type { Trainer } from "../map/trainers";
import { ZONES } from "../map/zones";

/*
 * Plays the battles nobody can walk past, in order, with one creature that never fights in the wild
 * or uses an item. It keeps what it gains, so each battle depends on those before it.
 */

type Starter = "oakub" | "wickling" | "stillet";

type Stop = {
  /** A trainer's id, without the starter at the end if there is one trainer for each. */
  id: string;
  /** Healed on the way here, by walking back out of a gym if need be. */
  rest?: true;
  /** Fought a single time, won or lost. */
  once?: true;
  /** What a win gives. */
  gives?: { move?: MoveId; badges?: number };
  /** How often the best attacks should win, in percent, in place of at least 50. */
  band?: [least: number, most: number];
  /** The planned level on arrival. */
  level: Record<Starter, number>;
};

/** Every forced battle. A new one is a new row. */
export const ROUTE: Stop[] = [
  {
    id: "rival-1",
    rest: true,
    once: true,
    band: [55, 70],
    level: { oakub: 5, wickling: 5, stillet: 5 },
  },
  { id: "fold2-poppy", rest: true, level: { oakub: 5, wickling: 5, stillet: 5 } },
  { id: "fold2-otis", rest: true, level: { oakub: 6, wickling: 5.9, stillet: 6 } },
  { id: "fold2-mabel", level: { oakub: 7, wickling: 6.9, stillet: 7 } },
  { id: "gusset-gym-fern", rest: true, level: { oakub: 7.1, wickling: 7.1, stillet: 7.1 } },
  { id: "gusset-gym-jude", level: { oakub: 8, wickling: 8, stillet: 8 } },
  {
    id: "gusset-twill",
    rest: true,
    gives: { move: "rolling-pin", badges: 1 },
    level: { oakub: 8.1, wickling: 8.1, stillet: 8.1 },
  },
  { id: "fold3-ned", rest: true, level: { oakub: 9, wickling: 9, stillet: 9 } },
  { id: "fold3-iris", rest: true, level: { oakub: 10, wickling: 10, stillet: 10 } },
  { id: "pinhole-gus", level: { oakub: 10.8, wickling: 10.3, stillet: 11 } },
  { id: "mill-one", rest: true, level: { oakub: 11, wickling: 11, stillet: 11 } },
  { id: "mill-two", rest: true, level: { oakub: 11.7, wickling: 11.3, stillet: 11.6 } },
  { id: "mill-three", rest: true, level: { oakub: 12.1, wickling: 12, stillet: 12.1 } },
  { id: "mill-felt-battle", rest: true, level: { oakub: 13, wickling: 13, stillet: 13 } },
  { id: "rival-2", rest: true, once: true, level: { oakub: 13.4, wickling: 13, stillet: 13.3 } },
  { id: "waxham-gym-ivy", rest: true, level: { oakub: 14, wickling: 13.6, stillet: 13.8 } },
  { id: "waxham-gym-cole", level: { oakub: 14, wickling: 14, stillet: 14 } },
  {
    id: "waxham-skep",
    rest: true,
    gives: { badges: 1 },
    level: { oakub: 14.2, wickling: 14, stillet: 14.1 },
  },
  { id: "cardstoke-gym-marta", rest: true, level: { oakub: 15, wickling: 15, stillet: 15 } },
  {
    id: "cardstoke-sam",
    rest: true,
    gives: { badges: 1 },
    level: { oakub: 15.5, wickling: 15.5, stillet: 15.5 },
  },
];

const SEEDS = 100;
const TRIES = 15;
/** For a band. `SEEDS` is too few to judge one. */
const BAND_SEEDS = 1000;

type Policy = "best" | "random";
/** Over every seed: the sum of levels on arrival, wins on the first try, and players left stuck. */
type Tally = { levels: number; first: number; stuck: number };

/** The same numbers every time, from 0 up to 1. */
const seeded =
  (seed: number): Random =>
  () =>
    (seed = (seed * 48271) % 2147483647) / 2147483647;

function trainerOf(id: string, starter: Starter): Trainer {
  const found = Object.values(ZONES)
    .flatMap(({ people }) => Object.values(people))
    .find(({ trainer }) => trainer && [id, `${id}-${starter}`].includes(trainer.id));
  if (!found?.trainer) throw new Error(`No trainer ${id} for ${starter}`);
  return found.trainer;
}

const fighter = (creature: Creature, stages?: Fighter["stages"]): Fighter => ({
  level: creature.level,
  types: SPECIES[creature.species].types,
  stats: statsOf(creature),
  stages,
});

/** The damage to expect from a move, misses included. */
function worth(id: MoveId, from: Fighter, to: Fighter): number {
  const move = MOVES[id];
  return (damage(from, to, move, { crit: false, spread: 92.5 }) * (move.accuracy ?? 100)) / 100;
}

/** With four moves known, the one that does least to an ordinary creature makes way. */
function teach(creature: Creature, id: MoveId): void {
  const { moves, level } = creature;
  if (moves.some((move) => move.id === id)) return;
  const all = [...moves, { id, uses: MOVES[id].uses }];
  if (all.length > 4) {
    const target = fighter(create("nibbin", level, () => 0.5));
    const worths = all.map((move) => worth(move.id, fighter(creature), target));
    all.splice(worths.indexOf(Math.min(...worths)), 1);
  }
  creature.moves = all;
}

function pick(state: State, policy: Policy, random: Random): number {
  const you = activeOf(state, "you");
  const { moves } = bodyOf(state, "you");
  const left = usable(bodyOf(state, "you"));
  // With nothing left to use, the engine uses the last resort.
  if (policy === "random" || !left.length) return left[Math.floor(random() * left.length)] ?? 0;
  const from = fighter(you, state.sides.you.stages);
  const to = fighter(activeOf(state, "foe"), state.sides.foe.stages);
  const worths = left.map((at) => worth(moves[at].id, from, to));
  return left[worths.indexOf(Math.max(...worths))];
}

/** One battle to the end. The creature that comes back has grown, but not evolved. */
function fight(creature: Creature, { team, skill }: Trainer, policy: Policy, random: Random) {
  const foes = team.map(({ who, level }) => create(who, level, random));
  let state = newBattle([creature], foes, false);
  while (!state.over) {
    if (activeOf(state, "foe").hp === 0) {
      const next = state.sides.foe.team.findIndex(({ hp }) => hp > 0);
      state = sendIn(state, "foe", next).state;
      continue;
    }
    const you = { kind: "move", at: pick(state, policy, random) } as const;
    const foe = pickMove(viewOf(state), skill, random);
    const { state: after, events } = turn(state, { you, foe }, random);
    state = after;
    for (const event of events)
      if (event.kind === "learns") teach(activeOf(state, "you"), event.move);
  }
  return { creature: activeOf(state, "you"), won: state.over === "won" };
}

function evolve(creature: Creature, badges: number): Creature {
  const to = evolutionOf(creature, badges);
  if (!to) return creature;
  const next = evolved(creature, to);
  for (const move of movesFromEvolving(creature.species, to, next.level)) teach(next, move);
  return evolve(next, badges);
}

/** Every seed plays the whole route. The tallies are in its order. */
function play(starter: Starter, policy: Policy): Tally[] {
  const tallies = ROUTE.map((): Tally => ({ levels: 0, first: 0, stuck: 0 }));
  for (let seed = 1; seed <= SEEDS; seed++) {
    const random = seeded(seed * 7919);
    let creature = create(starter, 5, random);
    let badges = 0;
    for (const [i, { id, rest, once, gives }] of ROUTE.entries()) {
      const tally = tallies[i];
      const trainer = trainerOf(id, starter);
      if (rest) creature = healed(creature);
      tally.levels += creature.level;

      let won = false;
      for (let tries = 1; !won && tries <= (once ? 1 : TRIES); tries++) {
        const end = fight(creature, trainer, policy, random);
        won = end.won;
        creature = won ? evolve(end.creature, badges) : healed(end.creature);
        if (won && tries === 1) tally.first++;
      }
      // Losing a battle that is only fought once stops nobody.
      if (!won && !once) tally.stuck++;
      // Given to the stuck too, so that the battles after this one are still tested.
      badges += gives?.badges ?? 0;
      if (gives?.move) teach(creature, gives.move);
    }
  }
  return tallies;
}

/** How often a new starter wins with the best attacks, in percent. */
function newWins(starter: Starter, id: string): number {
  let wins = 0;
  for (let seed = 1; seed <= BAND_SEEDS; seed++) {
    const random = seeded(seed * 7919);
    if (fight(create(starter, 5, random), trainerOf(id, starter), "best", random).won) wins++;
  }
  return (100 * wins) / BAND_SEEDS;
}

/** What is too hard for a player who never grinds, or outside its band, in a sentence each. */
export function levelProblems(starter: Starter): string[] {
  const best = play(starter, "best");
  const random = play(starter, "random");
  const percent = (count: number) => (100 * count) / SEEDS;
  return ROUTE.flatMap(({ id, level, band }, i) => {
    const name = `${id} with ${starter}`;
    const first = percent(best[i].first);
    const through = percent(SEEDS - random[i].stuck);
    const arrival = best[i].levels / SEEDS;
    const [least, most] = band ?? [50, 100];
    const wins = band ? newWins(starter, id) : first;
    const wanted = band ? `${least} to ${most}%` : `at least ${least}%`;
    return [
      ...(least <= wins && wins <= most
        ? []
        : [`${name}: the best attacks win ${wins}% of first tries, not ${wanted}.`]),
      ...(through >= 80
        ? []
        : [`${name}: random moves get ${through}% past in ${TRIES} tries, not at least 80%.`]),
      ...(arrival >= level[starter] - 1
        ? []
        : [`${name}: arrives at level ${arrival}, over 1 below the planned ${level[starter]}.`]),
    ];
  });
}
