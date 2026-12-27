import type { ZoneFile } from "../zones";

export default {
  name: "Staging cave",
  kind: "cave",
  standIn: true,
  grid: `
################
#u..#______#..0#
#...#______#...#
#....___r__....#
#...#r____r#...#
#q..#r____r#.%.#
################
#q.....#...#..0#
#......O...#...#
#...#..##g##...#
#...#..#...R...#
#...#..#...#...#
###m############`,
  ways: {
    stairs: { at: [1, 1], to: "room/stairs", front: [1, 2] },
    mouth: { at: [3, 12], to: "valley/cave" },
    top: { at: [1, 5], to: "cave/bottom", front: [2, 5] },
    bottom: { at: [1, 7], to: "cave/top", front: [2, 7] },
    hole: { at: [13, 5], to: "cave/fall", front: [13, 4] },
    fall: { at: [13, 8], front: [13, 8] },
    warp1: { at: [14, 1], to: "cave/warp2" },
    warp2: { at: [14, 7], to: "cave/warp1" },
  },
  items: { "cave-behind-hole": [9, 11] },
  dark: [[0, 7, 7, 6]],
  wild: {
    cave: [
      { who: "cobblet", levels: [2, 3], chance: 100, when: ["morning", "day"] },
      { who: "cobblet", levels: [2, 3], chance: 40, when: ["night"] },
      { who: "flitmouse", levels: [2, 4], chance: 60, when: ["night"] },
    ],
  },
} satisfies ZoneFile;
