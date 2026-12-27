/*
 * The game's lettering, drawn by hand for this project.
 * Each character is the row it starts on, then its rows from the top.
 * Capitals and digits are 7 high (rows 0 to 6), small letters 5 (rows 2 to 6), tails reach row 8.
 * Letters are at most 5 wide. Digits are all 4, so numbers line up.
 */
const GLYPHS: Record<string, string> = {
  A: "0 .###. #...# #...# ##### #...# #...# #...#",
  B: "0 ####. #...# #...# ####. #...# #...# ####.",
  C: "0 .###. #...# #.... #.... #.... #...# .###.",
  D: "0 ####. #...# #...# #...# #...# #...# ####.",
  E: "0 #### #... #... ###. #... #... ####",
  F: "0 #### #... #... ###. #... #... #...",
  G: "0 .###. #...# #.... #.### #...# #...# .###.",
  H: "0 #...# #...# #...# ##### #...# #...# #...#",
  I: "0 ### .#. .#. .#. .#. .#. ###",
  J: "0 ...# ...# ...# ...# ...# #..# .##.",
  K: "0 #...# #..#. #.#.. ##... #.#.. #..#. #...#",
  L: "0 #... #... #... #... #... #... ####",
  M: "0 #...# ##.## #.#.# #.#.# #...# #...# #...#",
  N: "0 #...# ##..# ##..# #.#.# #..## #..## #...#",
  O: "0 .###. #...# #...# #...# #...# #...# .###.",
  P: "0 ####. #...# #...# ####. #.... #.... #....",
  Q: "0 .###. #...# #...# #...# #.#.# #..#. .##.#",
  R: "0 ####. #...# #...# ####. #.#.. #..#. #...#",
  S: "0 .#### #.... #.... .###. ....# ....# ####.",
  T: "0 ##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..",
  U: "0 #...# #...# #...# #...# #...# #...# .###.",
  V: "0 #...# #...# #...# #...# .#.#. .#.#. ..#..",
  W: "0 #...# #...# #...# #.#.# #.#.# #.#.# .#.#.",
  X: "0 #...# .#.#. .#.#. ..#.. .#.#. .#.#. #...#",
  Y: "0 #...# #...# .#.#. .#.#. ..#.. ..#.. ..#..",
  Z: "0 ##### ....# ...#. ..#.. .#... #.... #####",
  a: "2 .##. ...# .### #..# .###",
  b: "0 #... #... ###. #..# #..# #..# ###.",
  c: "2 .### #... #... #... .###",
  d: "0 ...# ...# .### #..# #..# #..# .###",
  e: "2 .##. #..# #### #... .###",
  f: "0 .## .#. ### .#. .#. .#. .#.",
  g: "2 .### #..# #..# #..# .### ...# .##.",
  h: "0 #... #... ###. #..# #..# #..# #..#",
  i: "0 # . # # # # #",
  j: "0 .# .. .# .# .# .# .# .# #.",
  k: "0 #... #... #..# #.#. ##.. #.#. #..#",
  l: "0 #. #. #. #. #. #. .#",
  m: "2 ####. #.#.# #.#.# #.#.# #.#.#",
  n: "2 ###. #..# #..# #..# #..#",
  o: "2 .##. #..# #..# #..# .##.",
  p: "2 ###. #..# #..# #..# ###. #... #...",
  q: "2 .### #..# #..# #..# .### ...# ...#",
  r: "2 #.# ##. #.. #.. #..",
  s: "2 .### #... .##. ...# ###.",
  t: "1 .#. ### .#. .#. .#. .##",
  u: "2 #..# #..# #..# #..# .###",
  v: "2 #...# #...# .#.#. .#.#. ..#..",
  w: "2 #...# #.#.# #.#.# #.#.# .#.#.",
  x: "2 #...# .#.#. ..#.. .#.#. #...#",
  y: "2 #..# #..# #..# #..# .### ...# .##.",
  z: "2 #### ..#. .#.. #... ####",
  "0": "0 .#.. #.#. #.#. #.#. #.#. #.#. .#..",
  "1": "0 .#.. ##.. .#.. .#.. .#.. .#.. .#..",
  "2": "0 .##. #..# ...# ..#. .#.. #... ####",
  "3": "0 ###. ...# ...# .##. ...# ...# ###.",
  "4": "0 #..# #..# #..# #### ...# ...# ...#",
  "5": "0 #### #... ###. ...# ...# #..# .##.",
  "6": "0 .##. #... #... ###. #..# #..# .##.",
  "7": "0 #### ...# ...# ..#. ..#. .#.. .#..",
  "8": "0 .##. #..# #..# .##. #..# #..# .##.",
  "9": "0 .##. #..# #..# .### ...# ...# .##.",
  ".": "6 #",
  ",": "6 .# #.",
  ":": "3 # . . #",
  ";": "3 .# .. .. .# #.",
  "!": "0 # # # # # . #",
  "?": "0 .##. #..# ...# ..#. .#.. .... .#..",
  "’": "0 .# .# #.",
  "‘": "0 #. #. .#",
  "“": "0 #..#. #..#. .#..#",
  "”": "0 .#..# .#..# #..#.",
  "-": "4 ###",
  "–": "4 #####",
  "…": "6 #.#.#",
  "(": "0 ..# .#. #.. #.. #.. .#. ..#",
  ")": "0 #.. .#. ..# ..# ..# .#. #..",
  "/": "0 ..# ..# .#. .#. .#. #.. #..",
  "%": "0 ##..# ##..# ...#. ..#.. .#... #..## #..##",
  "&": "0 .##.. #..#. #.#.. .#... #.#.# #..#. .##.#",
  "+": "2 ..#.. ..#.. ##### ..#.. ..#..",
  "×": "3 #.# .#. #.#",
  "#": "0 .#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.",
  "¤": "1 .###. ##.## #...# ##.## .###.",
  "♀": "0 .###. #...# #...# .###. ..#.. .###. ..#..",
  "♂": "0 ..### ...## .##.# #..#. #..#. #..#. .##..",
};

