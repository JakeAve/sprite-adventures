// Minnarch, Cobblock, Zapquill, the Woo line, Dozebell.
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
  sheet,
  type Sprite,
  type Pt,
} from "../lib.ts";

const BLUSH = "#f0809c";
// Closed-mouth smile centred between x and x+3.
const smile = (b: Sprite, x: number, y: number) => {
  line(b, x, y, x + 3, y, INK);
  set(b, x - 1, y - 1, INK);
  set(b, x + 4, y - 1, INK);
};
// Discs or polygons with a single light side, so a clump reads as one shape.
function merged(b: Sprite, draw: (m: Sprite) => void, [s, c]: string[], d = 3) {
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
          x + i >= 0 && x + i < b.w && !get(m, x + i, y + j) && old[(y + j) * b.w + x + i],
      );
      set(b, x, y, !seam && get(m, x + d, y + d) ? c : s);
    }
}
const discs = (l: [number, number, number][]) => (m: Sprite) => {
  for (const [x, y, r] of l) ell(m, x, y, r, r, [INK, INK], { seams: false });
};

/* Minnarch: Minnet's eye and red fins, grown into a long banner-finned koi */
const RED = ["#a83030", "#e05030"],
  CORAL = ["#e05030", "#ff8058"],
  PEARL = ["#b4bcdc", "#eef0ff"];
function minnarch() {
  const b = buf();
  // Tail: two long streaming banners, each with a white stripe.
  poly(
    b,
    [
      [38, 32],
      [44, 22],
      [49, 12],
      [57, 8],
      [53, 18],
      [55, 24],
      [50, 27],
      [46, 35],
    ],
    CORAL[1],
  );
  path(
    b,
    [
      [43, 30],
      [49, 19],
      [53, 13],
    ],
    PEARL[1],
    2,
  );
  poly(
    b,
    [
      [38, 34],
      [46, 35],
      [52, 40],
      [57, 53],
      [51, 49],
      [47, 54],
      [45, 45],
      [39, 40],
    ],
    CORAL[0],
  );
  path(
    b,
    [
      [43, 37],
      [49, 43],
      [52, 48],
    ],
    PEARL[1],
    2,
  );
  // Dorsal banner, flying back like a pennant.
  poly(
    b,
    [
      [15, 27],
      [18, 11],
      [23, 2],
      [30, 6],
      [42, 3],
      [37, 11],
      [45, 15],
      [35, 19],
      [36, 28],
    ],
    CORAL[1],
  );
  path(
    b,
    [
      [22, 23],
      [24, 7],
    ],
    RED[0],
  );
  path(
    b,
    [
      [27, 23],
      [34, 9],
    ],
    RED[0],
  );
  path(
    b,
    [
      [31, 25],
      [39, 16],
    ],
    RED[0],
  );
  path(
    b,
    [
      [19, 13],
      [23, 5],
      [30, 9],
      [38, 6],
    ],
    PEARL[1],
    2,
  );
  // Belly fins.
  poly(
    b,
    [
      [24, 39],
      [36, 40],
      [39, 54],
      [32, 48],
      [28, 53],
    ],
    CORAL[0],
  );
  // Body: deep and arched.
  const body: Pt[] = [
    [1, 32],
    [4, 26],
    [11, 21],
    [21, 20],
    [31, 23],
    [39, 29],
    [46, 31],
    [46, 36],
    [38, 39],
    [29, 43],
    [18, 45],
    [9, 43],
    [3, 38],
  ];
  poly(b, body, (x, y) =>
    y > 37 - (x > 28 ? (x - 28) * 0.3 : 0)
      ? PEARL[y > 42 || x > 35 ? 0 : 1]
      : y < 24 || x > 37
        ? RED[0]
        : RED[1],
  );
  // Koi patches.
  poly(
    b,
    [
      [24, 22],
      [31, 24],
      [34, 30],
      [29, 33],
      [24, 28],
    ],
    PEARL[1],
  );
  poly(
    b,
    [
      [37, 30],
      [42, 31],
      [43, 35],
      [38, 37],
    ],
    PEARL[1],
  );
  poly(
    b,
    [
      [9, 23],
      [16, 21],
      [18, 23],
      [12, 25],
    ],
    PEARL[1],
  );
  for (const [x, y] of [
    [25, 35],
    [30, 37],
    [35, 33],
    [21, 39],
  ]) {
    set(b, x, y, RED[0]);
    set(b, x + 1, y + 1, RED[0]);
  }
  // Gill, side fin, barbels.
  path(
    b,
    [
      [21, 24],
      [24, 31],
      [22, 39],
      [19, 42],
    ],
    RED[0],
  );
  poly(
    b,
    [
      [23, 33],
      [35, 40],
      [27, 43],
    ],
    CORAL[1],
  );
  line(b, 25, 36, 31, 40, PEARL[1]);
  path(
    b,
    [
      [5, 40],
      [3, 42],
      [3, 44],
    ],
    CORAL[1],
  );
  path(
    b,
    [
      [9, 44],
      [8, 46],
      [9, 47],
    ],
    CORAL[1],
  );
  // The huge eye.
  ell(b, 12.5, 31, 8, 8, [RED[0], RED[0]], { seams: false });
  ell(b, 12.5, 31, 6.5, 6.5, [PEARL[1], PEARL[1]], { seams: false });
  ell(b, 11.5, 31.5, 4, 4.5, [INK, INK], { seams: false });
  rect(b, 9, 28, 3, 3, WHITE);
  set(b, 13, 34, WHITE);
  rect(b, 16, 39, 3, 2, "#ff9068");
  path(
    b,
    [
      [2, 36],
      [5, 37],
      [8, 36],
    ],
    INK,
  );
  return b;
}

