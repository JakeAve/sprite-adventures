import type { Creature } from "../creatures/creature";
import { SPECIES } from "../creatures/species";
import type { BattleState, Driver, Sample } from "./battle";
import type { Game } from "./game";
import { wrap } from "./lettering";

/** What the egg does: for how long, which picture, and how far it leans. */
const STEPS: [ms: number, frame: 0 | 1 | 2, by: number][] = [
  [600, 0, 0],
  [200, 0, -3],
  [200, 0, 3],
  [400, 0, 0],
  [200, 0, -3],
  [200, 0, 3],
  [400, 0, 0],
  [900, 1, 0],
  [700, 2, 0],
];

/**
 * Shows an egg hatching where a foe stands. `creature` has hatched and is in the party already, so
 * this changes nothing. `done` runs once the last message is closed.
 */
export function hatching(
  game: Game,
  creature: Creature,
  look: Sample["look"],
  done: () => void,
): Driver {
  const { species } = creature;
  const state: BattleState = {
    ...look,
    mate: null,
    foe: null,
    ask: null,
    egg: { frame: 0, by: 0, species },
  };
  const say = (text: string, then: () => void) => game.say([wrap(text, 139)], then);

  const hatch = () => {
    let spent = 0;
    tick = (ms) => {
      spent += ms;
      let left = spent;
      const step = STEPS.find(([long]) => (left -= long) < 0);
      if (step) {
        const [, frame, by] = step;
        state.egg = { frame, by: game.calm ? 0 : by, species };
        return;
      }
      tick = undefined;
      state.egg = undefined;
      state.changing = { species, next: species, dark: false };
      game.jingle("evolved");
      say(`${SPECIES[species].name} hatched from the egg!`, done);
    };
  };
  let tick: Driver["tick"] = () => {
    tick = undefined;
    say("Something is stirring in the egg!", hatch);
  };

  return {
    state,
    music: "Shimmer",
    pick: () => {},
    back: () => {},
    tick: (ms) => tick?.(ms),
  };
}
