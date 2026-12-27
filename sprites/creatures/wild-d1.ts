// The Flur line, Sorbear, Hailstork and Frostwisp.
import {
  INK,
  WHITE,
  buf,
  get,
  set,
  rect,
  blit,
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

// A free-form shape in one light: shaded where the shape ends a few pixels down and right, and seamed on top of others.
function form(b: Sprite, draw: (m: Sprite) => void, [s, c]: string[], d = 3) {
  const m = buf(),
    old = b.p.slice();
  draw(m);
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      if (!get(m, x, y)) continue;
      const seam = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(
        ([i, j]) =>
          !get(m, x + i, y + j) &&
          x + i >= 0 &&
          x + i < b.w &&
          y + j >= 0 &&
          y + j < b.h &&
          old[(y + j) * b.w + x + i],
      );
      set(b, x, y, seam || !get(m, x + d, y + d) ? s : c);
    }
}
const shape = (b: Sprite, pts: Pt[], ramp: string[], d?: number) =>
  form(b, (m) => poly(m, pts, ramp[1]), ramp, d);
// Thick limb through pts.
const limb = (b: Sprite, pts: Pt[], w: number, r: string[], d = 2) =>
  form(
    b,
    (m) =>
      path(
        m,
        pts.map(([x, y]) => [x - w / 2, y - w / 2]),
        INK,
        w,
      ),
    r,
    d,
  );
const blush = (b: Sprite, x1: number, x2: number, y: number) => {
  for (const x of [x1, x2]) rect(b, x, y, 3, 2, "#f08ca8");
};
const smile = (b: Sprite, x: number, y: number) =>
  path(
    b,
    [
      [x - 2, y],
      [x, y + 1],
      [x + 2, y],
    ],
    INK,
  );

/* Flur line: Flurrit is white with pale-blue paper-snowflake ears; Rimestag turns slate-teal under icicles. */
const SNOW = ["#8cacdc", "#cce0fc"],
  FLAKE = ["#3c78c8", "#6cb0f0"],
  FUR = ["#8cacdc", "#cce0fc"],
  TEAL = ["#2c6870", "#468c90"],
  RUFF = ["#a8bcd0", "#e4ecf4"],
  ICE = ["#2ca0c0", "#80e4ec"],
  HOOF = ["#585868", "#7c7c8c"];

// A six-armed flake cut from one sheet: arms, a notch pair on each, a hole in the middle.
function flake(b: Sprite, cx: number, cy: number, r: number, w = 3, turn = -Math.PI / 2) {
  form(
    b,
    (m) => {
      for (let k = 0; k < 6; k++) {
        const a = turn + (k * Math.PI) / 3,
          at = (t: number, o = 0): Pt => [
            cx + Math.cos(a + o) * r * t - w / 2 + 0.5,
            cy + Math.sin(a + o) * r * t - w / 2 + 0.5,
          ];
        path(m, [at(0), at(1)], INK, w);
        for (const o of [-0.5, 0.5]) path(m, [at(0.52), at(0.88, o)], INK, 2);
      }
      ell(m, cx + 0.5, cy + 0.5, r * 0.42, r * 0.42, [INK, INK], { seams: false });
    },
    FLAKE,
    2,
  );
  rect(b, cx - 1, cy - 1, 3, 3, WHITE);
}

function flurrit() {
  const b = buf();
  // Puff tail, haunch, then the crouched body.
  ell(b, 45, 42, 5.5, 5.5, SNOW);
  ell(b, 34, 44, 11, 9, SNOW);
  ell(b, 40, 48, 8, 6.5, SNOW);
  // Snowflake ears on short stalks, one a little lower as it cocks its head.
  limb(
    b,
    [
      [21, 29],
      [14, 17],
    ],
    5,
    FUR,
  );
  limb(
    b,
    [
      [33, 29],
      [43, 19],
    ],
    5,
    FUR,
  );
  flake(b, 12, 12, 11);
  flake(b, 45, 15, 11, 3, -Math.PI / 3);
  // Big hind foot and two small forepaws.
  ell(b, 43, 53, 8, 2.8, SNOW);
  ell(b, 20, 52, 4.5, 3.5, SNOW);
  ell(b, 30, 52, 4.5, 3.5, SNOW);
  // Head, large for the body.
  ell(b, 26, 35, 13.5, 11.5, SNOW);
  ell(b, 25, 42, 7, 3.5, [WHITE, WHITE], { seams: false });
  eye(b, 17, 32, 4, 5);
  eye(b, 30, 32, 4, 5);
  blush(b, 14, 34, 39);
  rect(b, 24, 38, 3, 2, "#f08ca8");
  smile(b, 25, 41);
  return b;
}

