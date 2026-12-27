import { KEEPER, ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Shop",
  kind: "inside",
  room: "shop",
  grid: ROOMS.shop.join("\n"),
  ways: {
    out: { at: [3, 8], to: "gusset/shop" },
    out2: { at: [4, 8], to: "gusset/shop" },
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
            { do: "say", says: [["Welcome! Shut the door,", "or the stock will leave."]] },
            { do: "shop", sells: ["capsule", "bandage", "tea-bag", "dried-plum", "wake-up-bell"] },
            { do: "say", says: [["Come again!"]] },
          ],
        },
      ],
    },
  },
  signs: [
    { at: [1, 2], says: [["Capsules, in a net. They", "roll when the hill does."]] },
    { at: [2, 2], says: [["Bandages, under a brick."]] },
    { at: [3, 2], says: [["Tea bags and dried plums.", "The plums came second."]] },
    { at: [7, 2], says: [["Kite string. Not for sale."]] },
    // The shopkeeper stands in front of this one.
    { at: [8, 2], says: [["Wake-up bells. Don’t touch."]] },
  ],
} satisfies ZoneFile;