/* Cobblock: Cobblet's stones stacked into a walking dry-stone wall */
function stone(b: Sprite, pts: Pt[], [s, c]: string[]) {
  merged(b, (m) => poly(m, pts, c), [s, c], 2);
}
function cobblock() {
  const b = buf(),
    mid = ["#64789c", "#94aacc"],
    low = ["#56688c", "#8096ba"];
  // Stub pillar legs, with the start of an arch between them.
  stone(
    b,
    [
      [8, 44],
      [21, 43],
      [22, 54],
      [6, 54],
    ],
    low,
  );
  stone(
    b,
    [
      [36, 43],
      [49, 44],
      [51, 54],
      [35, 54],
    ],
    low,
  );
  // Lower course.
  stone(
    b,
    [
      [7, 35],
      [20, 34],
      [21, 46],
      [9, 47],
      [6, 42],
    ],
    low,
  );
  stone(
    b,
    [
      [38, 34],
      [50, 35],
      [52, 42],
      [48, 47],
      [37, 46],
    ],
    low,
  );
  stone(
    b,
    [
      [18, 37],
      [25, 34],
      [35, 34],
      [41, 38],
      [40, 46],
      [35, 43],
      [23, 43],
      [18, 46],
    ],
    mid,
  );
  // Middle course: the face stone and its packers.
  stone(
    b,
    [
      [7, 22],
      [15, 20],
      [16, 35],
      [9, 36],
      [6, 30],
    ],
    low,
  );
  stone(
    b,
    [
      [43, 20],
      [51, 22],
      [52, 31],
      [48, 36],
      [42, 35],
    ],
    low,
  );
  stone(
    b,
    [
      [13, 21],
      [18, 17],
      [40, 17],
      [45, 22],
      [45, 33],
      [40, 37],
      [18, 37],
      [13, 32],
    ],
    mid,
  );
  // Coping stones stood on edge along the top.
  stone(
    b,
    [
      [7, 13],
      [12, 8],
      [17, 10],
      [16, 22],
      [8, 23],
    ],
    mid,
  );
  stone(
    b,
    [
      [16, 9],
      [23, 5],
      [27, 8],
      [25, 19],
      [17, 19],
    ],
    low,
  );
  stone(
    b,
    [
      [26, 6],
      [35, 2],
      [39, 5],
      [35, 19],
      [26, 19],
    ],
    mid,
  );
  stone(
    b,
    [
      [38, 9],
      [44, 7],
      [47, 11],
      [44, 21],
      [36, 19],
    ],
    low,
  );
  stone(
    b,
    [
      [46, 13],
      [51, 12],
      [53, 17],
      [51, 23],
      [43, 22],
    ],
    mid,
  );
  // Cracks and crystal flecks.
  path(
    b,
    [
      [32, 6],
      [30, 10],
      [33, 12],
    ],
    mid[0],
  );
  path(
    b,
    [
      [11, 38],
      [15, 40],
      [14, 43],
    ],
    low[0],
  );
  path(
    b,
    [
      [46, 38],
      [43, 41],
      [47, 43],
    ],
    low[0],
  );
  for (const [x, y] of [
    [20, 9],
    [40, 22],
    [28, 39],
    [46, 50],
    [11, 26],
  ])
    rect(b, x, y, 2, 2, "#d4e4f0");
  // Face.
  for (const x of [19, 34]) {
    rect(b, x, 23, 5, 6, INK);
    rect(b, x + 1, 23, 2, 2, WHITE);
    set(b, x + 3, 27, WHITE);
  }
  line(b, 18, 21, 22, 22, INK);
  line(b, 39, 21, 35, 22, INK);
  smile(b, 27, 31);
  for (const x of [15, 40]) rect(b, x, 30, 3, 2, "#c890b0");
  // Fists of loose pebbles.
  stone(
    b,
    [
      [0, 35],
      [4, 30],
      [10, 33],
      [10, 40],
      [4, 43],
      [0, 40],
    ],
    mid,
  );
  stone(
    b,
    [
      [48, 33],
      [54, 30],
      [58, 35],
      [57, 41],
      [51, 43],
      [48, 39],
    ],
    mid,
  );
  return b;
}