// An icicle hanging point-down.
const icicle = (b: Sprite, x: number, y: number, len: number) => {
  shape(
    b,
    [
      [x, y],
      [x + 5, y],
      [x + 3, y + len],
      [x + 2, y + len],
    ],
    ICE,
    1,
  );
  line(b, x + 1, y + 1, x + 1, y + Math.floor(len / 2), WHITE);
};

function rimestag() {
  const b = buf();
  // Body turned away to the right, long legs, a white tuft of a tail.
  limb(
    b,
    [
      [41, 39],
      [46, 46],
      [45, 53],
    ],
    4,
    HOOF,
  );
  limb(
    b,
    [
      [32, 40],
      [33, 53],
    ],
    4,
    HOOF,
  );
  ell(b, 48, 31, 4.5, 6, RUFF, { rot: 0.6 });
  ell(b, 37, 37, 13, 9, TEAL);
  limb(
    b,
    [
      [43, 39],
      [50, 45],
      [50, 53],
    ],
    5,
    TEAL,
  );
  limb(
    b,
    [
      [19, 39],
      [16, 53],
    ],
    5,
    TEAL,
  );
  limb(
    b,
    [
      [28, 40],
      [28, 53],
    ],
    5,
    TEAL,
  );
  for (const [x, y] of [
    [13, 53],
    [25, 53],
    [47, 53],
  ])
    shape(
      b,
      [
        [x + 1, y - 1],
        [x + 6, y - 1],
        [x + 7, y + 3],
        [x, y + 3],
      ],
      HOOF,
      1,
    );
  // Antlers: a crown of two beams sweeping out and up, icicles hanging beneath.
  mirror(b, (h) => {
    icicle(h, 2, 10, 13);
    icicle(h, 9, 15, 11);
    icicle(h, 16, 18, 8);
    limb(
      h,
      [
        [26, 18],
        [19, 17],
        [11, 14],
        [4, 9],
        [2, 1],
      ],
      4,
      ICE,
    );
    limb(
      h,
      [
        [11, 14],
        [11, 3],
      ],
      3,
      ICE,
    );
    limb(
      h,
      [
        [19, 17],
        [19, 7],
      ],
      3,
      ICE,
    );
    path(
      h,
      [
        [4, 9],
        [8, 12],
      ],
      WHITE,
    );
  });
  // Neck, then the snow ruff.
  shape(
    b,
    [
      [22, 24],
      [36, 24],
      [39, 44],
      [20, 44],
    ],
    TEAL,
  );
  shape(
    b,
    [
      [18, 32],
      [24, 34],
      [29, 32],
      [34, 34],
      [40, 32],
      [38, 39],
      [41, 40],
      [35, 43],
      [36, 47],
      [31, 45],
      [29, 50],
      [26, 45],
      [21, 47],
      [22, 42],
      [17, 40],
      [20, 38],
    ],
    RUFF,
  );
  // Ears, then the long face.
  mirror(b, (h) => {
    shape(
      h,
      [
        [23, 22],
        [13, 19],
        [14, 23],
        [21, 27],
      ],
      TEAL,
      2,
    );
    line(h, 16, 21, 21, 23, RUFF[1], 2);
  });
  shape(
    b,
    [
      [24, 14],
      [34, 14],
      [38, 20],
      [37, 26],
      [33, 35],
      [25, 35],
      [21, 26],
      [20, 20],
    ],
    TEAL,
  );
  shape(
    b,
    [
      [25, 28],
      [33, 28],
      [33, 34],
      [31, 36],
      [27, 36],
      [25, 34],
    ],
    RUFF,
    2,
  );
  poly(
    b,
    [
      [29, 15],
      [32, 19],
      [29, 23],
      [26, 19],
    ],
    RUFF[1],
  );
  eye(b, 22, 23, 4, 4);
  eye(b, 32, 23, 4, 4);
  line(b, 22, 21, 25, 21, HOOF[0]);
  line(b, 32, 21, 35, 21, HOOF[0]);
  blush(b, 21, 34, 28);
  rect(b, 27, 29, 4, 2, INK);
  smile(b, 29, 33);
  return b;
}

