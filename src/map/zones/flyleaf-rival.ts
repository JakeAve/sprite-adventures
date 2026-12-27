import type { ZoneFile } from "../zones";

export default {
  name: "Rival’s house",
  kind: "inside",
  room: "house",
  grid: `
##P##o##P#
##########
#el.bb.Vz#
#e.......#
#.....tt.#
#.xxx.tt.#
#.xxx....#
#........#
###mm#####`,
  ways: {
    out: { at: [3, 8], to: "flyleaf/rival" },
    out2: { at: [4, 8], to: "flyleaf/rival" },
  },
  signs: [
    { at: [4, 2], says: [["Adventure stories, with", "the best pages marked."]] },
    { at: [5, 2], says: [["A book about winning.", "It looks new."]] },
    { at: [7, 2], says: [["A game is paused on the", "screen."]] },
  ],
} satisfies ZoneFile;
