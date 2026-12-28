// Filamite, a firefly with a light bulb for a tail.
import {
  INK,
  WHITE,
  buf,
  set,
  rect,
  line,
  path,
  poly,
  ell,
  mirror,
  sheet,
  type Pt,
  type Sprite,
} from "../lib.ts";

const HOOD = ["#b03448", "#ec6470"],
  SHELL = ["#3c74a4", "#64a8d0"],
  GLOW = ["#e0b020", "#fff07c"],
  HOT = "#fffcd8",
  METAL = ["#7c86a8", "#ccd6e8"],
  WING = ["#a0bce0", "#e4f0fc"];
const feeler = (b: Sprite, pts: Pt[]) => {
  path(b, pts, SHELL[0], 2);
  const [x, y] = pts.at(-1)!;
  ell(b, x + 1, y + 1, 2.5, 2.5, GLOW, { seams: false });
};
function body(b: Sprite) {
  mirror(b, (h) => {
    ell(h, 12, 33, 12, 5, WING, { rot: 0.5 });
    poly(
      h,
      [
        [25, 24],
        [17, 14],
        [5, 9],
        [1, 14],
        [5, 24],
        [14, 30],
        [25, 30],
      ],
      SHELL[1],
    );
    poly(
      h,
      [
        [25, 30],
        [14, 30],
        [5, 24],
        [2, 17],
        [12, 25],
        [25, 27],
      ],
      SHELL[0],
    );
    line(h, 8, 13, 20, 24, HOOD[1], 2);
  });
  ell(b, 29, 43, 12.5, 12, GLOW);
  ell(b, 29, 44, 8, 7.5, [HOT, HOT], { seams: false });
  path(
    b,
    [
      [25, 35],
      [25, 43],
      [27, 40],
      [29, 45],
      [31, 40],
      [33, 43],
      [33, 35],
    ],
    HOOD[0],
  );
  rect(b, 22, 27, 15, 7, METAL[1]);
  for (const y of [28, 31]) rect(b, 22, y, 15, 1, METAL[0]);
  rect(b, 34, 27, 3, 7, METAL[0]);
}

function filamite() {
  const b = buf();
  body(b);
  feeler(b, [
    [24, 8],
    [21, 3],
    [16, 1],
  ]);
  feeler(b, [
    [33, 8],
    [36, 3],
    [40, 1],
  ]);
  ell(b, 29, 17, 12, 10, HOOD);
  mirror(b, (h) => {
    ell(h, 20, 17, 5, 6, GLOW, { seams: false });
    ell(h, 20, 17, 3.7, 4.7, [INK, INK], { seams: false });
    rect(h, 18, 14, 2, 2, WHITE);
    set(h, 21, 19, SHELL[1]);
  });
  rect(b, 28, 8, 2, 5, HOOD[0]);
  path(
    b,
    [
      [27, 23],
      [26, 25],
      [27, 26],
    ],
    INK,
  );
  path(
    b,
    [
      [30, 23],
      [31, 25],
      [30, 26],
    ],
    INK,
  );
  return b;
}

// From behind, facing away to the right: wing covers up, bulb nearest us.
function filamiteBack() {
  const b = buf(58, 50);
  feeler(b, [
    [30, 9],
    [28, 4],
    [24, 1],
  ]);
  feeler(b, [
    [38, 9],
    [42, 4],
    [46, 1],
  ]);
  ell(b, 30, 28, 8, 6, SHELL, { seams: false });
  ell(b, 46, 14, 4, 5.5, GLOW, { seams: false });
  ell(b, 47, 14, 2.5, 4, [INK, INK], { seams: false });
  ell(b, 34, 16, 11.5, 10, HOOD);
  rect(b, 35, 7, 2, 7, HOOD[0]);
  ell(b, 11, 34, 12, 5.5, WING, { rot: 0.45 });
  ell(b, 48, 35, 10, 5, WING, { rot: -0.45 });
  poly(
    b,
    [
      [29, 27],
      [19, 14],
      [6, 7],
      [0, 13],
      [4, 25],
      [15, 33],
      [28, 33],
    ],
    SHELL[1],
  );
  poly(
    b,
    [
      [28, 33],
      [15, 33],
      [4, 25],
      [1, 17],
      [13, 27],
      [28, 30],
    ],
    SHELL[0],
  );
  line(b, 7, 12, 22, 26, HOOD[1], 2);
  poly(
    b,
    [
      [31, 27],
      [41, 17],
      [52, 12],
      [57, 17],
      [54, 27],
      [45, 33],
      [32, 33],
    ],
    SHELL[1],
  );
  poly(
    b,
    [
      [32, 33],
      [45, 33],
      [54, 27],
      [57, 19],
      [46, 28],
      [32, 30],
    ],
    SHELL[0],
  );
  line(b, 51, 16, 38, 27, HOOD[1], 2);
  rect(b, 20, 27, 19, 8, METAL[1]);
  for (const y of [29, 32]) rect(b, 20, y, 19, 1, METAL[0]);
  rect(b, 35, 27, 4, 8, METAL[0]);
  ell(b, 29, 48, 17, 14, GLOW, { seams: false });
  ell(b, 28, 48, 11, 10, [HOT, HOT], { seams: false });
  path(
    b,
    [
      [24, 36],
      [24, 46],
      [27, 42],
      [29, 48],
      [31, 42],
      [34, 46],
      [34, 36],
    ],
    HOOD[0],
  );
  return b;
}

export const SHEETS = {
  filamite: () => sheet("creatures", [[filamite(), filamiteBack()]]),
};