/* Zapquill: Zapkin's head and plug tail, now with a ruff of sparks */
const ZAP = ["#d88c18", "#ffd23c"],
  CREAM = ["#f0cc90", "#fff0d4"],
  NAVY = ["#2c3c64", "#4c6490"],
  STEEL = ["#7890b4", "#e0ecf4"];
// Spiked star; angles clockwise from the right.
const star = (cx: number, cy: number, R: number, r: number, n: number, a0: number): Pt[] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = a0 + (i * Math.PI) / n,
      d = i % 2 ? r : R;
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
  });
function zapquill() {
  const b = buf();
  // Tail: a smooth power cord, coiled like a spring on its way up to the plug.
  path(
    b,
    [
      [30, 48],
      [38, 52],
      [46, 50],
    ],
    ZAP[0],
    4,
  );
  const coil = (t: number): Pt => [49 + Math.cos(t) * 5.5, 46 - t * 1.6 + Math.sin(t) * 3];
  for (const front of [false, true])
    for (let t = 0; t < Math.PI * 5; t += 0.05) {
      if (Math.sin(t) > 0 !== front) continue;
      const [x, y] = coil(t);
      rect(b, x, y, 3, 3, ZAP[front ? 1 : 0]);
    }
  path(b, [coil(Math.PI * 5), [49, 18]], ZAP[1], 4);
  for (const x of [45, 52]) {
    rect(b, x, 2, 3, 9, STEEL[1]);
    rect(b, x + 2, 3, 1, 8, STEEL[0]);
  }
  poly(
    b,
    [
      [42, 10],
      [58, 10],
      [58, 15],
      [54, 19],
      [46, 19],
      [42, 15],
    ],
    (x, y) => (x > 53 || y > 16 ? NAVY[0] : NAVY[1]),
  );
  // Ruff of sparks fanned out round head and shoulders: long yellow spikes, navy inside.
  merged(b, (m) => poly(m, star(22, 31, 23, 13, 11, -Math.PI / 2), INK), ZAP);
  poly(b, star(22, 31, 19, 12.5, 11, -Math.PI / 2), NAVY[1]);
  // Body and planted feet.
  ell(b, 23, 43, 11, 10, ZAP);
  ell(b, 23, 45, 7, 7.5, CREAM, { seams: false });
  ell(b, 13, 52, 7, 3.5, ZAP);
  ell(b, 33, 52, 7, 3.5, ZAP);
  // Ears with tufts.
  for (const [x, d] of [
    [13, -1],
    [33, 1],
  ]) {
    poly(
      b,
      [
        [x - 4, 15],
        [x + d * 5, 3],
        [x + 4, 15],
      ],
      ZAP[1],
    );
    poly(
      b,
      [
        [x + d * 2, 8],
        [x + d * 5, 3],
        [x + d * 4, 9],
      ],
      NAVY[0],
    );
    ell(b, x, 17, 5, 6, ZAP, { rot: d * 0.45 });
    ell(b, x, 18, 2.5, 3, CREAM, { rot: d * 0.45, seams: false });
  }
  // Head.
  ell(b, 22, 25, 12, 10.5, ZAP);
  ell(b, 18, 33, 7, 4.5, CREAM, { seams: false });
  ell(b, 28, 33, 7, 4.5, CREAM, { seams: false });
  poly(
    b,
    [
      [17, 18],
      [27, 6],
      [25, 13],
      [32, 11],
      [27, 18],
    ],
    ZAP[1],
  );
  for (const x of [13, 29]) {
    rect(b, x, 24, 5, 7, INK);
    rect(b, x - 1, 26, 7, 3, INK);
    rect(b, x + 1, 25, 2, 2, WHITE);
    set(b, x + 3, 29, WHITE);
  }
  line(b, 13, 21, 18, 23, INK);
  line(b, 33, 21, 28, 23, INK);
  rect(b, 22, 31, 3, 2, INK);
  path(
    b,
    [
      [19, 34],
      [21, 35],
      [23, 34],
      [25, 35],
      [27, 34],
    ],
    INK,
  );
  // Fists up, sparking.
  ell(b, 9, 47, 4, 3.5, ZAP, { rot: 0.4 });
  ell(b, 37, 47, 4, 3.5, ZAP, { rot: -0.4 });
  for (const x of [8, 10, 36, 38]) rect(b, x, 44, 1, 2, ZAP[0]);
  return b;
}

