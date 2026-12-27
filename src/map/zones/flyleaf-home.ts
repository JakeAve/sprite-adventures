import { ROOMS } from "../room-plans";
import { WAITING } from "../story";
import type { ZoneFile } from "../zones";

export default {
  name: "Your house",
  kind: "inside",
  room: "house",
  grid: ROOMS.house.join("\n"),
  ways: {
    out: { at: [4, 8], to: "flyleaf/home" },
    out2: { at: [5, 8], to: "flyleaf/home" },
  },
  people: {
    mom: {
      at: [3, 6],
      who: "mom",
      dir: "right",
      says: [["Take care, {name}."]],
      talks: [
        {
          if: WAITING,
          says: [
            ["There you are, {name}!"],
            ["The professor is asking for", "you. It’s about a creature."],
            ["Look for the blue roof, east", "of here."],
          ],
        },
      ],
    },
  },
  signs: [
    { at: [2, 2], says: [["Picture books, read many", "times."]] },
    { at: [3, 2], says: [["Cookbooks, with a few", "sticky pages."]] },
    { at: [4, 2], says: [["The screen is off."]] },
  ],
} satisfies ZoneFile;
