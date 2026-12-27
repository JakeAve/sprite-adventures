import type { Step } from "../story";
import type { Trainer } from "../trainers";
import type { Person, Spot, ZoneFile } from "../zones";

/** The only tile the lever can be pulled from. */
const LEVER: Spot = [8, 3];

/** Losing from then on puts you `at`, so nobody watches it or stands there. */
const beaten = (says: string[], at: Spot): Trainer["wins"] => [
  { do: "say", says: [says, ["You look tired. Have a nap.", "We all do."]] },
  { do: "heal", at },
];

/** The flag comes first, so closing the game while he walks leaves nothing half done. */
const FELT_GOES: Step[] = [
  { do: "set", flag: "mill-felt" },
  { do: "say", says: [["This isn’t over. I’d slam the", "door, but... you know."]] },
  { do: "walk", who: "felt", to: [4, 14] },
  { do: "leave", who: "felt" },
  {
    do: "say",
    says: [["Crash! He walked into a tall", "stack of pans."], ["Sorry! Sorry. Shh."]],
  },
];

const HERE: Person["if"] = { not: ["mill-clear"] };

/**
 * The Shushers make hushboard here. You pass three of them and Officer Felt, then pull the lever.
 *
 * Each of the four watches both tiles in front of a gap, from the near side of it or just beyond, so
 * nobody gets past. The gaps are two wide so that Felt can get round you on his way out. Keep everyone
 * off the row above a stack, which would hide them.
 */
export default {
  name: "Pulp Mill",
  kind: "inside",
  room: "lab",
  grid: `
##o##P####P##o##
################
#yyb.yyyjyyybyy#
#..............#
#nnkknn..nnkknn#
#..............#
#..............#
#kknnk..nnkknnk#
#..............#
#..............#
#nnkknnk..kknnk#
#.....k........#
#h....n........#
#..............#
#............nk#
###mm###########`,
  ways: {
    out: { at: [3, 15], to: "waxham/mill" },
    out2: { at: [4, 15], to: "waxham/mill" },
  },
  people: {
    beekeeper: {
      at: [2, 12],
      who: "beekeeper",
      dir: "right",
      if: HERE,
      // Only until you leave, after the lever.
      says: [["I’ll be right behind you. I", "have bees to say sorry to."]],
      talks: [
        {
          if: HERE,
          do: [
            {
              do: "say",
              says: [
                ["They stuffed my hives with", "hushboard! My bees are lost."],
                ["I’d shout at them, but they", "keep giving me leaflets."],
                ["Have some honey toast. Your", "team, too. Then go and win."],
              ],
            },
            { do: "heal", at: [3, 12] },
          ],
        },
      ],
    },
    // What these say is for once they are beaten, and for someone with nobody who can battle.
    one: {
      at: [7, 11],
      who: "grunt-cap",
      dir: "down",
      if: HERE,
      says: [["I’m on my break. It’s the", "quiet part of the day."]],
      trainer: {
        id: "mill-one",
        name: "One",
        skill: "new",
        says: [["Shh! We’re being sneaky!", "Sorry, was that loud?"]],
        team: [
          { who: "nibbin", level: 10 },
          { who: "nibbin", level: 9 },
        ],
        wins: beaten(["I lost. Can I at least lose", "quietly?"], [9, 13]),
      },
    },
    two: {
      at: [11, 11],
      who: "grunt-bunches",
      dir: "left",
      if: HERE,
      says: [["Hushboard is very soft. I’ve", "slept on worse. Like now."]],
      trainer: {
        id: "mill-two",
        name: "Two",
        skill: "new",
        says: [["We’re the Shushers. I’d say", "it louder, but, well."]],
        team: [
          { who: "flitmouse", level: 9 },
          { who: "nibbin", level: 9 },
        ],
        wins: beaten(["I’ll be telling nobody about", "this. That part’s easy."], [10, 12]),
      },
    },
    three: {
      at: [9, 8],
      who: "grunt-cap",
      dir: "left",
      if: HERE,
      says: [["Four thousand and six. Four", "thousand and seven. Steps."]],
      trainer: {
        id: "mill-three",
        name: "Three",
        skill: "new",
        says: [["Do you know how loud your", "shoes are? I do. I counted."]],
        team: [
          { who: "nibbin", level: 11 },
          { who: "flitmouse", level: 9 },
        ],
        wins: beaten(["Fine. Walk past. On your", "toes, if you’d be so kind."], [8, 9]),
      },
    },
    felt: {
      at: [5, 5],
      who: "officer-visor",
      dir: "right",
      if: { not: ["mill-felt"] },
      says: [["Your team can’t battle now?", "Lovely. Not a sound."]],
      // For a save from between the win and what comes after it.
      talks: [{ if: { not: ["mill-felt"] }, do: FELT_GOES }],
      trainer: {
        id: "mill-felt-battle",
        name: "Felt",
        skill: "able",
        says: [
          ["Bees. Four thousand of them.", "Not one has an indoor voice."],
          ["I’m Officer Felt. What? FELT!", "Now you’ve made me shout."],
        ],
        team: [
          { who: "flitmouse", level: 7 },
          { who: "hoardle", level: 10 },
        ],
        wins: FELT_GOES,
      },
    },
  },
  scenes: {
    lever: {
      if: { has: ["mill-felt"], not: ["mill-clear"] },
      at: [LEVER],
      do: [
        { do: "turn", who: "hero", to: "up" },
        {
          do: "say",
          says: [["A big lever. The label says", "“Do not pull. Loud.”"]],
        },
        { do: "set", flag: "mill-clear" },
        {
          do: "say",
          says: [["You pulled it. The machine", "coughs, burps and stops."]],
        },
        { do: "walk", who: "beekeeper", to: "hero" },
        { do: "turn", who: "beekeeper", to: "hero" },
        { do: "turn", who: "hero", to: "beekeeper" },
        {
          do: "say",
          says: [
            ["Listen! Bzz! They’re coming", "home, and they’re furious."],
            ["My gym is open again. Come", "and be stung. In a nice way."],
          ],
        },
        { do: "heal", at: LEVER },
      ],
    },
  },
  signs: [
    { at: [3, 2], says: [["“A Quieter Deckle.” Every", "page is made of felt."]] },
    { at: [12, 2], says: [["Leaflets. “Have You Tried", "Whispering?”"]] },
    {
      at: [8, 2],
      says: [["A big lever. Someone is", "watching you look at it."]],
      later: {
        if: { has: ["mill-clear"] },
        says: [["The lever is down. It looks", "pleased with itself."]],
      },
    },
  ],
} satisfies ZoneFile;