/* Woo line: cream and rose wool */
const WOOL = ["#d89c9c", "#fcdcd0"],
  YARN = ["#b84c6c", "#e07890"],
  FACE = ["#e0b894", "#fbe6c8"],
  HOOF = ["#5c3c3c", "#7c5044"];
function woolt() {
  const b = buf();
  for (const x of [17, 23, 33, 39]) {
    rect(b, x, 45, 4, 9, "#a87050");
    rect(b, x, 51, 4, 3, HOOF[0]);
  }
  // The ball of yarn that is most of it.
  ell(b, 29, 29, 20, 19, WOOL);
  // Two bundles of strands, wound across each other.
  const m = buf();
  ell(m, 29, 29, 18.5, 17.5, [INK, INK], { seams: false });
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      if (!get(m, x, y)) continue;
      const top = y < 12 + (x - 10) * 0.55,
        d = top ? Math.hypot(x - 4, y - 52) : Math.hypot(x - 52, y - 50);
      if (d % 6 < 1.4) set(b, x, y, YARN[1]);
    }
  path(
    b,
    [
      [11, 20],
      [20, 18],
      [29, 23],
      [38, 28],
      [47, 35],
    ],
    YARN[0],
  );
  // Loose end trailing into a curl.
  path(
    b,
    [
      [45, 40],
      [50, 46],
      [55, 47],
      [56, 43],
      [53, 41],
      [51, 44],
      [52, 50],
      [56, 53],
    ],
    YARN[1],
    2,
  );
  // Little lamb face peeking out, low on the ball.
  ell(b, 14, 30, 6, 3.5, FACE, { rot: -0.45 });
  ell(b, 38, 30, 6, 3.5, FACE, { rot: 0.45 });
  ell(b, 26, 35, 11, 10, FACE);
  path(
    b,
    [
      [23, 27],
      [23, 24],
      [26, 23],
      [28, 25],
      [27, 27],
      [25, 26],
    ],
    YARN[1],
    2,
  );
  for (const x of [19, 30]) {
    rect(b, x, 32, 3, 5, INK);
    rect(b, x, 32, 2, 2, WHITE);
  }
  for (const x of [16, 33]) rect(b, x, 38, 3, 2, BLUSH);
  rect(b, 25, 38, 2, 1, YARN[0]);
  smile(b, 24, 41);
  return b;
}

function ramskein() {
  const b = buf();
  // Sturdy legs.
  for (const x of [12, 21, 33, 42]) {
    rect(b, x, 42, 6, 12, HOOF[1]);
    rect(b, x, 42, 3, 9, "#a87050");
    rect(b, x, 50, 6, 4, HOOF[0]);
  }
  // Tail strand.
  path(
    b,
    [
      [47, 36],
      [54, 33],
      [55, 28],
      [52, 27],
      [51, 30],
    ],
    YARN[1],
    2,
  );
  merged(
    b,
    discs([
      [17, 35, 9],
      [29, 30, 11],
      [41, 35, 9],
      [22, 41, 8],
      [36, 41, 8],
      [29, 39, 10],
      [46, 40, 5],
      [12, 40, 5],
    ]),
    WOOL,
  );
  for (const [x, y] of [
    [10, 40],
    [44, 38],
    [37, 45],
    [19, 44],
  ])
    path(
      b,
      [
        [x, y],
        [x + 2, y + 2],
        [x + 5, y + 1],
      ],
      WOOL[0],
    );
  // Horns: thick coils of wound yarn.
  for (const [cx, d] of [
    [13, -1],
    [45, 1],
  ]) {
    ell(b, cx, 17, 12.5, 12.5, YARN);
    for (let t = 0; t < 1; t += 0.004) {
      const a = -Math.PI / 2 + d * t * Math.PI * 3.4,
        r = 10 - t * 8.5;
      rect(b, cx + Math.cos(a) * r - 0.5, 17 + Math.sin(a) * r - 0.5, 2, 2, "#8c3054");
    }
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + 0.3;
      line(
        b,
        cx + Math.cos(a) * 9,
        17 + Math.sin(a) * 9,
        cx + Math.cos(a + 0.25) * 11.5,
        17 + Math.sin(a + 0.25) * 11.5,
        WOOL[1],
      );
    }
  }
  // Head.
  ell(b, 18, 27, 5, 3, FACE, { rot: -0.4 });
  ell(b, 40, 27, 5, 3, FACE, { rot: 0.4 });
  poly(
    b,
    [
      [20, 14],
      [38, 14],
      [39, 27],
      [34, 39],
      [24, 39],
      [19, 27],
    ],
    (x, y) => (x > 34 || y > 36 ? FACE[0] : FACE[1]),
  );
  merged(
    b,
    discs([
      [23, 14, 4.5],
      [29, 12, 5],
      [35, 14, 4.5],
    ]),
    WOOL,
    2,
  );
  for (const x of [22, 33]) {
    rect(b, x, 23, 3, 5, INK);
    rect(b, x, 23, 2, 2, WHITE);
  }
  line(b, 21, 20, 25, 21, HOOF[0]);
  line(b, 36, 20, 32, 21, HOOF[0]);
  for (const x of [20, 35]) rect(b, x, 30, 3, 2, BLUSH);
  rect(b, 27, 31, 4, 2, YARN[0]);
  line(b, 28, 33, 28, 34, HOOF[0]);
  smile(b, 27, 36);
  return b;
}

