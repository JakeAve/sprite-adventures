// The Dune line, Prismite, Voltide, Fumox and Loomoth.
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
const blush = (b: Sprite, x1: number, x2: number, y: number) => {
  for (const x of [x1, x2]) rect(b, x, y, 3, 2, "#f08c8c");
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

/* Dune line: orange jerboa, cream belly, ribbed sail ears and a tufted tail. */
const SAND = ["#c0602c", "#f09448"],
  CREAM = ["#f0c890", "#fff0d4"],
  SAIL = ["#c83c30", "#f06c48"],
  TUFT = ["#5c3c3c", "#8c5844"];

function dunehopper() {
  const b = buf();
  // Long thin tail with a dark tuft.
  path(
    b,
    [
      [34, 47],
      [44, 49],
      [50, 45],
      [51, 38],
    ],
    SAND[0],
    2,
  );
  shape(
    b,
    [
      [51, 29],
      [55, 34],
      [54, 40],
      [50, 40],
      [48, 35],
    ],
    TUFT,
    2,
  );
  // Sail ears: broad, leaning apart, two spars each.
  mirror(b, (h) => {
    shape(
      h,
      [
        [23, 31],
        [3, 27],
        [6, 19],
        [9, 9],
        [18, 17],
        [26, 27],
      ],
      SAND,
    );
    poly(
      h,
      [
        [22, 29],
        [7, 25],
        [10, 14],
        [17, 20],
        [23, 27],
      ],
      SAIL[1],
    );
    path(
      h,
      [
        [23, 29],
        [10, 14],
      ],
      SAND[0],
    );
    path(
      h,
      [
        [23, 29],
        [7, 24],
      ],
      SAND[0],
    );
  });
  // Folded hind legs and very long feet.
  ell(b, 19, 46, 6, 6, SAND);
  ell(b, 39, 46, 6, 6, SAND);
  ell(b, 17, 52, 8, 2.8, CREAM);
  ell(b, 41, 52, 8, 2.8, CREAM);
  ell(b, 29, 44, 9, 8, SAND);
  ell(b, 29, 46, 5.5, 5.5, CREAM, { seams: false });
  ell(b, 29, 34, 11, 9.5, SAND);
  ell(b, 29, 38.5, 7, 4.5, CREAM, { seams: false });
  ell(b, 26, 44, 2, 3, SAND);
  ell(b, 32, 44, 2, 3, SAND);
  eye(b, 21, 31, 4, 5);
  eye(b, 33, 31, 4, 5);
  blush(b, 19, 36, 37);
  rect(b, 28, 36, 2, 2, TUFT[0]);
  smile(b, 29, 39);
  return b;
}

function dunewing() {
  const b = buf();
  // Tail sweeping low to one side, ending in a split fan.
  path(
    b,
    [
      [32, 44],
      [36, 50],
      [43, 52],
      [49, 49],
    ],
    SAND[0],
    3,
  );
  shape(
    b,
    [
      [47, 49],
      [57, 41],
      [55, 48],
      [58, 53],
      [49, 53],
    ],
    TUFT,
    2,
  );
  // Tall sails: the ears, grown into two masts of striped canvas.
  mirror(b, (h) => {
    shape(
      h,
      [
        [24, 21],
        [14, 15],
        [9, 0],
        [20, 4],
        [27, 16],
      ],
      SAND,
    );
    poly(
      h,
      [
        [23, 18],
        [15, 13],
        [12, 3],
        [19, 6],
        [25, 16],
      ],
      SAIL[1],
    );
    path(
      h,
      [
        [25, 19],
        [12, 3],
      ],
      SAND[0],
    );
    path(
      h,
      [
        [20, 14],
        [20, 7],
      ],
      CREAM[0],
    );
  });
  // Gliding membrane stretched from wrist to ankle, scalloped like a dune line.
  mirror(b, (h) => {
    shape(
      h,
      [
        [25, 27],
        [13, 25],
        [0, 20],
        [3, 29],
        [2, 36],
        [8, 35],
        [10, 42],
        [15, 39],
        [20, 46],
        [27, 42],
      ],
      SAIL,
    );
    path(
      h,
      [
        [24, 29],
        [4, 35],
      ],
      SAIL[0],
    );
    path(
      h,
      [
        [24, 31],
        [11, 40],
      ],
      SAIL[0],
    );
    // Arm along the leading edge, paw at the tip.
    path(
      h,
      [
        [24, 26],
        [13, 23],
        [3, 19],
      ],
      SAND[1],
      3,
    );
    path(
      h,
      [
        [24, 28],
        [13, 25],
        [4, 21],
      ],
      SAND[0],
    );
    ell(h, 3, 20, 3, 3, CREAM);
  });
  // Kicked-out hind feet.
  ell(b, 18, 47, 6, 3, CREAM, { rot: -0.5 });
  ell(b, 40, 47, 6, 3, CREAM, { rot: 0.5 });
  ell(b, 29, 35, 9.5, 12, SAND);
  ell(b, 29, 37, 6, 9, CREAM, { seams: false });
  ell(b, 29, 23, 10, 9, SAND);
  ell(b, 29, 27, 6.5, 4.5, CREAM, { seams: false });
  eye(b, 22, 20, 4, 5);
  eye(b, 32, 20, 4, 5);
  line(b, 21, 18, 25, 19, TUFT[0]);
  line(b, 33, 19, 37, 18, TUFT[0]);
  blush(b, 19, 36, 26);
  rect(b, 28, 25, 2, 2, TUFT[0]);
  smile(b, 29, 28);
  return b;
}

/* Prismite: a solid cut crystal in the shape of a three-pronged glyph, one eye where the prongs meet. */
const ROSE = ["#a02c78", "#d850a0"],
  LIT = ["#e870b4", "#ffa8d4"],
  CORE = ["#6c2c84", "#9c48ac"];

function prismite() {
  const b = buf();
  // Stem and foot, then the cradle, then the middle prong.
  shape(
    b,
    [
      [23, 39],
      [35, 39],
      [34, 48],
      [40, 51],
      [29, 55],
      [18, 51],
      [24, 48],
    ],
    CORE,
  );
  shape(
    b,
    [
      [9, 6],
      [17, 17],
      [17, 28],
      [24, 33],
      [34, 33],
      [41, 28],
      [41, 17],
      [49, 6],
      [53, 18],
      [52, 34],
      [40, 45],
      [18, 45],
      [6, 34],
      [5, 18],
    ],
    ROSE,
    4,
  );
  shape(
    b,
    [
      [29, 1],
      [36, 11],
      [34, 29],
      [24, 29],
      [22, 11],
    ],
    ROSE,
    4,
  );
  // Facets: the faces turned to the light, with hard edges.
  poly(
    b,
    [
      [9, 7],
      [6, 18],
      [7, 33],
      [12, 29],
      [12, 17],
    ],
    LIT[1],
  );
  poly(
    b,
    [
      [29, 2],
      [23, 11],
      [25, 25],
      [29, 21],
    ],
    LIT[1],
  );
  poly(
    b,
    [
      [49, 7],
      [42, 17],
      [42, 27],
      [47, 19],
    ],
    LIT[0],
  );
  poly(
    b,
    [
      [7, 34],
      [19, 44],
      [21, 39],
      [12, 30],
    ],
    LIT[0],
  );
  path(
    b,
    [
      [29, 2],
      [29, 21],
    ],
    LIT[0],
  );
  path(
    b,
    [
      [12, 29],
      [21, 39],
      [37, 39],
      [46, 30],
      [47, 19],
    ],
    ROSE[0],
  );
  // The single eye, set in a bevelled hexagon.
  shape(
    b,
    [
      [23, 25],
      [35, 25],
      [40, 35],
      [35, 45],
      [23, 45],
      [18, 35],
    ],
    LIT,
    2,
  );
  ell(b, 29, 35, 7, 7.5, [WHITE, WHITE], { seams: false });
  ell(b, 29, 36, 4.5, 5, [INK, INK], { seams: false });
  rect(b, 26, 33, 3, 3, WHITE);
  // Two loose chips orbiting it.
  shape(
    b,
    [
      [3, 42],
      [7, 46],
      [4, 52],
      [0, 47],
    ],
    ROSE,
    2,
  );
  shape(
    b,
    [
      [53, 41],
      [57, 46],
      [54, 50],
      [50, 45],
    ],
    ROSE,
    2,
  );
  return b;
}

/* Voltide: a sea-green eel wound into a loop of lamp flex, braided in cream, a lit bulb on its tail. */
const EEL = ["#1c7468", "#2ca890"],
  ZIG = ["#c8b890", "#f4ecd4"],
  BELLY = ["#98d8e0", "#d4f4f0"],
  GLOW = ["#f0b430", "#ffe878"],
  CAP = ["#5c6c8c", "#a0b4cc"],
  FIN = ["#a4dc7c", "#d4f4b0"];

// A round cable along a smooth curve through the points, with braid ticks every few pixels.
function flex(b: Sprite, p: Pt[], r: number) {
  const pts: Pt[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i],
      c = p[i],
      d = p[i + 1],
      e = p[i + 2] ?? d;
    for (let t = 0; t < 1; t += 0.04) {
      const f = (k: 0 | 1) =>
        0.5 *
        (2 * c[k] +
          (d[k] - a[k]) * t +
          (2 * a[k] - 5 * c[k] + 4 * d[k] - e[k]) * t * t +
          (3 * c[k] - a[k] - 3 * d[k] + e[k]) * t * t * t);
      pts.push([f(0), f(1)]);
    }
  }
  form(
    b,
    (m) => {
      for (const [x, y] of pts) ell(m, x, y, r, r, EEL, { seams: false });
    },
    EEL,
    2,
  );
  let gone = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    gone += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (gone < 8) continue;
    gone = 0;
    const [x, y] = pts[i],
      dx = pts[i + 1][0] - pts[i - 1][0],
      dy = pts[i + 1][1] - pts[i - 1][1],
      n = Math.hypot(dx, dy),
      nx = (-dy / n) * (r - 1),
      ny = (dx / n) * (r - 1);
    line(b, x + nx, y + ny, x - nx + (dx / n) * 2, y - ny + (dy / n) * 2, ZIG[1], 2);
  }
}

