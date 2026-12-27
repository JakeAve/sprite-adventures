import { LAST_RESORT, LAST_STRAW } from "../battle/move";
import type { Event, SideId } from "../battle/state";
import { MOVES } from "../creatures/moves";
import { SPECIES } from "../creatures/species";
import type { StageStat, Status } from "../creatures/types";
import { show } from "./battle";
import type { Fight } from "./fight";
import { learn } from "./learn";
import { wrap } from "./lettering";

/** Gets time until it says true. The next event waits for it. */
export type Step = (ms: number) => boolean;
export type Play<E> = (fight: Fight, event: E) => Step | void;

/** How long a whole bar takes to drain or fill, and the least a small change takes. */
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

const STARTS: Record<Status, string> = {
  burn: "was burned!",
  poison: "was poisoned!",
  paralysis: "went numb!",
  sleep: "fell asleep!",
  freeze: "froze solid!",
};
const ENDS: Record<Status, string> = {
  burn: "is no longer burned.",
  poison: "got over the poison.",
  paralysis: "is no longer numb.",
  sleep: "woke up!",
  freeze: "thawed out!",
};
const HELD: Record<(Event & { kind: "held" })["by"], string> = {
  sleep: "is fast asleep.",
  freeze: "is stuck in the ice.",
  paralysis: "is too numb to move!",
  flinch: "flinched!",
  recharge: "must rest this turn.",
};
const HURT: Record<(Event & { kind: "hurt" })["by"], string> = {
  burn: "is hurt by its burn!",
  poison: "is hurt by the poison!",
  recoil: "was hurt by its own attack!",
};

/** Text that needs two lines breaks between its parts, if it has two. */
export const tell = ({ game }: Pick<Fight, "game">, ...parts: string[]) => {
  const lines = wrap(parts.join(" "), 139);
  game.say([lines.length > 1 && parts.length > 1 ? parts : lines]);
};

const shownOn = ({ shown }: Fight, side: SideId) => (side === "you" ? shown.mate : shown.foe)!;
const who = (fight: Fight, side: SideId) => {
  const { name } = SPECIES[shownOn(fight, side).species];
  return side === "you" ? name : `the wild ${name}`;
};
const Who = (fight: Fight, side: SideId) => who(fight, side).replace(/^t/, "T");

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
  status: (fight, { side, status }) => {
    shownOn(fight, side).status = status;
    tell(fight, Who(fight, side), STARTS[status]);
  },
  cured: (fight, { side, status }) => {
    shownOn(fight, side).status = undefined;
    tell(fight, Who(fight, side), ENDS[status]);
  },
  held: (fight, { side, by }) => tell(fight, Who(fight, side), HELD[by]),
  confusion: (fight, { side, now }) => {
    shownOn(fight, side).confused = now !== "ends";
    if (now === "hitsSelf") tell(fight, "It hit itself by mistake!");
    else {
      const how = {
        starts: "is confused!",
        goesOn: "is still confused.",
        ends: "can think again.",
      };
      tell(fight, Who(fight, side), how[now]);
    }
  },
  hurt: (fight, { side, by }) => tell(fight, Who(fight, side), HURT[by]),
  healed: (fight, { side, by }) =>
    tell(fight, Who(fight, side), by === "drain" ? "soaked up some health!" : "feels better!"),
  hits: (fight, { count }) => tell(fight, `It hit ${count} times!`),
  protected: (fight, { side }) => tell(fight, Who(fight, side), "is safe for this turn!"),
  blocked: (fight, { side }) => tell(fight, Who(fight, side), "blocked it!"),
  copied: (fight, { side, species }) => {
    shownOn(fight, side).looks = species;
    tell(fight, Who(fight, side), `now looks like ${SPECIES[species].name}!`);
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
  gained: (fight, { creature, amount }) =>
    tell(fight, `${SPECIES[creature.species].name} gained`, `${amount} experience!`),
  restGained: (fight) => tell(fight, "The rest of your team", "gained some too!"),
  exp: (fight, { creature, out, up }) => {
    const levelled = () => {
      fight.game.jingle("levelUp");
      tell(fight, `${SPECIES[creature.species].name} grew`, `to level ${creature.level}!`);
    };
    if (!out) return levelled();
    const mate = fight.shown.mate!;
    const now = show(creature);
    return slide(
      fight,
      mate.exp,
      up ? 1 : now.exp,
      1,
      (exp) => (mate.exp = exp),
      () => {
        if (!up) return;
        Object.assign(mate, now);
        levelled();
      },
    );
  },
  learns: (fight, { at, move }) => {
    const creature = fight.state.sides.you.team[at];
    learn(fight.game, creature, move, (moves) => (creature.moves = moves));
  },
  over: (fight, { how }) => {
    tell(fight, { won: "You won!", lost: "You lost the battle.", ran: "You got away." }[how]);
    if (how !== "won") return;
    fight.music = null;
    fight.game.jingle("wonWild");
  },
};

function drain(fight: Fight, { side, hp }: Event & { kind: "health" }): Step | void {
  const bar = shownOn(fight, side);
  return slide(fight, bar.hp, hp, bar.max, (now) => (bar.hp = now));
}

/** Moves a bar from one value to another, at once when calm, and then runs `done`. */
function slide(
  { game }: Fight,
  from: number,
  to: number,
  whole: number,
  set: (now: number) => void,
  done = () => {},
): Step | void {
  if (game.calm) {
    set(to);
    return done();
  }
  const ms = Math.max(DRAIN_LEAST, (DRAIN * Math.abs(to - from)) / whole);
  let spent = 0;
  return (more) => {
    spent = Math.min(ms, spent + more);
    set(from + (to - from) * (spent / ms));
    if (spent < ms) return false;
    done();
    return true;
  };
}
