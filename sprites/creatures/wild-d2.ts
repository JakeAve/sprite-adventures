// The Ribbon dragon line and Kilnewt.
import {
  INK,
  WHITE,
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
  type Pt,
} from "../lib.ts";

const blush = (b: Sprite, x1: number, x2: number, y: number) => {
  for (const x of [x1, x2]) rect(b, x, y, 3, 2, "#f4848c");
};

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

// A flat ribbon along a smooth curve. `nib` is half the ribbon's width as a fixed vector, like a broad pen:
// where the curve runs along the nib the strip pinches into a fold and turns over to show its other face.
function ribbon(b: Sprite, p: Pt[], nib: Pt, front: string[], back: string[]) {
  const pts: Pt[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i],
      c = p[i],
      d = p[i + 1],
      e = p[i + 2] ?? d;
    for (let t = 0; t < 1; t += 0.05) {
      const f = (k: 0 | 1) =>
        0.5 *
        (2 * c[k] +
          (d[k] - a[k]) * t +
          (2 * a[k] - 5 * c[k] + 4 * d[k] - e[k]) * t * t +
          (3 * c[k] - a[k] - 3 * d[k] + e[k]) * t * t * t);
      pts.push([f(0), f(1)]);
    }
  }
  pts.push(p[p.length - 1]);
  const side = (i: number) =>
    (pts[i + 1][0] - pts[i][0]) * nib[1] - (pts[i + 1][1] - pts[i][1]) * nib[0] >= 0;
  for (let i = 0, j = 0; i < pts.length - 1; i = j) {
    const s = side(i);
    for (j = i + 1; j < pts.length - 1 && side(j) === s; j++);
    form(
      b,
      (m) => {
        for (let k = i; k < j; k++) {
          const [x, y] = pts[k],
            [u, v] = pts[k + 1],
            c = (s ? front : back)[1];
          poly(
            m,
            [
              [x - nib[0], y - nib[1]],
              [x + nib[0], y + nib[1]],
              [u + nib[0], v + nib[1]],
              [u - nib[0], v - nib[1]],
            ],
            c,
          );
          ell(m, x, y, 1.6, 1.6, [c, c], { seams: false });
        }
      },
      s ? front : back,
      2,
    );
  }
}

const CORAL = ["#cc4c5c", "#ff8474"],
  PETAL = ["#e89488", "#ffd4c4"],
  PEARL = ["#b8b4d8", "#fff6e4"],
  GOLD = ["#d89420", "#ffd048"],
  RED = ["#a82c34", "#e4483c"];

const pearl = (b: Sprite, x: number, y: number, r: number) => {
  ell(b, x, y, r, r, PEARL);
  rect(b, x - r * 0.5, y - r * 0.5, 2, 2, WHITE);
};

/* Ribbling: a little head on a short strip of ribbon, folded twice, with a notched end. */
function ribbling() {
  const b = buf();
  // A zigzag of ribbon: each turn flips it to its other face.
  ribbon(
    b,
    [
      [31, 34],
      [24, 39],
      [14, 40],
      [13, 42],
      [23, 44],
      [37, 45],
      [40, 47],
      [34, 50],
      [24, 52],
    ],
    [0.5, -4],
    CORAL,
    PETAL,
  );
  // Swallowtail end, flicked up.
  ribbon(
    b,
    [
      [25, 52],
      [38, 54],
      [47, 50],
      [49, 43],
    ],
    [3.5, 1.5],
    CORAL,
    PETAL,
  );
  shape(
    b,
    [
      [45, 46],
      [44, 33],
      [49, 38],
      [55, 33],
      [53, 46],
    ],
    CORAL,
    2,
  );
  // Two short ribbon tufts on the crown.
  shape(
    b,
    [
      [23, 18],
      [13, 9],
      [17, 9],
      [16, 5],
      [27, 15],
    ],
    PETAL,
    2,
  );
  shape(
    b,
    [
      [31, 15],
      [40, 6],
      [40, 10],
      [45, 11],
      [35, 20],
    ],
    PETAL,
    2,
  );
  ell(b, 28, 26, 12, 11, CORAL);
  ell(b, 28, 31, 7, 4.5, PETAL, { seams: false });
  eye(b, 20, 21, 4, 6);
  eye(b, 33, 21, 4, 6);
  blush(b, 17, 37, 29);
  path(
    b,
    [
      [26, 31],
      [27, 32],
      [29, 32],
      [30, 31],
    ],
    INK,
  );
  return b;
}

