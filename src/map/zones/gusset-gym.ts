import type { Trainer } from "../trainers";
import type { ZoneFile } from "../zones";

/**
 * Said and done once a gym trainer here is beaten. Losing from then on puts you `at`, so it is off the
 * tiles anyone watches, and nobody stands there.
 */
const beaten = (says: string[], at: [x: number, y: number]): Trainer["wins"] => [
  { do: "say", says: [says, ["A fair fight needs a rested", "team. There. All better."]] },
  { do: "heal", at },
];

/**
 * The kite loft, floor 1. You go left past Fern, right past Jude, then pick a stair by the tail
 * described to the left of it. Only the second stair leads to Twill.
 *
 * Both gaps in the walls open onto the row a trainer watches, so nobody gets past.
 */
export default {
  name: "Kite loft",
  kind: "inside",
  room: "gym",
  grid: `
####a##oo##a####
################
#tu.tu.V.tu.tu.#
#..............#
#..............#
###########..###
###########..###
#y....y.b......#
#..............#
###..###########
###..###########
#......y..yb..y#
#..............#
#######mm#######`,
  ways: {
    out: { at: [7, 13], to: "gusset/gym" },
    out2: { at: [8, 13], to: "gusset/gym" },
    stairs1: { at: [2, 2], to: "gusset-loft/stairs1", front: [2, 3] },
    stairs2: { at: [5, 2], to: "gusset-loft/stairs2", front: [5, 3] },
    stairs3: { at: [10, 2], to: "gusset-loft/stairs3", front: [10, 3] },
    stairs4: { at: [13, 2], to: "gusset-loft/stairs4", front: [13, 3] },
  },
  people: {
    fern: {
      at: [5, 11],
      who: "netter",
      dir: "left",
      says: [["Only one of the stairs goes", "to Twill. I’ve tried three."]],
      trainer: {
        id: "gusset-gym-fern",
        name: "Fern",
        skill: "new",
        says: [["I caught a kite in my net.", "Then it caught me. Battle!"]],
        team: [
          { who: "pomlet", level: 4 },
          { who: "pomlet", level: 4 },
        ],
        wins: beaten(["Down I come, and the net", "comes with me."], [4, 12]),
      },
    },
    jude: {
      at: [10, 7],
      who: "sailor",
      dir: "right",
      says: [["Three of those tails are my", "work. The neat one isn’t."]],
      trainer: {
        id: "gusset-gym-jude",
        name: "Jude",
        skill: "new",
        says: [["I can tie forty knots. I", "can’t undo any. Battle!"]],
        team: [{ who: "pomlet", level: 6 }],
        wins: beaten(["Undone! That’s the first", "time anything here has been."], [11, 8]),
      },
    },
  },
  signs: [
    { at: [7, 2], says: [["Follow the one tail that", "isn’t in a tangle."]] },
    { at: [1, 2], says: [["This stair’s kite has nine", "knots in its tail. And a spoon."]] },
    { at: [4, 2], says: [["This stair’s kite has a neat,", "straight tail. It looks smug."]] },
    { at: [9, 2], says: [["This stair’s kite has its tail", "around itself, and a chair."]] },
    { at: [12, 2], says: [["This stair’s kite has a ball", "for a tail. Ask the cat."]] },
    { at: [8, 7], says: [["Kite cups. The biggest one", "is for Best Excuse."]] },
    { at: [11, 11], says: [["Cups for kites that came", "home. There are only five."]] },
  ],
} satisfies ZoneFile;
