import { buf, ell, fromRows, INK, rect, set, sheet, type Sprite } from "../lib.ts";
import { PATH, tile, TREE, WALL, WATER, WOOD } from "./outdoor.ts";
import { CAVE_FLOOR, CAVE_WALL, CLIFF, ICE } from "./wild.ts";

/*
 * What stands in the way outside, and every frame of clearing it. Columns by rows. Sliding, flying,
 * shaking and fading are the game's work, so only the shapes are here.
 *
 * rock         2x1  plain, ice
 * boulder      1x1  one picture, which slides
 * cracked-rock 7x1  whole, flash (to 40 ms; the whole rock then shakes to 110 ms), chunks 4, 3 and 2
 *                   pixels wide, dust 3 and 2 pixels wide
 * bush         7x1  whole, top cut off on the slant, foot with the stump, leaf, blade 1, 2 and 3
 *                   (about 21 ms each, 64 ms in all; the top comes off at 110 ms)
 * pit          2x1  a hole you fall down, a hole a boulder fills
 * item         1x1  a parcel tied with string
 * waterfall    8x4  column: frame, 60 ms each. Row: top lip, body, foot with foam, flecks for the
 *                   water below. One tile high uses the foot. Repeats across as well as down
 * whirlpool    8x6  column: a sixteenth of a turn, 100 ms each. The arms match, so half a turn
 *                   repeats. Row: full size, then 5/6, 4/6, 3/6, 2/6 and 1/6
 * ripple       4x1  the ring going out as a whirlpool calms: 12, 9, 6 and 3 glints, over 350 ms
 *
 * Chunks, dust and the leaf sit in the top left corner of their cell.
 */

const FOAM = "#ffffff";
const SLATE = ["#4c5870", "#74849c", "#a0b0c4"];
const mod = (n: number, m: number) => ((n % m) + m) % m;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** A crag with two peaks. */
const rock = () =>
  fromRows(
    [
      "................",
      ".....tt.........",
      "....tttt........",
      "....ttttf.......",
      "...tttttf..t....",
      "...tttttff.tt...",
      "..tttttfff.ttt..",
      "..ttttffffttttf.",
      "..tttfffffttttf.",
      ".ttttffffftttff.",
      ".tttffffffttfff.",
      ".tttfffffttffff.",
      "tttffffffttfffff",
      "ttffffffftffffff",
      ".ffffffffffffff.",
      "................",
    ],
    { t: CLIFF[2], f: CLIFF[0] },
  );

/** Three shards. */
const iceRock = () =>
  fromRows(
    [
      ".......t........",
      "......ttf.......",
      "......ttff......",
      ".....tttff......",
      ".....tttff...t..",
      ".t...tttff..ttf.",
      ".tt..tttff..ttf.",
      ".ttf.tttff.tttf.",
      ".ttffttfff.ttff.",
      ".ttffttffftttff.",
      "..ttfttffftttff.",
      "..ttfttfffttfff.",
      "..ttfttfffttff..",
      "...tfttfffttff..",
      "...fffffffffff..",
      "................",
    ],
    { t: ICE[2], f: WATER[2] },
  );

/** A rough block with a flat top, bluer than the rocks that never move. */
const boulder = () =>
  fromRows(
    [
      "................",
      ".....ttttttt....",
      "...ttttttttttt..",
      ".tttttttttttttt.",
      "ttttttttttttttss",
      "bbttttttttttssss",
      "bbbbbtttttssssss",
      "bbbbbbbbbsssssss",
      "bbbbbbbbbsssssss",
      "bbbbbbbbbsssssss",
      "bbtbbbbbbbssssss",
      "bbbtbbbbbbssssss",
      ".bbbbbbbbbssssss",
      ".bbbbbbbbbbsssss",
      "..bbbbbbbbbssss.",
      "................",
    ],
    { t: SLATE[2], b: SLATE[1], s: SLATE[0] },
  );