function voltide() {
  const b = buf();
  const ring = (cx: number, cy: number, rx: number, ry: number, from: number, to: number): Pt[] =>
    Array.from({ length: 9 }, (_, i) => {
      const t = from + ((to - from) * i) / 8;
      return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry];
    });
  // Two open loops of flex, side by side like a coiled-up cable, then the tail rising to its bulb.
  flex(b, ring(18, 42, 13, 10, 0, Math.PI * 2), 3.5);
  flex(b, ring(36, 44, 13, 9, -Math.PI, Math.PI), 3.5);
  flex(
    b,
    [
      [42, 52],
      [50, 46],
      [52, 36],
      [47, 29],
      [47, 23],
    ],
    3.5,
  );
  shape(
    b,
    [
      [43, 17],
      [51, 17],
      [52, 23],
      [42, 23],
    ],
    CAP,
    2,
  );
  ell(b, 47, 10, 7.5, 8, GLOW);
  rect(b, 43, 6, 3, 3, WHITE);
  path(
    b,
    [
      [45, 16],
      [45, 11],
      [47, 13],
      [49, 11],
      [49, 16],
    ],
    ZIG[0],
  );
  // A wavy eel fin swept back off the brow.
  shape(
    b,
    [
      [13, 11],
      [17, 4],
      [22, 6],
      [26, 2],
      [30, 5],
      [36, 3],
      [35, 8],
      [41, 10],
      [35, 13],
      [38, 17],
      [30, 17],
    ],
    FIN,
    2,
  );
  path(
    b,
    [
      [20, 10],
      [27, 7],
      [33, 10],
    ],
    FIN[0],
  );
  // Neck lifting out of the first loop.
  flex(
    b,
    [
      [12, 33],
      [19, 28],
      [20, 21],
    ],
    4.5,
  );
  // Head, three-quarter, with paddle fins either side.
  shape(
    b,
    [
      [10, 20],
      [1, 19],
      [3, 23],
      [0, 27],
      [10, 26],
    ],
    FIN,
    2,
  );
  shape(
    b,
    [
      [29, 21],
      [37, 27],
      [32, 27],
      [32, 31],
      [25, 26],
    ],
    FIN,
    2,
  );
  ell(b, 20, 18, 13, 10, EEL);
  ell(b, 19, 23, 9, 4.5, BELLY, { seams: false });
  eye(b, 12, 14, 4, 5);
  eye(b, 23, 14, 4, 5);
  blush(b, 9, 27, 20);
  smile(b, 19, 22);
  return b;
}

