import { fromRows, sheet, type Sprite } from "../lib.ts";

/* Things that lie on the map until they are taken. They look the same from every side. */

const still = (picture: Sprite) =>
  sheet(
    "people",
    Array.from({ length: 4 }, () => [picture, picture, picture]),
  );
const blank = "............";

/** An egg in a nest of dust, in the colours of `tiles/egg` and of Dustkit. */
const nest = fromRows(
  [
    blank,
    blank,
    ".....ww.....",
    "....wwwe....",
    "...wwwwwe...",
    "...wwwwwe...",
    "..wwwwwwee..",
    "..bdbbdbbd..",
    "..bbbdbbdB..",
    "..wwwwwwee..",
    ".pwwwwwweep.",
    "ppPwwwweeppp",
    "pPppPppppPpD",
    "dpppppPpppdD",
    "dddpdpppddDD",
    ".DdddddddDD.",
    "..DDDDDDDD..",
  ],
  {
    w: "#f4f0fa",
    e: "#c0b8d8",
    b: "#8488b0",
    d: "#d4c4d8",
    B: "#646890",
    p: "#f8ecf0",
    P: "#d4c4d8",
    D: "#a08cac",
  },
);

/** A padded bag with a handle, and two eggs that look out of it. */
const carrier = fromRows(
  [
    blank,
    blank,
    "....HHHH....",
    "...H....H...",
    "..H......H..",
    "..H.ww...H..",
    "..Hwwwewwe..",
    "..wwwwewwwe.",
    ".llllllllll.",
    ".rRrrRrrRrr.",
    ".rrRrrRrrRr.",
    ".RrrRrrRrrR.",
    ".rRrrRrrRrD.",
    ".rrRrrRrrRD.",
    ".RrrRrrRrrD.",
    ".DDDDDDDDDD.",
    "..DD....DD..",
  ],
  {
    H: "#8c5a34",
    w: "#f4f0fa",
    e: "#c0b8d8",
    l: "#fff6e4",
    r: "#ec6470",
    R: "#f49898",
    D: "#b03448",
  },
);

export const SHEETS = {
  nest: () => still(nest),
  "egg-carrier": () => still(carrier),
};
