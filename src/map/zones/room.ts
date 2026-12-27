import { priced } from "../../items/items";
import type { ZoneFile } from "../zones";

/** Shorter than the 10 by 9 screen on purpose. */
export default {
  name: "Staging house",
  kind: "inside",
  room: "house",
  grid: `
##########
#bbV..c..#
#.....c..#
#.tt..ccc#
#.tt.....#
#.......u#
#........#
####mm####`,
  ways: {
    mat: { at: [4, 7], to: "valley/door" },
    mat2: { at: [5, 7], to: "valley/door" },
    stairs: { at: [8, 5], to: "cave/stairs", front: [7, 5] },
  },
  people: {
    shopkeeper: {
      at: [7, 1],
      who: "shopkeeper",
      dir: "down",
      says: [],
      talks: [
        {
          do: [
            { do: "say", says: [["Good, you can hear me", "across the counter."]] },
            { do: "shop", sells: priced() },
            { do: "say", says: [["Come again!"]] },
          ],
        },
      ],
    },
    visitor: {
      at: [3, 5],
      who: "grown-up",
      dir: "down",
      says: [["The stairs go down to", "the cave. Mind the ice."]],
    },
  },
  signs: [
    { at: [1, 1], says: [["Books about bridges."]] },
    { at: [2, 1], says: [["Books about boulders."]] },
    { at: [3, 1], says: [["A map with nothing on it", "yet."]] },
  ],
} satisfies ZoneFile;
