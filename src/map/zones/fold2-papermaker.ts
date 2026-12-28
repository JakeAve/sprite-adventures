import type { ZoneFile } from "../zones";

export default {
  name: "Mull’s library",
  kind: "inside",
  room: "house",
  // A house with books along the whole back wall, and paper from Waxham by the shelves.
  grid: `
##o##P##o#
##########
#bbbbbbbe#
#.......e#
#.tt.....#
#.tt.xxx.#
#....xxx.#
#nn......#
####mm####`,
  ways: {
    out: { at: [4, 8], to: "fold2/papermaker" },
    out2: { at: [5, 8], to: "fold2/papermaker" },
  },
  people: {
    mull: {
      at: [5, 4],
      who: "veteran-woman",
      dir: "down",
      says: [],
      talks: [
        {
          // Anyone can fetch it, whether or not the professor sent them.
          if: { not: ["packet-got"] },
          do: [
            {
              do: "say",
              says: [
                ["I’m Mull. For Professor Linen!", "Sealed. I still peeked."],
                ["It’s blank paper. The good", "kind. Don’t bend it."],
                ["I buy it in Waxham, two towns", "away through Pinhole Cave."],
                ["Sit down first. Your team", "looks creased."],
              ],
            },
            { do: "set", flag: "packet-got" },
            { do: "say", says: [["You got the sealed packet."]] },
            { do: "heal", at: [5, 5] },
          ],
        },
        {
          do: [
            {
              do: "say",
              says: [["Hot cocoa for you, a shelf for", "your team. All smooth again."]],
            },
            { do: "heal", at: [5, 5] },
          ],
        },
      ],
    },
  },
  signs: [
    { at: [1, 2], says: [["Field guides. Every margin", "says “Bit me.”"]] },
    { at: [2, 2], says: [["Handmade books. Nobody has", "dared to write in them."]] },
    { at: [3, 2], says: [["A book made of old socks.", "The label says “Don’t sniff”."]] },
    { at: [4, 2], says: [["Petals, pressed flat. One", "is still sulking."]] },
    { at: [5, 2], says: [["Books about making books.", "They’re very pleased."]] },
    { at: [6, 2], says: [["Cocoa recipes, well thumbed.", "A few pages are stuck."]] },
    { at: [7, 2], says: [["One blank book. Mull is", "still thinking about it."]] },
    { at: [1, 7], says: [["Fresh paper from Waxham,", "still in its roll."]] },
    { at: [2, 7], says: [["More Waxham paper. Don’t", "bend it."]] },
  ],
} satisfies ZoneFile;
