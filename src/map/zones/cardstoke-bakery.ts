import type { Flag, Step, Talk } from "../story";
import type { ZoneFile } from "../zones";
import { BUNS } from "./cardstoke-wall";

const SHOP: Step = { do: "shop", sells: ["bread"] };

/** Once the hoist's wheel is gone. */
const WHEEL_GONE: Step = {
  do: "say",
  says: [
    ["That was Grandad’s. Nobody", "told me it was a LOCK wheel!"],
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
      ["Four guards up there, one", "in each corner tower."],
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

/**
 * How many guards are left. Conditions can't count, so there is a row for each set of guards served, the
 * biggest first: the first row that holds then has them all.
 */
const REMINDERS: Talk[] = BUNS.reduce<Flag[][]>(
  (sets, flag) => [...sets, ...sets.map((set) => [...set, flag])],
  [[]],
)
  .filter((served) => served.length < BUNS.length)
  .sort((a, b) => b.length - a.length)
  .flatMap((served) => {
    const left = ["Four guards", "Three guards", "Two guards", "One guard"][served.length];
    const remind: Step = {
      do: "say",
      says: [[`${left} left to find.`, "Look in the corner towers."]],
    };
    return [
      {
        if: { has: ["wheel-bakery", ...served], not: ["buns-given", "lock-fixed"] },
        do: [WHEEL_GONE, remind, SHOP],
      },
      { if: { has: served, not: ["buns-given"] }, do: [remind, SHOP] },
    ];
  });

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
        ...REMINDERS,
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
