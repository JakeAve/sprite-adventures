import { ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

export default {
  name: "Angler’s hut",
  kind: "inside",
  room: "house",
  grid: ROOMS.house.join("\n"),
  ways: {
    out: { at: [4, 8], to: "jotterby/angler" },
    out2: { at: [5, 8], to: "jotterby/angler" },
  },
  people: {
    angler: {
      at: [5, 4],
      who: "angler",
      dir: "down",
      says: [
        ["Any bites? Don’t tell me.", "I’m resting my nerves."],
        ["The far end of the jetty is", "good. I stay well away."],
      ],
      talks: [
        {
          if: { not: ["rod"] },
          do: [
            {
              do: "say",
              says: [
                ["I’ve caught nothing for nine", "years. It’s very peaceful."],
                ["Then one bit. Awful. Take my", "spare rod before it’s two."],
              ],
            },
            { do: "give", item: "fishing-rod", flag: "rod" },
            { do: "say", says: [["Face the water and press A.", "Then act surprised."]] },
          ],
        },
      ],
    },
  },
  signs: [
    { at: [2, 2], says: [["Nine years of fishing", "diaries. Every page is blank."]] },
    { at: [3, 2], says: [["“How to Catch a Fish”. The", "bookmark is on page one."]] },
    { at: [4, 2], says: [["The screen shows the sea.", "So does the window."]] },
  ],
} satisfies ZoneFile;
