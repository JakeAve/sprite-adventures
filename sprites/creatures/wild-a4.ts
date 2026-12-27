// Cobblet, Zapkin, Minnet.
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

// A cut stone: shade on the lower and right faces, and a seam where it rests on another.
function stone(b: Sprite, pts: Pt[], [s, c]: string[]) {
  const m = buf(),
    old = b.p.slice();
  poly(m, pts, c);
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      if (!get(m, x, y)) continue;
      const seam = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([i, j]) => !get(m, x + i, y + j) && old[(y + j) * b.w + x + i]);
      set(b, x, y, seam || !get(m, x + 2, y + 3) ? s : c);
    }
}

function cobblet() {
  const b = buf(),
    mid = ["#64789c", "#94aacc"],
    low = ["#56688c", "#8096ba"];
  stone(
    b,
    [
      [6, 46],
      [11, 42],
      [46, 40],
      [54, 44],
      [52, 52],
      [40, 55],
      [16, 54],
      [8, 52],
    ],
    low,
  );
  stone(
    b,
    [
      [10, 27],
      [15, 21],
      [37, 19],
      [45, 24],
      [46, 37],
      [38, 44],
      [17, 43],
      [9, 37],
    ],
    mid,
  );
  stone(
    b,
    [
      [24, 12],
      [34, 3],
      [46, 7],
      [48, 13],
      [43, 19],
      [27, 22],
    ],
    mid,
  );
  // Cracks and crystal flecks.
  path(
    b,
    [
      [41, 8],
      [39, 12],
      [42, 14],
    ],
    mid[0],
  );
  path(
    b,
    [
      [13, 47],
      [17, 49],
      [16, 52],
    ],
    low[0],
  );
  path(
    b,
    [
      [43, 45],
      [41, 48],
      [45, 50],
    ],
    low[0],
  );
  for (const [x, y] of [
    [31, 9],
    [41, 27],
    [30, 49],
  ]) {
    rect(b, x, y, 2, 2, "#d4e4f0");
  }
  // Face.
  for (const x of [17, 32]) {
    rect(b, x, 29, 5, 6, INK);
    rect(b, x + 1, 29, 2, 2, WHITE);
    set(b, x + 3, 33, WHITE);
  }
  line(b, 25, 36, 28, 36, INK);
  set(b, 24, 35, INK);
  set(b, 29, 35, INK);
  for (const x of [13, 38]) rect(b, x, 35, 3, 2, "#c890b0");
  // Two loose pebbles it uses as hands.
  stone(
    b,
    [
      [1, 31],
      [4, 27],
      [8, 29],
      [7, 35],
      [2, 36],
    ],
    mid,
  );
  stone(
    b,
    [
      [49, 24],
      [53, 21],
      [57, 25],
      [55, 30],
      [50, 29],
    ],
    mid,
  );
  return b;
}

const ZAP = ["#d88c18", "#ffd23c"],
  CREAM = ["#f0cc90", "#fff0d4"],
  NAVY = ["#2c3c64", "#4c6490"],
  STEEL = ["#7890b4", "#e0ecf4"];
// Union of discs with a single light side, so a tail reads as one shape.
function blob(b: Sprite, discs: [number, number, number][], [s, c]: string[]) {
  const m = buf();
  for (const [x, y, r] of discs) ell(m, x, y, r, r, [c, c], { seams: false });
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) if (get(m, x, y)) set(b, x, y, get(m, x + 3, y + 3) ? c : s);
}

