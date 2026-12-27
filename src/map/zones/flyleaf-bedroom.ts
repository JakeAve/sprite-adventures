import type { ZoneFile } from "../zones";

export default {
  name: "Your room",
  kind: "inside",
  room: "house",
  grid: `
##P##o##P#
##########
#lbbV...e#
#d......e#
#..xxxx..#
#t.xxxx..#
#......t.#
##########`,
  ways: {
    stairs: { at: [1, 3], to: "flyleaf-home/stairs", front: [2, 3] },
  },
  signs: [
    { at: [2, 2], says: [["A stack of creature cards.", "Your best one is a bit bent."]] },
    { at: [3, 2], says: [["A jar of lucky pebbles and", "one very shiny button."]] },
    {
      at: [4, 2],
      says: [["Your game is paused right", "before the last boss."], ["It has been for a month."]],
    },
    { at: [1, 5], says: [["A model glider. One wing is", "on backwards."]] },
    { at: [7, 6], says: [["A crayon drawing of you and", "a HUGE creature."]] },
  ],
} satisfies ZoneFile;