/* Dozebell: a sleeping dormouse as round and heavy as a temple bell */
const HONEY = ["#b4621c", "#e8982c"];
function dozebell() {
  const b = buf();
  // Ears, and a curled tuft where a bell would hang from.
  for (const x of [16, 40]) {
    ell(b, x, 11, 7, 7, HONEY);
    ell(b, x, 11, 3.5, 3.5, ["#e07868", "#ffac90"], { seams: false });
  }
  path(
    b,
    [
      [28, 9],
      [28, 3],
      [31, 1],
      [34, 3],
      [33, 5],
    ],
    HONEY[1],
    2,
  );
  // Bell body: domed crown, straight shoulders, flared lip.
  merged(
    b,
    (m) =>
      poly(
        m,
        [
          [23, 7],
          [33, 7],
          [40, 10],
          [44, 17],
          [46, 30],
          [49, 39],
          [55, 45],
          [56, 49],
          [52, 52],
          [40, 54],
          [16, 54],
          [4, 52],
          [0, 49],
          [1, 45],
          [7, 39],
          [10, 30],
          [12, 17],
          [16, 10],
        ],
        INK,
      ),
    HONEY,
    4,
  );
  // Cream front.
  ell(b, 28, 42, 14, 12, CREAM, { seams: false, clip: (_, y) => y < 51 });
  // Closed eyes, nose, smile, whiskers.
  for (const x of [17, 33]) {
    path(
      b,
      [
        [x, 21],
        [x + 1, 22],
        [x + 2, 23],
        [x + 3, 23],
        [x + 4, 22],
        [x + 5, 21],
      ],
      INK,
    );
    line(b, x + 1, 23, x + 4, 23, INK);
  }
  for (const x of [14, 39]) rect(b, x, 26, 4, 2, BLUSH);
  rect(b, 27, 25, 3, 2, "#a83030");
  smile(b, 27, 30);
  for (const [x0, x1] of [
    [16, 11],
    [41, 46],
  ]) {
    line(b, x0, 29, x1, 28, HONEY[0]);
    line(b, x0, 31, x1, 32, HONEY[0]);
  }
  // Paws resting on the belly, the lip's seam, and the tail peeking out like a clapper.
  ell(b, 25, 38, 4.5, 3, HONEY, { rot: 0.35 });
  ell(b, 31.5, 38, 4.5, 3, HONEY, { rot: -0.35 });
  path(
    b,
    [
      [3, 47],
      [12, 49],
      [22, 50],
      [34, 50],
      [44, 49],
      [53, 47],
    ],
    HONEY[0],
  );
  ell(b, 29, 52, 8, 4, ["#c87c30", "#f4b450"]);
  path(
    b,
    [
      [24, 53],
      [29, 54],
      [34, 52],
    ],
    CREAM[1],
  );
  return b;
}