function zapkin() {
  const b = buf();
  // Tail: a big bushy sweep that ends in a plug.
  blob(
    b,
    [
      [37, 48, 6],
      [44, 45, 8],
      [47, 38, 9.5],
      [49, 30, 8.5],
      [49, 24, 6],
    ],
    ZAP,
  );
  path(
    b,
    [
      [41, 46],
      [48, 41],
      [51, 34],
      [51, 28],
      [49, 23],
    ],
    CREAM[1],
    3,
  );
  for (const x of [44, 51]) {
    rect(b, x, 3, 3, 10, STEEL[1]);
    rect(b, x + 2, 4, 1, 9, STEEL[0]);
    set(b, x, 3, STEEL[0]);
  }
  poly(
    b,
    [
      [41, 12],
      [57, 12],
      [57, 17],
      [53, 21],
      [45, 21],
      [41, 17],
    ],
    (x, y) => (x > 52 || y > 18 ? NAVY[0] : NAVY[1]),
  );
  rect(b, 45, 20, 8, 3, NAVY[0]);
  // Body and feet.
  ell(b, 23, 43, 11, 10, ZAP);
  ell(b, 22, 45, 7, 7.5, CREAM, { seams: false });
  ell(b, 14, 52, 6.5, 3.5, ZAP);
  ell(b, 31, 52, 6.5, 3.5, ZAP);
  // Ears: short and round, each with a wispy squirrel tuft.
  for (const [x, d] of [
    [12, -1],
    [33, 1],
  ]) {
    poly(
      b,
      [
        [x - 4, 13],
        [x + d * 4, 4],
        [x + 4, 13],
      ],
      ZAP[1],
    );
    ell(b, x, 15, 5.5, 6.5, ZAP, { rot: d * 0.45 });
    ell(b, x, 16, 2.5, 3.5, CREAM, { rot: d * 0.45, seams: false });
  }
  // Head with wide cheek fluff.
  poly(
    b,
    [
      [8, 25],
      [2, 33],
      [12, 35],
    ],
    ZAP[1],
  );
  poly(
    b,
    [
      [36, 25],
      [43, 33],
      [33, 35],
    ],
    ZAP[0],
  );
  ell(b, 22.5, 25, 16, 13, ZAP);
  ell(b, 17, 31, 7.5, 5, CREAM, { seams: false });
  ell(b, 28, 31, 7.5, 5, CREAM, { seams: false });
  // A forelock that stands up like a spark.
  poly(
    b,
    [
      [17, 15],
      [25, 5],
      [24, 10],
      [29, 9],
      [27, 15],
    ],
    ZAP[1],
  );
  for (const x of [12, 28]) {
    rect(b, x, 21, 5, 8, INK);
    rect(b, x - 1, 23, 7, 4, INK);
    rect(b, x + 1, 22, 2, 3, WHITE);
    set(b, x + 3, 27, WHITE);
  }
  rect(b, 21, 28, 3, 2, INK);
  path(
    b,
    [
      [18, 31],
      [20, 32],
      [22, 31],
      [24, 32],
      [26, 31],
    ],
    INK,
  );
  rect(b, 20, 33, 5, 3, WHITE);
  line(b, 22, 34, 22, 35, CREAM[0]);
  // Paws: one tucked, one waving.
  ell(b, 27, 42, 3.5, 4.5, ZAP, { rot: 0.5 });
  ell(b, 10, 43, 6, 3, ZAP, { rot: 0.5 });
  ell(b, 5, 39, 3.8, 4.2, ZAP);
  for (const x of [4, 6]) rect(b, x, 36, 1, 2, ZAP[0]);
  return b;
}

function minnet() {
  const b = buf(),
    BACK = ["#48648c", "#6c8cb4"],
    BELLY = ["#a4b8d0", "#d4e4f0"],
    FIN = ["#cc4030", "#ee6444"];
  // Forked tail and fins, behind the body.
  poly(
    b,
    [
      [43, 30],
      [56, 13],
      [55, 25],
      [50, 30],
    ],
    FIN[1],
  );
  poly(
    b,
    [
      [43, 32],
      [50, 30],
      [57, 36],
      [55, 46],
    ],
    FIN[0],
  );
  poly(
    b,
    [
      [22, 21],
      [33, 11],
      [36, 23],
    ],
    FIN[1],
  );
  line(b, 28, 19, 33, 13, FIN[0]);
  poly(
    b,
    [
      [28, 36],
      [40, 43],
      [37, 32],
    ],
    FIN[0],
  );
  // A flat, bowed sliver: dark back, pale belly.
  const body: Pt[] = [
    [1, 31],
    [6, 24],
    [13, 20],
    [23, 20],
    [33, 23],
    [41, 28],
    [47, 29],
    [47, 33],
    [40, 34],
    [30, 37],
    [18, 39],
    [9, 38],
    [3, 35],
  ];
  poly(b, body, (x, y) =>
    y < 28 + (x > 26 ? (x - 26) * 0.2 : 0)
      ? x > 36
        ? BACK[0]
        : BACK[1]
      : y > 35 - (x > 26 ? (x - 26) * 0.25 : 0)
        ? BELLY[0]
        : BELLY[1],
  );
  line(b, 28, 31, 43, 31, WHITE, 2);
  for (const [x, y] of [
    [30, 26],
    [35, 28],
    [31, 34],
    [26, 35],
  ]) {
    set(b, x, y, BACK[0]);
    set(b, x + 1, y + 1, BACK[0]);
  }
  // Gill and pectoral fin.
  path(
    b,
    [
      [23, 23],
      [26, 29],
      [24, 35],
      [22, 37],
    ],
    BACK[0],
  );
  poly(
    b,
    [
      [25, 32],
      [36, 37],
      [27, 38],
    ],
    FIN[1],
  );
  line(b, 27, 35, 32, 36, FIN[0]);
  // The huge eye.
  ell(b, 14.5, 29, 9, 9, [BACK[0], BACK[0]], { seams: false });
  ell(b, 14.5, 29, 7.5, 7.5, ["#fff0d4", WHITE], { seams: false });
  ell(b, 13.5, 29.5, 4.5, 5, [INK, INK], { seams: false });
  rect(b, 11, 26, 3, 3, WHITE);
  set(b, 16, 32, WHITE);
  path(
    b,
    [
      [3, 35],
      [6, 35],
      [8, 37],
    ],
    INK,
  );
  return b;
}

