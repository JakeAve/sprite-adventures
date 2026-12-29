import type { ZoneFile } from "../zones";

export default {
  name: "Lemon cook’s house",
  kind: "inside",
  room: "house",
  grid: `
##o##P##o#
##########
#zzbb..le#
#.......e#
#........#
#.tttt...#
#.....xx.#
#.....xx.#
####mm####`,
  ways: {
    out: { at: [4, 8], to: "cardstoke/lemons" },
    out2: { at: [5, 8], to: "cardstoke/lemons" },
  },
  people: {
    cook: {
      at: [3, 4],
      who: "grown-up",
      dir: "down",
      says: [["Lemon soup, lemon bread. I’m", "down to one lemon."]],
      talks: [
        {
          if: { has: ["lock-fixed"] },
          says: [["Forty crates of lemons came.", "I only asked for one."]],
        },
      ],
    },
  },
  signs: [
    { at: [3, 2], says: [["“A Hundred Lemon Dinners.”", "The last one is toast."]] },
    { at: [4, 2], says: [["Jars of lemon peel, sorted", "by how sour they look."]] },
    {
      at: [2, 5],
      says: [["One lemon, on a cushion."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["Lemons on lemons. There’s a", "cushion under there."]],
      },
    },
    {
      at: [3, 5],
      says: [["One lemon, on a cushion."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["Lemons on lemons. There’s a", "cushion under there."]],
      },
    },
    {
      at: [4, 5],
      says: [["One lemon, on a cushion."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["Lemons on lemons. There’s a", "cushion under there."]],
      },
    },
    {
      at: [5, 5],
      says: [["One lemon, on a cushion."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["Lemons on lemons. There’s a", "cushion under there."]],
      },
    },
  ],
} satisfies ZoneFile;
