import type { ZoneFile } from "../zones";

/**
 * A side cave with no holes in its roof, which nobody has to enter. The first use for Light.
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
  items: {
    "pinholedark-west": [4, 8, "geode-gleam-disc"],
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
      { who: "cobblet", levels: [9, 12], chance: 100, when: ["morning", "day"] },
      { who: "cobblet", levels: [9, 12], chance: 50, when: ["night"] },
      { who: "gloambat", levels: [9, 12], chance: 50, when: ["night"] },
    ],
  },
} satisfies ZoneFile;
