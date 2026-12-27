import { KEEPER, ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Healing house",
  kind: "inside",
  room: "healing",
  grid: ROOMS.healing.join("\n"),
  ways: {
    out: { at: [4, 9], to: "waxham/healing" },
    out2: { at: [5, 9], to: "waxham/healing" },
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
                ["Welcome to Waxham’s", "healing house."],
                ["Mind the candles. I’ll see", "to your team."],
              ],
            },
            // In front of the counter.
            { do: "heal", at: [8, 5] },
            { do: "say", says: [["All better, and only a", "little sticky."]] },
          ],
        },
      ],
    },
  },
  signs: [
    // The healer stands in front of this one.
    { at: [8, 2], says: [["Bandages, sealed with wax."]] },
    { at: [9, 2], says: [["Honey, for sore throats.", "It’s mostly spoons now."]] },
    {
      at: [10, 2],
      says: [["A computer. It looks after", "creatures you leave here."]],
      opens: "boxes",
    },
  ],
} satisfies ZoneFile;
