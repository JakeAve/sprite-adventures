import { KEEPER, ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Healing house",
  kind: "inside",
  room: "healing",
  grid: ROOMS.healing.join("\n"),
  ways: {
    out: { at: [4, 9], to: "cardstoke/healing" },
    out2: { at: [5, 9], to: "cardstoke/healing" },
  },
  people: {
    healer: {
      at: KEEPER.healing,
      who: "healer",
      dir: "down",
      says: [],
      talks: [
        {
          do: [
            {
              do: "say",
              says: [
                ["Welcome to Cardstoke’s", "healing house."],
                ["Sit down. I’ll see to", "your team."],
              ],
            },
            // In front of the counter.
            { do: "heal", at: [4, 5] },
            { do: "say", says: [["All better. Take the steps", "slowly today."]] },
          ],
        },
      ],
    },
  },
  signs: [
    // The healer stands in front of this one.
    { at: [4, 2], says: [["Bandages, folded into very", "small boats."]] },
    { at: [5, 2], says: [["Tea, for sore feet. You", "drink it."]] },
    {
      at: [2, 4],
      says: [["A computer. It looks after", "creatures you leave here."]],
      opens: "boxes",
    },
  ],
} satisfies ZoneFile;