/** Low and wide, split from a notch in the top. */
const cracked = () =>
  fromRows(
    [
      "................",
      "................",
      "................",
      "...tttt....ttt..",
      "..tttttt..ttttt.",
      ".ttttttk.tttttt.",
      ".ttttttkkttttttf",
      "tttttttkkttttttt",
      "ttttttkkttttttff",
      "fttttkktttkttfff",
      "ffffffkkfkkfffff",
      "fffffffkkfffffff",
      "ffffffkkffffffff",
      "ffffffkfffffffff",
      ".fffff..ffffff..",
      "................",
    ],
    { t: CLIFF[2], f: CLIFF[1], k: INK },
  );

function flash() {
  const b = cracked();
  b.p = b.p.map((c) => c && FOAM);
  return b;
}

/** A square in the top left corner, with a shaded right and lower edge. */
function piece(size: number, base: string, shade = base) {
  const b = tile();
  rect(b, 0, 0, size, size, shade);
  rect(b, 0, 0, size - 1, size - 1, base);
  return b;
}

function bush() {
  const b = tile();
  const leaves = [TREE[1], TREE[2]];
  rect(b, 7, 10, 3, 5, WOOD[1]);
  ell(b, 4.5, 8.5, 3.5, 3.5, leaves);
  ell(b, 11.5, 8.5, 3.5, 3.5, leaves);
  ell(b, 8, 5.5, 5, 4.5, leaves);
  rect(b, 5, 4, 2, 2, FOAM);
  rect(b, 9, 7, 2, 2, FOAM);
  rect(b, 3, 8, 2, 2, FOAM);
  return b;
}

/** The part of the bush above or below the cut, which runs from the upper right to the lower left. */
function part(top: boolean) {
  const b = bush();
  b.p = b.p.map((c, i) => (Math.floor(i / 16) < 11 - (i % 16) / 2 === top ? c : null));
  return b;
}

/** The blade, this many pixels along the cut. */
function stroke(reach: number) {
  const b = tile();
  for (let x = 15; x >= 16 - reach; x--) rect(b, x, Math.round(11 - x / 2), 1, 2, FOAM);
  return b;
}

/** Broken edges, and too deep to see the bottom. */
const hole = () =>
  fromRows(
    [
      "................",
      "................",
      "....ww..www.....",
      "..wwwwwwwwwwww..",
      "..wwwwkkkwwwwww.",
      ".wwwkkkkkkkkwww.",
      ".wwkkkkkkkkkkkk.",
      "wwkkkkkkkkkkkkk.",
      ".wkkkkkkkkkkkkkk",
      ".kkkkkkkkkkkkkk.",
      "kkkkkkkkkkkkkkk.",
      ".kkkkkkkkkkkkk..",
      "..kkkkkkkkkkkkk.",
      "...kkkkk.kkkk...",
      ".....kk...kk....",
      "................",
    ],
    { w: CAVE_WALL[1], k: INK },
  );

/** A clean round hole with a worn rim, as wide as the boulder. */
const socket = () =>
  fromRows(
    [
      "................",
      "....rrrrrrrr....",
      "..rrrrrrrrrrrr..",
      ".rrrkkkkkkkkrrr.",
      ".rrkkkkkkkkkkrr.",
      "rrkkkkkkkkkkkkrr",
      "rrkkkkwwwwwwkkrr",
      "rrkkkwwwwwwwwkrr",
      "rrkkwwwwwwwwwwrr",
      "rrkkwwwwwwwwwwrr",
      "rrkkwwwwwwwwwwrr",
      ".rrkwwwwwwwwwrr.",
      ".rrrwwwwwwwwrrr.",
      "..rrrrrrrrrrrr..",
      "....rrrrrrrr....",
      "................",
    ],
    { r: CAVE_FLOOR[0], k: INK, w: CAVE_WALL[1] },
  );

export const item = () =>
  fromRows(
    [
      "................",
      "................",
      "................",
      ".....ww..ww.....",
      "......wwww......",
      "..tttttwwttttt..",
      "..tttttwwttttt..",
      "..wwwwwwwwwwww..",
      "..tttttwwttttt..",
      "..fffffwwfffff..",
      "..fffffwwfffff..",
      "..fffffwwfffff..",
      "..fffffwwfffff..",
      "..fffffwwfffff..",
      "................",
      "................",
    ],
    { t: WOOD[3], f: WOOD[2], w: WALL[3] },
  );

