import type { Trainer } from "../trainers";
import type { Cond, Scene, Step } from "../story";
import type { Person, Spot, ZoneFile } from "../zones";

/** The only tile Skep sees, and the only one to talk from. */
const FRONT: Spot = [8, 3];

/** Losing from then on puts you `at`, so nobody watches it or stands there. */
const beaten = (says: string[], at: Spot): Trainer["wins"] => [
  { do: "say", says: [says, ["A fair fight needs a rested", "team. There. All better."]] },
  { do: "heal", at },
];

const BADGE: Step[] = [
  {
    do: "say",
    says: [
      ["Well, honey and thunder! The", "bees are clapping. Tiny claps."],
      ["Take the Beeswax Badge. It", "comes with my hive knife."],
    ],
  },
  { do: "badge", flag: "badge-2" },
  { do: "heal", at: FRONT },
];

/** Beside a hive, out of everyone's way. */
const BY_HIVE: Spot = [10, 30];
const FRIENDS = [["This bee and I are friends", "now. It hasn’t said so yet."]];

/** Tam, with the team that beats yours. He is `tam` once `rival-2-fought` is set, won or lost. */
const rival = (yours: string, only: Cond, team: Trainer["team"]) =>
  ({
    at: [12, 31],
    who: "rival",
    dir: "left",
    if: { has: ["mill-clear", ...(only.has ?? [])], not: ["rival-2-fought", ...(only.not ?? [])] },
    // Only for someone with nobody who can battle. The scene waits until they have.
    says: [["Your team can’t battle now?", "Then I’ll keep my place."]],
    talks: [{ if: { has: ["rival-2-won"] }, says: FRIENDS }],
    trainer: {
      id: `rival-2-${yours}`,
      name: "Tam",
      skill: "able",
      says: [
        ["{name}! I was first in line.", "I’ve been here since lunch."],
        ["The bees keep choosing other", "people. Battle me instead!"],
      ],
      team,
      wins: [
        { do: "set", flag: "rival-2-won" },
        {
          do: "say",
          says: [
            ["Again? I’m starting to think", "it isn’t luck."],
            ["You go first. I’ll stay here", "and make friends with a bee."],
          ],
        },
        { do: "heal", at: [9, 33] },
        { do: "walk", who: `rival-${yours}`, to: BY_HIVE },
        { do: "turn", who: `rival-${yours}`, to: "up" },
      ],
    },
  }) satisfies Person;
const RIVALS = {
  // Also for saves from before there was a choice.
  oakub: rival("oakub", { not: ["chose-wickling", "chose-stillet"] }, [
    { who: "nibbin", level: 8 },
    { who: "wickling", level: 9 },
  ]),
  wickling: rival("wickling", { has: ["chose-wickling"] }, [
    { who: "nibbin", level: 9 },
    { who: "stillet", level: 9 },
  ]),
  stillet: rival("stillet", { has: ["chose-stillet"] }, [
    { who: "nibbin", level: 8 },
    { who: "oakub", level: 8 },
  ]),
};
/** Once, won or lost. What a win brings is in `wins`, so nothing is won without a battle. */
function secondBattle(yours: keyof typeof RIVALS): Scene {
  const who = `rival-${yours}`;
  const { if: due, trainer } = RIVALS[yours];
  return {
    if: due,
    do: [
      // Off the mat, which is under the message.
      { do: "walk", who: "hero", to: [8, 31] },
      { do: "walk", who, to: "hero" },
      { do: "turn", who, to: "hero" },
      { do: "turn", who: "hero", to: who },
      { do: "say", says: trainer.says },
      { do: "set", flag: "rival-2-fought" },
      { do: "battle", who },
    ],
  };
}

/**
 * The hive hall. From the bottom: the lobby, three chambers with three stairs each, then Skep. Only
 * the left stair, then the right, then the right again goes on, as the bees' dance in the lobby says.
 * Every other stair comes out at `start`, in the lobby.
 *
 * Ivy and Cole each watch both tiles in front of a gap, so nobody gets past. `start` is before them
 * both, so no stair skips a trainer. Keep the tiles beside Skep, and the one below the tile in front,
 * solid: a leader sees four tiles ahead.
 */