/* Sorbear: a cream-white polar seal-bear with sea-teal flippers hauled out on an ice floe. */
const PELT = ["#ac9078", "#e0d0bc"],
  BELLY = ["#e4d4bc", "#fff6e4"],
  DEEP = ["#1c5874", "#2c809c"],
  TOP = ["#80ccd8", "#b4ecf0"],
  SIDE = ["#2c88a8", "#48b0c8"];

function sorbear() {
  const b = buf();
  // The floe: lit top and faceted sides.
  shape(
    b,
    [
      [2, 44],
      [8, 40],
      [48, 39],
      [56, 43],
      [54, 50],
      [46, 53],
      [37, 51],
      [27, 54],
      [16, 51],
      [5, 52],
    ],
    SIDE,
    2,
  );
  poly(
    b,
    [
      [2, 44],
      [8, 40],
      [48, 39],
      [56, 43],
      [50, 47],
      [40, 46],
      [30, 49],
      [18, 46],
      [7, 48],
    ],
    TOP[1],
  );
  path(
    b,
    [
      [3, 45],
      [7, 48],
      [18, 46],
      [30, 49],
      [40, 46],
      [50, 47],
      [55, 44],
    ],
    TOP[0],
  );
  for (const x of [18, 30, 40]) line(b, x, 49, x, 52, SIDE[0]);
  // Seal hindquarters sweeping up into a split tail fluke.
  shape(
    b,
    [
      [30, 21],
      [41, 23],
      [48, 30],
      [50, 38],
      [47, 44],
      [30, 45],
      [25, 34],
    ],
    PELT,
    4,
  );
  limb(
    b,
    [
      [45, 38],
      [50, 33],
      [50, 24],
    ],
    6,
    PELT,
  );
  shape(
    b,
    [
      [49, 27],
      [44, 23],
      [40, 15],
      [45, 15],
      [50, 19],
      [53, 12],
      [57, 11],
      [56, 20],
      [53, 26],
    ],
    DEEP,
    2,
  );
  for (const [x, y] of [
    [40, 28],
    [45, 33],
    [38, 24],
  ])
    rect(b, x, y, 2, 2, DEEP[1]);
  // Chest and foreflippers splayed on the ice.
  ell(b, 24, 35, 14, 10, PELT);
  ell(b, 22, 39, 9, 6, BELLY, { seams: false });
  shape(
    b,
    [
      [14, 34],
      [9, 40],
      [2, 43],
      [1, 47],
      [5, 46],
      [6, 48],
      [10, 46],
      [12, 47],
      [19, 42],
    ],
    DEEP,
    2,
  );
  shape(
    b,
    [
      [33, 34],
      [39, 40],
      [46, 43],
      [47, 47],
      [43, 46],
      [42, 48],
      [38, 46],
      [35, 47],
      [29, 42],
    ],
    DEEP,
    2,
  );
  // Bear head: round ears, heavy brow, broad muzzle and whiskers.
  ell(b, 10, 9, 5, 5, PELT);
  ell(b, 35, 9, 5, 5, PELT);
  ell(b, 10, 9, 2, 2, DEEP, { seams: false });
  ell(b, 35, 9, 2, 2, DEEP, { seams: false });
  ell(b, 22.5, 19, 15, 13, PELT);
  ell(b, 22, 25, 9, 6.5, BELLY, { seams: false });
  eye(b, 13, 15, 4, 5);
  eye(b, 28, 15, 4, 5);
  blush(b, 10, 32, 22);
  ell(b, 22.5, 22.5, 3.5, 2.5, [INK, INK], { seams: false });
  set(b, 21, 21, WHITE);
  line(b, 22, 24, 22, 26, INK);
  smile(b, 19, 27);
  smile(b, 25, 27);
  for (const s of [-1, 1])
    for (const [dx, dy] of [
      [9, 0],
      [8, 3],
    ])
      line(b, 22 + s * dx, 24 + dy, 22 + s * (dx + 5), 23 + dy * 1.5, PELT[0]);
  // A little snow cap off the floe.
  shape(
    b,
    [
      [16, 8],
      [19, 5],
      [23, 6],
      [26, 4],
      [29, 8],
      [25, 10],
      [22, 8],
      [19, 10],
    ],
    ["#80ccd8", "#b4ecf0"],
    2,
  );
  return b;
}