/* Backs: 58x50, facing away and to the right, cropped at the waist */
const back = () => buf(58, 50);
function minnarchBack() {
  const b = back();
  // Seen from behind, swimming off up and to the right: a side fin either side, the head small and far.
  poly(
    b,
    [
      [33, 15],
      [24, 13],
      [14, 5],
      [16, 12],
      [11, 16],
      [19, 18],
      [18, 23],
      [30, 24],
    ],
    CORAL[1],
  );
  path(
    b,
    [
      [30, 18],
      [22, 15],
      [16, 8],
    ],
    PEARL[1],
    2,
  );
  path(
    b,
    [
      [28, 21],
      [20, 20],
    ],
    RED[0],
  );
  poly(
    b,
    [
      [45, 23],
      [52, 27],
      [57, 39],
      [51, 36],
      [50, 43],
      [44, 37],
      [38, 38],
      [38, 29],
    ],
    CORAL[0],
  );
  path(
    b,
    [
      [43, 27],
      [50, 31],
      [54, 36],
    ],
    PEARL[1],
    2,
  );
  path(
    b,
    [
      [49, 7],
      [55, 6],
      [57, 10],
    ],
    CORAL[1],
  );
  path(
    b,
    [
      [45, 4],
      [46, 1],
      [50, 0],
    ],
    CORAL[1],
  );
  // Back and head, tapering to the tail.
  const body: Pt[] = [
    [13, 40],
    [19, 30],
    [28, 18],
    [35, 8],
    [42, 4],
    [49, 5],
    [52, 11],
    [50, 19],
    [44, 29],
    [34, 38],
    [22, 45],
  ];
  poly(b, body, (x, y) => (x + y * 1.2 > 73 ? RED[0] : RED[1]));
  poly(
    b,
    [
      [41, 6],
      [47, 7],
      [47, 12],
      [42, 13],
    ],
    PEARL[1],
  );
  poly(
    b,
    [
      [29, 19],
      [35, 17],
      [34, 24],
      [27, 26],
    ],
    PEARL[1],
  );
  poly(
    b,
    [
      [38, 27],
      [44, 23],
      [43, 29],
      [37, 34],
    ],
    PEARL[0],
  );
  poly(
    b,
    [
      [19, 34],
      [23, 32],
      [23, 37],
      [18, 39],
    ],
    PEARL[1],
  );
  for (const [x, y] of [
    [40, 19],
    [33, 31],
    [27, 37],
  ]) {
    set(b, x, y, RED[0]);
    set(b, x + 1, y + 1, RED[0]);
  }
  // Narrow dorsal crest down the spine.
  poly(
    b,
    [
      [42, 13],
      [31, 19],
      [29, 23],
      [23, 23],
      [23, 29],
      [17, 30],
      [17, 41],
      [29, 29],
    ],
    CORAL[1],
  );
  path(
    b,
    [
      [41, 14],
      [29, 28],
      [18, 40],
    ],
    RED[0],
  );
  path(
    b,
    [
      [31, 20],
      [25, 24],
      [18, 31],
    ],
    PEARL[1],
  );
  // Tail nearest and largest: two banners streaming out of the bottom of the view.
  poly(
    b,
    [
      [17, 37],
      [13, 30],
      [11, 18],
      [0, 9],
      [3, 22],
      [0, 28],
      [5, 33],
      [0, 42],
      [7, 47],
      [17, 43],
    ],
    CORAL[1],
  );
  path(
    b,
    [
      [15, 39],
      [8, 30],
      [3, 15],
    ],
    PEARL[1],
    2,
  );
  path(
    b,
    [
      [14, 41],
      [4, 39],
    ],
    RED[0],
  );
  poly(
    b,
    [
      [17, 39],
      [25, 40],
      [38, 42],
      [52, 52],
      [40, 49],
      [41, 56],
      [2, 56],
      [8, 47],
    ],
    (x, y) => (x + y * 0.2 > 29 ? CORAL[0] : CORAL[1]),
  );
  path(
    b,
    [
      [20, 42],
      [27, 45],
      [36, 48],
    ],
    PEARL[1],
    2,
  );
  path(
    b,
    [
      [17, 43],
      [16, 49],
    ],
    PEARL[1],
    2,
  );
  path(
    b,
    [
      [21, 45],
      [25, 50],
    ],
    RED[0],
  );
  ell(b, 17, 39, 4, 3.5, RED, { seams: false });
  return b;
}

function cobblockBack() {
  const b = back(),
    mid = ["#64789c", "#94aacc"],
    low = ["#56688c", "#8096ba"];
  // Lower courses, running off the bottom.
  stone(
    b,
    [
      [4, 36],
      [19, 35],
      [20, 50],
      [3, 50],
    ],
    low,
  );
  stone(
    b,
    [
      [38, 35],
      [53, 36],
      [55, 50],
      [37, 50],
    ],
    low,
  );
  stone(
    b,
    [
      [18, 39],
      [29, 36],
      [30, 50],
      [18, 50],
    ],
    mid,
  );
  stone(
    b,
    [
      [29, 37],
      [39, 39],
      [39, 50],
      [29, 50],
    ],
    low,
  );
  stone(
    b,
    [
      [3, 22],
      [13, 20],
      [14, 38],
      [5, 39],
      [2, 31],
    ],
    low,
  );
  stone(
    b,
    [
      [45, 19],
      [54, 22],
      [56, 33],
      [51, 39],
      [44, 37],
    ],
    low,
  );
  stone(
    b,
    [
      [11, 23],
      [17, 18],
      [31, 19],
      [32, 31],
      [27, 39],
      [13, 37],
    ],
    mid,
  );
  stone(
    b,
    [
      [30, 19],
      [43, 17],
      [48, 23],
      [47, 36],
      [40, 40],
      [29, 38],
      [32, 31],
    ],
    mid,
  );
  // Coping stones.
  stone(
    b,
    [
      [3, 12],
      [9, 6],
      [15, 9],
      [14, 22],
      [4, 24],
    ],
    mid,
  );
  stone(
    b,
    [
      [13, 7],
      [21, 2],
      [26, 5],
      [24, 20],
      [14, 20],
    ],
    low,
  );
  stone(
    b,
    [
      [24, 4],
      [34, 0],
      [39, 3],
      [35, 19],
      [24, 19],
    ],
    mid,
  );
  stone(
    b,
    [
      [37, 7],
      [45, 4],
      [48, 10],
      [44, 20],
      [35, 19],
    ],
    low,
  );
  stone(
    b,
    [
      [46, 12],
      [53, 11],
      [56, 17],
      [53, 23],
      [43, 21],
    ],
    mid,
  );
  path(
    b,
    [
      [30, 4],
      [28, 9],
      [31, 12],
    ],
    mid[0],
  );
  path(
    b,
    [
      [18, 24],
      [23, 28],
      [21, 33],
    ],
    mid[0],
  );
  path(
    b,
    [
      [40, 23],
      [37, 28],
      [41, 32],
    ],
    mid[0],
  );
  path(
    b,
    [
      [9, 41],
      [13, 44],
      [11, 48],
    ],
    low[0],
  );
  for (const [x, y] of [
    [17, 8],
    [43, 27],
    [24, 45],
    [48, 43],
    [7, 28],
  ])
    rect(b, x, y, 2, 2, "#d4e4f0");
  stone(
    b,
    [
      [0, 33],
      [3, 29],
      [8, 33],
      [8, 42],
      [0, 44],
    ],
    mid,
  );
  stone(
    b,
    [
      [50, 33],
      [55, 30],
      [58, 34],
      [58, 44],
      [51, 43],
      [48, 38],
    ],
    mid,
  );
  return b;
}

