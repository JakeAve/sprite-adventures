import { ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Jar minder’s house",
  kind: "inside",
  room: "house",
  grid: ROOMS.house.join("\n"),
  ways: {
    out: { at: [4, 8], to: "gusset/minder" },
    out2: { at: [5, 8], to: "gusset/minder" },
  },
  people: {
    minder: {
      at: [5, 4],
      who: "veteran-man",
      dir: "down",
      says: [
        ["I mind the big jar. The lid", "is off. The bugs just stay."],
        ["I told them a joke once. The", "whole street lit up."],
      ],
    },
  },
  signs: [
    { at: [2, 2], says: [["“Know Your Lightning.” Page", "one says “Don’t.”"]] },
    { at: [3, 2], says: [["A spare coil for the big jar.", "It hums if you hum first."]] },
    { at: [4, 2], says: [["The screen is off. The jar", "gets all the power."]] },
  ],
} satisfies ZoneFile;
