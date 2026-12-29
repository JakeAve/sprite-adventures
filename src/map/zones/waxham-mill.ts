import type { Step } from "../story";
import type { Person, Spot, ZoneFile } from "../zones";

/** The only tile the lever can be pulled from. */
const LEVER: Spot = [8, 3];

/** The flag comes first, so closing the game while they walk leaves nothing half done. */
const FELT_GOES: Step[] = [
  { do: "set", flag: "mill-felt" },
  { do: "say", says: [["This isn’t over. I’d slam the", "door, but... you know."]] },
  { do: "walk", who: "felt", to: [4, 14] },
  { do: "leave", who: "felt" },
  {
    do: "say",
    says: [["Crash! He walked into a tall", "stack of pans."], ["Sorry! Sorry. Shh."]],
  },
  // His grunts follow him out, one at a time.
  ...["three", "one", "two"].flatMap((who): Step[] => [
    { do: "walk", who, to: [4, 14] },
    { do: "leave", who },
  ]),
];

const HERE: Person["if"] = { not: ["mill-clear"] };
const SHUSHING: Person["if"] = { not: ["mill-felt"] };

/**
 * The Shushers make hushboard here. You pass three of them and Officer Felt, who all leave once he is beaten,
 * then pull the lever.
 *
 * Each of the four watches both tiles in front of a gap, from the near side of it or just beyond, so
 * nobody gets past. The gaps are two wide so that Felt can get round you on his way out. Keep everyone
 * off the row above a stack, which would hide them. Nobody in here heals you: the worker outside does.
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
#nncknn..nnkcnn#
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
      says: [
        ["They stuffed my hives with", "hushboard! My bees are dizzy."],
        ["I can’t help you fight. They", "don’t know up from down."],
        ["They might sting you instead.", "Probably would. Go and win."],
      ],
    },
    // What these say is for once they are beaten, and for someone with nobody who can battle.
    one: {
      at: [7, 11],
      who: "grunt-cap",
      dir: "down",
      if: SHUSHING,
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
        wins: [{ do: "say", says: [["I lost. Can I at least lose", "quietly?"]] }],
      },
    },
    two: {
      at: [11, 11],
      who: "grunt-bunches",
      dir: "left",
      if: SHUSHING,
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
        wins: [{ do: "say", says: [["I’ll be telling nobody about", "this. That part’s easy."]] }],
      },
    },
    three: {
      at: [9, 8],
      who: "grunt-cap",
      dir: "left",
      if: SHUSHING,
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
        wins: [{ do: "say", says: [["Fine. Walk past. On your", "toes, if you’d be so kind."]] }],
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
          { who: "flitmouse", level: 8 },
          { who: "hoardle", level: 9 },
        ],
        wins: FELT_GOES,
      },
    },
  },
  scenes: {
    // Skep, mid-argument, the first time you come in.
    argument: {
      if: { not: ["mill-argument", "mill-felt", "mill-clear"] },
      // Only by the door, so a save from further in carries on where it was.
      at: [
        [3, 15],
        [4, 15],
        [3, 14],
        [4, 14],
      ],
      do: [
        { do: "set", flag: "mill-argument" },
        { do: "walk", who: "beekeeper", to: [7, 12] },
        { do: "turn", who: "beekeeper", to: "one" },
        { do: "turn", who: "one", to: "beekeeper" },
        {
          do: "say",
          says: [
            ["I don’t think you understand.", "The bees NEED..."],
            ["Shhh. Have you tried one of", "our leaflets?"],
            ["The bees NEED to buzz! It’s", "how they find their way home!"],
            ["Then they can find it", "quietly."],
          ],
        },
        { do: "turn", who: "one", to: "down" },
        { do: "walk", who: "beekeeper", to: [2, 12] },
        { do: "turn", who: "beekeeper", to: "hero" },
        {
          do: "say",
          says: [
            ["Oh, a visitor! I can’t help", "you fight, I’m afraid."],
            ["My bees don’t know up from", "down, or you from a hat."],
            ["You go on. I’ll stay with", "the hive."],
          ],
        },
        { do: "turn", who: "beekeeper", to: "right" },
      ],
    },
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
            ["No more hushboard! I’ll pull", "the old stuff from my hives."],
            ["Listen! Bzz! They’re coming", "home. Not too furious, I hope."],
            ["My gym is open again. Come", "and be stung. In a nice way."],
          ],
        },
        { do: "walk", who: "beekeeper", to: [4, 14] },
        { do: "leave", who: "beekeeper" },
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