/* Ribbonaga: a tall loop of ribbon over the head, a long coil below, a pearl held in front. */
function ribbonaga() {
  const b = buf();
  // The great loop behind.
  ribbon(
    b,
    [
      [27, 36],
      [11, 30],
      [5, 17],
      [13, 5],
      [29, 3],
      [45, 6],
      [52, 18],
      [46, 31],
      [31, 36],
    ],
    [3, -2.5],
    CORAL,
    PETAL,
  );
  // Lower coil running out to the tail.
  ribbon(
    b,
    [
      [28, 33],
      [29, 40],
      [18, 42],
      [9, 46],
      [15, 52],
      [30, 48],
      [42, 44],
      [50, 48],
      [47, 53],
    ],
    [1.5, -5],
    CORAL,
    PETAL,
  );
  shape(
    b,
    [
      [46, 49],
      [56, 44],
      [53, 49],
      [57, 54],
      [46, 55],
    ],
    CORAL,
    2,
  );
  // Head with the two crown tufts, longer now.
  mirror(b, (h) => {
    shape(
      h,
      [
        [22, 17],
        [13, 13],
        [16, 12],
        [13, 8],
        [27, 13],
      ],
      PETAL,
      2,
    );
  });
  ell(b, 29, 23, 11, 10, CORAL);
  ell(b, 29, 28, 7, 4, PETAL, { seams: false });
  poly(
    b,
    [
      [29, 13],
      [32, 17],
      [29, 20],
      [26, 17],
    ],
    GOLD[1],
  );
  eye(b, 21, 19, 4, 5);
  eye(b, 33, 19, 4, 5);
  blush(b, 19, 36, 26);
  path(
    b,
    [
      [26, 28],
      [28, 29],
      [30, 29],
      [32, 28],
    ],
    INK,
  );
  // Pearl, cupped by two curled ribbon ends.
  pearl(b, 29, 38, 6);
  mirror(b, (h) => {
    shape(
      h,
      [
        [20, 33],
        [23, 34],
        [23, 41],
        [28, 43],
        [28, 46],
        [21, 44],
        [19, 39],
      ],
      CORAL,
      2,
    );
  });
  return b;
}

