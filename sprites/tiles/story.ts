/*
 * What chapter 1 adds to the map, and its badges. Columns by rows.
 *
 * kite       4x2  a kite in the air, two frames side by side, each 2x2
 * beehive    1x2  a straw hive on a stand
 * paper-roll 1x2  a mill's roll of paper, on a pallet
 * hushboard  1x2  a stack of thick, soft slabs, tied up
 * lever      2x1  a mill’s big lever: up, pulled
 * badge      2x1  Kitetail, Beeswax: the order of `BADGES` in src/map/story.ts
 */
import { buf, fromRows, INK, path, poly, rect, set, sheet, type Pt, type Sprite } from "../lib.ts";
import { ROOF, WALL, WATER, WOOD } from "./outdoor.ts";

const GOLD = ["#a0683c", "#c88828", "#f0b430"];
const FELT = ["#806c90", "#a890b0", "#ccb8d0", "#e8dce8"];
const PLUM = ["#48204c", "#6c3470"];
const LIME = "#d0ec48";
const IRON = ["#3c4458", "#5c667c", "#8c98ac"];

/** Side by side, all as tall as the first. */
function beside(...parts: Sprite[]): Sprite {
  const out = buf(
    parts.reduce((w, part) => w + part.w, 0),
    parts[0].h,
  );
  let left = 0;
  for (const part of parts) {
    part.p.forEach((c, i) => set(out, left + (i % part.w), Math.floor(i / part.w), c));
    left += part.w;
  }
  return out;
}

/** A bow on the kite's tail, 5 wide. */
function bow(b: Sprite, x: number, y: number, [shade, base]: string[]) {
  rect(b, x - 2, y - 1, 2, 3, base);
  rect(b, x + 1, y - 1, 2, 3, shade);
  set(b, x, y, shade);
}

function kite(frame: number) {
  const b = buf(32, 32);
  const top: Pt = [20, 0];
  const left: Pt = frame ? [8, 6] : [7, 5];
  const right: Pt = frame ? [28, 12] : [29, 11];
  const foot: Pt = frame ? [13, 23] : [12, 22];
  const middle: Pt = [18, 8];
  poly(b, [top, middle, left], ROOF[2]);
  poly(b, [top, right, middle], WALL[1]);
  poly(b, [left, middle, foot], WALL[3]);
  poly(b, [middle, right, foot], ROOF[1]);
  // The wind fills one side, then the other.
  poly(b, frame ? [left, [12, 12], foot] : [right, [20, 14], foot], frame ? WALL[1] : ROOF[0]);
  const tail: Pt[] = frame
    ? [foot, [15, 25], [14, 27], [10, 28], [6, 27], [3, 29]]
    : [foot, [10, 24], [11, 27], [15, 28], [19, 27], [23, 29]];
  path(b, tail, WOOD[1]);
  const bows: Pt[] = frame
    ? [
        [14, 26],
        [8, 28],
        [3, 29],
      ]
    : [
        [11, 26],
        [17, 28],
        [23, 29],
      ];
  bows.forEach(([x, y], i) => bow(b, x, y, i === 1 ? GOLD.slice(1) : WATER.slice(1)));
  return b;
}

function beehive() {
  const b = buf(16, 32);
  // Coils of straw, from the top: how far each comes in from the side.
  [5, 3, 2, 1, 1, 1, 1].forEach((inset, i) => {
    const y = 5 + i * 3;
    const w = 16 - inset * 2;
    rect(b, inset, y, w, 3, GOLD[2]);
    rect(b, 16 - inset - Math.ceil(w / 3), y, Math.ceil(w / 3), 3, GOLD[1]);
    rect(b, inset, y + 2, w, 1, GOLD[1]);
    rect(b, 16 - inset - Math.ceil(w / 3), y + 2, Math.ceil(w / 3), 1, GOLD[0]);
  });
  // The way in.
  rect(b, 6, 20, 4, 6, INK);
  rect(b, 5, 22, 6, 4, INK);
  rect(b, 0, 26, 16, 2, WOOD[3]);
  rect(b, 0, 28, 16, 1, WOOD[1]);
  for (const x of [2, 12]) rect(b, x, 29, 2, 3, WOOD[1]);
  return b;
}

function paperRoll() {
  const b = buf(16, 32);
  rect(b, 1, 7, 14, 21, WALL[3]);
  rect(b, 10, 7, 5, 21, WALL[0]);
  // A paper band holds it shut.
  rect(b, 1, 14, 14, 6, WATER[2]);
  rect(b, 10, 14, 5, 6, WATER[1]);
  // The end, wound round its core.
  const end = fromRows(
    [
      "....aaaaaa....",
      "..aaabbbbaaa..",
      ".aabbaaaabbaa.",
      "aabaawwwwaabaa",
      "aabaawkkwaabaa",
      "baabbaaaabbaab",
      "bbaaabbbbaaabb",
      "..bbaaaaaabb..",
    ],
    { a: WALL[1], b: WALL[0], w: WOOD[2], k: INK },
  );
  end.p.forEach((c, i) => set(b, 1 + (i % 14), 3 + Math.floor(i / 14), c));
  rect(b, 0, 28, 16, 2, WOOD[3]);
  for (const x of [0, 6, 12]) rect(b, x, 30, 4, 2, WOOD[1]);
  return b;
}

