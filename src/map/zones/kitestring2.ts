import type { ZoneFile } from "../zones";
import { wild } from "./kitestring";

/** June watches the short way down from the stairs. The long one, on the right, comes out behind her. */
export default {
  name: "Kitestring Tower 2",
  kind: "inside",
  room: "house",
  grid: `
#oP##o##oP#
###########
#.u.#l.d.l#
#...#.....#
#.###.###.#
#.###.###.#
#.#b..#b..#
#.#...#...#
#.......t.#
#.tttt..t.#
#.........#
###########`,
  ways: {
    down: { at: [7, 2], to: "kitestring/up", front: [7, 3] },
    up: { at: [2, 2], to: "kitestring3/down", front: [2, 3] },
  },
  people: {
    june: {
      at: [5, 8],
      who: "cyclist",
      dir: "up",
      says: [["I’ll go down by the stairs.", "One bump at a time."]],
      trainer: {
        id: "tower-june",
        name: "June",
        skill: "new",
        says: [["They said no bikes indoors.", "Nobody said no helmets!"]],
        team: [{ who: "nibbin", level: 7 }],
      },
    },
  },
  signs: [
    { at: [3, 6], says: [["Kite tails, hung up to dry.", "One of them is wagging."]] },
    { at: [7, 6], says: [["House rule: never all lean", "on the same wall."]] },
  ],
  wild,
} satisfies ZoneFile;
