import type { Cond } from "../story";
import type { ZoneFile } from "../zones";

/** Tam says how to catch a creature, once. */
const LESSON: Cond = {
  has: ["rival-1-fought"],
  not: ["rival-catching", "packet-got", "packet-given", "badge-1"],
};

/**
 * The shore path between Jotterby and Flyleaf.
 *
 * The stream at the top, columns 44 to 47, comes down from the waterfall at Lake Watermark.
 *
 * The bush in row 12 needs Cut, long before you have it.
 *
 * The ledges in columns 17, 34 and 50 hop east, towards home. Each has a way round for walking back.
 */
export default {
  name: "Fold 1",
  kind: "outside",
  sea: ["down"],
  grid: `
TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT~~~~TTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT~~~~TTTTTTTTTTTTTTTT
TT............TT.>....wwwwwwT...............~~~~..>...........TT
TT...wwwwwww..TT.>....wwwwww...........T...~~~~~~.>wwwwww.....TT
TT...wwwwwww..TT.>....wwwwww..wwwwwwww.....~~~~~~.>wwwwww..T..TT
TT...wwwwwww..TT.>............wwwwwwww.....~~~~~~.>wwwwww.....TT
TT...wwwwwww..TT.>............wwwwwwww............>.......f...TT
TT..S............>.pppppppppppwwwwwwww...T.................S..TT
ppppppppppppf......ppppppppppp......................pppppppppppp
ppppppppppppp......pp.......pppppppppp....f..ppppppppppppppppppp
TT.........pppppppppp..f....pppppppppp.......ppppppppp..........
TT....f....pppppppppp...............ppppppppppp.......f.......TT
TT..T........wwwwwwww..STCT.......>.ppppppppppp..f..........T.TT
TT......T....wwwwwwww...T.T....f..>.....wwwwwwww........T.....TT
TT...........wwwwwwww...BBB.......>.....wwwwwwww..............TT
TT................................>...........................TT
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~`,
  joins: [
    { side: "left", to: "jotterby", by: -4 },
    { side: "right", to: "flyleaf", by: -6 },
    { side: "up", to: "lake", by: 35 },
  ],
  people: {
    // After the first battle, won or lost, but not for a save that is past the errand.
    rival: {
      at: [57, 8],
      who: "rival",
      dir: "right",
      if: LESSON,
      says: [["Capsules are in your bag.", "Go on, try the grass."]],
    },
    angler: {
      at: [42, 4],
      who: "angler",
      dir: "right",
      says: [
        ["This water comes down", "from Lake Watermark."],
        ["Everything bites today. I", "only came for the quiet."],
      ],
    },
    pip: {
      at: [56, 11],
      who: "youngster",
      dir: "up",
      says: [["It’s still the best one.", "It’s just tired."]],
      trainer: {
        id: "fold1-pip",
        name: "Pip",
        skill: "new",
        says: [["I’ve got one creature,", "and it’s the best one."]],
        team: [{ who: "nibbin", level: 3 }],
      },
    },
    wren: {
      at: [26, 6],
      who: "schoolgirl",
      dir: "down",
      says: [["I lost count while we", "battled. Back to one."]],
      moves: { turn: ["down", "left"] },
      trainer: {
        id: "fold1-wren",
        name: "Wren",
        skill: "able",
        says: [["I’m counting everyone who", "walks by. You’re number four."]],
        team: [
          { who: "inchlet", level: 2 },
          { who: "pomlet", level: 4 },
        ],
      },
    },
  },
  items: { "fold1-behind-bush": [25, 13, "wake-up-bell"] },
  scenes: {
    catching: {
      if: LESSON,
      // The whole gap on the way in from home.
      at: [
        [62, 8],
        [62, 9],
        [62, 10],
      ],
      do: [
        { do: "walk", who: "rival", to: "hero" },
        { do: "turn", who: "rival", to: "hero" },
        { do: "turn", who: "hero", to: "rival" },
        {
          do: "say",
          says: [
            ["{name}! See that tall", "grass? Creatures hide there."],
            ["Tire one out, but don’t let", "it faint. Then open your bag."],
            ["Throw a capsule. The weaker", "it is, the better it works."],
          ],
        },
        { do: "set", flag: "rival-catching" },
        { do: "walk", who: "rival", to: [50, 9] },
        { do: "leave", who: "rival" },
      ],
    },
  },
  signs: [
    { at: [23, 12], says: [["This bush is too thick to", "push through. Try a blade."]] },
    { at: [4, 7], says: [["Fold 1", "West: Jotterby"]] },
    { at: [59, 7], says: [["Fold 1", "East: Flyleaf"]] },
  ],
  wild: {
    grass: [
      { who: "nibbin", levels: [2, 4], chance: 50 },
      { who: "pomlet", levels: [2, 4], chance: 50, when: ["morning"] },
      { who: "inchlet", levels: [2, 4], chance: 50, when: ["day"] },
      { who: "dewmite", levels: [2, 4], chance: 50, when: ["night"] },
    ],
    rod: [{ who: "minnet", levels: [3, 5], chance: 100 }],
  },
} satisfies ZoneFile;
