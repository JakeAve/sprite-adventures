import { KEEPER, ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Shop",
  kind: "inside",
  room: "shop",
  grid: ROOMS.shop.join("\n"),
  ways: {
    out: { at: [3, 8], to: "jotterby/shop" },
    out2: { at: [4, 8], to: "jotterby/shop" },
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
            { do: "say", says: [["Welcome! We have three", "things, and plenty of each."]] },
            { do: "shop", sells: ["capsule", "bandage", "tea-bag"] },
            { do: "say", says: [["Come again!"]] },
          ],
        },
      ],
    },
  },
  signs: [
    { at: [1, 2], says: [["Capsules, stacked by size.", "They’re all one size."]] },
    { at: [2, 2], says: [["Bandages, rolled up tight."]] },
    { at: [3, 2], says: [["Herbal tea bags. They smell", "a little of fish."]] },
    { at: [7, 2], says: [["Empty boxes, neatly dusted."]] },
    // The shopkeeper stands in front of this one.
    { at: [8, 2], says: [["More herbal tea."]] },
  ],
} satisfies ZoneFile;