function zapquillBack() {
  const b = back();
  // Spark ruff, then shoulders and the back of the head over it.
  merged(b, (m) => poly(m, star(35, 29, 23, 15, 11, -Math.PI / 2), INK), ZAP);
  poly(b, star(35, 29, 19, 13, 11, -Math.PI / 2), NAVY[1]);
  ell(b, 32, 48, 16, 15, ZAP);
  for (const [x, d] of [
    [24, -1],
    [43, 1],
  ]) {
    poly(
      b,
      [
        [x - 5, 15],
        [x + d * 6, 1],
        [x + 5, 15],
      ],
      ZAP[1],
    );
    poly(
      b,
      [
        [x + d * 3, 6],
        [x + d * 6, 1],
        [x + d * 5, 8],
      ],
      NAVY[0],
    );
    ell(b, x, 17, 6, 7, ZAP, { rot: d * 0.45 });
  }
  ell(b, 46, 32, 5, 4.5, CREAM, { seams: false });
  ell(b, 33, 26, 14, 12.5, ZAP);
  poly(
    b,
    [
      [27, 17],
      [37, 5],
      [35, 13],
      [43, 11],
      [38, 18],
    ],
    ZAP[1],
  );
  // Coiled cord tail in front, plug on top.
  path(
    b,
    [
      [28, 49],
      [20, 50],
      [11, 48],
    ],
    ZAP[0],
    5,
  );
  const coil = (t: number): Pt => [8 + Math.cos(t) * 6, 47 - t * 1.75 + Math.sin(t) * 3];
  for (const front of [false, true])
    for (let t = 0; t < Math.PI * 5; t += 0.05) {
      if (Math.sin(t) > 0 !== front) continue;
      const [x, y] = coil(t);
      rect(b, x, y, 4, 4, ZAP[front ? 1 : 0]);
    }
  path(b, [coil(Math.PI * 5), [8, 19]], ZAP[1], 4);
  for (const x of [4, 12]) {
    rect(b, x, 1, 3, 10, STEEL[1]);
    rect(b, x + 2, 2, 1, 9, STEEL[0]);
  }
  poly(
    b,
    [
      [1, 10],
      [18, 10],
      [18, 15],
      [14, 20],
      [5, 20],
      [1, 15],
    ],
    (x, y) => (x > 13 || y > 17 ? NAVY[0] : NAVY[1]),
  );
  return b;
}

function wooltBack() {
  const b = back();
  // Lamb's cheek and ear poking out past the ball.
  ell(b, 49, 27, 7, 3.5, FACE, { rot: 0.3 });
  ell(b, 47, 36, 9, 8.5, FACE);
  ell(b, 28, 28, 21, 22, WOOL);
  const m = buf(58, 50);
  ell(m, 28, 28, 19.5, 20.5, [INK, INK], { seams: false });
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      if (!get(m, x, y)) continue;
      const top = y < 16 + (48 - x) * 0.55,
        d = top ? Math.hypot(x - 54, y - 60) : Math.hypot(x + 2, y - 58);
      if (d % 7 < 1.5) set(b, x, y, YARN[1]);
    }
  path(
    b,
    [
      [46, 21],
      [37, 22],
      [27, 28],
      [17, 35],
      [10, 40],
    ],
    YARN[0],
    2,
  );
  // Loose end trailing into a curl.
  path(
    b,
    [
      [13, 41],
      [8, 47],
      [2, 46],
      [0, 41],
      [1, 37],
      [5, 36],
      [6, 40],
      [3, 42],
    ],
    YARN[1],
    2,
  );
  return b;
}