function hushboard() {
  const b = buf(16, 32);
  // Thick, soft slabs. None sits quite straight on the next.
  [
    [1, 26],
    [0, 20],
    [1, 14],
    [0, 8],
  ].forEach(([x, y]) => {
    rect(b, x + 1, y, 13, 6, FELT[2]);
    rect(b, x, y + 1, 15, 4, FELT[2]);
    rect(b, 11, y, x + 3, 6, FELT[1]);
    rect(b, 11, y + 1, x + 4, 4, FELT[1]);
    rect(b, x + 1, y + 5, 13, 1, FELT[0]);
  });
  rect(b, 1, 8, 13, 1, FELT[1]);
  // The top, seen from above.
  rect(b, 2, 2, 11, 1, FELT[3]);
  rect(b, 1, 3, 13, 5, FELT[3]);
  rect(b, 0, 4, 15, 3, FELT[3]);
  // Two of the villains' straps, and their label.
  rect(b, 3, 2, 2, 30, PLUM[1]);
  rect(b, 11, 2, 2, 30, PLUM[0]);
  rect(b, 5, 14, 6, 7, LIME);
  rect(b, 6, 16, 4, 1, PLUM[1]);
  rect(b, 6, 18, 3, 1, PLUM[1]);
  return b;
}

const kitetail = () =>
  fromRows(
    [
      ".........b......",
      "........bbc.....",
      ".......bbbcc....",
      "......bbbbccc...",
      ".....bbbbbcccc..",
      "....rrrrrrsssss.",
      ".....rrrrrssss..",
      "......rrrrsss...",
      ".......rrrss....",
      "........rrs.....",
      ".........r......",
      ".gg.hh..w.......",
      ".ggwhhww........",
      ".gg.hh..........",
      "................",
      "................",
    ],
    {
      b: WATER[2],
      c: WATER[1],
      r: ROOF[2],
      s: ROOF[1],
      g: GOLD[2],
      h: GOLD[1],
      w: WOOD[1],
    },
  );

/** One cell of comb, with wax running down inside it. */
const beeswax = () =>
  fromRows(
    [
      ".......gg.......",
      ".....gggggg.....",
      "...ggggggggss...",
      ".ggggwwwwwwggss.",
      ".ggwwwwwwwwwcss.",
      ".ggwwwwwwwwwcss.",
      ".ggwwwwwwwwccss.",
      ".ggwwckwwwckcss.",
      ".ggkwkkwwckkcss.",
      ".ggkwkkwwckkkss.",
      ".ggkkkkwwkkkkss.",
      ".ggggkkkkkkssss.",
      "...ggggkkssss...",
      ".....ssssss.....",
      ".......ss.......",
      "................",
    ],
    { g: GOLD[2], s: GOLD[1], k: GOLD[0], w: WALL[1], c: WALL[0] },
  );

/** The knob’s corner is `kx`, `ky`. The light is on while the machine runs. */
function lever([kx, ky]: Pt, light: string) {
  const b = buf(16, 16);
  // The arm, two wide, from the slot to the knob.
  for (let t = 0; t <= 10; t++) {
    const x = Math.round(7 + ((kx - 6) * t) / 10);
    const y = Math.round(11 + ((ky - 10) * t) / 10);
    rect(b, x, y, 1, 2, IRON[2]);
    rect(b, x + 1, y, 1, 2, IRON[1]);
  }
  rect(b, kx, ky - 1, 3, 5, ROOF[1]);
  rect(b, kx - 1, ky, 5, 3, ROOF[1]);
  set(b, kx, ky, ROOF[3]);
  set(b, kx + 2, ky + 2, ROOF[0]);
  // The stand.
  rect(b, 2, 11, 12, 2, IRON[2]);
  rect(b, 5, 11, 6, 1, INK);
  rect(b, 2, 13, 12, 3, IRON[1]);
  rect(b, 2, 15, 12, 1, IRON[0]);
  rect(b, 11, 13, 2, 1, light);
  return b;
}

export const SHEETS = {
  kite: () => beside(kite(0), kite(1)),
  beehive,
  "paper-roll": paperRoll,
  hushboard,
  lever: () => sheet("tiles", [[lever([4, 1], GOLD[2]), lever([11, 7], IRON[0])]]),
  badge: () => sheet("tiles", [[kitetail(), beeswax()]]),
};
