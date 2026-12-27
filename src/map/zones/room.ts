import { priced } from "../../items/items";
import type { ZoneFile } from "../zones";

const MIND_THE_ICE = [["The stairs go down to", "the cave. Mind the ice."]];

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
      says: MIND_THE_ICE,
      talks: [
        {
          if: { not: ["visitor-geode-disc"] },
          do: [
            { do: "say", says: [["Take these two discs.", "Each one teaches a move."]] },
            { do: "give", item: "broom-swat-disc", flag: "visitor-broom-disc" },
            { do: "give", item: "geode-gleam-disc", flag: "visitor-geode-disc" },
            { do: "say", says: MIND_THE_ICE },
          ],
        },
      ],
    },
    keeper: {
      at: [6, 6],
      who: "elder",
      dir: "left",
      says: [],
      talks: [
        {
          do: [
            { do: "say", says: [["Welcome! I look after", "creatures for a while."]] },
            { do: "dayCare" },
          ],
        },
      ],
    },
  },
  signs: [
    { at: [1, 1], says: [["Books about bridges."]] },
    { at: [2, 1], says: [["Books about boulders."]] },
    { at: [3, 1], says: [["A map with nothing on it", "yet."]] },
  ],
} satisfies ZoneFile;
