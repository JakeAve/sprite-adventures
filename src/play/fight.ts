import { activeOf, bodyOf, usable, type Choice, type Event, type State } from "../battle/state";
import { sendIn } from "../battle/switch";
import { pickMove, viewOf, type SkillId } from "../battle/trainer";
import { turn } from "../battle/turn";
import { choose } from "../battle/wild";
import type { Random } from "../creatures/types";
import type { BattleTune } from "../map/trainers";
import { CHOICES, show, type BattleState, type Driver, type Sample } from "./battle";
import { openCapsules } from "./capsules";
import { PLAY, tell, type Play, type Step } from "./fight-events";
import type { Game } from "./game";
import { BATTLE_TUNES } from "./music";
import { openTeam } from "./team";

/** `name` is the whole title, such as "Netter Juno". `tune` is `trainer` if left out. */
export type Opponent = { name: string; skill: SkillId; tune?: BattleTune };

export type Fight = {
  game: Game;
  /** Whose creatures you face. None in the wild. */
  trainer?: Opponent;
  /** After the last turn. `shown` catches up as its events play. */
  state: State;
  shown: BattleState;
  music?: Driver["music"];
  /** Plays a turn. */
  act: (choice: Choice) => void;
  /** Shows what the engine did, then asks what is next. */
  play: (result: { state: State; events: Event[] }) => void;
};

/** What each choice does. */
export const PICKS: Record<(typeof CHOICES)[number], (fight: Fight) => void> = {
  Fight: ({ state, shown, act }) => {
    const you = bodyOf(state, "you");
    // With nothing left to use, the engine uses the last resort.
    if (usable(you).length === 0) act({ kind: "move", at: 0 });
    else shown.ask = { kind: "moves", moves: you.moves, at: 0 };
  },
  Team: ({ game, state, act }) => {
    const side = state.sides.you;
    openTeam(game, side.team, { side, must: false, send: (to) => act({ kind: "switch", to }) });
  },
  Bag: openCapsules,
  Run: (fight) => {
    if (fight.state.canRun) return fight.act({ kind: "run" });
    // Off Run, so pressing on doesn't ask again.
    fight.shown.ask = { kind: "choices", at: 0 };
    tell(fight, "You can’t run from this battle.");
  },
};

/** Runs a battle on screen. `onEnd` gets the final state, and closes the screen. */
export function fight(
  game: Game,
  state: State,
  look: Sample["look"],
  random: Random,
  onEnd: (state: State) => void,
  trainer?: Opponent,
): Driver {
  const first = activeOf(state, "foe");
  const foe = show(first);
  const shown: BattleState = { ...look, mate: null, foe: trainer ? null : foe, ask: null };
  const ask = () => {
    const { state } = now;
    // Before yours, so you choose knowing what you face.
    if (trainer && activeOf(state, "foe").hp === 0) {
      const next = state.sides.foe.team.findIndex(({ hp }) => hp > 0);
      now.play(sendIn(state, "foe", next));
      return;
    }
    // Before resting, because a creature that fainted can still be marked as resting.
    if (activeOf(state, "you").hp === 0) {
      const side = state.sides.you;
      const send = (at: number) => now.play(sendIn(state, "you", at));
      openTeam(game, side.team, { side, must: true, send });
      return;
    }
    if (state.sides.you.marks.recharge > 0) {
      // It can only rest, so there is nothing to ask.
      now.act({ kind: "move", at: usable(bodyOf(state, "you"))[0] ?? 0 });
      return;
    }
    shown.ask = { kind: "choices", at: 0 };
  };
  const now: Fight = {
    game,
    trainer,
    state,
    shown,
    music: trainer && BATTLE_TUNES[trainer.tune ?? "trainer"],
    act(choice) {
      const theirs = trainer
        ? pickMove(viewOf(now.state), trainer.skill, random)
        : choose(now.state, random);
      now.play(turn(now.state, { you: choice, foe: theirs }, random));
    },
    play({ state, events }) {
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
    ...(trainer
      ? [
          () => tell(now, trainer.name, "wants to battle!"),
          () => PLAY.sent(now, { kind: "sent", side: "foe", creature: first }),
        ]
      : [() => tell(now, `A wild ${foe.name} appeared!`)]),
    () => {
      shown.mate = show(activeOf(state, "you"));
      tell(now, `${shown.mate.name}, you’re up!`);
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