/* Festivern: Ribbonaga's ribbon grown into a great festival streamer, coiling in S bends, with a maned and antlered head. */
function festivern() {
  const b = buf();
  // Tail: three long festival streamers flicked out of the last bend.
  shape(
    b,
    [
      [45, 41],
      [50, 31],
      [57, 23],
      [55, 30],
      [57, 35],
      [49, 45],
    ],
    GOLD,
  );
  shape(
    b,
    [
      [45, 43],
      [57, 40],
      [53, 45],
      [57, 50],
      [46, 47],
    ],
    RED,
  );
  shape(
    b,
    [
      [44, 44],
      [52, 55],
      [47, 52],
      [43, 55],
      [42, 46],
    ],
    GOLD,
    2,
  );
  // The long body: one open S after another, thick at the neck and tapering to the tail.
  const way: Pt[] = [
      [20, 19],
      [29, 9],
      [42, 7],
      [50, 14],
      [47, 24],
      [35, 27],
      [19, 29],
      [8, 36],
      [8, 45],
      [18, 50],
      [31, 50],
      [40, 45],
      [47, 42],
    ],
    pts: [number, number, number][] = [];
  for (let i = 0; i < way.length - 1; i++) {
    const a = way[i - 1] ?? way[i],
      c = way[i],
      d = way[i + 1],
      e = way[i + 2] ?? d;
    for (let t = 0; t < 1; t += 0.05) {
      const f = (k: 0 | 1) =>
        0.5 *
        (2 * c[k] +
          (d[k] - a[k]) * t +
          (2 * a[k] - 5 * c[k] + 4 * d[k] - e[k]) * t * t +
          (3 * c[k] - a[k] - 3 * d[k] + e[k]) * t * t * t);
      pts.push([f(0), f(1), 6.5 - (3.8 * (i + t)) / (way.length - 1)]);
    }
  }
  // Gold flame fins along the back, swept toward the tail.
  for (let i = 30; i < pts.length - 20; i += 22) {
    const [x, y, r] = pts[i],
      [u, v] = pts[i + 8],
      n = Math.hypot(u - x, v - y),
      tx = (u - x) / n,
      ty = (v - y) / n,
      nx = ty,
      ny = -tx;
    shape(
      b,
      [
        [x + nx * (r - 2) - tx * 3, y + ny * (r - 2) - ty * 3],
        [x + nx * (r + 4) + tx * 3, y + ny * (r + 4) + ty * 3],
        [x + nx * (r - 2) + tx * 4, y + ny * (r - 2) + ty * 4],
      ],
      GOLD,
      1,
    );
  }
  form(
    b,
    (m) => {
      for (const [x, y, r] of pts) ell(m, x, y, r, r, RED, { seams: false });
    },
    RED,
  );
  // Gold belly plates on the underside of each bend.
  for (let i = 12; i < pts.length - 4; i += 7) {
    const [x, y, r] = pts[i],
      [u, v] = pts[i + 2],
      n = Math.hypot(u - x, v - y),
      nx = -(v - y) / n,
      ny = (u - x) / n;
    line(b, x + nx * r * 0.2, y + ny * r * 0.2, x + nx * (r - 1.5), y + ny * (r - 1.5), GOLD[1], 2);
  }
  // Mane: a ruff of pointed gold streamers around the head.
  shape(
    b,
    [
      [13, 8],
      [1, 9],
      [7, 13],
      [0, 17],
      [7, 20],
      [1, 28],
      [10, 25],
      [11, 32],
      [18, 26],
      [27, 29],
      [28, 23],
      [36, 23],
      [29, 18],
      [34, 12],
      [25, 9],
    ],
    GOLD,
  );
  // Antlers.
  for (const d of [-1, 1]) {
    const x = (n: number) => 19 + d * n - (d < 0 ? 1 : 0);
    path(
      b,
      [
        [x(4), 8],
        [x(9), 5],
        [x(9), 0],
      ],
      GOLD[1],
      2,
    );
    path(
      b,
      [
        [x(8), 5],
        [x(14), 3],
      ],
      GOLD[1],
      2,
    );
  }
  // Cheek frills.
  shape(
    b,
    [
      [11, 13],
      [1, 12],
      [5, 16],
      [0, 21],
      [12, 21],
    ],
    GOLD,
    2,
  );
  shape(
    b,
    [
      [27, 13],
      [36, 19],
      [31, 19],
      [34, 24],
      [25, 21],
    ],
    GOLD,
    2,
  );
  // Head: heavy brow, long pale muzzle, gold crest.
  ell(b, 19, 15, 11, 9, RED);
  shape(
    b,
    [
      [19, 3],
      [23, 9],
      [19, 13],
      [15, 9],
    ],
    GOLD,
    2,
  );
  rect(b, 18, 7, 1, 2, WHITE);
  ell(b, 19, 22, 8.5, 6, ["#e8b470", "#ffe4b0"]);
  eye(b, 11, 13, 4, 5);
  eye(b, 23, 13, 4, 5);
  line(b, 9, 10, 16, 12, GOLD[1], 2);
  line(b, 22, 12, 28, 10, GOLD[1], 2);
  rect(b, 16, 19, 2, 1, RED[0]);
  rect(b, 21, 19, 2, 1, RED[0]);
  path(
    b,
    [
      [14, 22],
      [16, 24],
      [22, 24],
      [24, 22],
    ],
    INK,
  );
  rect(b, 16, 25, 1, 2, WHITE);
  rect(b, 22, 25, 1, 2, WHITE);
  blush(b, 9, 27, 19);
  // Long curling whiskers.
  path(
    b,
    [
      [12, 21],
      [6, 24],
      [3, 29],
      [4, 33],
      [7, 33],
      [7, 31],
    ],
    WHITE,
    1,
  );
  path(
    b,
    [
      [26, 21],
      [30, 26],
      [29, 30],
      [26, 30],
    ],
    WHITE,
    1,
  );
  // The pearl it has carried since Ribbonaga, floating inside its coil.
  pearl(b, 27, 39, 5);
  return b;
}