/* Fumox: a heap of kitchen and garden scraps on root feet, a sprout on top and a reek rising. */
const LOAM = ["#784830", "#a87048"],
  STRAW = ["#c89830", "#e8c458"],
  SHELL = ["#d8c4a8", "#fff6e4"],
  LEAF = ["#3c8c50", "#a4dc7c"],
  REEK = ["#7c3c98", "#b068c8"];

function fumox() {
  const b = buf();
  // Fumes either side.
  for (const [x, y, r] of [
    [7, 27, 4],
    [10, 20, 3],
    [6, 13, 2.2],
    [51, 22, 4.5],
    [48, 14, 3],
    [52, 7, 2.2],
  ] as const)
    ell(b, x, y, r, r, REEK, { seams: false });
  // A lumpy, peaked pile.
  form(
    b,
    (m) => {
      for (const [x, y, rx, ry] of [
        [29, 44, 21, 9],
        [17, 39, 10, 9],
        [41, 40, 10, 8],
        [27, 31, 13, 11],
        [33, 22, 8, 8],
        [22, 23, 7, 6],
      ])
        ell(m, x, y, rx, ry, LOAM, { seams: false });
    },
    LOAM,
    4,
  );
  // Straw sticking out.
  for (const [x, y, u, v] of [
    [11, 33, 2, 28],
    [12, 37, 1, 37],
    [45, 33, 54, 27],
    [46, 40, 56, 42],
    [17, 23, 11, 17],
  ])
    line(b, x, y, u, v, STRAW[1], 2);
  // Purple ooze seeping at the base.
  shape(
    b,
    [
      [8, 45],
      [15, 47],
      [19, 45],
      [24, 49],
      [31, 47],
      [38, 50],
      [43, 46],
      [50, 45],
      [46, 52],
      [36, 53],
      [20, 53],
      [11, 50],
    ],
    REEK,
    2,
  );
  // Stubby root feet stepping out in front.
  ell(b, 15, 52, 7, 3.5, LOAM);
  ell(b, 42, 52, 7, 3.5, LOAM);
  for (const x of [10, 15, 44, 49]) rect(b, x, 54, 2, 2, LOAM[0]);
  // Scraps: half an eggshell, a fish skeleton.
  // A limp cabbage leaf slapped on the side.
  shape(
    b,
    [
      [37, 21],
      [43, 19],
      [46, 23],
      [51, 24],
      [50, 29],
      [54, 33],
      [48, 37],
      [42, 35],
      [37, 29],
    ],
    LEAF,
    3,
  );
  path(
    b,
    [
      [39, 23],
      [45, 29],
      [50, 33],
    ],
    LEAF[1],
  );
  path(
    b,
    [
      [45, 29],
      [46, 25],
    ],
    LEAF[1],
  );
  shape(
    b,
    [
      [5, 38],
      [8, 40],
      [10, 36],
      [13, 40],
      [16, 37],
      [17, 44],
      [14, 48],
      [8, 48],
      [5, 44],
    ],
    SHELL,
    2,
  );
  line(b, 30, 44, 46, 43, SHELL[1], 2);
  for (const x of [33, 37, 41]) line(b, x - 1, 40, x + 1, 47, SHELL[1]);
  poly(
    b,
    [
      [45, 43],
      [51, 39],
      [51, 48],
    ],
    SHELL[1],
  );
  set(b, 48, 42, INK);
  // Sprout.
  path(
    b,
    [
      [28, 17],
      [27, 10],
      [24, 7],
    ],
    LEAF[0],
    2,
  );
  shape(
    b,
    [
      [25, 9],
      [18, 10],
      [13, 6],
      [18, 2],
      [23, 4],
    ],
    LEAF,
    2,
  );
  shape(
    b,
    [
      [26, 9],
      [27, 3],
      [33, 0],
      [37, 3],
      [33, 8],
    ],
    LEAF,
    2,
  );
  // Face.
  eye(b, 20, 29, 4, 5);
  eye(b, 30, 29, 4, 5);
  blush(b, 17, 34, 36);
  smile(b, 27, 37);
  return b;
}

