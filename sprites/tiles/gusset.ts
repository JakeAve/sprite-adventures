/*
 * What lights Gusset's streets. Columns by rows.
 *
 * lantern 2x2  a paper lantern on an iron post, two tiles tall: unlit, lit
 * bug-jar 4x2  a great jar of lightning bugs, two tiles each way: unlit, lit
 */
import { buf, fromRows, rect, sheet } from "../lib.ts";

const COLOURS: Record<string, string> = {
  I: "#22304c",
  i: "#4c5c80",
  W: "#5c3c3c",
  w: "#a87050",
  R: "#cc4030",
  r: "#ee6444",
  Y: "#f0b430",
  G: "#a8d4f4",
  g: "#dceefc",
  C: "#d07840",
  c: "#f0a060",
  S: "#9098a8",
};
/** Lamplight keeps bright at night. */
const LIT: Record<string, string> = {
  ...COLOURS,
  R: "#ffdc78",
  r: "#fff0b0",
  G: "#ffdc78",
  g: "#fff0b0",
};

/** A paper lantern hung from a curled iron post. 16 by 32. */
const LANTERN = [
  "................",
  "................",
  "................",
  "................",
  "......IIIIII....",
  ".....Ii....iI...",
  "....II......I...",
  "....II......I...",
  "....II....WWWWW.",
  "....II.....YYY..",
  "....II...RRrrRR.",
  "....II..RRrrrrRR",
  "....II..RRrrrrRR",
  "....II..YYYYYYYY",
  "....II..RRrrrrRR",
  "....II..RRrrrrRR",
  "....II...RRrrRR.",
  "....II.....YYY..",
  "....II....WWWWW.",
  "....II......Y...",
  "....II......Y...",
  "....II..........",
  "....II..........",
  "....II..........",
  "....II..........",
  "....II..........",
  "....II..........",
  "....II..........",
  "....II..........",
  "...IiiI.........",
  "..IIIIII........",
  "................",
];

/** A great jar of bugs on a copper coil, with a bolt on its front. 32 by 32. */
function bugJar() {
  const b = buf(64, 32);
  // Unlit on the left, lit on the right.
  const box = (x: number, y: number, w: number, h: number, c: string) => {
    rect(b, x, y, w, h, COLOURS[c]);
    rect(b, x + 32, y, w, h, LIT[c]);
  };
  box(14, 0, 4, 3, "Y");
  box(9, 3, 14, 3, "i");
  box(9, 3, 14, 1, "S");
  box(8, 6, 16, 1, "I");
  box(7, 7, 18, 14, "G");
  box(6, 9, 1, 10, "G");
  box(25, 9, 1, 10, "G");
  box(9, 9, 2, 9, "g");
  box(13, 8, 3, 2, "g");
  for (let y = 21; y < 27; y += 2) {
    box(5, y, 22, 1, "c");
    box(5, y + 1, 22, 1, "C");
  }
  box(3, 27, 26, 4, "i");
  box(3, 27, 26, 1, "S");
  box(3, 30, 26, 1, "I");
  for (const [x, y, w] of [
    [17, 10, 3],
    [16, 11, 3],
    [15, 12, 3],
    [14, 13, 6],
    [16, 14, 3],
    [15, 15, 3],
    [14, 16, 2],
    [13, 17, 2],
  ])
    box(x, y, w, 1, "Y");
  return b;
}

export const SHEETS = {
  lantern: () =>
    sheet(
      "tiles",
      [0, 16].map((y) =>
        [COLOURS, LIT].map((colours) => fromRows(LANTERN.slice(y, y + 16), colours)),
      ),
    ),
  "bug-jar": bugJar,
};
