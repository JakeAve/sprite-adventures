import { ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Papermaker’s hut",
  kind: "inside",
  room: "house",
  // One more shelf where the screen would be.
  grid: ROOMS.house.join("\n").replace("V", "b"),
  ways: {
    out: { at: [4, 8], to: "fold2/papermaker" },
    out2: { at: [5, 8], to: "fold2/papermaker" },
  },
  people: {
    papermaker: {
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
                ["For Professor Linen! Sealed,", "so nobody peeks. I peeked."],
                ["It’s blank paper. The good", "kind. Don’t bend it."],
                ["Got it from Waxham, two towns", "away through Pinhole Cave."],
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
    { at: [2, 2], says: [["Handmade books. Nobody has", "dared to write in them."]] },
    { at: [3, 2], says: [["A book made of old socks.", "The label says “Don’t sniff”."]] },
    { at: [4, 2], says: [["Petals, pressed flat. One", "is still sulking."]] },
  ],
} satisfies ZoneFile;