/* Hailstork: a black-and-white stork on one red leg, hailstones heaped on its back and crown. */
const PLUME = ["#9894ac", "#d0d0e0"],
  SOOT = ["#38282c", "#503c40"],
  RED = ["#b02c30", "#e85040"],
  HAIL = ["#68a4bc", "#b0e0e8"];

const stone = (b: Sprite, x: number, y: number, r: number) => {
  ell(b, x, y, r, r, HAIL);
  rect(b, x - r / 2, y - r / 2, 2, 2, WHITE);
};

function hailstork() {
  const b = buf();
  // Hail heaped high behind the shoulders.
  for (const [x, y, r] of [
    [33, 16, 5.5],
    [42, 17, 6.5],
    [50, 24, 5.5],
    [37, 24, 6],
    [46, 29, 6],
  ])
    stone(b, x, y, r);
  // Black flight feathers sweeping down into a fingered tail.
  shape(
    b,
    [
      [30, 26],
      [44, 29],
      [53, 34],
      [56, 45],
      [51, 42],
      [50, 48],
      [45, 43],
      [42, 47],
      [33, 40],
    ],
    SOOT,
  );
  // One leg to stand on, the other folded up.
  limb(
    b,
    [
      [29, 40],
      [29, 53],
    ],
    3,
    RED,
    1,
  );
  limb(
    b,
    [
      [29, 53],
      [21, 54],
    ],
    2,
    RED,
    1,
  );
  limb(
    b,
    [
      [29, 53],
      [36, 54],
    ],
    2,
    RED,
    1,
  );
  limb(
    b,
    [
      [35, 39],
      [42, 46],
      [34, 49],
    ],
    3,
    RED,
    1,
  );
  // Deep white body and a thick curved neck.
  ell(b, 31, 34, 13, 10, PLUME, { rot: 0.25 });
  limb(
    b,
    [
      [24, 33],
      [20, 24],
      [23, 15],
    ],
    8,
    PLUME,
  );
  // Folded black wing over the flank.
  shape(
    b,
    [
      [30, 29],
      [40, 28],
      [47, 33],
      [50, 41],
      [43, 38],
      [41, 42],
      [36, 39],
      [31, 37],
    ],
    SOOT,
  );
  path(
    b,
    [
      [34, 32],
      [43, 35],
      [47, 39],
    ],
    SOOT[0],
  );
  stone(b, 35, 28, 4);
  stone(b, 42, 30, 3.5);
  // Head, a crest of hailstones, and the long red bill angled down.
  stone(b, 23, 5, 4);
  stone(b, 30, 7, 3.5);
  stone(b, 17, 6, 3);
  ell(b, 21, 15, 10, 8.5, PLUME);
  shape(
    b,
    [
      [13, 15],
      [16, 21],
      [2, 33],
      [1, 31],
    ],
    RED,
    2,
  );
  line(b, 15, 9, 20, 10, SOOT[0]);
  eye(b, 17, 11, 4, 5);
  blush(b, 22, 22, 18);
  return b;
}

/* Frostwisp: a lavender ghost flame, mint frost ferns growing from its sides. */
const FERN = ["#2c9484", "#84dcc4"],
  FLAME = ["#8464b8", "#b89ce4"],
  CORE = ["#c4ace8", "#ecdcff"],
  GLOW = ["#34307c", "#5c58b8"];

// A feather of frost: a curving stem with barbs that shorten toward the tip.
function frond(b: Sprite, p: Pt[], len: number, ramp: string[], w = 3) {
  const pts: Pt[] = [];
  for (let i = 1; i < p.length; i++)
    for (let t = 0; t < 1; t += 0.05)
      pts.push([
        p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t,
        p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t,
      ]);
  pts.push(p[p.length - 1]);
  form(
    b,
    (m) => {
      path(
        m,
        p.map(([x, y]) => [x - 1, y - 1]),
        INK,
        w,
      );
      let gone = 0;
      for (let i = 1; i < pts.length - 1; i++) {
        gone += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (gone < 5) continue;
        gone = 0;
        const [x, y] = pts[i],
          a = Math.atan2(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0]),
          l = len * (1 - (0.65 * i) / pts.length);
        for (const s of [-0.9, 0.9])
          line(m, x - 1, y - 1, x + Math.cos(a + s) * l - 1, y + Math.sin(a + s) * l - 1, INK, 2);
      }
    },
    ramp,
    1,
  );
}

