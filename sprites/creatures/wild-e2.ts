// The Dust line, from the egg in the Blind Fold: rabbits made of cave dust.
import { INK, WHITE, buf, set, rect, path, ell, sheet, type Sprite } from "../lib.ts";
const DUST = ["#a08cac", "#d4c4d8"],
  PALE = ["#d4c4d8", "#f8ecf0"],
  PINK = ["#dc8ca0", "#ffb8c4"];
// A soft ball: small tufts round the rim, then the body over them.
const fluff = (
  b: Sprite,
  x: number,
  y: number,
  rx: number,
  ry: number,
  n: number,
  r = DUST,
  t = 3.2,
) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + 0.2;
    ell(
      b,
      x + Math.cos(a) * rx,
      y + Math.sin(a) * ry,
      t,
      t,
      Math.sin(a) + Math.cos(a) * 0.6 > 0.45 ? [r[0], r[0]] : [r[1], r[1]],
      { seams: false },
    );
  }
  ell(b, x, y, rx, ry, r, { seams: false });
};
const ear = (b: Sprite, x: number, y: number, rx: number, ry: number, rot: number) => {
  ell(b, x, y, rx, ry, DUST, { rot, seams: false });
  ell(b, x, y + 1, rx * 0.5, ry * 0.68, PINK, { rot, seams: false });
};
const eye = (b: Sprite, x: number, y: number) => {
  ell(b, x + 3.5, y + 4.5, 3.7, 4.8, [INK, INK], { seams: false });
  rect(b, x + 1, y + 1, 3, 3, WHITE);
  rect(b, x + 4, y + 6, 2, 2, "#8c7ca8");
};
const face = (b: Sprite, x: number, y: number, d = 8) => {
  eye(b, x - d - 4, y - 5);
  eye(b, x + d - 3, y - 5);
  rect(b, x - 1, y + 3, 2, 1, PINK[0]);
  path(
    b,
    [
      [x - 2, y + 5],
      [x - 1, y + 6],
      [x, y + 5],
      [x + 1, y + 6],
      [x + 2, y + 5],
    ],
    INK,
  );
  rect(b, x - d - 5, y + 5, 3, 2, PINK[1]);
  rect(b, x + d + 2, y + 5, 3, 2, PINK[1]);
};

// Stage 1: one round ball, ears up.
function ball() {
  const b = buf();
  ear(b, 20, 13, 5, 12, -0.15);
  ear(b, 37, 13, 5, 12, 0.15);
  fluff(b, 28.5, 36, 18, 15, 18);
  ell(b, 19, 52, 6, 3.5, PALE);
  ell(b, 38, 52, 6, 3.5, PALE);
  fluff(b, 28.5, 46, 6, 3, 8, PALE, 2);
  face(b, 28, 33);
  return b;
}

// Stage 2: a lanky young rabbit, one ear bent, with its first ruff of loose dust.
function young() {
  const b = buf();
  fluff(b, 49, 39, 6, 7, 10, PALE, 3);
  fluff(b, 33, 41, 15, 11, 14);
  ell(b, 43, 46, 8, 7, DUST);
  ell(b, 43, 52, 9, 3.5, PALE);
  ell(b, 17, 48, 3.5, 6, DUST);
  ell(b, 26, 48, 3.5, 6, DUST);
  ell(b, 15, 52.5, 5, 3, PALE);
  ell(b, 25, 52.5, 5, 3, PALE);
  ear(b, 31, 10, 4.5, 11, 0.3);
  ear(b, 15, 12, 4.5, 9, -0.2);
  ell(b, 8, 7, 6.5, 4, DUST, { rot: 0.5 });
  fluff(b, 21, 39, 10, 5, 10, PALE, 3);
  fluff(b, 21, 26, 14, 11, 15);
  fluff(b, 22, 14, 4, 3, 6, DUST, 2.2);
  face(b, 19, 26, 7);
  return b;
}

