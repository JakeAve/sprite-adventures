import type { ZoneFile } from "../zones";

export default {
  name: "Lock watcher’s house",
  kind: "inside",
  room: "house",
  grid: `
##o##P##o#
##########
#bb.z..le#
#.......e#
#........#
#.xxx.tt.#
#.xxx.tt.#
#........#
####mm####`,
  ways: {
    out: { at: [4, 8], to: "cardstoke/lock-watcher" },
    out2: { at: [5, 8], to: "cardstoke/lock-watcher" },
  },
  people: {
    watcher: {
      at: [5, 4],
      who: "veteran-man",
      dir: "down",
      says: [["I watched the lock for two", "weeks. Then I blinked."]],
      if: { has: ["lock-fixed"] },
    },
  },
  signs: [
    { at: [1, 2], says: [["Nine notebooks about the", "lock. It leaks in all nine."]] },
    { at: [2, 2], says: [["“Water, and Where It Goes.”", "Down, mostly."]] },
    {
      at: [6, 5],
      says: [["“Gone to look at the lock.", "Kettle’s on. Mind the cat.”"], ["There’s no cat."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["A drawing of the lock. Every", "splash has a number."]],
      },
    },
    {
      at: [6, 6],
      says: [["“Gone to look at the lock.", "Kettle’s on. Mind the cat.”"], ["There’s no cat."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["A drawing of the lock. Every", "splash has a number."]],
      },
    },
    {
      at: [7, 5],
      says: [["“Gone to look at the lock.", "Kettle’s on. Mind the cat.”"], ["There’s no cat."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["A drawing of the lock. Every", "splash has a number."]],
      },
    },
    {
      at: [7, 6],
      says: [["“Gone to look at the lock.", "Kettle’s on. Mind the cat.”"], ["There’s no cat."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["A drawing of the lock. Every", "splash has a number."]],
      },
    },
  ],
} satisfies ZoneFile;