/* Loomoth: hooked rust wings spread like a great mask, a staring eye on each, long curled streamers below. */
const RUST = ["#a83c30", "#dc6440"],
  GOLD = ["#d89420", "#ffcc48"],
  IRIS = ["#1c7c84", "#38b4ac"],
  FUR = ["#d8b890", "#fff0d4"];

function loomoth() {
  const b = buf();
  mirror(b, (h) => {
    // Streamers from the hind wings.
    path(
      h,
      [
        [22, 36],
        [17, 45],
        [10, 50],
        [5, 49],
        [5, 45],
        [8, 44],
      ],
      RUST[1],
      3,
    );
    shape(
      h,
      [
        [27, 31],
        [14, 33],
        [13, 41],
        [18, 45],
        [27, 43],
      ],
      GOLD,
    );
    // Upper wing: raised, with a hooked tip.
    shape(
      h,
      [
        [27, 25],
        [19, 10],
        [10, 3],
        [2, 2],
        [0, 9],
        [4, 8],
        [5, 12],
        [1, 22],
        [4, 31],
        [12, 36],
        [22, 35],
        [27, 32],
      ],
      RUST,
      4,
    );
    path(
      h,
      [
        [3, 23],
        [6, 30],
        [13, 33],
        [22, 32],
      ],
      GOLD[1],
      2,
    );
    // The false eye, heavy-lidded.
    ell(h, 14, 21, 9.5, 9, FUR, { seams: false });
    ell(h, 14.5, 21.5, 7.5, 7, GOLD, { seams: false });
    ell(h, 15, 22, 5.5, 5.5, IRIS, { seams: false });
    ell(h, 16, 22, 3, 3.5, [INK, INK], { seams: false });
    rect(h, 13, 19, 2, 2, WHITE);
    poly(
      h,
      [
        [4, 11],
        [24, 18],
        [24, 21],
        [4, 15],
      ],
      RUST[0],
    );
    // Comb antenna.
    path(
      h,
      [
        [27, 13],
        [24, 6],
        [19, 2],
      ],
      IRIS[0],
      2,
    );
    for (const [x, y] of [
      [25, 8],
      [22, 5],
    ])
      line(h, x, y, x + 3, y - 3, IRIS[1]);
  });
  for (const [y, rx] of [
    [45, 3],
    [41, 4.5],
    [36, 5.5],
  ])
    ell(b, 29, y, rx, 4, FUR);
  ell(b, 29, 29, 7, 6, FUR);
  ell(b, 29, 20, 9, 8, FUR);
  // Small calm eyes and a third, jewelled one.
  eye(b, 23, 18, 3, 5);
  eye(b, 32, 18, 3, 5);
  blush(b, 21, 34, 24);
  smile(b, 29, 24);
  poly(
    b,
    [
      [29, 11],
      [32, 15],
      [29, 18],
      [26, 15],
    ],
    IRIS[1],
  );
  set(b, 28, 14, WHITE);
  return b;
}