/* Kilnewt: a broad newt carrying a domed brick kiln on its back, fire showing through the arched door. */
function kilnewt() {
  const b = buf(),
    brick = ["#8c3438", "#c45844"],
    skin = ["#5c3c48", "#8c5c60"],
    belly = ["#d8b890", "#fff0d4"],
    mortar = "#ecc4a0",
    flame = ["#f0a028", "#ffdc68"];
  // Thick tail curling up, tipped with an ember.
  form(
    b,
    (m) => {
      for (const [x, y, r] of [
        [41, 47, 6],
        [46, 48, 5.5],
        [50, 45, 4.5],
        [53, 41, 3.5],
        [53, 36, 2.8],
      ])
        ell(m, x, y, r, r, skin, { seams: false });
    },
    skin,
    2,
  );
  poly(
    b,
    [
      [50, 35],
      [50, 29],
      [52, 31],
      [54, 25],
      [57, 32],
      [55, 36],
    ],
    flame[0],
  );
  rect(b, 53, 31, 2, 4, flame[1]);
  // Chimney with a lick of flame.
  shape(
    b,
    [
      [37, 6],
      [47, 6],
      [47, 18],
      [37, 18],
    ],
    brick,
    2,
  );
  rect(b, 35, 5, 14, 3, brick[0]);
  rect(b, 36, 5, 10, 2, brick[1]);
  poly(
    b,
    [
      [38, 5],
      [39, 0],
      [41, 3],
      [43, 0],
      [46, 5],
    ],
    flame[0],
  );
  rect(b, 41, 3, 2, 2, flame[1]);
  // Domed kiln.
  form(
    b,
    (m) => {
      ell(m, 34, 29, 19, 18, brick, { seams: false, clip: (_, y) => y < 30 });
      rect(m, 15, 29, 38, 14, brick[1]);
    },
    brick,
    4,
  );
  // Brick courses.
  const dome = b.p.slice();
  for (let y = 15, row = 0; y < 43; y += 5, row++)
    for (let x = 14; x < 54; x++)
      for (let j = 0; j < 5; j++) {
        const on = j === 0 || (x + row * 4) % 9 === 0,
          c = dome[(y + j) * b.w + x];
        if (on && (c === brick[0] || c === brick[1]))
          set(b, x, y + j, c === brick[1] ? mortar : brick[0]);
      }
  // Arched fire door.
  const arch = (r: number, c: string, y: number) => {
    ell(b, 42, 31, r, r, [c, c], { seams: false, clip: (_, j) => j < 31 });
    rect(b, 42 - r, 31, r * 2, y - 31, c);
  };
  arch(8, mortar, 41);
  arch(6, INK, 41);
  poly(
    b,
    [
      [36, 41],
      [36, 34],
      [39, 36],
      [41, 28],
      [44, 35],
      [47, 31],
      [48, 41],
    ],
    flame[0],
  );
  poly(
    b,
    [
      [39, 41],
      [41, 34],
      [43, 38],
      [45, 36],
      [45, 41],
    ],
    flame[1],
  );
  // Legs and round toes.
  for (const [x, y] of [
    [36, 48],
    [8, 50],
    [29, 51],
  ]) {
    ell(b, x, y, 5.5, 4, skin);
    for (const i of [-4, 0, 4]) ell(b, x + i, y + 3.5, 2, 1.8, skin, { seams: false });
  }
  // Flat wide head in front, with two clay horns.
  shape(
    b,
    [
      [7, 31],
      [2, 21],
      [13, 27],
    ],
    belly,
    2,
  );
  shape(
    b,
    [
      [25, 27],
      [34, 20],
      [31, 31],
    ],
    belly,
    2,
  );
  ell(b, 18, 36, 16, 11, skin);
  ell(b, 18, 42, 12, 4.5, belly, { seams: false });
  // Brick scales on the brow.
  for (const [x, y] of [
    [13, 27],
    [20, 27],
    [16, 30],
  ]) {
    rect(b, x, y, 5, 2, brick[1]);
    rect(b, x + 3, y, 2, 2, brick[0]);
  }
  eye(b, 8, 32, 4, 6);
  eye(b, 25, 32, 4, 6);
  blush(b, 4, 30, 39);
  path(
    b,
    [
      [10, 41],
      [13, 43],
      [23, 43],
      [26, 41],
    ],
    INK,
  );
  rect(b, 15, 37, 1, 2, INK);
  rect(b, 21, 37, 1, 2, INK);
  return b;
}

