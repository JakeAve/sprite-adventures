import { LAST_RESORT, LAST_STRAW } from "../battle/move";
import { other, type Event, type SideId } from "../battle/state";
import { MOVES } from "../creatures/moves";
import { SPECIES } from "../creatures/species";
import type { StageStat } from "../creatures/types";
import { show } from "./battle";
import type { Fight } from "./fight";
import { wrap } from "./lettering";

/** Gets time until it says true. The next event waits for it. */
export type Step = (ms: number) => boolean;
export type Play<E> = (fight: Fight, event: E) => Step | void;

/** How long a whole bar takes to drain, and the least a small change takes. */
const DRAIN = 800;
const DRAIN_LEAST = 250;

const STAT_NAMES: Record<StageStat, string> = {
  attack: "attack",
  defense: "defense",
  spAttack: "special attack",
  spDefense: "special defense",
  speed: "speed",
  accuracy: "accuracy",
  evasion: "evasion",
};

/** Text that needs two lines breaks between its parts, if it has two. */
export const tell = ({ game }: Fight, ...parts: string[]) => {
  const lines = wrap(parts.join(" "), 139);
  game.say([lines.length > 1 && parts.length > 1 ? parts : lines]);
};

const shownOn = ({ shown }: Fight, side: SideId) => (side === "you" ? shown.mate : shown.foe)!;
const who = (fight: Fight, side: SideId) => {
  const { name } = SPECIES[shownOn(fight, side).species];
  return side === "you" ? name : `the wild ${name}`;
};
const Who = (fight: Fight, side: SideId) => who(fight, side).replace(/^t/, "T");

/** What is said after this many shakes, if it got out. */
const ESCAPES = [
  ["It slipped straight out."],
  ["It wriggled free."],
  ["It nearly stayed put."],
  ["So close!", "It got out at the last moment."],
];

/** How each event of a turn plays on screen. It may only use what the event says. */
export const PLAY: { [K in Event["kind"]]: Play<Event & { kind: K }> } = {
  used: (fight, { side, move }) => {
    const { name } = move === LAST_RESORT ? LAST_STRAW : MOVES[move];
    tell(fight, `${Who(fight, side)} used`, `${name}!`);
  },
  missed: (fight, { side }) => tell(fight, `It missed ${who(fight, side)}.`),
  noEffect: (fight, { side }) => tell(fight, `It has no effect on ${who(fight, side)}.`),
  critical: (fight) => tell(fight, "A critical hit!"),
  effective: (fight, { side, times }) => {
    const damage =
      times > 2
        ? "four times the damage!"
        : times > 1
          ? "double damage!"
          : times < 0.5
            ? "a quarter of the damage."
            : "half the damage.";
    tell(fight, `${Who(fight, side)} takes`, damage);
  },
  health: drain,
  stage: (fight, { side, stat, by }) => {
    const way = by > 0 ? "up" : "down";
    const far = Math.abs(by) > 1 ? "a lot" : "a little";
    tell(fight, `${Who(fight, side)}’s ${STAT_NAMES[stat]} went ${way} ${far}.`);
  },
  cost: (fight, { side }) => tell(fight, `It hurts ${who(fight, side)} too.`),
  nothing: (fight) => tell(fight, "But nothing happened."),
  fainted: (fight, { side }) => {
    tell(fight, `${Who(fight, side)} fainted!`);
    fight.shown[side === "you" ? "mate" : "foe"] = null;
  },
  stuck: (fight, { side }) =>
    tell(
      fight,
      side === "foe"
        ? `${Who(fight, side)} couldn’t get away.`
        : fight.state.canRun
          ? "You couldn’t get away."
          : "You can’t run from this battle.",
    ),
  capsule: (fight, { side, shakes, caught }) => {
    tell(fight, "You threw a capsule!");
    return () => {
      const target = other(side);
      if (caught) {
        tell(fight, `${SPECIES[shownOn(fight, target).species].name} is caught!`);
        fight.shown[target === "you" ? "mate" : "foe"] = null;
      } else tell(fight, ...ESCAPES[shakes]);
      return true;
    };
  },
  sent: (fight, { side, creature }) => {
    const { name } = SPECIES[creature.species];
    if (side === "foe") {
      fight.shown.foe = show(creature);
      return tell(fight, `The wild ${name} appeared!`);
    }
    const { mate } = fight.shown;
    fight.shown.mate = show(creature);
    const back = mate ? [`${SPECIES[mate.species].name}, come back!`] : [];
    tell(fight, ...back, `${name}, you’re up!`);
  },
  over: (fight, { how }) =>
    tell(
      fight,
      {
        won: "You won!",
        lost: "You lost the battle.",
        ran: "You got away.",
        caught: "The battle is over.",
      }[how],
    ),
};

function drain(fight: Fight, { side, hp }: Event & { kind: "health" }): Step | void {
  const bar = shownOn(fight, side);
  if (fight.game.calm) {
    bar.hp = hp;
    return;
  }
  const from = bar.hp;
  const ms = Math.max(DRAIN_LEAST, (DRAIN * Math.abs(hp - from)) / bar.max);
  let spent = 0;
  return (more) => {
    spent = Math.min(ms, spent + more);
    bar.hp = from + (hp - from) * (spent / ms);
    return spent === ms;
  };
}