/* Backs: 58x50, from behind and facing right. Bodies run to y=56 so the crop never shows a shaded edge. */
function dunehopperBack() {
  const b = buf(58, 50);
  // Sail ears from behind: orange hide with the ribs standing through; the right one shows a slice of its red face.
  shape(
    b,
    [
      [19, 30],
      [1, 22],
      [3, 12],
      [6, 1],
      [18, 12],
      [27, 24],
    ],
    SAND,
  );
  path(
    b,
    [
      [21, 27],
      [7, 5],
    ],
    SAND[0],
    2,
  );
  path(
    b,
    [
      [20, 28],
      [4, 19],
    ],
    SAND[0],
    2,
  );
  shape(
    b,
    [
      [31, 24],
      [40, 11],
      [53, 1],
      [55, 13],
      [57, 22],
      [41, 31],
    ],
    SAND,
  );
  poly(
    b,
    [
      [43, 27],
      [53, 8],
      [54, 21],
    ],
    SAIL[1],
  );
  path(
    b,
    [
      [37, 27],
      [50, 7],
    ],
    SAND[0],
    2,
  );
  ell(b, 29, 52, 19, 15, SAND);
  ell(b, 10, 49, 8, 9, SAND, { rot: 0.3 });
  ell(b, 48, 49, 8, 9, SAND, { rot: -0.3 });
  // Snout tip and cheek past the head, then the back of the head.
  ell(b, 44, 34, 5, 4, CREAM);
  ell(b, 31, 31, 14, 12, SAND);
  // Tail curling up over the rump, dark tuft.
  path(
    b,
    [
      [30, 49],
      [22, 51],
      [13, 50],
      [9, 45],
    ],
    SAND[0],
    3,
  );
  shape(
    b,
    [
      [6, 32],
      [13, 37],
      [13, 45],
      [9, 48],
      [3, 46],
      [2, 39],
    ],
    TUFT,
    3,
  );
  return b;
}

function dunewingBack() {
  const b = buf(58, 50);
  // Gliding membrane spread wide behind everything, arm along the leading edge.
  mirror(b, (h) => {
    shape(
      h,
      [
        [25, 28],
        [13, 26],
        [0, 20],
        [2, 31],
        [1, 40],
        [8, 39],
        [10, 48],
        [16, 45],
        [21, 56],
        [29, 50],
      ],
      SAIL,
    );
    path(
      h,
      [
        [24, 31],
        [3, 38],
      ],
      SAIL[0],
    );
    path(
      h,
      [
        [24, 34],
        [11, 46],
      ],
      SAIL[0],
    );
    path(
      h,
      [
        [25, 28],
        [13, 24],
        [3, 19],
      ],
      SAND[1],
      3,
    );
    path(
      h,
      [
        [25, 30],
        [13, 26],
        [4, 21],
      ],
      SAND[0],
    );
    ell(h, 3, 20, 3.5, 3.5, CREAM);
  });
  // Tall sails seen from the back: canvas in orange, masts showing.
  shape(
    b,
    [
      [24, 22],
      [13, 15],
      [7, 0],
      [20, 4],
      [29, 17],
    ],
    SAND,
  );
  path(
    b,
    [
      [25, 20],
      [10, 3],
    ],
    SAND[0],
    2,
  );
  path(
    b,
    [
      [18, 13],
      [18, 6],
    ],
    CREAM[0],
  );
  shape(
    b,
    [
      [32, 17],
      [38, 4],
      [50, 0],
      [46, 14],
      [37, 22],
    ],
    SAND,
  );
  poly(
    b,
    [
      [38, 17],
      [47, 3],
      [44, 13],
    ],
    SAIL[1],
  );
  path(
    b,
    [
      [35, 19],
      [47, 3],
    ],
    SAND[0],
    2,
  );
  ell(b, 29, 50, 12, 18, SAND);
  ell(b, 40, 28, 5, 4, CREAM);
  ell(b, 30, 25, 12, 10.5, SAND);
  // Tail swung round to the near side, split fan.
  path(
    b,
    [
      [29, 48],
      [23, 46],
      [17, 43],
      [13, 39],
    ],
    SAND[0],
    4,
  );
  shape(
    b,
    [
      [14, 42],
      [5, 41],
      [9, 37],
      [3, 31],
      [15, 35],
      [18, 39],
    ],
    TUFT,
    2,
  );
  return b;
}

