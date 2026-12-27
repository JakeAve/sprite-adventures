import type { ZoneFile } from "../zones";

/** On every floor. */
export const wild: ZoneFile["wild"] = {
  cave: [
    { who: "nibbin", levels: [5, 7], chance: 100, when: ["morning", "day"] },
    { who: "nibbin", levels: [5, 7], chance: 40, when: ["night"] },
    { who: "flitmouse", levels: [5, 7], chance: 40, when: ["night"] },
    { who: "webwick", levels: [5, 7], chance: 20, when: ["night"] },
  ],
};

/**
 * Kitestring Tower, which nobody has to climb. Each floor has a short way that a trainer watches and
 * a longer one that nobody does. Here the short way is on the right.
 */
export default {
  name: "Kitestring Tower 1",
  kind: "inside",
  room: "house",
  grid: `
##o##P##o###
############
#bbl.u....b#
#..........#
#.########.#
#.########.#
#...lbbl...#
#..........#
#.tt....tt.#
#..........#
#####mm#####`,
  ways: {
    out: { at: [5, 10], to: "gusset/tower" },
    out2: { at: [6, 10], to: "gusset/tower" },
    up: { at: [5, 2], to: "kitestring2/down", front: [5, 3] },
  },
  people: {
    hal: {
      at: [7, 3],
      who: "sailor",
      dir: "right",
      says: [["Now I feel seasick. I never", "get seasick at sea."]],
      trainer: {
        id: "tower-hal",
        name: "Hal",
        skill: "new",
        says: [["This tower rolls like a", "ship! All hands on deck!"]],
        team: [{ who: "nibbin", level: 6 }],
      },
    },
  },
  signs: [
    { at: [5, 6], says: [["Stairs: go left for quiet,", "or right for Hal."]] },
    { at: [6, 6], says: [["If the tower sways, sway", "too. It’s only polite."]] },
    { at: [1, 2], says: [["String, sorted by length.", "The long one is missing."]] },
    { at: [2, 2], says: [["A jar of knots, for anyone", "who has run out."]] },
    { at: [10, 2], says: [["A ball of string. The label", "says “Do not pull”."]] },
  ],
  wild,
} satisfies ZoneFile;