/* Backs: 58x50, seen from behind, facing away and to the right. */
const back = () => buf(58, 50);
// Smooth run of points through `way`, for coils.
function coil(way: Pt[]) {
  const pts: Pt[] = [];
  for (let i = 0; i < way.length - 1; i++) {
    const a = way[i - 1] ?? way[i],
      c = way[i],
      d = way[i + 1],
      e = way[i + 2] ?? d;
    for (let t = 0; t < 1; t += 0.05) {
      const f = (k: 0 | 1) =>
        0.5 *
        (2 * c[k] +
          (d[k] - a[k]) * t +
          (2 * a[k] - 5 * c[k] + 4 * d[k] - e[k]) * t * t +
          (3 * c[k] - a[k] - 3 * d[k] + e[k]) * t * t * t);
      pts.push([f(0), f(1)]);
    }
  }
  return pts;
}

function ribblingBack() {
  const b = back();
  // The notched end, flicked up behind on the left.
  ribbon(
    b,
    [
      [24, 47],
      [13, 49],
      [7, 43],
      [8, 34],
    ],
    [4, 1.5],
    CORAL,
    PETAL,
  );
  shape(
    b,
    [
      [3, 37],
      [4, 21],
      [8, 27],
      [13, 22],
      [12, 37],
    ],
    CORAL,
    2,
  );
  ribbon(
    b,
    [
      [33, 31],
      [27, 37],
      [17, 39],
      [18, 43],
      [34, 42],
      [47, 42],
      [46, 47],
      [32, 50],
      [22, 56],
    ],
    [0.6, -5],
    CORAL,
    PETAL,
  );
  shape(
    b,
    [
      [27, 13],
      [14, 3],
      [20, 3],
      [19, 0],
      [33, 10],
    ],
    PETAL,
    2,
  );
  shape(
    b,
    [
      [38, 10],
      [50, 0],
      [49, 5],
      [55, 6],
      [43, 16],
    ],
    PETAL,
    2,
  );
  ell(b, 36, 22, 13.5, 12.5, CORAL);
  ell(b, 48, 29, 3.5, 3, PETAL, { seams: false });
  return b;
}

