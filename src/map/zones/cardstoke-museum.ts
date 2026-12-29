import type { ZoneFile } from "../zones";

/**
 * Cardstoke's museum, ground floor: its history and photos on the back wall, and the way up. The photo of
 * the lock is at [7,1]. The press at [5,4] says nothing until it is gone.
 */
export default {
  name: "The Pressing House",
  kind: "inside",
  room: "lab",
  later: [{ after: "press-gone", areas: [], tiles: [[".", 5, 4, 1, 1]] }],
  grid: `
#+#+#+#F#P#P##o#
################
#.............l#
#.............u#
#....K......Z..#
#..............#
#.ZZ....ZZ.....#
#...........Z..#
#..............#
#..............#
#tt..........tt#
#######mm#######`,
  ways: {
    out: { at: [7, 11], to: "cardstoke/museum" },
    out2: { at: [8, 11], to: "cardstoke/museum" },
    stairs: { at: [14, 3], to: "cardstoke-museum-upstairs/stairs", front: [13, 3] },
  },
  people: {
    june: {
      at: [9, 9],
      who: "scientist",
      dir: "left",
      says: [
        ["Welcome to the", "Pressing House."],
        ["Do read the history, and", "look at the photos."],
        ["They’re on the back wall.", "There’s more upstairs."],
      ],
      talks: [
        {
          if: { has: ["press-gone"] },
          says: [
            ["It’s gone! The press!", "The whole thing!"],
            ["I stepped out for bread,", "came back to bare floor."],
            ["I never heard a sound."],
          ],
        },
        {
          if: { has: ["seen-photo"] },
          says: [
            ["That was opening day.", "Nothing was wasted"],
            ["in Cardstoke back", "then."],
            ["When the lock got new", "wheels, folk found"],
            ["jobs for the old ones.", "Waste good iron? Never!"],
            ["There’s nothing as", "good as iron."],
            ["Do read the history, and", "look at the photos."],
            ["They’re on the back wall.", "There’s more upstairs."],
          ],
        },
      ],
    },
  },
  signs: [
    {
      at: [7, 1],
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
    { at: [1, 1], says: [["“Cardstoke: A Short History.”", "It’s very long."]] },
    { at: [3, 1], says: [["“First came the canal. Then", "the walls, to keep it in.”"]] },
    {
      at: [5, 1],
      says: [
        ["“When the lock got new", "wheels, the city sold the"],
        ["old ones, each to somebody", "different.”"],
        ["“They were put to work, and", "passed down for decades.”"],
        ["“By then the owners had no", "idea what they owned.”"],
      ],
    },
    { at: [9, 1], says: [["The wall, half built. A man", "naps on the finished half."]] },
    { at: [11, 1], says: [["The first market day. One", "stall, and a very long line."]] },
    { at: [2, 6], says: [["The first key to the city.", "Nobody can find the door."]] },
    { at: [3, 6], says: [["A brick from the old wall.", "The new wall visits it."]] },
    { at: [8, 6], says: [["A barge bell. It rang once,", "by accident, and won a medal."]] },
    { at: [9, 6], says: [["The bell’s medal."]] },
    { at: [12, 4], says: [["The oldest bun in Cardstoke.", "The label says “Don’t.”"]] },
    { at: [12, 7], says: [["A guide to local knots. Two", "pages are stuck together."]] },
    { at: [1, 10], says: [["The visitors’ book. Somebody", "drew a barge in it."]] },
    { at: [2, 10], says: [["The visitors’ book. Somebody", "drew a barge in it."]] },
    { at: [13, 10], says: [["A box for coins. It says", "“For the roof, mostly.”"]] },
    { at: [14, 10], says: [["A box for coins. It says", "“For the roof, mostly.”"]] },
    { at: [5, 4], says: [["Four dents in the floor."]] },
  ],
} satisfies ZoneFile;
