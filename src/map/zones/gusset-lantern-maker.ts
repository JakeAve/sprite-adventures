import { ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Lantern maker’s house",
  kind: "inside",
  room: "house",
  grid: ROOMS.house.join("\n"),
  ways: {
    out: { at: [4, 8], to: "gusset/lantern-maker" },
    out2: { at: [5, 8], to: "gusset/lantern-maker" },
  },
  people: {
    maker: {
      at: [5, 4],
      who: "grown-up",
      dir: "down",
      says: [
        ["I fold the paper lanterns.", "The bugs pick their own."],
        ["I drew a face on one. Now", "nobody will sleep in it."],
      ],
    },
  },
  signs: [
    { at: [2, 2], says: [["Red paper, in order of how", "red it is."]] },
    { at: [3, 2], says: [["“Folding for Beginners.” It", "has been folded."]] },
    { at: [4, 2], says: [["The screen shows a candle.", "It’s a very slow film."]] },
  ],
} satisfies ZoneFile;