function ribbonagaBack() {
  const b = back();
  // Tail: out of the coil to the left, flicked up into a deep notch.
  ribbon(
    b,
    [
      [34, 48],
      [22, 50],
      [11, 46],
      [7, 36],
    ],
    [3.5, -3.5],
    CORAL,
    PETAL,
  );
  shape(
    b,
    [
      [3, 38],
      [1, 23],
      [7, 30],
      [13, 23],
      [12, 38],
    ],
    CORAL,
    2,
  );
  // One S of ribbon from the neck down and off the bottom.
  ribbon(
    b,
    [
      [34, 28],
      [34, 35],
      [42, 40],
      [37, 45],
      [27, 46],
      [24, 51],
      [30, 58],
    ],
    [3, -6],
    CORAL,
    PETAL,
  );
  // Head with its two crown tufts.
  shape(
    b,
    [
      [28, 13],
      [21, 8],
      [24, 8],
      [23, 5],
      [33, 10],
    ],
    PETAL,
    2,
  );
  shape(
    b,
    [
      [38, 10],
      [46, 5],
      [45, 8],
      [49, 9],
      [42, 15],
    ],
    PETAL,
    2,
  );
  ell(b, 35, 20, 10.5, 10, CORAL);
  ell(b, 45, 25, 3.5, 3, PETAL, { seams: false });
  // The great loop: a wide, clear ring round the head, twisting to its pale face over the top.
  ribbon(
    b,
    [
      [33, 32],
      [19, 29],
      [13, 18],
      [19, 6],
      [34, 2],
      [49, 6],
      [55, 17],
      [49, 29],
      [36, 32],
    ],
    [2.5, -2],
    CORAL,
    PETAL,
  );
  // The pearl, held out in front.
  pearl(b, 50, 40, 6.5);
  return b;
}

function festivernBack() {
  const b = back();
  // Tail streamers flicked up on the left.
  shape(
    b,
    [
      [9, 36],
      [4, 23],
      [0, 11],
      [7, 19],
      [9, 13],
      [14, 32],
    ],
    GOLD,
  );
  shape(
    b,
    [
      [11, 36],
      [12, 20],
      [15, 27],
      [20, 17],
      [17, 37],
    ],
    RED,
  );
  pearl(b, 52, 30, 5);
  // Antlers, mane, then the back of the head.
  for (const d of [-1, 1]) {
    const x = (n: number) => 39 + d * n - (d < 0 ? 1 : 0);
    path(
      b,
      [
        [x(5), 10],
        [x(10), 6],
        [x(10), 0],
      ],
      GOLD[1],
      2,
    );
    path(
      b,
      [
        [x(9), 6],
        [x(15), 4],
      ],
      GOLD[1],
      2,
    );
  }
  shape(
    b,
    [
      [32, 8],
      [20, 5],
      [26, 12],
      [18, 17],
      [27, 20],
      [22, 29],
      [33, 25],
      [37, 32],
      [43, 25],
      [52, 30],
      [49, 22],
      [57, 23],
      [50, 16],
      [55, 9],
      [46, 9],
    ],
    GOLD,
  );
  ell(b, 39, 15, 12, 9.5, RED);
  ell(b, 51, 21, 4, 3.5, ["#e8b470", "#ffe4b0"], { seams: false });
  path(
    b,
    [
      [52, 23],
      [55, 27],
      [54, 32],
      [51, 32],
    ],
    WHITE,
    1,
  );
  // Body: down from the neck, an S bend, and off the bottom.
  const pts = coil([
    [38, 22],
    [28, 27],
    [15, 30],
    [9, 38],
    [18, 43],
    [34, 39],
    [46, 41],
    [47, 48],
    [36, 56],
  ]);
  for (let i = 6; i < pts.length - 10; i += 17) {
    const [x, y] = pts[i],
      [u, v] = pts[i + 6],
      n = Math.hypot(u - x, v - y),
      tx = (u - x) / n,
      ty = (v - y) / n,
      nx = -ty,
      ny = tx,
      s = ny > 0 ? -1 : 1;
    shape(
      b,
      [
        [x + s * nx * 4 - tx * 4, y + s * ny * 4 - ty * 4],
        [x + s * nx * 13 + tx * 5, y + s * ny * 13 + ty * 5],
        [x + s * nx * 4 + tx * 5, y + s * ny * 4 + ty * 5],
      ],
      GOLD,
      1,
    );
  }
  form(
    b,
    (m) => {
      pts.forEach(([x, y], i) => {
        const r = 5.5 + (2.5 * i) / pts.length;
        ell(m, x, y, r, r, RED, { seams: false });
      });
    },
    RED,
  );
  // Gold spine ridge down the middle of the back.
  for (let i = 10; i < pts.length - 2; i += 8) {
    const [x, y] = pts[i];
    poly(
      b,
      [
        [x - 2.5, y],
        [x, y - 2.5],
        [x + 2.5, y],
        [x, y + 2.5],
      ],
      GOLD[1],
    );
  }
  return b;
}

