import type { ZoneFile } from "../zones";

/**
 * The top of Cardstoke's wall, a walk all the way round the city. Two flights of steps lead down into it.
 *
 * Drawn from a picture, `sprites/tiles/cardstoke.ts`, with the city below in the middle. Nothing is joined to
 * it, and on the in-game map it is in Cardstoke.
 */
export default {
  name: "City wall",
  kind: "outside",
  picture: "cardstoke-wall",
  grid: `
################################################
#..............................................#
#..................dd..........................#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH..#
#..........................dd..................#
#..............................................#
################################################`,
  ways: {
    north: { at: [19, 2], to: "cardstoke/north-steps", front: [19, 1] },
    north2: { at: [20, 2], to: "cardstoke/north-steps2", front: [20, 1] },
    south: { at: [27, 45], to: "cardstoke/south-steps", front: [27, 46] },
    south2: { at: [28, 45], to: "cardstoke/south-steps2", front: [28, 46] },
  },
  people: {
    "guard-north-west": {
      at: [5, 1],
      who: "gate-guard",
      dir: "right",
      rides: true,
      says: [["Twelve laps today. The view", "hasn’t changed."]],
      moves: { path: [[17, 1]] },
    },
    "guard-north-east": {
      at: [43, 2],
      who: "gate-guard",
      dir: "left",
      rides: true,
      says: [["Keep to one side. We don’t", "have bells."]],
      moves: { path: [[24, 2]] },
    },
    "guard-west": {
      at: [1, 6],
      who: "gate-guard",
      dir: "down",
      rides: true,
      says: [["You can see the lock from", "here. It doesn’t help."]],
      moves: { path: [[1, 40]] },
    },
    "guard-east": {
      at: [46, 40],
      who: "gate-guard",
      dir: "up",
      rides: true,
      says: [["Buns used to come up at", "noon. I still look."]],
      moves: { path: [[46, 6]] },
    },
    "guard-south-west": {
      at: [24, 45],
      who: "gate-guard",
      dir: "left",
      rides: true,
      says: [["No running on the wall. Oh,", "go on. A little."]],
      moves: { path: [[5, 45]] },
    },
    "guard-south-east": {
      at: [31, 46],
      who: "gate-guard",
      dir: "right",
      rides: true,
      says: [["Nobody has ever attacked us.", "We’re very proud."]],
      moves: { path: [[43, 46]] },
    },
  },
} satisfies ZoneFile;