function prismiteBack() {
  const b = buf(58, 50);
  // Three prongs of the glyph from behind, each cut into a lit face, a mid face and a shaded edge.
  const prong = (tip: Pt, l: Pt, r: Pt, bl: Pt, br: Pt) => {
    const mt: Pt = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 + 3],
      mb: Pt = [(bl[0] + br[0]) / 2, (bl[1] + br[1]) / 2];
    shape(b, [tip, r, br, bl, l], ROSE, 4);
    poly(b, [tip, mt, mb, bl, l], LIT[0]);
    poly(b, [tip, l, mt], LIT[1]);
    path(b, [tip, mt, mb], LIT[1]);
  };
  prong([6, 4], [3, 14], [15, 13], [13, 44], [26, 46]);
  prong([53, 7], [43, 17], [55, 19], [32, 46], [46, 44]);
  prong([30, 0], [22, 10], [37, 11], [23, 36], [36, 36]);
  // A bite chipped out of the right prong, and a crack running from it.
  poly(
    b,
    [
      [58, 23],
      [49, 28],
      [57, 33],
    ],
    "#000001",
  );
  b.p.forEach((c, i) => {
    if (c === "#000001") b.p[i] = null;
  });
  path(
    b,
    [
      [49, 28],
      [46, 31],
      [47, 34],
      [43, 37],
    ],
    CORE[0],
  );
  // The back of the cut: a many-faceted boss closing to a point, deep purple on the shaded side.
  const C: Pt = [27, 40],
    R: Pt[] = [
      [20, 27],
      [38, 27],
      [47, 39],
      [42, 56],
      [18, 56],
      [11, 40],
    ];
  const tones = [LIT[1], ROSE[1], CORE[1], CORE[0], ROSE[0], LIT[0]];
  R.forEach((p, i) => poly(b, [C, p, R[(i + 1) % 6]], tones[i]));
  for (const p of R) line(b, ...C, ...p, p[0] < 30 ? LIT[1] : ROSE[0]);
  // Glints.
  for (const [x, y] of [
    [27, 39],
    [9, 13],
    [31, 7],
  ]) {
    rect(b, x - 2, y, 5, 1, WHITE);
    rect(b, x, y - 2, 1, 5, WHITE);
  }
  // Loose chips in orbit, the big one knocked from the bite.
  const chip = (x: number, y: number, k: number) => {
    poly(
      b,
      [
        [x, y - k * 1.5],
        [x + k, y],
        [x, y + k * 1.5],
        [x - k, y],
      ],
      ROSE[0],
    );
    poly(
      b,
      [
        [x, y - k * 1.5],
        [x, y + k * 1.5],
        [x - k, y],
      ],
      LIT[1],
    );
  };
  chip(54, 31, 3.5);
  chip(4, 32, 3);
  chip(6, 46, 4);
  chip(53, 46, 3);
  chip(44, 4, 2.5);
  chip(17, 3, 2);
  return b;
}

