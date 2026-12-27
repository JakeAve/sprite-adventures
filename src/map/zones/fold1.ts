import type { ZoneFile } from "../zones";

/**
 * The shore path between Jotterby and Flyleaf.
 *
 * Closed for now: the trees at the west end, rows 8 and 9, open to Jotterby, and the stream at the
 * top, columns 44 to 47, comes from Lake Watermark. To open one, edit both files. The west sign says
 * the path is closed, so change that too.
 *
 * The fences in columns 17, 34 and 50 become ledges, `>`, once those have a finished tile.
 */
export default {
  name: "Fold 1",
  kind: "outside",
  grid: `
TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT~~~~TTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT~~~~TTTTTTTTTTTTTTTT
TT............TT.B....wwwwwwT...............~~~~..B...........TT
TT...wwwwwww..TT.B....wwwwww...........T...~~~~~~.Bwwwwww.....TT
TT...wwwwwww..TT.B....wwwwww..wwwwwwww.....~~~~~~.Bwwwwww..T..TT
TT...wwwwwww..TT.B............wwwwwwww.....~~~~~~.Bwwwwww.....TT
TT...wwwwwww..TT.B............wwwwwwww............B.......f...TT
TT..S............B.pppppppppppwwwwwwww...T.................S..TT
TTppppppppppf......ppppppppppp......................pppppppppppp
TTppppppppppp......pp.......pppppppppp....f..ppppppppppppppppppp
TT.........pppppppppp..f....pppppppppp.......ppppppppp..........
TT....f....pppppppppp...............ppppppppppp.......f.......TT
TT..T........wwwwwwww...TTT.......B.ppppppppppp..f..........T.TT
TT......T....wwwwwwww...TTT....f..B.....wwwwwwww........T.....TT
TT...........wwwwwwww.............B.....wwwwwwww..............TT
TT................................B...........................TT
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~`,
  joins: [{ side: "right", to: "flyleaf", by: -6 }],
  people: {
    angler: {
      at: [42, 4],
      who: "angler",
      dir: "right",
      says: [["This water comes down", "from Lake Watermark."], ["Nothing’s biting today."]],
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
        says: [["I’ve only got one", "creature, but it’s the best!"]],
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
          { who: "inchlet", level: 4 },
          { who: "pomlet", level: 5 },
        ],
      },
    },
  },
  signs: [
    {
      at: [4, 7],
      says: [
        ["Fold 1", "West: Jotterby"],
        ["The path west is closed", "for now."],
      ],
    },
    { at: [59, 7], says: [["Fold 1", "East: Flyleaf"]] },
  ],
  wild: {
    grass: [
      { who: "nibbin", levels: [2, 4], chance: 50 },
      { who: "pomlet", levels: [2, 4], chance: 50, when: ["morning"] },
      { who: "inchlet", levels: [2, 4], chance: 50, when: ["day"] },
      { who: "dewmite", levels: [2, 4], chance: 50, when: ["night"] },
    ],
  },
} satisfies ZoneFile;
