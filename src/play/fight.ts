import { activeOf, bodyOf, usable, type Choice, type Event, type State } from "../battle/state";
import { turn } from "../battle/turn";
import { choose } from "../battle/wild";
import { SPECIES } from "../creatures/species";
import type { Random } from "../creatures/types";
import { CHOICES, show, type BattleState, type Driver, type Sample } from "./battle";
import { PLAY, tell, type Play, type Step } from "./fight-events";
import type { Game } from "./game";

export type Fight = {
  game: Game;
  /** After the last turn. `shown` catches up as its events play. */
  state: State;
  shown: BattleState;
  music?: Driver["music"];
  /** Plays a turn. */
  act: (choice: Choice) => void;
};

/** What each choice does. */
export const PICKS: Record<(typeof CHOICES)[number], (fight: Fight) => void> = {
  Fight: ({ state, shown, act }) => {
    const you = bodyOf(state, "you");
    // With nothing left to use, the engine uses the last resort.
    if (usable(you).length === 0) act({ kind: "move", at: 0 });
    else shown.ask = { kind: "moves", moves: you.moves, at: 0 };
  },
  Team: (fight) => tell(fight, "Not built yet."),
  Bag: (fight) => tell(fight, "Not built yet."),
  Run: ({ act }) => act({ kind: "run" }),
};

/** Runs a battle on screen. `onEnd` gets the final state, and closes the screen. */
export function fight(
  game: Game,
  state: State,
  look: Sample["look"],
  random: Random,
  onEnd: (state: State) => void,
): Driver {
  const foe = show(activeOf(state, "foe"));
  const shown: BattleState = { ...look, mate: null, foe, ask: null };
  const ask = () => {
    const { state } = now;
    if (state.sides.you.marks.recharge > 0) {
      // It can only rest, so there is nothing to ask.
      now.act({ kind: "move", at: usable(bodyOf(state, "you"))[0] ?? 0 });
      return;
    }
    shown.ask = { kind: "choices", at: 0 };
  };
  const now: Fight = {
    game,
    state,
    shown,
    act(choice) {
      const theirs = choose(now.state, random);
      const { state, events } = turn(now.state, { you: choice, foe: theirs }, random);
      now.state = state;
      shown.ask = null;
      queue.push(
        ...events.map(
          (event, i) => () => (PLAY[event.kind] as Play<Event>)(now, event, events[i + 1]),
        ),
        state.over ? () => onEnd(state) : ask,
      );
    },
  };
  const queue: (() => Step | void)[] = [
    () => tell(now, `A wild ${SPECIES[foe.species].name} appeared!`),
    () => {
      shown.mate = show(activeOf(state, "you"));
      tell(now, `${SPECIES[shown.mate.species].name}, you’re up!`);
    },
    ask,
  ];
  let step: Step | null = null;

  return {
    state: shown,
    get music() {
      return now.music;
    },
    pick: (at) => {
      if (shown.ask?.kind === "choices") PICKS[CHOICES[at]](now);
      else if (shown.ask?.moves[at].uses) now.act({ kind: "move", at });
      else tell(now, "No uses left for that move.");
    },
    back: ask,
    tick: (ms) => {
      if (step && !step(ms)) return;
      step = null;
      // A message covers the battle, and time comes back here once it closes.
      while (queue.length && !step && game.top?.kind === "battle") step = queue.shift()!() ?? null;
    },
  };
}
