import type { ZoneFile } from "../zones";
import { wild } from "./kitestring";

/**
 * The top. Odd watches the short way in to the keeper, along the bottom. The long one goes round the
 * other three sides. The keeper stands clear of the counters, since people can talk across those.
 */
export default {
  name: "Kitestring Tower 3",
  kind: "inside",
  room: "house",
  grid: `
#oo#PP#oo#
##########
#b.l..l.b#
#........#
#.cccccc.#
#.c....c.#
#.c.xx.c.#
#.c.xx...#
#.ccccc..#
#d.......#
##########`,
  ways: { down: { at: [1, 9], to: "kitestring2/up", front: [1, 8] } },
  people: {
    keeper: {
      at: [4, 6],
      who: "elder",
      dir: "right",
      says: [
        ["Still swaying, is it? Good.", "I worry when it stops."],
        ["I dropped a pea up here", "once. It’s never settled."],
      ],
      talks: [
        {
          if: { not: ["tower-disc"] },
          do: [
            {
              do: "say",
              says: [
                ["You made it! Most people turn", "back at the second sway."],
                ["A hundred kites are tied to", "my roof. I sweep up after."],
                ["Have this. It’s how I get", "them off the stairs."],
              ],
            },
            { do: "give", item: "broom-swat-disc", flag: "tower-disc" },
            { do: "say", says: [["Swat first, sweep later.", "That’s all I know."]] },
          ],
        },
      ],
    },
    odd: {
      at: [8, 9],
      who: "mystic",
      dir: "left",
      says: [["I saw that coming, too. I", "just didn’t like to say."]],
      trainer: {
        id: "tower-odd",
        name: "Odd",
        skill: "new",
        says: [["I foresaw you! I foresaw", "lunch, too, but it’s late."]],
        team: [{ who: "flitmouse", level: 7 }],
      },
    },
  },
  signs: [
    { at: [1, 2], says: [["“How to Stand Still”. The", "pages turn by themselves."]] },
    { at: [8, 2], says: [["A tool for finding what’s", "level. It has given up."]] },
  ],
  wild,
} satisfies ZoneFile;