function kilnewtBack() {
  const b = back(),
    brick = ["#8c3438", "#c45844"],
    skin = ["#5c3c48", "#8c5c60"],
    mortar = "#ecc4a0",
    flame = ["#f0a028", "#ffdc68"],
    horn = ["#d8b890", "#fff0d4"];
  // Head beyond the kiln, to the right.
  shape(
    b,
    [
      [40, 27],
      [41, 13],
      [48, 25],
    ],
    horn,
    2,
  );
  shape(
    b,
    [
      [50, 27],
      [57, 18],
      [56, 31],
    ],
    horn,
    2,
  );
  ell(b, 46, 33, 11, 9, skin);
  // Chimney with a lick of flame.
  shape(
    b,
    [
      [8, 7],
      [20, 7],
      [20, 23],
      [8, 23],
    ],
    brick,
    2,
  );
  rect(b, 6, 6, 16, 3, brick[0]);
  rect(b, 7, 6, 12, 2, brick[1]);
  poly(
    b,
    [
      [9, 6],
      [10, 0],
      [13, 3],
      [15, 0],
      [19, 6],
    ],
    flame[0],
  );
  rect(b, 13, 3, 2, 3, flame[1]);
  // Domed kiln, the whole of it facing us.
  form(
    b,
    (m) => {
      ell(m, 25, 36, 22, 22, brick, { seams: false, clip: (_, y) => y < 37 });
      rect(m, 3, 36, 44, 11, brick[1]);
    },
    brick,
    5,
  );
  const dome = b.p.slice();
  for (let y = 15, row = 0; y < 47; y += 6, row++)
    for (let x = 2; x < 48; x++)
      for (let j = 0; j < 6; j++) {
        const on = j === 0 || (x + row * 5) % 11 === 0,
          c = dome[(y + j) * b.w + x];
        if (on && y + j > 14 && (c === brick[0] || c === brick[1]))
          set(b, x, y + j, c === brick[1] ? mortar : brick[0]);
      }
  // Firelight from the door on the far side.
  poly(
    b,
    [
      [47, 46],
      [47, 40],
      [49, 43],
      [51, 38],
      [52, 46],
    ],
    flame[0],
  );
  rect(b, 48, 44, 2, 2, flame[1]);
  // Haunches and the tail curling up with its ember.
  ell(b, 8, 50, 9, 6, skin);
  ell(b, 42, 51, 9, 6, skin);
  ell(b, 24, 54, 22, 8, skin);
  form(
    b,
    (m) => {
      for (const [x, y, r] of [
        [26, 49, 6],
        [20, 47, 5.5],
        [15, 44, 4.5],
        [12, 40, 3.5],
        [12, 35, 2.8],
      ])
        ell(m, x, y, r, r, skin, { seams: false });
    },
    skin,
    2,
  );
  poly(
    b,
    [
      [9, 34],
      [8, 28],
      [11, 30],
      [13, 24],
      [16, 31],
      [14, 35],
    ],
    flame[0],
  );
  rect(b, 11, 30, 2, 4, flame[1]);
  return b;
}

export const SHEETS = {
  ribbling: () => sheet("creatures", [[ribbling(), ribblingBack()]]),
  ribbonaga: () => sheet("creatures", [[ribbonaga(), ribbonagaBack()]]),
  festivern: () => sheet("creatures", [[festivern(), festivernBack()]]),
  kilnewt: () => sheet("creatures", [[kilnewt(), kilnewtBack()]]),
};
