import type { Step } from "../story";
import type { ZoneFile } from "../zones";

const SHOP: Step = { do: "shop", sells: ["bread"] };

/** Once the hoist's wheel is gone. */
const WHEEL_GONE: Step = {
  do: "say",
  says: [
    ["Grandad fished that", "out of the canal."],
    ["No flour to lift", "anyway. Take it!"],
  ],
};

/** Asks for the bun run, and lends the bike for it. */
const LEND: Step[] = [
  {
    do: "say",
    says: [
      ["Do me a favor?", "The guards are hungry"],
      ["and my knees won’t", "do the steps."],
      ["Take my bike.", "Bring it back for a prize!"],
    ],
  },
  { do: "set", flag: "bike-lent" },
  {
    do: "say",
    says: [
      ["You got Bill’s bike, and a", "bag of warm buns."],
      ["Press Bike outdoors to ride.", "It only goes in Cardstoke."],
    ],
  },
];

const REMIND: Step = {
  do: "say",
  says: [["The guards are up on the", "wall. Any of them will do."]],
};

export default {
  name: "Bakery",
  kind: "inside",
  room: "shop",
  grid: `
##o##P##o#
##########
#zz.b.bbl#
#........#
#.ccc....#
#........#
#....tt..#
#....tt..#
####mm####`,
  ways: {
    out: { at: [4, 8], to: "cardstoke/bakery" },
    out2: { at: [5, 8], to: "cardstoke/bakery" },
  },
  people: {
    bill: {
      at: [3, 3],
      who: "baker",
      dir: "down",
      says: [],
      talks: [
        {
          if: { has: ["buns-given"], not: ["buns-paid"] },
          do: [
            { do: "set", flag: "bike-back" },
            { do: "say", says: [["You’re a treasure.", "Here, for your trouble."]] },
            { do: "give", item: "bread", count: 3, flag: "buns-paid" },
          ],
        },
        {
          if: { has: ["wheel-bakery"], not: ["bike-lent", "lock-fixed"] },
          do: [WHEEL_GONE, ...LEND],
        },
        { if: { not: ["bike-lent"] }, do: LEND },
        {
          if: { has: ["wheel-bakery"], not: ["buns-given", "lock-fixed"] },
          do: [WHEEL_GONE, REMIND, SHOP],
        },
        { if: { not: ["buns-given"] }, do: [REMIND, SHOP] },
        {
          if: { has: ["lock-fixed"] },
          do: [{ do: "say", says: [["Flour! Sacks and sacks. My", "knees are thrilled."]] }, SHOP],
        },
        { if: { has: ["wheel-bakery"] }, do: [WHEEL_GONE, SHOP] },
        {
          do: [{ do: "say", says: [["Fresh bread! One loaf feeds", "a whole team."]] }, SHOP],
        },
      ],
    },
  },
  signs: [
    { at: [4, 2], says: [["Loaves with faces. None of", "them looks surprised."]] },
    { at: [6, 2], says: [["Buns for the guards. Each", "has a little paper helmet."]] },
    {
      at: [7, 2],
      says: [["Flour, nearly gone. The", "barges have the rest."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["Flour up to the ceiling.", "The barges came in."]],
      },
    },
  ],
} satisfies ZoneFile;
