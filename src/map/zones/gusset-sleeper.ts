import { ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Day sleeper’s house",
  kind: "inside",
  room: "house",
  grid: ROOMS.house.join("\n"),
  ways: {
    out: { at: [4, 8], to: "gusset/sleeper" },
    out2: { at: [5, 8], to: "gusset/sleeper" },
  },
  people: {
    sleeper: {
      at: [5, 4],
      who: "gentleman",
      dir: "down",
      says: [
        ["I sleep days. The bugs keep", "me up all night."],
        ["Thick curtains. I’m not even", "sure it’s noon."],
      ],
    },
  },
  signs: [
    { at: [2, 2], says: [["Seven sleep masks, one for", "each day."]] },
    { at: [3, 2], says: [["“Counting Lightning Bugs.”", "The bookmark is at twelve."]] },
    { at: [4, 2], says: [["The screen is unplugged.", "It was too bright."]] },
  ],
} satisfies ZoneFile;