function frostwisp() {
  const b = buf();
  // Two pairs of ferns, lifted like arms.
  frond(
    b,
    [
      [21, 35],
      [10, 32],
      [5, 24],
      [7, 16],
      [12, 14],
    ],
    7,
    FERN,
  );
  frond(
    b,
    [
      [37, 35],
      [48, 32],
      [53, 24],
      [51, 16],
      [46, 14],
    ],
    7,
    FERN,
  );
  frond(
    b,
    [
      [21, 43],
      [11, 46],
      [4, 43],
      [2, 37],
    ],
    6,
    FERN,
  );
  frond(
    b,
    [
      [37, 43],
      [47, 46],
      [54, 43],
      [56, 37],
    ],
    6,
    FERN,
  );
  // The flame: a tall tongue leaning over, two lesser licks, a tail that wavers away below.
  shape(
    b,
    [
      [33, 1],
      [31, 7],
      [36, 13],
      [39, 19],
      [43, 15],
      [43, 24],
      [45, 33],
      [42, 42],
      [35, 47],
      [32, 49],
      [34, 52],
      [40, 53],
      [33, 55],
      [27, 52],
      [23, 47],
      [17, 42],
      [13, 33],
      [14, 24],
      [18, 28],
      [17, 17],
      [21, 10],
      [22, 19],
      [25, 13],
      [27, 6],
    ],
    FLAME,
    4,
  );
  shape(
    b,
    [
      [30, 15],
      [33, 22],
      [39, 30],
      [39, 38],
      [34, 44],
      [24, 44],
      [19, 38],
      [19, 31],
      [25, 24],
    ],
    CORE,
    2,
  );
  // Eyes.
  for (const x of [22, 32]) {
    rect(b, x, 29, 5, 6, GLOW[0]);
    rect(b, x + 1, 32, 3, 2, GLOW[1]);
    rect(b, x, 29, 2, 2, WHITE);
  }
  blush(b, 19, 37, 36);
  smile(b, 29, 38);
  // Sparks of cold drifting up.
  for (const [x, y] of [
    [10, 6],
    [47, 5],
    [53, 52],
    [7, 53],
  ])
    shape(
      b,
      [
        [x, y - 3],
        [x + 3, y],
        [x, y + 3],
        [x - 3, y],
      ],
      CORE,
      1,
    );
  return b;
}

/* Backs: 58x50, from behind and facing right. Bodies run to y=56 so the crop never shows a shaded edge. */
function flurritBack() {
  const b = buf(58, 50);
  limb(
    b,
    [
      [24, 27],
      [15, 17],
    ],
    6,
    FUR,
  );
  limb(
    b,
    [
      [38, 26],
      [45, 17],
    ],
    6,
    FUR,
  );
  flake(b, 14, 12, 12.5, 3);
  flake(b, 45, 14, 11, 3, -Math.PI / 3);
  ell(b, 29, 51, 21, 16, SNOW);
  ell(b, 8, 49, 8, 9, SNOW, { rot: 0.3 });
  ell(b, 49, 50, 8, 9, SNOW, { rot: -0.3 });
  // Muzzle and nose just past the cheek.
  ell(b, 45, 35, 5, 4, [WHITE, WHITE]);
  ell(b, 32, 32, 15, 12.5, SNOW);
  // The puff tail, nearest of all.
  ell(b, 21, 48, 8, 7.5, [SNOW[1], WHITE]);
  return b;
}