function voltideBack() {
  const b = buf(58, 50);
  const ring = (cx: number, cy: number, rx: number, ry: number): Pt[] =>
    Array.from({ length: 9 }, (_, i) => {
      const t = Math.PI * (i / 4 - 1);
      return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry];
    });
  // Loops running off the bottom, the tail rising on the near left to its bulb.
  flex(b, ring(39, 48, 13, 9), 4.5);
  flex(b, ring(20, 46, 15, 11), 4.5);
  flex(
    b,
    [
      [14, 56],
      [6, 47],
      [5, 36],
      [11, 29],
      [11, 23],
    ],
    4.5,
  );
  shape(
    b,
    [
      [6, 17],
      [17, 17],
      [18, 24],
      [5, 24],
    ],
    CAP,
    2,
  );
  ell(b, 11, 9, 9, 9.5, GLOW);
  rect(b, 6, 4, 3, 3, WHITE);
  path(
    b,
    [
      [9, 15],
      [9, 10],
      [11, 12],
      [13, 10],
      [13, 15],
    ],
    ZIG[0],
  );
  // Neck, then the head from behind with its fin crest running down the spine.
  flex(
    b,
    [
      [31, 45],
      [37, 35],
      [38, 23],
    ],
    5.5,
  );
  shape(
    b,
    [
      [28, 22],
      [18, 21],
      [22, 25],
      [19, 30],
      [30, 28],
    ],
    FIN,
    2,
  );
  shape(
    b,
    [
      [47, 24],
      [57, 29],
      [51, 29],
      [51, 34],
      [43, 28],
    ],
    FIN,
    2,
  );
  ell(b, 47, 22, 8, 5, BELLY);
  ell(b, 39, 18, 13, 11, EEL);
  shape(
    b,
    [
      [47, 9],
      [44, 3],
      [39, 7],
      [35, 1],
      [31, 7],
      [25, 6],
      [28, 11],
      [22, 15],
      [29, 16],
      [27, 22],
      [33, 20],
      [35, 26],
      [38, 15],
    ],
    FIN,
    2,
  );
  path(
    b,
    [
      [43, 8],
      [36, 11],
      [32, 19],
    ],
    FIN[0],
  );
  return b;
}

function fumoxBack() {
  const b = buf(58, 50);
  for (const [x, y, r] of [
    [6, 26, 4.5],
    [10, 17, 3],
    [5, 9, 2.2],
    [51, 21, 5],
    [47, 11, 3.2],
    [53, 4, 2.4],
  ] as const)
    ell(b, x, y, r, r, REEK, { seams: false });
  form(
    b,
    (m) => {
      for (const [x, y, rx, ry] of [
        [28, 48, 26, 13],
        [14, 40, 11, 10],
        [43, 40, 11, 10],
        [29, 31, 16, 13],
        [25, 20, 10, 9],
        [35, 23, 8, 8],
      ])
        ell(m, x, y, rx, ry, LOAM, { seams: false });
    },
    LOAM,
    5,
  );
  for (const [x, y, u, v] of [
    [10, 33, 0, 27],
    [9, 40, 0, 39],
    [46, 32, 55, 25],
    [48, 42, 56, 39],
    [36, 19, 43, 13],
  ])
    line(b, x, y, u, v, STRAW[1], 2);
  shape(
    b,
    [
      [2, 46],
      [11, 48],
      [17, 45],
      [23, 49],
      [31, 47],
      [39, 50],
      [46, 45],
      [55, 47],
      [54, 56],
      [4, 56],
    ],
    REEK,
    2,
  );
  // Cabbage leaf, now on the near left; the eggshell pokes out on the far side.
  shape(
    b,
    [
      [21, 23],
      [13, 20],
      [10, 26],
      [4, 27],
      [6, 34],
      [2, 39],
      [10, 44],
      [19, 41],
      [24, 33],
    ],
    LEAF,
    3,
  );
  path(
    b,
    [
      [19, 25],
      [12, 34],
      [7, 39],
    ],
    LEAF[1],
  );
  path(
    b,
    [
      [12, 34],
      [10, 29],
    ],
    LEAF[1],
  );
  shape(
    b,
    [
      [45, 32],
      [48, 35],
      [50, 31],
      [53, 35],
      [56, 33],
      [56, 40],
      [52, 44],
      [47, 43],
      [44, 38],
    ],
    SHELL,
    2,
  );
  path(
    b,
    [
      [28, 15],
      [27, 9],
      [30, 6],
    ],
    LEAF[0],
    3,
  );
  shape(
    b,
    [
      [29, 7],
      [36, 9],
      [43, 5],
      [37, 0],
      [31, 2],
    ],
    LEAF,
    2,
  );
  shape(
    b,
    [
      [28, 8],
      [24, 1],
      [17, 1],
      [15, 6],
      [20, 10],
    ],
    LEAF,
    2,
  );
  return b;
}