/** Falling water: 2 pixels a frame, and the white streaks in front 4. Both repeat every 16. */
function falling(frame: number) {
  const b = tile(WATER[3]);
  for (let y = 0; y < 16; y++) {
    // Each dark stripe and streak has its own head start.
    for (const [x, lag] of [
      [1, 0],
      [6, 7],
      [11, 13],
    ])
      if (mod(y - frame * 2 + lag, 16) < 11) rect(b, x, y, 2, 1, WATER[2]);
    for (const [x, lag] of [
      [4, 0],
      [14, 9],
    ])
      if (mod(y - frame * 4 + lag, 16) < 4) set(b, x, y, FOAM);
  }
  return b;
}

/** The river's flat surface, bending over the edge. */
function lip(frame: number) {
  const b = falling(frame);
  rect(b, 0, 0, 16, 3, WATER[2]);
  rect(b, 0, 3, 16, 2, FOAM);
  rect(b, 2, 5, 3, 1, FOAM);
  rect(b, 9, 5, 4, 1, FOAM);
  return b;
}

function foot(frame: number) {
  const b = falling(frame);
  for (let x = 0; x < 16; x += 2) {
    const high = 4 + Math.round(1.4 * Math.sin((frame / 8 + (x * 5) / 16) * Math.PI * 2));
    rect(b, x, 16 - high, 2, high, FOAM);
  }
  return b;
}

/** Bits of foam carried off into the tile below. */
function flecks(frame: number) {
  const b = tile();
  [0, 0.5, 0.25, 0.75].forEach((start, i) => {
    const age = mod(frame / 8 + start, 1);
    rect(b, 1 + i * 4, Math.floor(age * 5), age < 0.7 ? 2 : 1, 1, age < 0.45 ? FOAM : WATER[3]);
  });
  return b;
}

/** Two arms turning inward. The same sums as `whirl` in src/play/water.ts. */
function whirlpool(frame: number, size: number): Sprite {
  const b = buf(16, 16);
  const [deep, mid, , foam] = WATER;
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const u = (x + 0.5 - 8) / 8;
      const v = (y + 0.5 - 8) / 7;
      const q = Math.hypot(u, v) / size;
      if (q > 1) continue;
      const arm = mod(Math.atan2(v, u) / Math.PI + q * 1.4 + frame / 8, 1);
      if (q < 0.24) set(b, x, y, INK);
      else if (q > 0.74) set(b, x, y, arm < 0.3 ? foam : deep);
      else if (q > 0.5) set(b, x, y, arm < 0.45 ? foam : mid);
      else set(b, x, y, arm < 0.45 ? mid : deep);
    }
  return b;
}

function ripple(out: number) {
  const b = tile();
  const dots = Math.round(12 * (1 - out));
  for (const k of range(dots)) {
    const a = (k / dots) * Math.PI * 2;
    const r = 3 + 5 * out;
    rect(b, Math.floor(8 + Math.cos(a) * r), Math.floor(8 + Math.sin(a) * r), 2, 1, WATER[3]);
  }
  return b;
}

export const SHEETS = {
  rock: () => sheet("tiles", [[rock(), iceRock()]]),
  boulder: () => sheet("tiles", [[boulder()]]),
  "cracked-rock": () =>
    sheet("tiles", [
      [
        cracked(),
        flash(),
        ...[4, 3, 2].map((size) => piece(size, CLIFF[2], CLIFF[1])),
        ...[3, 2].map((size) => piece(size, PATH[3])),
      ],
    ]),
  bush: () =>
    sheet("tiles", [
      [bush(), part(true), part(false), piece(2, TREE[3]), ...[5, 11, 16].map(stroke)],
    ]),
  pit: () => sheet("tiles", [[hole(), socket()]]),
  item: () => sheet("tiles", [[item()]]),
  waterfall: () =>
    sheet(
      "tiles",
      [lip, falling, foot, flecks].map((draw) => range(8).map((frame) => draw(frame))),
    ),
  whirlpool: () =>
    sheet(
      "tiles",
      [6, 5, 4, 3, 2, 1].map((size) => range(8).map((frame) => whirlpool(frame, size / 6))),
    ),
  ripple: () => sheet("tiles", [[0, 0.25, 0.5, 0.75].map(ripple)]),
};
