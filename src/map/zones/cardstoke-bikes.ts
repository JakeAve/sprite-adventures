import { KEEPER } from "../room-plans";
import type { ZoneFile } from "../zones";

/** What Jerry says once the sign's wheel is gone. */
const AFTER = [
  ["My sign? A LOCK wheel?", "Well, I never."],
  ["Take it. Sam needs it", "more than I do."],
];

export default {
  name: "Bike shop",
  kind: "inside",
  room: "shop",
  grid: `
#o#*a*#*#*#o##
##############
#bbbl.....bbl#
#............#
#.....ccccccc#
#............#
#.&&.....&&&.#
#............#
#........ttt.#
#............#
#####mm#######`,
  ways: {
    out: { at: [5, 10], to: "cardstoke/bikes" },
    out2: { at: [6, 10], to: "cardstoke/bikes" },
  },
  people: {
    jerry: {
      at: KEEPER.shop,
      who: "smith",
      dir: "down",
      says: [
        ["Still no parts.", "Ask me about wheels,"],
        ["and I’ve only got", "the one on my sign."],
      ],
      talks: [
        {
          if: { has: ["lock-fixed"], not: ["bike"] },
          do: [
            {
              do: "say",
              says: [
                ["The parts are here!", "And this one’s yours."],
                ["No, put that away.", "You fixed the canal."],
              ],
            },
            { do: "set", flag: "bike" },
            {
              do: "say",
              says: [["You got a bike of your own!", "Press Bike outdoors to ride."]],
            },
          ],
        },
        { if: { has: ["bike"] }, says: [["How’s the bike? Mind the", "cobbles. And the canal."]] },
        {
          if: { has: ["wheel-shop"], not: ["wheel-bakery"] },
          says: [...AFTER, ["The photo had two?"]],
        },
        { if: { has: ["wheel-shop"] }, says: AFTER },
        {
          if: { not: ["met-jerry"] },
          sets: "met-jerry",
          says: [
            ["I’d love to sell you", "a bike. I would!"],
            ["But the parts are sat", "on a barge."],
            ["Canal’s backed up.", "Nothing gets unloaded."],
          ],
        },
      ],
    },
  },
  signs: [
    { at: [1, 2], says: [["Bells. Every one has been", "rung at least once."]] },
    { at: [2, 2], says: [["Tins of oil. Jerry’s apron", "had most of it."]] },
    { at: [3, 2], says: [["A box of spokes, sorted by", "squeak."]] },
    {
      at: [10, 2],
      says: [["An empty rack. The label", "says “Bikes go here”."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["A bike frame, still in its", "crate. The barges came."]],
      },
    },
    { at: [11, 2], says: [["Saddles, soft to hard. The", "hard ones are cheaper."]] },
    { at: [7, 1], says: [["A bike wheel, on the wall.", "Give it a spin. Tick, tick."]] },
    { at: [5, 1], says: [["A bike wheel with a bend in", "it. The label says “canal”."]] },
    { at: [2, 6], says: [["Bikes in for mending. The", "tags all say “squeak”."]] },
    { at: [3, 6], says: [["Bikes in for mending. The", "tags all say “squeak”."]] },
    { at: [9, 6], says: [["These belong to the guards.", "They’re only in for a wash."]] },
    { at: [10, 6], says: [["These belong to the guards.", "They’re only in for a wash."]] },
    { at: [11, 6], says: [["These belong to the guards.", "They’re only in for a wash."]] },
    { at: [9, 8], says: [["Jerry’s bench. Every tool is", "where he dropped it."]] },
    { at: [10, 8], says: [["Jerry’s bench. Every tool is", "where he dropped it."]] },
    { at: [11, 8], says: [["Jerry’s bench. Every tool is", "where he dropped it."]] },
  ],
} satisfies ZoneFile;