function rimestagBack() {
  const b = buf(58, 50);
  // Antlers from behind, icicles hanging under both beams.
  icicle(b, 4, 12, 12);
  icicle(b, 12, 17, 10);
  limb(
    b,
    [
      [32, 17],
      [23, 17],
      [14, 13],
      [6, 8],
      [3, 1],
    ],
    4,
    ICE,
  );
  limb(
    b,
    [
      [14, 13],
      [14, 2],
    ],
    3,
    ICE,
  );
  limb(
    b,
    [
      [23, 17],
      [23, 6],
    ],
    3,
    ICE,
  );
  icicle(b, 47, 13, 11);
  limb(
    b,
    [
      [39, 16],
      [45, 16],
      [51, 12],
      [54, 7],
      [55, 1],
    ],
    4,
    ICE,
  );
  limb(
    b,
    [
      [50, 13],
      [46, 3],
    ],
    3,
    ICE,
  );
  // Shoulders, neck and the ruff round it.
  ell(b, 36, 41, 15, 13, TEAL);
  shape(
    b,
    [
      [27, 23],
      [44, 23],
      [47, 44],
      [25, 44],
    ],
    TEAL,
  );
  shape(
    b,
    [
      [24, 31],
      [30, 34],
      [36, 32],
      [42, 34],
      [49, 31],
      [47, 38],
      [51, 40],
      [44, 42],
      [45, 47],
      [39, 44],
      [35, 49],
      [32, 44],
      [26, 46],
      [27, 41],
      [21, 39],
      [26, 36],
    ],
    RUFF,
  );
  // Muzzle tip, ears, the back of the head.
  shape(
    b,
    [
      [42, 19],
      [50, 22],
      [50, 27],
      [42, 28],
    ],
    RUFF,
    2,
  );
  shape(
    b,
    [
      [29, 21],
      [18, 19],
      [20, 24],
      [28, 27],
    ],
    TEAL,
    2,
  );
  shape(
    b,
    [
      [42, 20],
      [53, 18],
      [51, 23],
      [43, 26],
    ],
    TEAL,
    2,
  );
  ell(b, 35, 23, 10, 10, TEAL);
  // The rump, low and near, with its white tuft.
  ell(b, 18, 52, 18, 14, TEAL);
  ell(b, 4, 53, 6, 9, TEAL, { rot: 0.2 });
  ell(b, 32, 53, 6, 9, TEAL, { rot: -0.2 });
  ell(b, 13, 39, 5.5, 7, RUFF, { rot: -0.4 });
  return b;
}

function sorbearBack() {
  const b = buf(58, 50);
  // Shoulders and head ahead, one foreflipper out to the right.
  ell(b, 35, 37, 15, 14, PELT);
  shape(
    b,
    [
      [43, 34],
      [50, 40],
      [57, 43],
      [57, 48],
      [53, 46],
      [52, 49],
      [48, 46],
      [44, 48],
      [38, 41],
    ],
    DEEP,
    2,
  );
  ell(b, 21, 7, 6, 6, PELT);
  ell(b, 48, 7, 6, 6, PELT);
  ell(b, 49, 25, 7, 5.5, BELLY);
  ell(b, 35, 19, 17, 14.5, PELT);
  shape(
    b,
    [
      [27, 8],
      [30, 2],
      [35, 5],
      [39, 1],
      [43, 7],
      [39, 9],
      [35, 7],
      [30, 9],
    ],
    TOP,
    2,
  );
  // Hindquarters fill the foreground, the tail fluke raised on the near left.
  ell(b, 23, 52, 21, 17, PELT);
  limb(
    b,
    [
      [13, 46],
      [9, 37],
      [10, 28],
    ],
    7,
    PELT,
  );
  shape(
    b,
    [
      [9, 31],
      [4, 28],
      [0, 19],
      [5, 19],
      [10, 23],
      [14, 16],
      [19, 15],
      [18, 25],
      [13, 31],
    ],
    DEEP,
    2,
  );
  for (const [x, y] of [
    [18, 41],
    [27, 44],
    [33, 40],
    [14, 47],
    [23, 48],
  ])
    rect(b, x, y, 3, 2, DEEP[1]);
  // A lip of the floe at the bottom corners.
  shape(
    b,
    [
      [0, 46],
      [5, 45],
      [10, 50],
      [0, 56],
    ],
    TOP,
    2,
  );
  shape(
    b,
    [
      [40, 50],
      [46, 48],
      [57, 49],
      [57, 56],
      [40, 56],
    ],
    TOP,
    2,
  );
  return b;
}

