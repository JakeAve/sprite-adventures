import type { ZoneFile } from "../zones";

export default {
  name: "The Pressing House",
  kind: "inside",
  room: "lab",
  grid: `
##P#P##o##P#P#P#
################
#l............l#
#.............d#
#..Z...Z...Z...#
#..............#
#..............#
#..Z...Z...Z...#
#..............#
#..............#
#..............#
################`,
  ways: { stairs: { at: [14, 3], to: "cardstoke-museum/stairs", front: [13, 3] } },
  people: {
    visitor: {
      at: [9, 6],
      who: "creature-fan",
      dir: "up",
      says: [["I’ve read every label twice.", "The third time’s the best."]],
    },
  },
  signs: [
    { at: [2, 1], says: [["A barge full of lemons. The", "dog is steering."]] },
    { at: [4, 1], says: [["The canal, frozen over. A", "baker is skating."]] },
    { at: [10, 1], says: [["The first bike race. Both", "riders came second."]] },
    { at: [12, 1], says: [["The square, long ago. The", "same pigeon is in it."]] },
    { at: [3, 4], says: [["A model barge, made of", "matches. It floated once."]] },
    { at: [7, 4], says: [["The smallest bike bell in", "town. Only dogs hear it."]] },
    { at: [11, 4], says: [["Very old paper from Waxham.", "Still blank. Still proud."]] },
    { at: [3, 7], says: [["A rope with ninety knots. It", "was a quiet winter."]] },
    { at: [7, 7], says: [["A dried flower from every", "street. One street sent moss."]] },
    { at: [11, 7], says: [["A loaf in the shape of the", "lock. Someone had a bite."]] },
  ],
} satisfies ZoneFile;
