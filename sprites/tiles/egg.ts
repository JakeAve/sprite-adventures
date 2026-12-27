import { buf, get, path, poly, set, type Pt, type Sprite } from "../lib.ts";

/*
 * egg  6x2  three 32x32 pictures: whole, cracked, open
 *
 * All three are cut from the same egg, which stands on the bottom edge with its middle at x 16.
 */
const SHELL = "#f4f0fa";
const SHELL_SHADE = "#c0b8d8";
const BAND = "#8488b0";
const BAND_SHADE = "#646890";
const HOLLOW = "#22304c";

/** Half the egg's width on each row, from the top. */
const HALF = [
  3, 5, 6, 7, 8, 8, 9, 9, 10, 10, 11, 11, 11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 11, 11, 10, 9,
  8, 6,
];
const TOP = 32 - HALF.length;
const inside = (x: number, y: number) => {
  const half = HALF[y - TOP] ?? 0;
  return x >= 16 - half && x < 16 + half;
};

/** The broken edges at the front and the back, from left to right. */
const FRONT: Pt[] = [
  [3, 13],
  [7, 18],
  [11, 14],
  [15, 19],
  [20, 14],
  [24, 18],
  [29, 13],
];
const BACK: Pt[] = [
  [3, 13],
  [8, 8],
  [12, 11],
  [17, 7],
  [21, 11],
  [24, 9],
  [29, 14],
];
/** The row where an edge crosses a column. */
function edgeAt(edge: Pt[], x: number) {
  const i = edge.findIndex(([to]) => to > x);
  if (i < 1) return 32;
  const [[x0, y0], [x1, y1]] = [edge[i - 1], edge[i]];
  return Math.round(y0 + ((y1 - y0) * (x + 0.5 - x0)) / (x1 - x0));
}

function whole(): Sprite {
  const b = buf(32, 32);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      if (!inside(x, y)) continue;
      // The band sags in the middle, around the egg. Paper diamonds are cut out of it.
      const row = y - 20 - Math.round(2 - ((x - 15.5) / 8.5) ** 2);
      const across = Math.abs(((x + 4) % 8) - 3.5);
      const banded = row >= -1 && row <= 5 && across + Math.abs(row - 2) > 2.5;
      const lit = inside(x + 4, y + 3);
      set(b, x, y, banded ? (lit ? BAND : BAND_SHADE) : lit ? SHELL : SHELL_SHADE);
    }
  return b;
}

function cracked(): Sprite {
  const b = whole();
  for (let x = 0; x < 32; x++)
    for (let y = edgeAt(FRONT, x) - 1; y <= edgeAt(FRONT, x); y++)
      if (inside(x, y)) set(b, x, y, HOLLOW);
  path(
    b,
    [
      [11, 14],
      [14, 11],
      [12, 8],
      [15, 5],
    ],
    HOLLOW,
  );
  return b;
}

function open(): Sprite {
  const from = whole();
  const b = buf(32, 32);
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) {
      if (!inside(x, y)) continue;
      const back = edgeAt(BACK, x);
      if (y >= edgeAt(FRONT, x)) set(b, x, y, get(from, x, y));
      else if (y >= back) set(b, x, y, y < back + 2 ? SHELL_SHADE : HOLLOW);
    }
  // Pieces of the top, on the ground.
  poly(
    b,
    [
      [25, 32],
      [29, 26],
      [32, 32],
    ],
    SHELL_SHADE,
  );
  poly(
    b,
    [
      [25, 32],
      [29, 26],
      [29, 32],
    ],
    SHELL,
  );
  poly(
    b,
    [
      [0, 32],
      [3, 27],
      [7, 32],
    ],
    SHELL_SHADE,
  );
  poly(
    b,
    [
      [0, 32],
      [3, 27],
      [4, 32],
    ],
    SHELL,
  );
  return b;
}

/** Side by side, in one sheet. */
function row(frames: Sprite[]): Sprite {
  const out = buf(32 * frames.length, 32);
  frames.forEach((frame, i) =>
    frame.p.forEach((c, at) => set(out, i * 32 + (at % 32), Math.floor(at / 32), c)),
  );
  return out;
}

export const SHEETS = { egg: () => row([whole(), cracked(), open()]) };