export default {
  name: "Hive hall",
  kind: "inside",
  room: "gym",
  grid: `
##a#####oo#####a##
##################
#.d.y..h.h..y..by#
#................#
#......ttt.......#
#.....xxxxx......#
#.....xxxxx......#
##################
##################
#.hu..h.u.h..uhy.#
#................#
#................#
#.d..............#
##################
##################
#.yu..h.u.h..uhy.#
#................#
#ccccccc..ccccccc#
#................#
#................#
#.d..............#
##################
##################
#.hu..y.u.y..uyh.#
#................#
#................#
#................#
########..########
########..########
#hyh.V.h..h.b.hyh#
#................#
#......xxxx......#
#......xxxx......#
#................#
#tt............tt#
########mm########`,
  ways: {
    out: { at: [8, 35], to: "waxham/gym" },
    out2: { at: [9, 35], to: "waxham/gym" },
    start: { at: [8, 33] },
    left1: { at: [3, 23], to: "waxham-gym/down2", front: [3, 24] },
    middle1: { at: [8, 23], to: "waxham-gym/start", front: [8, 24] },
    right1: { at: [13, 23], to: "waxham-gym/start", front: [13, 24] },
    down2: { at: [2, 20], to: "waxham-gym/left1", front: [3, 20] },
    left2: { at: [3, 15], to: "waxham-gym/start", front: [3, 16] },
    middle2: { at: [8, 15], to: "waxham-gym/start", front: [8, 16] },
    right2: { at: [13, 15], to: "waxham-gym/down3", front: [13, 16] },
    down3: { at: [2, 12], to: "waxham-gym/right2", front: [3, 12] },
    left3: { at: [3, 9], to: "waxham-gym/start", front: [3, 10] },
    middle3: { at: [8, 9], to: "waxham-gym/start", front: [8, 10] },
    right3: { at: [13, 9], to: "waxham-gym/down4", front: [13, 10] },
    down4: { at: [2, 2], to: "waxham-gym/start", front: [2, 3] },
  },
  people: {
    "rival-oakub": RIVALS.oakub,
    "rival-wickling": RIVALS.wickling,
    "rival-stillet": RIVALS.stillet,
    tam: {
      at: BY_HIVE,
      who: "rival",
      dir: "up",
      if: { has: ["rival-2-fought"] },
      says: FRIENDS,
    },
    ivy: {
      at: [12, 26],
      who: "schoolgirl",
      dir: "left",
      says: [["The bees told me the way. I", "was too busy clapping."]],
      trainer: {
        id: "waxham-gym-ivy",
        name: "Ivy",
        skill: "able",
        says: [["Bees don’t talk, they dance.", "I do both, badly. Battle!"]],
        team: [
          { who: "cocoil", level: 11 },
          { who: "inchlet", level: 11 },
        ],
        wins: beaten(["Stung! I’ll dance about", "this later. Slowly."], [4, 25]),
      },
    },
    cole: {
      at: [12, 18],
      who: "camper",
      dir: "left",
      says: [["If a stair puts you by the", "door, the bees are laughing."]],
      trainer: {
        id: "waxham-gym-cole",
        name: "Cole",
        skill: "able",
        says: [["I guard the honey from", "everyone. Mostly me. Battle!"]],
        team: [
          { who: "dewmite", level: 11 },
          { who: "inchlet", level: 10 },
        ],
        wins: beaten(["Go on, then. One spoonful.", "I’ve lost count of mine."], [6, 16]),
      },
    },
    skep: {
      at: [8, 2],
      who: "beekeeper",
      dir: "down",
      // Only for someone with nobody who can battle.
      says: [["Your team can’t battle now.", "Rest first. The bees insist."]],
      talks: [
        // An odd save can have beaten Skep and still lack it.
        { if: { not: ["badge-2"] }, do: BADGE },
        { says: [["Pulpwood is north of here.", "It’ll open when it’s ready."]] },
      ],
      trainer: {
        id: "waxham-skep",
        name: "Skep",
        skill: "able",
        says: [
          ["You read the dance! My last", "visitor read the fire exit."],
          ["I’m Skep. Four thousand", "bees say hello. Ready?"],
        ],
        team: [
          { who: "inchlet", level: 11 },
          { who: "quiltwing", level: 12 },
        ],
        wins: BADGE,
      },
    },
  },
  scenes: {
    "rival-2-oakub": secondBattle("oakub"),
    "rival-2-wickling": secondBattle("wickling"),
    "rival-2-stillet": secondBattle("stillet"),
  },
  signs: [
    { at: [5, 29], says: [["The bees dance: left, then", "right, then right again."]] },
    { at: [12, 29], says: [["Cups for the best honey. The", "bees won all of them."]] },
    { at: [15, 2], says: [["“Bees: A Short Guide.” It’s", "four thousand pages."]] },
    ...[7, 8, 9].map((x) => ({
      at: [x, 4] as Spot,
      says: [["Honey toast, cut into neat", "hexagons. One has a bite."]],
    })),
  ],
} satisfies ZoneFile;
