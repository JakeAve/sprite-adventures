import type { ZoneFile } from "../zones";

export default {
  name: "Professor’s lab",
  kind: "inside",
  room: "house",
  grid: `
##o##P##o###
############
#bbbbV.bbbb#
#..........#
#.tttt.tt..#
#.tttt.tt..#
#..........#
#..........#
####mm######`,
  ways: {
    out: { at: [4, 8], to: "flyleaf/lab" },
    out2: { at: [5, 8], to: "flyleaf/lab" },
  },
  signs: [
    { at: [1, 2], says: [["Notes on creatures that", "live in tall grass."]] },
    { at: [2, 2], says: [["Notes on creatures that", "live in water."]] },
    { at: [3, 2], says: [["Notes on creatures that", "live in caves."]] },
    { at: [4, 2], says: [["A long list of numbers."]] },
    { at: [5, 2], says: [["A map of Flyleaf. The lab", "has the blue roof."]] },
    { at: [7, 2], says: [["Books about the sea."]] },
    { at: [8, 2], says: [["Books about the weather."]] },
    { at: [9, 2], says: [["Sketches of creatures,", "some half finished."]] },
    { at: [10, 2], says: [["Empty notebooks."]] },
  ],
} satisfies ZoneFile;
