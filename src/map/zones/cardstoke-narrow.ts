import type { ZoneFile } from "../zones";

export default {
  name: "Narrow house",
  kind: "inside",
  room: "house",
  grid: `
##oP##
######
#zb.e#
#...e#
#....#
#.t..#
#....#
#....#
##mm##`,
  ways: {
    out: { at: [2, 8], to: "cardstoke/narrow" },
    out2: { at: [3, 8], to: "cardstoke/narrow" },
  },
  people: {
    owner: {
      at: [3, 4],
      who: "schoolgirl",
      dir: "down",
      says: [["You fit! Most visitors have", "to come in sideways."]],
    },
  },
  signs: [
    { at: [2, 2], says: [["“Thinking Thin.” It’s a very", "slim book."]] },
    { at: [2, 5], says: [["Lunch for one. There’s only", "room for one."]] },
  ],
} satisfies ZoneFile;
