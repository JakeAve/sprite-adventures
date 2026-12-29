import type { Flag, Step, Talk } from "../story";
import type { ZoneFile } from "../zones";
import town from "./cardstoke";

/** One for each guard up here, set once they have their buns. */
export const BUNS = [
  "buns-north-west",
  "buns-north-east",
  "buns-south-west",
  "buns-south-east",
] as const satisfies Flag[];

/** A guard takes the baker's buns once. Conditions can't count, so the last of the four has a talk of its own. */
function takes(own: (typeof BUNS)[number]): Talk[] {
  const thanks: Step = { do: "say", says: [["Buns! Still warm.", "Tell the baker thanks."]] };
  const others = BUNS.filter((flag) => flag !== own);
  const not: Flag[] = ["buns-given", own];
  return [
    {
      if: { has: ["bike-lent", ...others], not },
      sets: own,
      do: [{ do: "set", flag: "buns-given" }, thanks],
    },
    { if: { has: ["bike-lent"], not }, sets: own, do: [thanks] },
  ];
}

/**
 * The top of Cardstoke's wall, a walk all the way round the city. Two flights of steps lead down into it.
 *
 * Drawn from a picture, `sprites/tiles/cardstoke.ts`, with the city below in the middle. Nothing is joined to
 * it, and on the in-game map it is in Cardstoke.
 *
 * A guard stands in the doorway of each corner tower, a bike parked beside it. The walk goes past them, one
 * wide there and two wide along the sides, so nobody is ever in the way.
 */
export default {
  name: "City wall",
  kind: "outside",
  picture: "cardstoke-wall",
  // The town below changes as it does down there. All of it is solid from up here.
  later: town.later.map(({ after, areas }) => ({ after, areas })),
  grid: `
################################################
#H............................................H#
#..................dd..........................#
#H.HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH.H#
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
#H.HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH.H#
#H.HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH.H#
#H.........................dd.................H#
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
      at: [1, 2],
      who: "gate-guard",
      dir: "right",
      talks: takes("buns-north-west"),
      says: [["Nobody has ever attacked us.", "We’re very proud."]],
    },
    "guard-north-east": {
      at: [46, 2],
      who: "gate-guard",
      dir: "left",
      talks: [
        ...takes("buns-north-east"),
        {
          if: { has: ["lock-fixed"] },
          says: [["I saw you fix the lock from", "up here. Nice turning."]],
        },
      ],
      says: [["You can see the lock from", "here. It doesn’t help."]],
    },
    "guard-south-west": {
      at: [1, 46],
      who: "gate-guard",
      dir: "right",
      talks: takes("buns-south-west"),
      says: [["No running on the wall. Oh,", "go on. A little."]],
    },
    "guard-south-east": {
      at: [46, 46],
      who: "gate-guard",
      dir: "left",
      talks: [
        ...takes("buns-south-east"),
        {
          if: { any: ["buns-south-east", "buns-given"] },
          says: [["Buns at noon again. You’ve", "made a guard very happy."]],
        },
      ],
      says: [["Buns used to come up at", "noon. I still look."]],
    },
  },
} satisfies ZoneFile;
