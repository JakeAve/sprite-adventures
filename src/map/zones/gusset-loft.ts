import type { Spot, ZoneFile } from "../zones";
import type { Step } from "../story";

/** The only tile Twill sees, and the only one to talk from. */
const FRONT: Spot = [7, 3];

const BADGE: Step[] = [
  {
    do: "say",
    says: [
      ["Down we come. That was a", "lovely bit of wind, {name}."],
      ["Take the Kitetail Badge. It", "lights a sky lantern for you."],
    ],
  },
  { do: "badge", flag: "badge-1" },
];
const DISC: Step[] = [
  { do: "say", says: [["And a Rolling Pin Disc. It", "has nothing to do with kites."]] },
  { do: "give", item: "rolling-pin-disc", flag: "gym-1-disc" },
];
const REST: Step = { do: "heal", at: FRONT };

/**
 * The kite loft, floor 2. The second stair comes up to Twill, at the top, and the others to three
 * closed rooms below, with only the way back down.
 *
 * Keep the tiles beside Twill, and the one below the tile in front, solid: a leader sees four tiles
 * ahead.
 */
export default {
  name: "Kite loft",
  kind: "inside",
  room: "house",
  grid: `
##P##oo##oo##P##
################
#y.l.yb.by.l..y#
#..............#
#...xxtttxx....#
#...xx...xx....#
#.d............#
################
################
#tt..#t...#.bb.#
#....#....#....#
#.d..#..d.#..d.#
################`,
  ways: {
    stairs1: { at: [2, 11], to: "gusset-gym/stairs1", front: [2, 10] },
    stairs2: { at: [2, 6], to: "gusset-gym/stairs2", front: [3, 6] },
    stairs3: { at: [8, 11], to: "gusset-gym/stairs3", front: [8, 10] },
    stairs4: { at: [13, 11], to: "gusset-gym/stairs4", front: [13, 10] },
  },
  people: {
    twill: {
      at: [7, 2],
      who: "kite-maker",
      dir: "down",
      // Only for someone with nobody who can battle.
      says: [["Your team can’t battle now.", "Rest first, then come back."]],
      talks: [
        // An odd save can have beaten Twill and still lack either.
        { if: { not: ["badge-1", "gym-1-disc"] }, do: [...BADGE, ...DISC, REST] },
        { if: { not: ["badge-1"] }, do: [...BADGE, REST] },
        { if: { not: ["gym-1-disc"] }, do: [...DISC, REST] },
        { says: [["North is Fold 3. Show the", "guard your badge. He’ll cry."]] },
      ],
      trainer: {
        id: "gusset-twill",
        name: "Twill",
        skill: "able",
        says: [
          ["You found the right stairs!", "Most people find the laundry."],
          ["I’m Twill. I make kites, and", "they make trouble. Hold on!"],
        ],
        team: [
          { who: "puffseed", level: 4 },
          { who: "pomlet", level: 7 },
        ],
        wins: [...BADGE, ...DISC, REST],
      },
    },
  },
  signs: [
    { at: [6, 2], says: [["Books about wind. The pages", "keep turning by themselves."]] },
    { at: [8, 2], says: [["“Knots for Beginners.” It’s", "tied shut."]] },
    { at: [6, 4], says: [["A table for mending kites.", "The last one didn’t wait."]] },
    { at: [7, 4], says: [["A table for mending kites.", "The last one didn’t wait."]] },
    { at: [8, 4], says: [["A table for mending kites.", "The last one didn’t wait."]] },
    { at: [1, 9], says: [["The laundry table. The wind", "did the folding, then left."]] },
    { at: [2, 9], says: [["The laundry table. The wind", "did the folding, then left."]] },
    { at: [6, 9], says: [["There’s a lost sock under", "the table. It likes it there."]] },
    { at: [12, 9], says: [["Forty books about ironing.", "They’re all a bit creased."]] },
    { at: [13, 9], says: [["“How to Fold a Sheet Alone.”", "It has a sad ending."]] },
  ],
} satisfies ZoneFile;
