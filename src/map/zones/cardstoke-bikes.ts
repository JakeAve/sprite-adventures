import { KEEPER, ROOMS } from "../room-plans";
import type { ZoneFile } from "../zones";

/** What Jerry says once the sign's wheel is gone. */
const AFTER = [
  ["My sign? A LOCK wheel?", "Well, I never."],
  ["Take it. Sam needs it", "more than I do."],
];

export default {
  name: "Bike shop",
  kind: "inside",
  room: "shop",
  grid: ROOMS.shop.join("\n"),
  ways: {
    out: { at: [3, 8], to: "cardstoke/bikes" },
    out2: { at: [4, 8], to: "cardstoke/bikes" },
  },
  people: {
    jerry: {
      at: KEEPER.shop,
      who: "smith",
      dir: "down",
      says: [
        ["Still no parts.", "Ask me about wheels,"],
        ["and I’ve only got", "the one on my sign."],
      ],
      talks: [
        {
          if: { has: ["lock-fixed"], not: ["bike"] },
          do: [
            {
              do: "say",
              says: [
                ["The parts are here!", "And this one’s yours."],
                ["No, put that away.", "You fixed the canal."],
              ],
            },
            { do: "set", flag: "bike" },
            {
              do: "say",
              says: [["You got a bike of your own!", "Press Bike outdoors to ride."]],
            },
          ],
        },
        { if: { has: ["bike"] }, says: [["How’s the bike? Mind the", "cobbles. And the canal."]] },
        {
          if: { has: ["wheel-shop"], not: ["wheel-bakery"] },
          says: [...AFTER, ["The photo had two?"]],
        },
        { if: { has: ["wheel-shop"] }, says: AFTER },
        {
          if: { not: ["met-jerry"] },
          sets: "met-jerry",
          says: [
            ["I’d love to sell you", "a bike. I would!"],
            ["But the parts are sat", "on a barge."],
            ["Canal’s backed up.", "Nothing gets unloaded."],
          ],
        },
      ],
    },
  },
  signs: [
    { at: [1, 2], says: [["Bells. Every one has been", "rung at least once."]] },
    { at: [2, 2], says: [["Tins of oil. Jerry’s apron", "had most of it."]] },
    { at: [3, 2], says: [["A box of spokes, sorted by", "squeak."]] },
    {
      at: [7, 2],
      says: [["An empty rack. The label", "says “Bikes go here”."]],
      later: {
        if: { has: ["lock-fixed"] },
        says: [["A bike frame, still in its", "crate. The barges came."]],
      },
    },
    // Jerry stands in front of this one.
    { at: [8, 2], says: [["Saddles, soft to hard. The", "hard ones are cheaper."]] },
  ],
} satisfies ZoneFile;
