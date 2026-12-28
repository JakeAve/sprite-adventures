import { KEEPER, ROOMS } from "../room-plans";
import type { Step } from "../story";
import type { ItemId } from "../../items/items";
import type { ZoneFile } from "../zones";

const visit = (more: ItemId[]): Step[] => [
  { do: "say", says: [["Welcome! If it sticks to", "you, you’ve bought it."]] },
  {
    do: "shop",
    sells: [
      "capsule",
      "fine-capsule",
      "bandage",
      "big-bandage",
      "tea-bag",
      "dried-plum",
      "wake-up-bell",
      ...more,
    ],
  },
  { do: "say", says: [["Come again!"]] },
];

export default {
  name: "Shop",
  kind: "inside",
  room: "shop",
  grid: ROOMS.shop.join("\n"),
  ways: {
    out: { at: [3, 8], to: "waxham/shop" },
    out2: { at: [4, 8], to: "waxham/shop" },
  },
  people: {
    shopkeeper: {
      at: KEEPER.shop,
      who: "shopkeeper",
      dir: "down",
      says: [],
      // No honey until the bees are back.
      talks: [{ if: { has: ["mill-clear"] }, do: visit(["honey"]) }, { do: visit([]) }],
    },
  },
  signs: [
    { at: [1, 2], says: [["Capsules, plain and fine.", "The fine ones are polished."]] },
    { at: [2, 2], says: [["Bandages, in two sizes: big,", "and not big."]] },
    { at: [3, 2], says: [["Herbal tea and dried plums.", "Honey costs extra."]] },
    { at: [7, 2], says: [["Candles that look like other", "candles."]] },
    // The shopkeeper stands in front of this one.
    { at: [8, 2], says: [["Wake-up bells, wrapped in", "wool. Somebody complained."]] },
  ],
} satisfies ZoneFile;
