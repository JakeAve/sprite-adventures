import type { ZoneFile } from "../zones";

/** Cardstoke's museum. The photo of the lock is the picture at [7,0], read from the table under it. */
export default {
  name: "The Pressing House",
  kind: "inside",
  room: "lab",
  grid: `
##P##o#P##o#
############
#b.b...t..b#
#..........#
#....K.....#
#..........#
#.tt....tt.#
#..........#
#..........#
#####mm#####`,
  ways: {
    out: { at: [5, 9], to: "cardstoke/museum" },
    out2: { at: [6, 9], to: "cardstoke/museum" },
  },
  people: {
    june: {
      at: [9, 4],
      who: "scientist",
      dir: "left",
      says: [
        ["Welcome to the", "Pressing House."],
        ["Our press used to go", "THUMP. All day long."],
        ["Then a screw went", "missing. No thump."],
      ],
      talks: [
        {
          if: { has: ["seen-photo"] },
          says: [
            ["That was opening day.", "Nothing was wasted"],
            ["in Cardstoke back", "then."],
            ["When the lock got new", "wheels, folk found"],
            ["jobs for the old ones.", "Waste good iron? Never!"],
            ["There’s nothing as", "good as iron."],
          ],
        },
      ],
    },
  },
  signs: [
    {
      at: [7, 2],
      says: [],
      talks: [
        {
          if: { has: ["heard-sam"] },
          sets: "seen-photo",
          says: [
            ["Those are the lock’s", "wheels!"],
            ["And one looks just like", "the bike shop’s sign."],
          ],
        },
        {
          sets: "seen-photo",
          says: [
            ["An old photo of the", "canal lock. Two big"],
            ["iron wheels, and a", "crowd looking proud."],
          ],
        },
      ],
    },
    { at: [1, 2], says: [["“Cardstoke: A Short History.”", "It’s very long."]] },
    { at: [3, 2], says: [["The visitors’ book. Somebody", "drew a barge in it."]] },
    { at: [10, 2], says: [["A guide to local knots. Two", "pages are stuck together."]] },
    { at: [5, 4], says: [["The old press. There’s a", "hole where a screw was."]] },
  ],
} satisfies ZoneFile;