/* Backs: 58x50, facing away and to the right, cropped at the waist */
const back = () => buf(58, 50);
function cobbletBack() {
  const b = back(),
    top = ["#7c90b4", "#b0c4dc"],
    mid = ["#64789c", "#94aacc"],
    low = ["#485878", "#687ca4"];
  // Three rounded pebbles, pinched where they rest so the stack shows.
  stone(
    b,
    [
      [1, 45],
      [6, 39],
      [18, 36],
      [42, 35],
      [52, 39],
      [57, 45],
      [57, 50],
      [1, 50],
    ],
    low,
  );
  stone(
    b,
    [
      [9, 27],
      [13, 21],
      [22, 18],
      [39, 17],
      [47, 21],
      [50, 29],
      [46, 36],
      [38, 40],
      [20, 41],
      [12, 36],
    ],
    mid,
  );
  stone(
    b,
    [
      [14, 9],
      [18, 3],
      [27, 1],
      [36, 5],
      [38, 12],
      [33, 19],
      [22, 20],
      [16, 16],
    ],
    top,
  );
  path(
    b,
    [
      [20, 6],
      [23, 10],
      [21, 14],
    ],
    top[0],
  );
  path(
    b,
    [
      [39, 21],
      [36, 26],
      [40, 30],
      [38, 34],
    ],
    mid[0],
  );
  path(
    b,
    [
      [13, 43],
      [18, 45],
      [17, 49],
    ],
    low[0],
  );
  path(
    b,
    [
      [45, 40],
      [42, 44],
      [46, 47],
    ],
    low[0],
  );
  for (const [x, y] of [
    [28, 5],
    [18, 27],
    [29, 46],
  ])
    rect(b, x, y, 2, 2, "#d4e4f0");
  stone(
    b,
    [
      [0, 24],
      [3, 20],
      [7, 22],
      [7, 28],
      [2, 30],
    ],
    mid,
  );
  stone(
    b,
    [
      [50, 13],
      [54, 10],
      [58, 14],
      [56, 20],
      [51, 19],
    ],
    mid,
  );
  return b;
}

function zapkinBack() {
  const b = back();
  ell(b, 30, 48, 16, 15, ZAP);
  // Head, with the tip of the muzzle just showing on the right.
  for (const [x, d] of [
    [23, -1],
    [45, 1],
  ]) {
    poly(
      b,
      [
        [x - 5, 12],
        [x + d * 5, 0],
        [x + 5, 12],
      ],
      ZAP[1],
    );
    ell(b, x, 15, 6.5, 7.5, ZAP, { rot: d * 0.45 });
  }
  poly(
    b,
    [
      [19, 26],
      [13, 36],
      [24, 35],
    ],
    ZAP[1],
  );
  poly(
    b,
    [
      [48, 25],
      [57, 34],
      [44, 36],
    ],
    ZAP[0],
  );
  ell(b, 34, 25, 17, 14, ZAP);
  ell(b, 51, 30, 3, 2.5, CREAM, { seams: false });
  poly(
    b,
    [
      [30, 14],
      [39, 3],
      [37, 9],
      [43, 7],
      [40, 15],
    ],
    ZAP[1],
  );
  // Tail: in front of everything from here, sweeping up to the plug.
  blob(
    b,
    [
      [25, 50, 7],
      [14, 47, 9],
      [10, 38, 10],
      [9, 29, 8.5],
      [10, 22, 6],
    ],
    ZAP,
  );
  path(
    b,
    [
      [20, 45],
      [12, 40],
      [9, 33],
      [9, 27],
      [10, 22],
    ],
    CREAM[1],
    3,
  );
  for (const x of [5, 12]) {
    rect(b, x, 1, 3, 10, STEEL[1]);
    rect(b, x + 2, 2, 1, 9, STEEL[0]);
  }
  poly(
    b,
    [
      [2, 10],
      [18, 10],
      [18, 15],
      [14, 19],
      [6, 19],
      [2, 15],
    ],
    (x, y) => (x > 13 || y > 16 ? NAVY[0] : NAVY[1]),
  );
  rect(b, 6, 18, 8, 3, NAVY[0]);
  return b;
}

