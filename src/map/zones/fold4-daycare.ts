import { ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Day care",
  kind: "inside",
  room: "house",
  grid: ROOMS.house.join("\n"),
  ways: {
    out: { at: [4, 8], to: "fold4/daycare" },
    out2: { at: [5, 8], to: "fold4/daycare" },
  },
  people: {
    keeper: {
      at: [6, 3],
      who: "elder",
      dir: "down",
      says: [],
      talks: [
        {
          do: [
            {
              do: "say",
              says: [
                ["Welcome to the day care!", "Leave one or two with us."],
                ["They grow with every step", "you take. We grow tired."],
              ],
            },
            { do: "dayCare" },
          ],
        },
      ],
    },
    cook: {
      at: [3, 6],
      who: "grown-up",
      dir: "down",
      says: [],
      talks: [
        {
          do: [
            {
              do: "say",
              says: [["You’ve come through all that", "forest? Sit. Soup. Now."]],
            },
            { do: "heal", at: [3, 7] },
          ],
        },
      ],
    },
  },
  signs: [
    { at: [2, 2], says: [["“How to Raise Anything.”", "Someone has chewed it."]] },
    { at: [3, 2], says: [["“Eggs, and How Not to Sit", "on Them.”"]] },
    {
      at: [4, 2],
      says: [["A computer. It looks after", "creatures you leave here."]],
      opens: "boxes",
    },
  ],
} satisfies ZoneFile;