function ramskeinBack() {
  const b = back();
  // Head turned away: cheek past the right horn.
  ell(b, 48, 29, 8, 8, FACE);
  merged(
    b,
    discs([
      [14, 40, 11],
      [29, 35, 13],
      [44, 40, 11],
      [20, 49, 10],
      [38, 49, 10],
      [29, 45, 12],
      [50, 47, 6],
      [8, 48, 6],
    ]),
    WOOL,
  );
  for (const [x, y] of [
    [9, 37],
    [43, 36],
    [37, 45],
    [18, 45],
    [26, 31],
    [47, 46],
    [12, 46],
  ])
    path(
      b,
      [
        [x, y],
        [x + 2, y + 2],
        [x + 5, y + 1],
      ],
      WOOL[0],
    );
  ell(b, 29, 18, 11, 10, WOOL);
  for (const [cx, d] of [
    [14, -1],
    [41, 1],
  ]) {
    ell(b, cx, 17, 12.5, 12.5, YARN);
    for (let t = 0; t < 1; t += 0.004) {
      const a = -Math.PI / 2 + d * t * Math.PI * 3,
        r = 10 - t * 6.5;
      rect(b, cx + Math.cos(a) * r - 0.5, 17 + Math.sin(a) * r - 0.5, 2, 2, "#8c3054");
    }
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + 0.3;
      line(
        b,
        cx + Math.cos(a) * 9,
        17 + Math.sin(a) * 9,
        cx + Math.cos(a + 0.25) * 11.5,
        17 + Math.sin(a + 0.25) * 11.5,
        WOOL[1],
      );
    }
  }
  merged(
    b,
    discs([
      [23, 12, 4.5],
      [29, 10, 5],
      [35, 12, 4.5],
    ]),
    WOOL,
    2,
  );
  // Tail strand.
  path(
    b,
    [
      [29, 45],
      [24, 42],
      [23, 37],
      [27, 35],
      [30, 38],
      [27, 40],
    ],
    YARN[1],
    2,
  );
  return b;
}

function dozebellBack() {
  const b = back();
  for (const x of [14, 43]) {
    ell(b, x, 10, 8, 8, HONEY);
    ell(b, x, 10, 3.5, 3.5, ["#b4621c", "#c87c30"], { seams: false });
  }
  path(
    b,
    [
      [29, 8],
      [29, 2],
      [32, 0],
      [35, 2],
      [34, 4],
    ],
    HONEY[1],
    2,
  );
  merged(
    b,
    (m) =>
      poly(
        m,
        [
          [23, 6],
          [34, 6],
          [42, 9],
          [47, 18],
          [49, 30],
          [52, 40],
          [58, 45],
          [58, 50],
          [0, 50],
          [0, 45],
          [6, 40],
          [9, 30],
          [11, 18],
          [15, 9],
        ],
        INK,
      ),
    HONEY,
    4,
  );
  // Whiskers just past the edge.
  for (const y of [25, 28]) line(b, 47, y, 54, y - 1, HONEY[0]);
  path(
    b,
    [
      [3, 44],
      [13, 46],
      [29, 47],
      [45, 46],
      [55, 44],
    ],
    HONEY[0],
  );
  // Fur down the spine, and the tail curled round like a clapper.
  for (const y of [17, 23])
    path(
      b,
      [
        [25, y],
        [29, y + 3],
        [33, y],
      ],
      HONEY[0],
    );
  const tail: Pt[] = [
    [27, 48],
    [18, 45],
    [16, 38],
    [20, 32],
    [27, 31],
    [32, 35],
    [31, 40],
    [26, 41],
  ];
  path(
    b,
    tail.map(([x, y]): Pt => [x + 1, y + 1]),
    HONEY[0],
    6,
  );
  path(b, tail, "#f4b450", 5);
  path(
    b,
    [
      [18, 38],
      [21, 34],
      [26, 33],
    ],
    CREAM[1],
    2,
  );
  return b;
}

export const SHEETS = {
  minnarch: () => sheet("creatures", [[minnarch(), minnarchBack()]]),
  cobblock: () => sheet("creatures", [[cobblock(), cobblockBack()]]),
  zapquill: () => sheet("creatures", [[zapquill(), zapquillBack()]]),
  woolt: () => sheet("creatures", [[woolt(), wooltBack()]]),
  ramskein: () => sheet("creatures", [[ramskein(), ramskeinBack()]]),
  dozebell: () => sheet("creatures", [[dozebell(), dozebellBack()]]),
};
