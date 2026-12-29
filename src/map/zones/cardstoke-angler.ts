import type { ZoneFile } from "../zones";

export default {
  name: "Canal angler’s house",
  kind: "inside",
  room: "house",
  grid: `
##o##P##o#
##########
#be..z.bl#
#.e......#
#........#
#.xx..tt.#
#.xx..tt.#
#........#
####mm####`,
  ways: {
    out: { at: [4, 8], to: "cardstoke/angler" },
    out2: { at: [5, 8], to: "cardstoke/angler" },
  },
  people: {
    angler: {
      at: [5, 4],
      who: "angler",
      dir: "down",
      says: [
        ["It bit, so I came home.", "Those are the rules."],
        ["There’s a Minnarch in the", "canal. We don’t speak."],
      ],
    },
  },
  signs: [
    { at: [1, 2], says: [["“Fish of the Canal.” It’s", "Minnet, for ninety pages."]] },
    { at: [7, 2], says: [["Floats, hooks, and one very", "calm worm."]] },
    { at: [6, 5], says: [["A fish on a plate. No, it’s", "a drawing of one."]] },
    { at: [6, 6], says: [["A fish on a plate. No, it’s", "a drawing of one."]] },
    { at: [7, 5], says: [["A fish on a plate. No, it’s", "a drawing of one."]] },
    { at: [7, 6], says: [["A fish on a plate. No, it’s", "a drawing of one."]] },
  ],
} satisfies ZoneFile;
