import { nameOf, type Creature } from "../creatures/creature";
import { evolved, movesFromEvolving } from "../creatures/growth";
import { MAX_LEVEL } from "../creatures/rules";
import { SPECIES, type SpeciesId } from "../creatures/species";
import type { BattleState, Driver, Sample } from "./battle";
import type { Game } from "./game";
import { learn, openSlow, SURE } from "./learn";
import { wrap } from "./lettering";

/** How long it is seen as it was. */
const BEFORE = 800;
/** Then the two shapes take turns. A frame of up to 50 can cut one short, and 250 is the least. */
const TURN = 300;
/** Even, so the old shape goes first and the new one last. */
const TURNS = 8;

/** Places in the party that gained a level, or have none left to gain. */
export const ready = (before: Creature[], after: Creature[]): number[] =>
  before.flatMap(({ level }, at) =>
    after[at].level > level || after[at].level === MAX_LEVEL ? [at] : [],
  );

/**
 * Asks, then shows the change where a foe stands. Changes nothing itself: `done` gets the new
 * creature once its last message is closed, or null if it was stopped.
 */
export function evolution(
  game: Game,
  creature: Creature,
  to: SpeciesId,
  look: Sample["look"],
  done: (creature: Creature | null) => void,
): Driver {
  const { species, level } = creature;
  const name = nameOf(creature);
  const state: BattleState = {
    ...look,
    mate: null,
    foe: null,
    ask: null,
    changing: { species, next: to, dark: false },
  };
  const say = (text: string, then: () => void) => game.say([wrap(text, 139)], then);

  const teach = (now: Creature, [move, ...rest]: ReturnType<typeof movesFromEvolving>) => {
    if (!move) return done(now);
    learn(game, now, move, (moves) => teach({ ...now, moves }, rest));
  };
  const change = () => {
    let spent = 0;
    tick = (ms) => {
      spent += ms;
      const turn = Math.floor((spent - BEFORE) / TURN);
      if (turn < 0) return;
      if (!game.calm && turn < TURNS) {
        const [now, next] = turn % 2 ? [to, species] : [species, to];
        state.changing = { species: now, next, dark: true };
        return;
      }
      tick = undefined;
      state.changing = { species: to, next: to, dark: false };
      game.jingle("evolved");
      say(`${name} became ${SPECIES[to].name}!`, () =>
        teach(evolved(creature, to), movesFromEvolving(species, to, level)),
      );
    };
  };
  const ask = () => {
    const answer = (then: () => void) => () => {
      game.close(screen);
      then();
    };
    const screen = openSlow(
      game,
      SURE,
      [
        { label: "Let it change", help: "See what it becomes.", go: answer(change) },
        { label: "Stop it", help: "Keep it as it is for now.", go: answer(() => done(null)) },
      ],
      // The row, so B is ignored at first too.
      () => screen.rows[1].go(),
    );
    screen.b = "Stop";
  };
  let tick: Driver["tick"] = () => {
    tick = undefined;
    say(`${name} is changing shape!`, ask);
  };

  return {
    state,
    music: "Shimmer",
    pick: () => {},
    back: () => {},
    tick: (ms) => tick?.(ms),
  };
}
