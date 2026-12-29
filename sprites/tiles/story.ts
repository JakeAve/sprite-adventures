/*
 * What chapter 1 adds to the map, and its badges. Columns by rows.
 *
 * beehive    1x2  a straw hive on a stand
 * paper-roll 1x2  a mill's roll of paper, on a pallet
 * hushboard  1x2  a stack of thick, soft slabs, tied up
 * press      1x2  a hand press for printing
 * bike-rack  1x2  a rack with a bike in it, seen from behind
 * case       1x2  a glass display case with an old pot in it
 * lever      2x1  a mill’s big lever: up, pulled
 * badge      3x1  Jarlight, Beeswax, Lockwheel: the order of `BADGES` in src/map/story.ts
 */
import { buf, fromRows, INK, rect, set, sheet, type Pt } from "../lib.ts";
import { ROOF, WALL, WATER, WOOD } from "./outdoor.ts";

const GOLD = ["#a0683c", "#c88828", "#f0b430"];
export const FELT = ["#806c90", "#a890b0", "#ccb8d0", "#e8dce8"];
export const PLUM = ["#48204c", "#6c3470"];
export const LIME = "#d0ec48";
const IRON = ["#3c4458", "#5c667c", "#8c98ac"];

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

function press() {
  const b = buf(16, 32);
  // The frame: a beam on two posts.
  for (const x of [1, 12]) {
    rect(b, x, 5, 3, 24, IRON[1]);
    rect(b, x, 5, 1, 24, IRON[2]);
  }
  rect(b, 0, 2, 16, 7, IRON[1]);
  rect(b, 0, 2, 16, 1, IRON[2]);
  rect(b, 0, 8, 16, 1, IRON[0]);
  // A screw on each side.
  for (const x of [2, 11]) {
    rect(b, x, 4, 3, 3, GOLD[2]);
    rect(b, x, 5, 3, 1, GOLD[0]);
  }
  // The spindle, and the plate it pushes down.
  rect(b, 7, 9, 2, 9, IRON[2]);
  rect(b, 8, 9, 1, 9, IRON[0]);
  rect(b, 4, 17, 8, 3, IRON[0]);
  rect(b, 4, 17, 8, 1, IRON[2]);
  // The handle.
  rect(b, 4, 12, 12, 2, WOOD[2]);
  rect(b, 4, 13, 12, 1, WOOD[1]);
  rect(b, 13, 11, 3, 4, WOOD[3]);
  rect(b, 13, 14, 3, 1, WOOD[1]);
  // A sheet of paper on the bed.
  rect(b, 4, 22, 8, 2, WALL[3]);
  rect(b, 0, 24, 16, 3, IRON[2]);
  rect(b, 0, 26, 16, 1, IRON[0]);
  for (const x of [0, 11]) rect(b, x, 29, 5, 3, IRON[0]);
  return b;
}

function bikeRack() {
  const b = buf(16, 32);
  // The rack: a rail on two posts.
  for (const x of [0, 14]) {
    rect(b, x, 15, 2, 17, IRON[1]);
    rect(b, x, 15, 1, 17, IRON[2]);
  }
  rect(b, 0, 14, 16, 2, IRON[2]);
  rect(b, 0, 16, 16, 1, IRON[0]);
  // Handlebars, with a grip at each end.
  rect(b, 3, 5, 10, 2, IRON[2]);
  rect(b, 2, 5, 2, 4, INK);
  rect(b, 12, 5, 2, 4, INK);
  // The frame, up to the saddle.
  rect(b, 7, 6, 2, 14, ROOF[1]);
  rect(b, 8, 6, 1, 14, ROOF[0]);
  rect(b, 5, 9, 6, 3, WOOD[1]);
  rect(b, 5, 9, 6, 1, WOOD[2]);
  // The back wheel, its mudguard and light, and a pedal on each side.
  rect(b, 6, 17, 4, 15, INK);
  rect(b, 7, 21, 1, 10, IRON[1]);
  rect(b, 6, 16, 4, 5, ROOF[1]);
  rect(b, 9, 16, 1, 5, ROOF[0]);
  rect(b, 7, 18, 2, 2, GOLD[2]);
  for (const x of [3, 10]) rect(b, x, 25, 3, 2, IRON[0]);
  return b;
}

