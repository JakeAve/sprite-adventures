import { ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Inventor’s house",
  kind: "inside",
  room: "house",
  grid: ROOMS.house.join("\n"),
  ways: {
    out: { at: [4, 8], to: "waxham/inventor" },
    out2: { at: [5, 8], to: "waxham/inventor" },
  },
  people: {
    inventor: {
      at: [5, 3],
      who: "box-inventor",
      dir: "down",
      says: [
        ["I invented the boxes that", "look after creatures."],
        ["Before that, I kept them all", "in my bath."],
        ["Use my computer, if you like.", "It’s the first one. It hums."],
      ],
    },
  },
  signs: [
    { at: [2, 2], says: [["“Boxes, and What to Put in", "Them.” Volume one of nine."]] },
    { at: [3, 2], says: [["Plans for a box that opens", "other boxes."]] },
    {
      at: [4, 2],
      says: [["A computer. It looks after", "creatures you leave here."]],
      opens: "boxes",
    },
  ],
} satisfies ZoneFile;
