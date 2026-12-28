// The bees: Thimbuzz wears a thimble for a hat, and Queenpin a crown of pins.
import {
  INK,
  WHITE,
  blit,
  buf,
  get,
  set,
  rect,
  line,
  path,
  poly,
  ell,
  eye,
  mirror,
  sheet,
  type Sprite,
} from "../lib.ts";

const HONEY = ["#d08c10", "#ffc83c"],
  STEEL = ["#7c86a8", "#ccd6e8"],
  WING = ["#a0bce0", "#e4f0fc"],
  FUR = ["#dcc494", "#fff6e4"],
  RED = ["#a83030", "#e4503c"],
  SKY = ["#2c7c94", "#4cb4c4"];

/** Dark bands across the honey-colored parts drawn so far, sagging in the middle at `cx`. */
function bands(b: Sprite, cx: number, tops: number[], high: number, sag = 0.02) {
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      const at = y + sag * (x - cx) ** 2;
      if (HONEY.includes(get(b, x, y) ?? "") && tops.some((top) => at >= top && at < top + high))
        set(b, x, y, INK);
    }
}

/** The near end of a bee seen from behind, with a dark edge against what is beyond it. */
function rump(b: Sprite, cx: number, cy: number, rx: number, tops: number[]) {
  const body = buf(b.w, b.h);
  ell(body, cx, cy, rx, 15, HONEY);
  bands(body, cx, tops, 4, 0.012);
  ell(b, cx, cy - 1, rx, 15, [HONEY[0], HONEY[0]], { seams: false });
  blit(b, body);
}

/** A thimble, open end down: `w` wide at the rim, with rows of dimples. */
function thimble(b: Sprite, cx: number, top: number, w: number, h: number) {
  const half = w / 2;
  poly(
    b,
    [
      [cx - half + 3, top + 2],
      [cx - half + 5, top],
      [cx + half - 5, top],
      [cx + half - 3, top + 2],
      [cx + half - 1, top + h],
      [cx - half + 1, top + h],
    ],
    (x) => (x > cx + half * 0.4 ? STEEL[0] : STEEL[1]),
  );
  for (let y = top + 3, row = 0; y < top + h - 2; y += 3, row++)
    for (let x = cx - half + 4 + (row % 2) * 2; x < cx + half * 0.4; x += 4) set(b, x, y, STEEL[0]);
  rect(b, cx - half, top + h - 1, w, 3, STEEL[1]);
  rect(b, cx - half, top + h + 1, w, 1, STEEL[0]);
  rect(b, cx + half - 4, top + h - 1, 4, 3, STEEL[0]);
}

function pin(b: Sprite, x0: number, y0: number, x: number, y: number, c: string[], r = 2.5) {
  line(b, x0, y0, x, y, STEEL[0]);
  ell(b, x + 0.5, y + 0.5, r, r, c, { seams: false });
  set(b, x - 1, y - 1, WHITE);
}

function thimbuzz() {
  const b = buf();
  mirror(b, (h) => {
    ell(h, 10, 31, 10, 6, WING, { rot: 0.5 });
    ell(h, 12, 40, 7, 4, WING, { rot: -0.2 });
  });
  poly(
    b,
    [
      [26, 50],
      [32, 50],
      [29, 56],
    ],
    STEEL[0],
  );
  ell(b, 29, 42, 11, 10.5, HONEY);
  bands(b, 29, [42, 48], 3);
  mirror(b, (h) =>
    path(
      h,
      [
        [21, 40],
        [17, 43],
        [18, 46],
      ],
      INK,
      2,
    ),
  );
  ell(b, 29, 25, 14, 12, HONEY);
  mirror(b, (h) => {
    eye(h, 20, 23, 4, 6);
    rect(h, 17, 30, 3, 2, RED[1]);
  });
  // Both eyes catch the light from the left.
  rect(b, 34, 23, 4, 6, INK);
  rect(b, 34, 23, 2, 1, WHITE);
  path(
    b,
    [
      [27, 31],
      [29, 32],
      [31, 31],
    ],
    INK,
  );
  mirror(b, (h) =>
    path(
      h,
      [
        [17, 17],
        [12, 12],
        [8, 13],
      ],
      INK,
      2,
    ),
  );
  thimble(b, 29, 2, 22, 13);
  return b;
}

