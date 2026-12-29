import { KEEPER, ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Shop",
  kind: "inside",
  room: "shop",
  grid: ROOMS.shop.join("\n"),
  ways: {
    out: { at: [3, 8], to: "cardstoke/shop" },
    out2: { at: [4, 8], to: "cardstoke/shop" },
  },
  people: {
    shopkeeper: {
      at: KEEPER.shop,
      who: "shopkeeper",
      dir: "down",
      says: [],
      talks: [
        {
          do: [
            { do: "say", says: [["Welcome! If it isn’t on a", "barge, it’s on a shelf."]] },
            {
              do: "shop",
              sells: [
                "capsule",
                "fine-capsule",
                "grand-capsule",
                "bandage",
                "big-bandage",
                "tea-bag",
                "dried-plum",
                "honey",
                "wake-up-bell",
                "whetstone",
                "crumb-tin",
              ],
            },
            { do: "say", says: [["Come again!"]] },
          ],
        },
      ],
    },
  },
  signs: [
    { at: [1, 2], says: [["Capsules: plain, fine and", "grand."]] },
    { at: [2, 2], says: [["Bandages, tea and honey."]] },
    { at: [3, 2], says: [["Whetstones and crumb tins,", "sold by weight."]] },
    { at: [7, 2], says: [["An empty shelf. The label", "says “barge”."]] },
    // The shopkeeper stands in front of this one.
    { at: [8, 2], says: [["Wake-up bells. Please don’t", "test them."]] },
  ],
} satisfies ZoneFile;
