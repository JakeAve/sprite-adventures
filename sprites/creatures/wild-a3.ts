// The Puff line and the Flit line.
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
  eye,
  mirror,
  sheet,
  type Sprite,
  type Pt,
} from "../lib.ts";

const FLUFF = ["#b8c0e0", WHITE],
  GOLD = ["#e09420", "#ffd448"],
  LEAF = ["#1c5c48", "#2c8c70"],
  SEED = ["#5c3c3c", "#a87050"];
const PLUM = ["#6c2858", "#a8488c"],
  PINK = ["#e07868", "#ffac90"],
  FLAME = ["#cc5420", "#f8902c"],
  CREAM = ["#e8c49c", "#fff0d4"];

/* Puff line: one head of fluff, then a whole clock of it shedding seeds */
// Ragged ball of fluff; `gap` cuts a wedge (angles in radians, 0 = right, clockwise).
function clock(b: Sprite, cx: number, cy: number, R: number, n: number, gap?: [number, number]) {
  const pts: Pt[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI,
      r = gap && a > gap[0] && a < gap[1] ? R * 0.4 : i % 2 ? R - 4 : R;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  poly(b, pts, (x, y) => {
    const dx = x + 0.5 - cx,
      dy = y + 0.5 - cy,
      d = Math.hypot(dx, dy);
    return d > R - 4.5 || (dx * 0.6 + dy * 0.8 > R * 0.4 && d > R * 0.5) ? FLUFF[0] : FLUFF[1];
  });
}
// Seeds still attached: brown specks on pale spokes round the head.
function spokes(b: Sprite, cx: number, cy: number, r0: number, r1: number, list: number[]) {
  for (const a of list) {
    const c = Math.cos(a),
      s = Math.sin(a);
    line(b, cx + c * r0, cy + s * r0, cx + c * r1, cy + s * r1, FLUFF[0]);
    rect(b, cx + c * r0 - 0.5, cy + s * r0 - 0.5, 2, 2, SEED[1]);
  }
}
// A loose seed: fluffy canopy centred on (x,y), brown seed hanging below, swung by `tilt` pixels.
function seed(b: Sprite, x: number, y: number, tilt = 0) {
  line(b, x, y, x - tilt, y + 6, SEED[1]);
  rect(b, x - tilt, y + 6, 2, 3, SEED[0]);
  ell(b, x + 0.5, y + 1, 5.5, 4.5, ["#8894c0", FLUFF[0]], {
    clip: (_, j) => j < y + 1,
    seams: false,
  });
  for (const [i, j] of [
    [-6, 0],
    [-4, -4],
    [0, -6],
    [4, -4],
    [6, 0],
  ])
    rect(b, x + i, y + j, 1, 2, "#8894c0");
}

function puffseed() {
  const b = buf();
  seed(b, 49, 10, 2);
  line(b, 23, 44, 21, 51, LEAF[0], 2);
  line(b, 33, 44, 35, 51, LEAF[0], 2);
  ell(b, 19, 52, 6, 3, GOLD);
  ell(b, 37, 52, 6, 3, GOLD);
  ell(b, 28, 42, 7, 7, LEAF);
  clock(b, 28, 24, 20, 15);
  spokes(b, 28, 24, 13, 17, [-2.75, -2.25, -1.85, -1.25, -0.8, -0.3, 3.05, 0.25]);
  // Yellow bloom collar.
  for (const [x, y] of [
    [19, 40],
    [37, 40],
    [23, 42],
    [33, 42],
    [28, 43],
  ])
    ell(b, x, y, 3.5, 4.5, GOLD);
  eye(b, 19, 23, 4, 6);
  eye(b, 33, 23, 4, 6);
  rect(b, 15, 30, 4, 2, PINK[1]);
  rect(b, 37, 30, 4, 2, PINK[1]);
  path(
    b,
    [
      [26, 31],
      [28, 33],
      [30, 31],
    ],
    INK,
  );
  // Cowlick.
  path(
    b,
    [
      [28, 7],
      [29, 3],
      [33, 2],
    ],
    LEAF[1],
    2,
  );
  rect(b, 33, 1, 3, 3, GOLD[1]);
  return b;
}

function galeclock() {
  const b = buf();
  // Feet and long saw-toothed dandelion leaves, held out like wings.
  line(b, 20, 43, 18, 52, LEAF[0], 3);
  line(b, 29, 43, 31, 52, LEAF[0], 3);
  ell(b, 16, 53, 6, 3, GOLD);
  ell(b, 34, 53, 6, 3, GOLD);
  poly(
    b,
    [
      [22, 40],
      [1, 32],
      [6, 39],
      [1, 41],
      [10, 44],
      [7, 48],
      [22, 47],
    ],
    LEAF[1],
  );
  poly(
    b,
    [
      [22, 44],
      [10, 44],
      [7, 48],
      [22, 47],
    ],
    LEAF[0],
  );
  poly(
    b,
    [
      [28, 40],
      [52, 33],
      [46, 40],
      [54, 42],
      [43, 45],
      [47, 50],
      [28, 47],
    ],
    LEAF[1],
  );
  poly(
    b,
    [
      [28, 44],
      [43, 45],
      [47, 50],
      [28, 47],
    ],
    LEAF[0],
  );
  ell(b, 25, 42, 7, 9, LEAF);
  clock(b, 24, 22, 23, 18, [-1.35, 0.2]);
  spokes(b, 24, 22, 15, 20, [-2.9, -2.5, -2.1, -1.7, 0.45, 0.8, 2.45, 3.05]);
  // The clock face in the bare wedge's hub.
  ell(b, 24, 23, 11.5, 11, GOLD, { seams: false });
  ell(b, 24, 23, 9.5, 9, ["#e8c49c", "#fff0d4"], { seams: false });
  for (const [x, y, w, h] of [
    [23, 13, 2, 3],
    [23, 31, 2, 2],
    [13, 22, 3, 2],
    [32, 22, 3, 2],
  ])
    rect(b, x, y, w, h, GOLD[0]);
  eye(b, 18, 19, 3, 5);
  eye(b, 28, 19, 3, 5);
  line(b, 17, 16, 21, 18, INK);
  line(b, 31, 16, 28, 18, INK);
  path(
    b,
    [
      [21, 27],
      [24, 29],
      [28, 27],
    ],
    INK,
  );
  // Seeds blowing off the bite.
  seed(b, 38, 10, 2);
  seed(b, 50, 17, 3);
  seed(b, 49, 33, 1);
  return b;
}

/* Flit line: ears and wings first, then a cloak */
const face = (b: Sprite, x: number, y: number, rx: number, ry: number) =>
  ell(b, x, y, rx, ry, CREAM, { seams: false });
function flitmouse() {
  const b = buf();
  mirror(b, (h) => {
    // Wing: thumb claw, then scalloped membrane.
    poly(
      h,
      [
        [24, 34],
        [11, 26],
        [3, 31],
        [1, 45],
        [6, 41],
        [9, 46],
        [13, 42],
        [17, 47],
        [20, 43],
        [25, 45],
      ],
      PLUM[1],
    );
    poly(
      h,
      [
        [24, 39],
        [11, 33],
        [3, 39],
        [1, 45],
        [6, 41],
        [9, 46],
        [13, 42],
        [17, 47],
        [20, 43],
        [25, 45],
      ],
      PLUM[0],
    );
    path(
      h,
      [
        [24, 34],
        [11, 26],
        [3, 31],
      ],
      PINK[1],
    );
    rect(h, 10, 23, 2, 3, CREAM[1]);
    // Huge ear.
    poly(
      h,
      [
        [18, 32],
        [9, 3],
        [13, 2],
        [28, 24],
      ],
      PLUM[1],
    );
    poly(
      h,
      [
        [20, 28],
        [12, 7],
        [14, 7],
        [25, 24],
      ],
      PINK[1],
    );
    poly(
      h,
      [
        [20, 28],
        [12, 7],
        [19, 21],
        [23, 27],
      ],
      PINK[0],
    );
    rect(h, 22, 45, 3, 6, PINK[0]);
    rect(h, 20, 50, 5, 3, PINK[1]);
  });
  ell(b, 29, 34, 11, 12, PLUM);
  face(b, 25, 33, 5, 5.5);
  face(b, 33, 33, 5, 5.5);
  face(b, 29, 37, 6, 4);
  eye(b, 23, 30, 4, 5);
  eye(b, 32, 30, 4, 5);
  rect(b, 28, 36, 2, 2, PINK[0]);
  line(b, 26, 39, 31, 39, INK);
  set(b, 26, 40, WHITE);
  set(b, 31, 40, WHITE);
  return b;
}

function gloambat() {
  const b = buf();
  mirror(b, (h) => {
    // Cloak: high shoulder hooks, deep scalloped hem, orange lining.
    poly(
      h,
      [
        [29, 23],
        [20, 23],
        [9, 15],
        [7, 24],
        [5, 34],
        [0, 52],
        [5, 46],
        [10, 54],
        [15, 46],
        [20, 54],
        [25, 47],
        [29, 53],
      ],
      PLUM[1],
    );
    poly(
      h,
      [
        [29, 26],
        [20, 26],
        [11, 21],
        [10, 28],
        [8, 37],
        [5, 46],
        [10, 49],
        [15, 42],
        [20, 49],
        [25, 43],
        [29, 48],
      ],
      FLAME[1],
    );
    poly(
      h,
      [
        [29, 29],
        [22, 27],
        [17, 43],
        [20, 49],
        [25, 43],
        [29, 48],
      ],
      FLAME[0],
    );
    path(
      h,
      [
        [7, 43],
        [10, 47],
        [15, 40],
        [20, 46],
      ],
      FLAME[0],
      2,
    );
    for (const [x, y] of [
      [10, 50],
      [20, 49],
    ])
      path(
        h,
        [
          [18, 27],
          [x, y],
        ],
        PLUM[0],
        2,
      );
    path(
      h,
      [
        [21, 23],
        [9, 15],
        [7, 24],
        [5, 34],
        [1, 50],
      ],
      PLUM[0],
      2,
    );
    poly(
      h,
      [
        [8, 17],
        [5, 9],
        [7, 9],
        [12, 17],
      ],
      CREAM[1],
    );
    // Ear.
    poly(
      h,
      [
        [20, 18],
        [15, 0],
        [19, 1],
        [28, 11],
      ],
      PLUM[1],
    );
    poly(
      h,
      [
        [21, 15],
        [17, 4],
        [25, 11],
      ],
      FLAME[1],
    );
  });
  // Body, fur ruff and head.
  ell(b, 29, 35, 7, 12, PLUM);
  poly(
    b,
    [
      [19, 26],
      [39, 26],
      [37, 31],
      [34, 29],
      [32, 35],
      [29, 31],
      [26, 35],
      [24, 29],
      [21, 31],
    ],
    CREAM[1],
  );
  ell(b, 29, 18, 11, 10, PLUM);
  face(b, 25, 19, 5, 4.5);
  face(b, 33, 19, 5, 4.5);
  face(b, 29, 23, 5, 3.5);
  // Half-lidded amber eyes.
  for (const x of [22, 32]) {
    rect(b, x, 17, 4, 4, INK);
    rect(b, x + 1, 18, 2, 2, GOLD[1]);
  }
  line(b, 21, 15, 26, 17, PLUM[0], 2);
  line(b, 36, 15, 31, 17, PLUM[0], 2);
  rect(b, 28, 21, 2, 2, PLUM[0]);
  path(
    b,
    [
      [26, 24],
      [29, 25],
      [32, 24],
    ],
    INK,
  );
  set(b, 26, 25, WHITE);
  set(b, 32, 25, WHITE);
  rect(b, 24, 46, 3, 7, PINK[0]);
  rect(b, 31, 46, 3, 7, PINK[0]);
  rect(b, 22, 52, 5, 3, PINK[1]);
  rect(b, 31, 52, 5, 3, PINK[1]);
  return b;
}

/* Backs: 58x50, facing away and to the right, cropped at the waist */
const back = () => buf(58, 50);
function puffseedBack() {
  const b = back();
  seed(b, 6, 12, -2);
  ell(b, 27, 50, 13, 11, LEAF);
  clock(b, 29, 24, 24, 15);
  // Seen from behind: every seed stalk runs back into the green cup on the stem.
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI + (i / 11) * Math.PI * 2 + 0.15,
      x = 29 + Math.cos(a) * 19,
      y = 26 + Math.sin(a) * 18;
    line(b, 29, 27, x, y, FLUFF[0]);
    rect(b, x - 1, y - 1, 2, 2, SEED[1]);
  }
  line(b, 27, 28, 27, 45, LEAF[0], 2);
  line(b, 29, 28, 29, 45, LEAF[1], 2);
  // Pointed bracts, curling out from the cup.
  for (const [x, y, c] of [
    [14, 20, 1],
    [24, 14, 1],
    [37, 15, 1],
    [45, 24, 0],
    [41, 36, 0],
    [15, 35, 1],
  ] as const)
    poly(
      b,
      [
        [29 + (y - 27) * 0.3, 27 - (x - 29) * 0.3],
        [x, y],
        [29 - (y - 27) * 0.3, 27 + (x - 29) * 0.3],
      ],
      LEAF[c],
    );
  ell(b, 29, 27, 7, 6.5, LEAF, { seams: false });
  for (const [x, y] of [
    [12, 42],
    [45, 42],
    [17, 46],
    [40, 46],
    [23, 48],
    [34, 48],
    [29, 49],
  ])
    ell(b, x, y, 4.5, 5.5, GOLD);
  path(
    b,
    [
      [29, 3],
      [31, 0],
      [35, 0],
    ],
    LEAF[1],
    2,
  );
  rect(b, 35, 0, 3, 3, GOLD[1]);
  return b;
}
function galeclockBack() {
  const b = back();
  // Leaves spread either side, running off the bottom.
  poly(
    b,
    [
      [24, 46],
      [0, 31],
      [6, 40],
      [0, 43],
      [9, 46],
      [5, 50],
      [24, 50],
    ],
    LEAF[1],
  );
  poly(
    b,
    [
      [24, 48],
      [9, 46],
      [5, 50],
      [24, 50],
    ],
    LEAF[0],
  );
  poly(
    b,
    [
      [34, 46],
      [58, 31],
      [52, 40],
      [58, 43],
      [49, 46],
      [53, 50],
      [34, 50],
    ],
    LEAF[1],
  );
  poly(
    b,
    [
      [34, 48],
      [49, 46],
      [53, 50],
      [34, 50],
    ],
    LEAF[0],
  );
  ell(b, 29, 49, 10, 11, LEAF);
  clock(b, 31, 23, 25, 18, [-3.05, -1.75]);
  spokes(b, 31, 23, 17, 22, [-1.35, -0.95, -0.55, -0.15, 0.3, 0.75, 2.2, 2.6, 2.95]);
  // The back of the watch: gold case, winding stem and hinge.
  rect(b, 29, 6, 5, 6, GOLD[0]);
  rect(b, 28, 4, 7, 3, GOLD[1]);
  ell(b, 30, 23, 13, 12.5, GOLD, { seams: false });
  ell(b, 30, 23, 9.5, 9, ["#e09420", "#f4bc30"], { seams: false });
  ell(b, 29.5, 22.5, 6, 5.5, GOLD, { seams: false });
  rect(b, 29, 22, 3, 3, GOLD[0]);
  seed(b, 7, 9, -3);
  seed(b, 6, 28, -2);
  return b;
}