function thimbuzzBack() {
  const b = buf(58, 50);
  ell(b, 47, 29, 10, 5.5, WING, { rot: -0.5 });
  path(
    b,
    [
      [49, 16],
      [54, 11],
      [57, 13],
    ],
    INK,
    2,
  );
  path(
    b,
    [
      [27, 14],
      [22, 8],
      [18, 9],
    ],
    INK,
    2,
  );
  ell(b, 38, 22, 14, 12, HONEY);
  thimble(b, 38, 0, 23, 12);
  rump(b, 26, 43, 17, [36, 45]);
  ell(b, 10, 25, 13, 7.5, WING, { rot: 0.6 });
  ell(b, 41, 33, 8, 4.5, WING, { rot: -0.3 });
  return b;
}

function queenpin() {
  const b = buf();
  mirror(b, (h) => {
    ell(h, 12, 22, 14, 6.5, WING, { rot: 0.65 });
    ell(h, 12, 36, 11, 5, WING, { rot: 0.1 });
    line(h, 5, 14, 20, 27, WING[0]);
  });
  // The needle she stings with, eye and all.
  poly(
    b,
    [
      [26, 48],
      [32, 48],
      [29, 56],
    ],
    STEEL[1],
  );
  line(b, 30, 50, 29, 55, STEEL[0]);
  ell(b, 29, 41, 12, 11, HONEY);
  bands(b, 29, [40, 46], 3);
  pin(b, 23, 47, 17, 50, SKY);
  pin(b, 35, 47, 40, 50, RED);
  mirror(b, (h) => {
    path(
      h,
      [
        [20, 34],
        [14, 40],
        [16, 46],
      ],
      INK,
      2,
    );
  });
  for (const [x, y] of [
    [20, 32],
    [38, 32],
    [24, 35],
    [34, 35],
    [29, 36],
  ])
    ell(b, x, y, 5, 4.5, FUR);
  ell(b, 29, 22, 12.5, 10.5, HONEY);
  mirror(b, (h) => {
    path(
      h,
      [
        [20, 19],
        [23, 19],
      ],
      INK,
    );
    rect(h, 18, 27, 3, 2, RED[1]);
  });
  for (const x of [21, 33]) {
    rect(b, x, 20, 4, 6, INK);
    rect(b, x, 20, 2, 2, WHITE);
  }
  path(
    b,
    [
      [27, 29],
      [29, 30],
      [31, 29],
    ],
    INK,
  );
  pin(b, 22, 13, 17, 5, RED);
  pin(b, 25, 12, 23, 3, SKY);
  pin(b, 35, 13, 40, 5, RED);
  pin(b, 32, 12, 34, 3, SKY);
  pin(b, 29, 12, 28, 2, RED, 3);
  thimble(b, 29, 9, 18, 5);
  return b;
}

function queenpinBack() {
  const b = buf(58, 50);
  ell(b, 49, 22, 12, 6.5, WING, { rot: -0.6 });
  pin(b, 31, 10, 26, 3, RED);
  pin(b, 35, 9, 33, 2, SKY);
  pin(b, 39, 9, 40, 2, RED);
  pin(b, 43, 10, 47, 3, SKY);
  ell(b, 38, 18, 13, 11, HONEY);
  thimble(b, 38, 7, 18, 5);
  for (const [x, y] of [
    [27, 27],
    [45, 27],
    [32, 29],
    [40, 30],
  ])
    ell(b, x, y, 6, 5, FUR);
  rump(b, 27, 43, 18, [36, 44]);
  ell(b, 11, 21, 15, 7.5, WING, { rot: 0.65 });
  line(b, 3, 11, 19, 27, WING[0]);
  ell(b, 9, 36, 10, 5, WING, { rot: 0.1 });
  ell(b, 47, 33, 8, 4, WING, { rot: -0.2 });
  return b;
}

export const SHEETS = {
  thimbuzz: () => sheet("creatures", [[thimbuzz(), thimbuzzBack()]]),
  queenpin: () => sheet("creatures", [[queenpin(), queenpinBack()]]),
};
