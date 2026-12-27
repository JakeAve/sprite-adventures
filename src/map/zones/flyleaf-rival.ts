import type { ZoneFile } from "../zones";

export default {
  name: "Rival’s house",
  kind: "inside",
  standIn: true,
  grid: `
########
#tt..bb#
#......#
#..tt..#
#..tt..#
#......#
##m#####`,
  ways: { out: { at: [2, 6], to: "flyleaf/rival" } },
  signs: [
    { at: [5, 1], says: [["Adventure stories, with", "the best pages marked."]] },
    { at: [6, 1], says: [["A book about winning.", "It looks new."]] },
  ],
} satisfies ZoneFile;