const SPACE = 3;
export const LINE_HEIGHT = 9;

const parsed = new Map(
  Object.entries(GLYPHS).map(([char, glyph]) => {
    const [top, ...rows] = glyph.split(" ");
    return [char, { top: Number(top), rows, width: rows[0].length }];
  }),
);

export const canWrite = (text: string) =>
  text.split("").every((char) => char === " " || parsed.has(char));

/** Width in game pixels, without the gap after the last letter. */
export const measure = (text: string) =>
  Math.max(
    0,
    text.split("").reduce((w, char) => w + (parsed.get(char)?.width ?? SPACE) + 1, 0) - 1,
  );

/** Something a creature can be called. The widest species name is 52, so it fits wherever they do. */
export const isName = (text: unknown): text is string =>
  typeof text === "string" &&
  text !== "" &&
  text.length <= 10 &&
  text.trim() === text &&
  canWrite(text) &&
  measure(text) <= 52;

/** Break at spaces to fit a width, and inside a word only if it is too wide by itself. */
export function wrap(text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const longer = line ? `${line} ${word}` : word;
    if (measure(longer) <= width) {
      line = longer;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const char of word.split("")) {
      if (line && measure(line + char) > width) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  return [...lines, line];
}

/** All that flat drawing needs, so it can also paint outside a browser. */
export type Pen = Pick<CanvasRenderingContext2D, "fillStyle" | "fillRect">;

export function write(ctx: Pen, text: string, x: number, y: number, colour: string) {
  ctx.fillStyle = colour;
  for (const char of text.split("")) {
    const glyph = parsed.get(char);
    glyph?.rows.forEach((row, j) =>
      row.split("").forEach((dot, i) => {
        if (dot === "#") ctx.fillRect(x + i, y + glyph.top + j, 1, 1);
      }),
    );
    x += (glyph?.width ?? SPACE) + 1;
  }
}
