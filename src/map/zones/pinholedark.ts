import type { ZoneFile } from "../zones";

/**
 * A side cave with no holes in its roof, which nobody has to enter. Light opens it.
 *
 * The mat and the tile above it are lit, so you can get in without Light, and then only back out.
 *
 * The boulder hides nothing yet but a shape in the rock. The wall behind keeps anyone with Push from
 * moving it.
 */
export default {
  name: "Pinhole Cave, dark",
  kind: "cave",
  grid: `
############################
############################
############################
############################
###############O############
############....S###########
###########r......##########
####...###.........#########
###.....###.......###...####
###.....####.....###.....###
##.......###...#####.....###
##.......###...####.......##
##.......##.....###.......##
###..............r#.......##
###r.....................###
####....................r###
########................####
#########.........##########
###########.....############
############...#############
############...#############
############...#############
############...#############
#############m##############`,
  ways: { out: { at: [13, 23], to: "pinhole/dark" } },
  dark: [[0, 0, 28, 22]],
  // The rock either side of the way in, so only the way in is lit.
  gloom: [
    [0, 22, 12, 2],
    [15, 22, 13, 2],
  ],
  items: {
    "pinholedark-whetstone": [4, 8, "whetstone"],
    "pinholedark-east": [23, 9, "big-bandage"],
  },
  signs: [
    {
      at: [16, 5],
      says: [
        ["There’s the shape of a leaf", "in the rock behind this."],
        ["The boulder won’t budge yet."],
      ],
    },
  ],
  wild: {
    cave: [
      { who: "cobblet", levels: [9, 12], chance: 30 },
      { who: "flitmouse", levels: [9, 12], chance: 30 },
      { who: "gloambat", levels: [9, 12], chance: 25 },
      { who: "webwick", levels: [9, 12], chance: 15 },
    ],
  },
} satisfies ZoneFile;
