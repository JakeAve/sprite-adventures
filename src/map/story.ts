import type { SpeciesId } from "../creatures/species";
import type { ItemId } from "../items/items";
import type { When } from "./draw";
import type { Ability, Dir } from "./rules";
import type { Spot } from "./zones";

/**
 * Things that have happened, by lasting ids that save files use. A flag is set once and never
 * cleared. Never rename or remove one that has shipped.
 */
export const FLAGS = [
  "neighbour-met",
  "gentleman-parcel",
  "new-game",
  "chose-oakub",
  "chose-wickling",
  "chose-stillet",
  "rival-1-fought",
  "rival-1-won",
  "rival-1-mom",
  "rival-1-professor",
  "rival-catching",
  "mom-errand",
  "visitor-broom-disc",
  "visitor-geode-disc",
  "badge-1",
  "badge-2",
  "packet-got",
  "packet-given",
  "rod",
  "tower-disc",
  "dust-egg",
  "egg-carrier",
  "gym-1-disc",
  "mill-argument",
  "mill-felt",
  "mill-clear",
  "rival-2-fought",
  "rival-2-won",
  "night-band",
  "home-map",
  "rival-bike",
  // Yours for good.
  "bike",
  // On loan, in Cardstoke only, until it goes back.
  "bike-lent",
  "bike-back",
  // Chapter 5's canal: both of the first two, then both wheels, then the lock.
  "heard-sam",
  "seen-photo",
  "wheel-shop",
  "wheel-bakery",
  "lock-fixed",
  "met-jerry",
  // All four guards on the wall have theirs. Which ones do is at the end of the list.
  "buns-given",
  "buns-paid",
  "badge-3",
  // The Shushers have wheeled it past the wrestling hall and away.
  "press-gone",
  // The guards on Cardstoke's wall who have had their buns. The fourth also sets `buns-given`.
  "buns-north-west",
  "buns-north-east",
  "buns-south-west",
  "buns-south-east",
] as const;
export type Flag = (typeof FLAGS)[number];

/** Every part given has to hold: all of `has`, one of `any`, none of `not`, and one of `time`. */
export type Cond = { has?: Flag[]; any?: Flag[]; not?: Flag[]; time?: When[] };
/** What conditions are asked about. A save can hold flags this version doesn't know. */
export type Facts = { flags: ReadonlySet<string>; when: When };

/** A new game before the first creature is chosen. The only time the party can be empty. */
export const WAITING: Cond = {
  has: ["new-game"],
  not: ["chose-oakub", "chose-wickling", "chose-stillet"],
};

/** The packet is delivered and the visit home is still to come. */
export const VISIT: Cond = { has: ["packet-given"], not: ["home-map"] };

/** The only place that answers a condition. With none, the answer is yes. */
export const holds = ({ has, any, not, time }: Cond = {}, { flags, when }: Facts): boolean =>
  (!has || has.every((flag) => flags.has(flag))) &&
  (!any || any.some((flag) => flags.has(flag))) &&
  !not?.some((flag) => flags.has(flag)) &&
  (!time || time.includes(when));

/** Whether the hero has a bike to ride in this zone: their own, or the one on loan in Cardstoke. */
export const rides = ({ flags }: Facts, zone: string): boolean =>
  flags.has("bike") ||
  (flags.has("bike-lent") && !flags.has("bike-back") && zone.startsWith("cardstoke"));

/** One thing that happens in a scene. `who` is a person in the zone, or `"hero"` for the player. */
export type Step =
  | { do: "say"; says: string[][] }
  /**
   * `behind` follow on the tiles just left, the nearest first. They have to start in a line, each beside
   * the one ahead.
   */
  | { do: "walk"; who: string; to: Spot | "hero"; behind?: string[] }
  /** `to` is a `Dir`, or who to face. */
  | { do: "turn"; who: string; to: string }
  | { do: "come"; who: string; at: Spot }
  | { do: "leave"; who: string }
  | { do: "set"; flag: Flag }
  /** Does nothing if the flag is already set, so nothing is given twice. */
  | { do: "give"; item: ItemId; count?: number; flag: Flag }
  /** An egg for the team, or for a box if the team is full. As with `give`, only once. */
  | { do: "egg"; species: SpeciesId; flag: Flag }
  /** Makes the team whole. Losing puts you `at` from then on. */
  | { do: "heal"; at: Spot }
  /** Goes on once the player leaves the shop. */
  | { do: "shop"; sells: ItemId[] }
  /** Goes on once the player is done with the day care’s keeper. */
  | { do: "dayCare" }
  | { do: "wait"; ms: number }
  /** Does nothing if they are beaten, or if nobody in the party has health. */
  | { do: "battle"; who: string }
  /** Shows the three starters, to take one. Does nothing if one was chosen already. */
  | { do: "choose" }
  /** Gives the badge and what it allows, and says so. Does nothing if they have it. */
  | { do: "badge"; flag: Badge };

export type Badge = "badge-1" | "badge-2" | "badge-3";
/** The last page of `says` is also shown on the Player screen. */
export const BADGES: Record<Badge, { name: string; ability: Ability; says: string[][] }> = {
  "badge-1": {
    name: "Jarlight Badge",
    ability: "light",
    says: [
      ["You got the Jarlight Badge!"],
      ["You can use Light now. It", "shows the way in dark caves."],
    ],
  },
  "badge-2": {
    name: "Beeswax Badge",
    ability: "cut",
    says: [["You got the Beeswax Badge!"], ["You can use Cut now. It", "clears small bushes."]],
  },
  "badge-3": {
    name: "Lockwheel Badge",
    ability: "push",
    says: [
      ["You got the Lockwheel Badge!"],
      ["You can use Push now. Walk", "into a boulder to move it."],
    ],
  },
};

/** `sets` is set as the talk starts. */
export type Talk = { if?: Cond; sets?: Flag } & ({ says: string[][] } | { do: Step[] });
/**
 * Starts on the spots in `at`, or without it anywhere in the zone, as soon as `if` holds. With `push` it
 * waits until the hero tries to step that way, stops them, and plays every time they try.
 */
export type Scene = { if: Cond; at?: Spot[]; push?: Dir; do: Step[] };
/** How someone moves: looks about, stays within so many tiles of home, or walks from stop to stop. */
export type Moves = { turn: Dir[] } | { wander: number } | { path: Spot[] };