function flitmouseBack() {
  const b = back();
  mirror(b, (h) => {
    // Dark membrane stretched between pink finger bones.
    poly(
      h,
      [
        [24, 31],
        [10, 21],
        [0, 28],
        [0, 49],
        [5, 42],
        [9, 50],
        [14, 43],
        [19, 50],
        [26, 46],
      ],
      PLUM[0],
    );
    path(
      h,
      [
        [25, 33],
        [10, 21],
        [0, 28],
      ],
      PINK[1],
      2,
    );
    for (const [x, y] of [
      [0, 47],
      [8, 49],
      [19, 48],
    ])
      line(h, 10, 22, x, y, PINK[0], 2);
    rect(h, 9, 17, 2, 4, CREAM[1]);
    // Huge ear: furred back, pink showing round the cupped edge.
    poly(
      h,
      [
        [18, 28],
        [7, 0],
        [13, 0],
        [29, 19],
      ],
      PINK[1],
    );
    poly(
      h,
      [
        [20, 26],
        [10, 4],
        [13, 4],
        [26, 20],
      ],
      PLUM[1],
    );
  });
  ell(b, 29, 48, 12, 15, PLUM);
  ell(b, 29, 29, 13.5, 12, PLUM);
  poly(
    b,
    [
      [41, 29],
      [46, 33],
      [41, 36],
    ],
    CREAM[1],
  );
  rect(b, 44, 32, 2, 2, PINK[0]);
  // Ruffled nape and a pink tail down the middle.
  poly(
    b,
    [
      [21, 37],
      [25, 39],
      [29, 36],
      [33, 39],
      [37, 37],
      [33, 44],
      [29, 41],
      [25, 44],
    ],
    PLUM[0],
  );
  path(
    b,
    [
      [29, 44],
      [29, 49],
    ],
    PINK[1],
    2,
  );
  return b;
}
function gloambatBack() {
  const b = back();
  mirror(b, (h) => {
    // Orange lining flares out past the sides and under the scalloped hem.
    poly(
      h,
      [
        [29, 23],
        [19, 22],
        [7, 13],
        [4, 24],
        [2, 36],
        [0, 50],
        [29, 50],
      ],
      FLAME[1],
    );
    poly(
      h,
      [
        [29, 23],
        [19, 22],
        [9, 16],
        [9, 27],
        [7, 38],
        [6, 48],
        [11, 43],
        [15, 49],
        [20, 43],
        [24, 49],
        [29, 44],
      ],
      PLUM[0],
    );
    for (const [x, y] of [
      [9, 42],
      [17, 45],
      [26, 45],
    ])
      poly(
        h,
        [
          [19, 24],
          [x - 3, y],
          [x + 2, y - 3],
        ],
        PLUM[1],
      );
    poly(
      h,
      [
        [6, 15],
        [2, 6],
        [5, 6],
        [11, 15],
      ],
      CREAM[1],
    );
    // Ear with its orange cupped edge.
    poly(
      h,
      [
        [19, 18],
        [13, 0],
        [18, 1],
        [29, 11],
      ],
      FLAME[1],
    );
    poly(
      h,
      [
        [21, 17],
        [16, 4],
        [19, 5],
        [26, 12],
      ],
      PLUM[1],
    );
  });
  poly(
    b,
    [
      [15, 24],
      [43, 24],
      [41, 30],
      [37, 28],
      [34, 34],
      [29, 30],
      [24, 34],
      [21, 28],
      [17, 30],
    ],
    CREAM[1],
  );
  ell(b, 29, 18, 13, 11.5, PLUM);
  poly(
    b,
    [
      [40, 19],
      [46, 23],
      [40, 26],
    ],
    CREAM[1],
  );
  return b;
}

export const SHEETS = {
  puffseed: () => sheet("creatures", [[puffseed(), puffseedBack()]]),
  galeclock: () => sheet("creatures", [[galeclock(), galeclockBack()]]),
  flitmouse: () => sheet("creatures", [[flitmouse(), flitmouseBack()]]),
  gloambat: () => sheet("creatures", [[gloambat(), gloambatBack()]]),
};