// Stage 3: a heavy-set cave hare, braced on thick forelegs, with a great mane of dust and a notched ear.
function great() {
  const b = buf(),
    FAR = ["#806c90", "#a08cac"];
  fluff(b, 54, 37, 2.5, 3, 7, PALE, 1.8);
  // Haunch and back, then the far legs.
  ell(b, 28, 48, 4.5, 7, FAR);
  ell(b, 41, 38, 14, 12, DUST);
  ell(b, 45, 44, 10, 9, DUST);
  ell(b, 45, 52, 10, 3.6, PALE);
  // Ears: laid back, thick, one with a bite out of it.
  ear(b, 38, 10, 5, 12, 0.7);
  ear(b, 25, 9, 4.5, 9.5, 0.25);
  for (const [x, y] of [
    [44, 8],
    [45, 8],
    [46, 8],
    [43, 9],
    [44, 9],
    [45, 9],
    [46, 9],
    [44, 10],
    [45, 10],
  ])
    b.p[y * b.w + x] = null;
  // Mane: jagged locks sweeping back, then a deep chest.
  for (const [x, y, p, q, t] of [
    [37, 21, 8, 4, -0.5],
    [41, 28, 9, 4, -0.15],
    [39, 35, 9, 4.5, 0.3],
    [32, 41, 8, 5, 0.8],
    [5, 33, 5, 7, 0.3],
  ])
    ell(b, x, y, p, q, PALE, { rot: t });
  fluff(b, 21, 34, 17, 11, 16, PALE, 3.4);
  path(
    b,
    [
      [30, 25],
      [34, 30],
      [33, 36],
    ],
    DUST[1],
    2,
  );
  path(
    b,
    [
      [10, 38],
      [14, 42],
      [20, 43],
    ],
    DUST[1],
    2,
  );
  path(
    b,
    [
      [24, 43],
      [29, 41],
      [31, 37],
    ],
    DUST[1],
    2,
  );
  // Thick forelegs, planted wide.
  for (const x of [10, 27]) {
    ell(b, x, 47, 5, 7.5, DUST);
    ell(b, x - 1, 52.3, 6.5, 3.4, PALE);
    for (const d of [-3, 0]) rect(b, x + d, 52, 1, 3, DUST[0]);
  }
  fluff(b, 19, 41, 9, 4, 9, PALE, 2.8);
  fluff(b, 20, 23, 13.5, 10.5, 15, DUST, 2.4);
  ell(b, 14, 12.5, 3.5, 3, PALE, { rot: -0.5 });
  ell(b, 19, 11, 4, 4, PALE);
  ell(b, 25, 12.5, 3.5, 3, PALE, { rot: 0.5 });
  face(b, 17, 24, 6);
  // Set brows, sloping in, over the top of each eye.
  for (let k = 0; k < 9; k++) {
    const y = 17 + (k >> 1);
    rect(b, 5 + k, y - 1, 1, 3, DUST[1]);
    set(b, 5 + k, y + 1, INK);
    rect(b, 29 - k, y - 1, 1, 3, DUST[1]);
    set(b, 29 - k, y + 1, INK);
  }
  return b;
}
// Backs: 58x50, seen from behind, facing away and to the right.
const backEar = (b: Sprite, x: number, y: number, rx: number, ry: number, rot: number) => {
  ell(b, x, y, rx, ry, DUST, { rot, seams: false });
  ell(b, x + rx * 0.55, y + 1, rx * 0.3, ry * 0.6, PINK, { rot, seams: false });
};
function ballBack() {
  const b = buf(58, 50);
  backEar(b, 22, 12, 5.5, 12, -0.12);
  backEar(b, 41, 12, 5.5, 12, 0.2);
  fluff(b, 30, 37, 22, 17, 20);
  rect(b, 49, 33, 3, 2, PINK[1]);
  fluff(b, 24, 44, 7, 6, 10, PALE, 2.8);
  return b;
}
function youngBack() {
  const b = buf(58, 50);
  backEar(b, 45, 10, 5, 11, 0.3);
  backEar(b, 29, 11, 5, 9, -0.2);
  ell(b, 22, 6, 7, 4.5, DUST, { rot: 0.5 });
  fluff(b, 37, 24, 14, 11, 15);
  rect(b, 49, 27, 3, 2, PINK[1]);
  fluff(b, 33, 37, 13, 5, 12, PALE, 3);
  fluff(b, 25, 46, 20, 11, 16);
  ell(b, 13, 50, 9, 9, DUST);
  fluff(b, 20, 43, 7.5, 7, 10, PALE, 3);
  return b;
}
function greatBack() {
  const b = buf(58, 50);
  backEar(b, 47, 10, 5.5, 11, 0.5);
  backEar(b, 33, 9, 5.5, 10, 0.05);
  fluff(b, 40, 21, 13, 10, 14);
  rect(b, 52, 24, 3, 2, PINK[1]);
  ell(b, 41, 11, 4, 3.5, PALE);
  ell(b, 35, 12, 3.5, 3, PALE);
  fluff(b, 26, 47, 23, 12, 18);
  ell(b, 10, 49, 9, 9, DUST);
  ell(b, 44, 49, 9, 9, DUST);
  // The mane from behind: a wide collar with locks falling down the back.
  for (const [x, y, p, q, t] of [
    [14, 37, 5, 8, 0.5],
    [23, 41, 5, 8, 0.2],
    [32, 42, 5, 8, -0.1],
    [42, 39, 5, 8, -0.4],
  ])
    ell(b, x, y, p, q, PALE, { rot: t });
  fluff(b, 31, 31, 18, 7, 16, PALE, 3.4);
  path(
    b,
    [
      [18, 31],
      [23, 35],
      [29, 35],
    ],
    DUST[1],
    2,
  );
  path(
    b,
    [
      [34, 35],
      [40, 34],
      [45, 30],
    ],
    DUST[1],
    2,
  );
  fluff(b, 25, 49, 4, 3, 7, PALE, 2);
  return b;
}

export const SHEETS = {
  dustkit: () => sheet("creatures", [[ball(), ballBack()]]),
  lopdust: () => sheet("creatures", [[young(), youngBack()]]),
  drifthare: () => sheet("creatures", [[great(), greatBack()]]),
};
