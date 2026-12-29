import type { ZoneFile } from "../zones";

export default {
  name: "Bargeman’s house",
  kind: "inside",
  room: "house",
  grid: `
##o##P##o#
##########
#zb.V..le#
#.......e#
#....xxx.#
#.tt.xxx.#
#.tt.....#
#........#
####mm####`,
  ways: {
    out: { at: [4, 8], to: "cardstoke/bargeman" },
    out2: { at: [5, 8], to: "cardstoke/bargeman" },
  },
  people: {
    wife: {
      at: [4, 4],
      who: "veteran-woman",
      dir: "down",
      says: [["He’s stuck on his barge. I", "can see him. We wave."]],
      talks: [
        {
          if: { has: ["lock-fixed"] },
          says: [["He’s home! He still steers", "the table. I let him."]],
        },
      ],
    },
    bargeman: {
      at: [4, 5],
      who: "sailor",
      dir: "left",
      says: [["Two weeks at sea, and I", "never left our street."]],
      if: { has: ["lock-fixed"] },
    },
  },
  signs: [
    { at: [2, 2], says: [["“Knots for the Impatient.”", "It’s all one knot."]] },
    { at: [4, 2], says: [["The screen shows the canal.", "So does the window."]] },
    {
      at: [2, 5],
      says: [["Two plates. One has been", "waiting for two weeks."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["Two plates, both empty.", "Somebody was hungry."]],
      },
    },
    {
      at: [2, 6],
      says: [["Two plates. One has been", "waiting for two weeks."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["Two plates, both empty.", "Somebody was hungry."]],
      },
    },
    {
      at: [3, 5],
      says: [["Two plates. One has been", "waiting for two weeks."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["Two plates, both empty.", "Somebody was hungry."]],
      },
    },
    {
      at: [3, 6],
      says: [["Two plates. One has been", "waiting for two weeks."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["Two plates, both empty.", "Somebody was hungry."]],
      },
    },
  ],
} satisfies ZoneFile;