function loomothBack() {
  const b = buf(58, 50);
  // Same rust and gold as the front, with no false eyes.
  const HIDE = RUST,
    DUST = GOLD,
    BAND = FUR[1],
    SPOT = IRIS[1];
  // Abdomen, mostly hidden once the wings fold over it.
  for (const [y, rx] of [
    [53, 4.5],
    [47, 5.5],
    [41, 6.5],
  ])
    ell(b, 32, y, rx, 5, FUR);
  // Hind wings overlap the body from each side; the near (left) one is broader.
  shape(
    b,
    [
      [31, 26],
      [14, 28],
      [6, 37],
      [7, 48],
      [13, 56],
      [27, 56],
      [31, 42],
    ],
    DUST,
    4,
  );
  shape(
    b,
    [
      [34, 26],
      [47, 29],
      [53, 37],
      [51, 47],
      [46, 56],
      [37, 56],
      [33, 40],
    ],
    DUST,
    4,
  );
  path(
    b,
    [
      [10, 40],
      [14, 44],
      [18, 41],
      [22, 44],
      [27, 39],
    ],
    HIDE[0],
    2,
  );
  path(
    b,
    [
      [51, 40],
      [46, 43],
      [42, 40],
      [37, 39],
    ],
    HIDE[0],
    2,
  );
  path(
    b,
    [
      [13, 46],
      [8, 49],
      [3, 47],
      [3, 43],
      [6, 42],
    ],
    HIDE[1],
    3,
  );
  path(
    b,
    [
      [47, 44],
      [51, 48],
      [55, 46],
      [55, 43],
    ],
    HIDE[0],
    3,
  );
  // Forewings, hooked at the tips, meeting over the back.
  const near: Pt[] = [
    [31, 27],
    [23, 13],
    [12, 4],
    [2, 1],
    [0, 9],
    [4, 8],
    [5, 12],
    [0, 23],
    [3, 33],
    [12, 37],
    [24, 36],
    [31, 33],
  ];
  const far: Pt[] = [
    [33, 27],
    [40, 14],
    [48, 7],
    [56, 5],
    [57, 13],
    [53, 11],
    [53, 15],
    [57, 24],
    [54, 32],
    [46, 36],
    [38, 35],
    [33, 33],
  ];
  shape(b, near, HIDE, 4);
  shape(b, far, HIDE, 4);
  // Muted pattern: a zigzag band, veins and a row of margin dots.
  path(
    b,
    [
      [11, 9],
      [9, 16],
      [14, 19],
      [10, 25],
      [16, 28],
      [14, 34],
    ],
    BAND,
    2,
  );
  path(
    b,
    [
      [47, 12],
      [49, 17],
      [44, 20],
      [48, 25],
      [43, 28],
      [45, 33],
    ],
    DUST[1],
    2,
  );
  for (const p of [
    [8, 8],
    [5, 27],
    [20, 34],
  ] as Pt[])
    line(b, 29, 29, ...p, HIDE[0]);
  for (const p of [
    [51, 11],
    [52, 30],
    [40, 33],
  ] as Pt[])
    line(b, 35, 29, ...p, HIDE[0]);
  for (const [x, y] of [
    [4, 21],
    [4, 28],
    [9, 33],
    [53, 21],
    [52, 28],
  ])
    rect(b, x, y, 2, 2, BAND);
  for (const [x, y] of [
    [18, 18],
    [21, 22],
    [47, 18],
  ])
    rect(b, x, y, 3, 2, SPOT);
  // Antennae, head turned right, and a shaggy thorax over the wing roots.
  path(
    b,
    [
      [33, 15],
      [30, 8],
      [25, 4],
    ],
    IRIS[0],
    2,
  );
  path(
    b,
    [
      [38, 15],
      [43, 8],
      [49, 3],
    ],
    IRIS[0],
    2,
  );
  for (const [x, y] of [
    [31, 9],
    [27, 5],
  ])
    line(b, x, y, x + 3, y - 3, IRIS[1]);
  for (const [x, y] of [
    [42, 9],
    [46, 5],
  ])
    line(b, x, y, x - 2, y - 3, IRIS[1]);
  ell(b, 36, 19, 7, 6.5, FUR);
  form(
    b,
    (m) => {
      poly(
        m,
        [
          [24, 22],
          [28, 23],
          [31, 20],
          [34, 23],
          [38, 20],
          [40, 24],
          [44, 25],
          [41, 29],
          [43, 33],
          [39, 34],
          [39, 39],
          [35, 37],
          [32, 42],
          [29, 37],
          [25, 39],
          [25, 34],
          [21, 32],
          [24, 28],
        ],
        FUR[1],
      );
    },
    FUR,
    4,
  );
  for (const [x, y] of [
    [29, 27],
    [35, 29],
    [31, 33],
  ])
    path(
      b,
      [
        [x - 2, y],
        [x, y + 2],
        [x + 2, y],
      ],
      FUR[0],
    );
  return b;
}

export const SHEETS = {
  dunehopper: () => sheet("creatures", [[dunehopper(), dunehopperBack()]]),
  dunewing: () => sheet("creatures", [[dunewing(), dunewingBack()]]),
  prismite: () => sheet("creatures", [[prismite(), prismiteBack()]]),
  voltide: () => sheet("creatures", [[voltide(), voltideBack()]]),
  fumox: () => sheet("creatures", [[fumox(), fumoxBack()]]),
  loomoth: () => sheet("creatures", [[loomoth(), loomothBack()]]),
};