function hailstorkBack() {
  const b = buf(58, 50);
  // Neck up to the head, bill poking right, hail crest.
  limb(
    b,
    [
      [34, 37],
      [41, 28],
      [39, 16],
    ],
    9,
    PLUME,
  );
  shape(
    b,
    [
      [45, 13],
      [49, 12],
      [57, 21],
      [57, 24],
      [46, 18],
    ],
    RED,
    2,
  );
  stone(b, 33, 6, 4.5);
  stone(b, 41, 5, 4);
  stone(b, 47, 8, 3);
  ell(b, 40, 14, 10, 9, PLUME);
  // White body, black wings folding over both flanks to the tail.
  ell(b, 27, 46, 22, 16, PLUME);
  shape(
    b,
    [
      [14, 32],
      [5, 37],
      [1, 47],
      [0, 56],
      [29, 56],
      [29, 45],
      [22, 35],
    ],
    SOOT,
  );
  shape(
    b,
    [
      [38, 33],
      [47, 37],
      [52, 45],
      [54, 56],
      [29, 56],
      [29, 45],
      [31, 38],
    ],
    SOOT,
  );
  path(
    b,
    [
      [7, 44],
      [14, 49],
      [16, 56],
    ],
    SOOT[0],
  );
  path(
    b,
    [
      [47, 44],
      [42, 49],
      [41, 56],
    ],
    SOOT[0],
  );
  // Hail heaped on its back.
  for (const [x, y, r] of [
    [16, 29, 6],
    [26, 28, 7],
    [35, 32, 5.5],
    [11, 37, 5.5],
    [21, 37, 7],
    [31, 39, 5.5],
  ])
    stone(b, x, y, r);
  return b;
}

function frostwispBack() {
  const b = buf(58, 50);
  // Near ferns are drawn apart and pasted on, so they stay lit where they cross the flame.
  const near = (p: Pt[], len: number) => {
    const h = buf(58, 50);
    frond(h, p, len, FERN);
    blit(b, h);
  };
  frond(
    b,
    [
      [20, 30],
      [9, 26],
      [5, 17],
      [8, 9],
      [14, 7],
    ],
    7,
    FERN,
  );
  frond(
    b,
    [
      [38, 32],
      [49, 30],
      [54, 23],
      [53, 15],
      [48, 12],
    ],
    7,
    FERN,
  );
  // The flame's tail trails behind and curls up.
  limb(
    b,
    [
      [22, 43],
      [13, 46],
      [6, 43],
      [3, 37],
      [6, 32],
      [11, 33],
      [11, 37],
    ],
    5,
    FLAME,
  );
  // The flame from behind, leaning away to the upper right.
  shape(
    b,
    [
      [48, 0],
      [46, 7],
      [49, 13],
      [47, 19],
      [50, 18],
      [46, 27],
      [47, 37],
      [44, 46],
      [40, 56],
      [21, 56],
      [16, 45],
      [15, 34],
      [17, 26],
      [13, 17],
      [20, 21],
      [20, 11],
      [26, 17],
      [31, 9],
      [39, 4],
    ],
    FLAME,
    5,
  );
  path(
    b,
    [
      [25, 38],
      [27, 27],
      [33, 17],
      [42, 7],
    ],
    FLAME[0],
    2,
  );
  near(
    [
      [24, 52],
      [20, 43],
      [12, 44],
      [5, 50],
    ],
    7,
  );
  near(
    [
      [32, 52],
      [36, 42],
      [46, 41],
      [54, 36],
      [52, 27],
    ],
    8,
  );
  for (const [x, y] of [
    [24, 4],
    [55, 6],
    [4, 22],
  ])
    shape(
      b,
      [
        [x, y - 3],
        [x + 3, y],
        [x, y + 3],
        [x - 3, y],
      ],
      CORE,
      1,
    );
  return b;
}

export const SHEETS = {
  flurrit: () => sheet("creatures", [[flurrit(), flurritBack()]]),
  rimestag: () => sheet("creatures", [[rimestag(), rimestagBack()]]),
  sorbear: () => sheet("creatures", [[sorbear(), sorbearBack()]]),
  hailstork: () => sheet("creatures", [[hailstork(), hailstorkBack()]]),
  frostwisp: () => sheet("creatures", [[frostwisp(), frostwispBack()]]),
};
