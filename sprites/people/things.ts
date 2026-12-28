import { flip, fromRows, sheet, type Sprite } from "../lib.ts";

/* What is on the map but is nobody. Most lie there until taken, and look the same from every side. */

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
    ".....www....",
    "....wwwwe...",
    "...wwwwwwe..",
    "...wwwwwwe..",
    "..wwwwwwwee.",
    "..bbbbbbbBB.",
    "..bwbwbwbBB.",
    "..bbbbbbbBB.",
    "D.wwwwwwwee.",
    "dD.wwwwwee.D",
    "PdDDwwweeDDd",
    "dPPdDDDDDdPd",
    "DdPPPddPPPdD",
    ".DddPPPPddD.",
    "..DDDDDDDD..",
  ],
  {
    w: "#f4f0fa",
    e: "#c0b8d8",
    b: "#8488b0",
    B: "#646890",
    P: "#d4c4d8",
    d: "#a08cac",
    D: "#806c90",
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

/** A golden Minnarch at the surface, facing left: its back and long fins, and foam where they cut the water. */
const minnarch = fromRows(
  [
    blank,
    blank,
    blank,
    blank,
    "...ooooo....",
    "....oOoOo...",
    "....ooOoo.oo",
    "..ggGGgg.oOo",
    ".gGGGwwGgOo.",
    "gGeGGGwGGoo.",
    "gGGGgGGGgOo.",
    ".pGGggGg.oOo",
    "..ppppp...oo",
    "ff.fff.fff..",
    ".fff.fff.ff.",
    blank,
    blank,
  ],
  {
    o: "#f0a030",
    O: "#c86c28",
    g: "#c88c28",
    G: "#ffdc60",
    w: "#fffaf0",
    p: "#fff0c0",
    e: "#22304c",
    f: "#c8e8ff",
  },
);

export const SHEETS = {
  minnarch: () =>
    sheet(
      "people",
      [minnarch, flip(minnarch), minnarch, flip(minnarch)].map((side) => [side, side, side]),
    ),
  nest: () => still(nest),
  "egg-carrier": () => still(carrier),
};