function displayCase() {
  const b = buf(16, 32);
  // The glass, in a brass frame.
  rect(b, 0, 5, 16, 15, GOLD[1]);
  rect(b, 0, 5, 16, 1, GOLD[2]);
  rect(b, 1, 7, 14, 12, WATER[3]);
  // An old pot on a cushion.
  rect(b, 3, 16, 10, 3, PLUM[1]);
  rect(b, 3, 16, 10, 1, FELT[1]);
  rect(b, 6, 9, 4, 1, WOOD[3]);
  rect(b, 7, 10, 2, 1, WOOD[1]);
  rect(b, 5, 11, 6, 4, WOOD[2]);
  rect(b, 9, 11, 2, 4, WOOD[1]);
  rect(b, 6, 15, 4, 1, WOOD[1]);
  // Light on the glass.
  for (let i = 0; i < 3; i++) rect(b, 4 - i, 8 + i, 1, 2, WALL[3]);
  // The stand, with a label.
  rect(b, 0, 20, 16, 2, WOOD[3]);
  rect(b, 1, 22, 14, 8, WOOD[2]);
  rect(b, 12, 22, 3, 8, WOOD[1]);
  rect(b, 4, 24, 7, 3, WALL[3]);
  rect(b, 5, 25, 5, 1, IRON[1]);
  rect(b, 0, 30, 16, 2, WOOD[1]);
  return b;
}

/** Three lightning bugs in a jar. */
const jarlight = () =>
  fromRows(
    [
      "....LLLLLLLl....",
      "....LlLlLlLl....",
      ".....GGGGGg.....",
      "...gGGGGGGGGg...",
      "..gWGGGGGKKGGg..",
      "..gWGGGGYYYYGg..",
      "..gWGGGGYWWYGg..",
      "..gWKKGGYWWYGg..",
      "..gYYYYGGYYGGg..",
      "..gYWWYGGGGGGg..",
      "..gYWWYGGKKGGg..",
      "..gGYYGGYYYYGg..",
      "..gGGGGGYWWYGg..",
      "..ggGGGGGYYGgg..",
      "...gggggggggg...",
      "................",
    ],
    {
      L: "#ec6470",
      l: "#b03448",
      G: "#a8d4f4",
      g: "#5c94cc",
      W: "#fffaf0",
      Y: "#ffdc78",
      K: INK,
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

/** An iron wheel off the lock: a rim, eight spokes, and a gold hub. */
const lockwheel = () =>
  fromRows(
    [
      ".....kkkkkk.....",
      "...kkccccccbk...",
      "..kccbbbbbbbbk..",
      ".kcbb..cb..bbak.",
      ".kcbcb.cb.cbbak.",
      "kcb..cbcbcb..bak",
      "kcb...gggG...bak",
      "kcbccbgkkGccbbak",
      "kcbbbbgGGGbbbbak",
      "kcb..cbcbcb..bak",
      ".kcbcb.cb.cbbak.",
      ".kbbb..cb..bbak.",
      "..kbbbbbbbbaak..",
      "...kkaaaaaakk...",
      ".....kkkkkk.....",
      "................",
    ],
    { k: INK, a: IRON[0], b: IRON[1], c: IRON[2], g: GOLD[2], G: GOLD[1] },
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
  beehive,
  "paper-roll": paperRoll,
  hushboard,
  press,
  "bike-rack": bikeRack,
  case: displayCase,
  lever: () => sheet("tiles", [[lever([4, 1], GOLD[2]), lever([11, 7], IRON[0])]]),
  badge: () => sheet("tiles", [[jarlight(), beeswax(), lockwheel()]]),
};