function minnetBack() {
  const b = back(),
    BK = ["#48648c", "#6c8cb4"],
    BELLY = ["#a4b8d0", "#d4e4f0"],
    FIN = ["#cc4030", "#ee6444"];
  // Far pectoral fins, small with distance.
  poly(
    b,
    [
      [33, 15],
      [26, 3],
      [41, 10],
    ],
    FIN[1],
  );
  poly(
    b,
    [
      [47, 27],
      [57, 39],
      [43, 34],
    ],
    FIN[0],
  );
  // Body: thick in the middle, shrinking away to a small blunt nose.
  poly(
    b,
    [
      [17, 35],
      [22, 23],
      [31, 14],
      [42, 9],
      [50, 7],
      [54, 9],
      [54, 15],
      [51, 27],
      [43, 38],
      [32, 44],
      [21, 43],
    ],
    BK[1],
  );
  poly(
    b,
    [
      [21, 43],
      [34, 37],
      [45, 26],
      [53, 10],
      [54, 15],
      [51, 27],
      [43, 38],
      [32, 44],
    ],
    BELLY[1],
  );
  poly(
    b,
    [
      [23, 43],
      [38, 39],
      [50, 26],
      [51, 27],
      [43, 38],
      [32, 44],
    ],
    BELLY[0],
  );
  // Gill covers ring the far end; scales on the near flank.
  path(
    b,
    [
      [40, 10],
      [45, 14],
      [47, 20],
      [46, 25],
    ],
    BK[0],
    2,
  );
  for (const [x, y] of [
    [34, 22],
    [30, 28],
    [37, 29],
    [25, 32],
    [32, 34],
    [40, 21],
  ]) {
    set(b, x, y, BK[0]);
    set(b, x + 1, y + 1, BK[0]);
    set(b, x + 2, y, BK[0]);
  }
  // Dorsal fin standing up off the spine.
  line(b, 19, 36, 43, 11, BK[0], 2);
  poly(
    b,
    [
      [37, 17],
      [16, 8],
      [22, 21],
      [23, 31],
    ],
    FIN[1],
  );
  line(b, 31, 19, 19, 11, FIN[0]);
  line(b, 27, 25, 22, 16, FIN[0]);
  // The tail, nearest and biggest, cut off by the bottom edge.
  poly(
    b,
    [
      [20, 35],
      [14, 30],
      [1, 11],
      [2, 28],
      [8, 39],
      [18, 43],
    ],
    FIN[1],
  );
  poly(
    b,
    [
      [18, 37],
      [23, 42],
      [22, 50],
      [25, 56],
      [10, 50],
      [0, 49],
      [8, 39],
    ],
    FIN[0],
  );
  for (const [x, y] of [
    [4, 17],
    [4, 29],
  ])
    line(b, 17, 37, x, y, FIN[0]);
  line(b, 18, 39, 7, 48, FIN[1]);
  line(b, 19, 40, 19, 49, FIN[1]);
  ell(b, 19, 39, 4, 4, BK, { seams: false });
  return b;
}

export const SHEETS = {
  cobblet: () => sheet("creatures", [[cobblet(), cobbletBack()]]),
  zapkin: () => sheet("creatures", [[zapkin(), zapkinBack()]]),
  minnet: () => sheet("creatures", [[minnet(), minnetBack()]]),
};
