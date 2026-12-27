// Mewsli, the Gulp line, the Pond line and the Kett line.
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
  flip,
  mirror,
  sheet,
  type Sprite,
  type Pt,
} from "../lib.ts";

const PINK = ["#cc6c78", "#f4a4a4"],
  BLUSH = "#f4848c";

// Smooth tube through pts, radius running from r0 to r1, lit from the upper left.
function tube(b: Sprite, pts: Pt[], r0: number, r1: number, c: string[]) {
  const m = buf(b.w, b.h),
    n = pts.length - 1;
  pts.slice(1).forEach(([x, y], i) => {
    const [x0, y0] = pts[i],
      steps = Math.ceil(Math.hypot(x - x0, y - y0)) * 2 || 1;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps,
        r = r0 + ((r1 - r0) * (i + t)) / n;
      ell(m, x0 + (x - x0) * t, y0 + (y - y0) * t, r, r, ["#000000", "#000000"], { seams: false });
    }
  });
  const old = b.p.slice(),
    d = Math.max(1, Math.round(Math.min(r0, r1) * 0.7));
  m.p.forEach((v, i) => {
    if (!v) return;
    const x = i % b.w,
      y = (i / b.w) | 0;
    const seam = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ].some(
      ([u, w]) => !get(m, x + u, y + w) && x + u >= 0 && x + u < b.w && old[(y + w) * b.w + x + u],
    );
    set(b, x, y, seam || !get(m, x + d, y + d) ? c[0] : c[1]);
  });
}

/* Mewsli: a cat tucked into a perfect loaf */
function mewsli() {
  const b = buf(),
    r = ["#cc6420", "#f49c40"],
    stripe = "#a84414",
    cream = ["#ecd4ac", "#fff0d4"];
  // Loaf: flat bottom, high square shoulders, domed top.
  ell(b, 32, 34, 22, 13, r);
  ell(b, 32, 42, 23, 12, r, { seams: false, clip: (_, y) => y < 52 });
  for (const x of [34, 41, 48])
    poly(
      b,
      [
        [x, 21],
        [x + 4, 21],
        [x + 1, 32],
      ],
      stripe,
    );
  // Head sunk into the front of the loaf.
  poly(
    b,
    [
      [7, 30],
      [8, 14],
      [19, 24],
    ],
    r[1],
  );
  poly(
    b,
    [
      [25, 24],
      [36, 14],
      [37, 30],
    ],
    r[0],
  );
  poly(
    b,
    [
      [10, 26],
      [10, 19],
      [16, 24],
    ],
    PINK[1],
  );
  poly(
    b,
    [
      [28, 24],
      [34, 19],
      [34, 26],
    ],
    PINK[0],
  );
  ell(b, 22, 33, 16, 12.5, r);
  for (const x of [17, 21, 25]) rect(b, x, 21, 2, x === 21 ? 7 : 5, stripe);
  for (const y of [32, 36]) {
    rect(b, 7, y, 4, 2, stripe);
    rect(b, 34, y, 4, 2, stripe);
  }
  ell(b, 22, 39, 8, 5, cream, { seams: false });
  eye(b, 13, 30, 3, 5);
  eye(b, 28, 30, 3, 5);
  rect(b, 21, 36, 3, 2, PINK[0]);
  path(
    b,
    [
      [18, 39],
      [20, 41],
      [22, 39],
      [24, 41],
      [26, 39],
    ],
    INK,
  );
  rect(b, 10, 36, 3, 2, BLUSH);
  rect(b, 31, 36, 3, 2, BLUSH);
  // Tucked paws, and the tail wrapped round the front.
  ell(b, 16, 50, 5, 3, cream);
  ell(b, 27, 50, 5, 3, cream);
  tube(
    b,
    [
      [53, 39],
      [54, 47],
      [49, 51],
      [41, 51],
      [35, 49],
    ],
    3.8,
    3,
    r,
  );
  for (const x of [42, 48]) rect(b, x, 49, 2, 5, stripe);
  return b;
}

/* Gulp line: a bottle drifting neck-down; the violet cap and strings grow into a collar and coils. */
const AQUA = ["#24949c", "#64d4cc"],
  VIO = ["#6c48a8", "#a47cd8"],
  SHINE = "#c8f4ec";

function gulpet() {
  const b = buf();
  // Strings.
  tube(
    b,
    [
      [24, 39],
      [19, 43],
      [21, 48],
      [17, 53],
    ],
    1.6,
    1.1,
    VIO,
  );
  tube(
    b,
    [
      [34, 39],
      [39, 43],
      [37, 48],
      [41, 53],
    ],
    1.6,
    1.1,
    VIO,
  );
  tube(
    b,
    [
      [29, 40],
      [31, 45],
      [27, 49],
      [29, 54],
    ],
    1.6,
    1.1,
    VIO,
  );
  // Upside-down bottle: ridged base on top, shoulders sloping to the neck.
  const body: Pt[] = [
    [17, 13],
    [19, 9],
    [24, 7],
    [34, 7],
    [39, 9],
    [41, 13],
    [41, 25],
    [38, 29],
    [33, 32],
    [33, 36],
    [25, 36],
    [25, 32],
    [20, 29],
    [17, 25],
  ];
  poly(b, body, (x, y) => (x + y * 0.35 > 46 || x > 37 ? AQUA[0] : AQUA[1]));
  line(b, 18, 13, 39, 13, AQUA[0]);
  rect(b, 21, 15, 2, 9, SHINE);
  rect(b, 21, 26, 2, 2, SHINE);
  ell(b, 29, 37.5, 6.5, 3.5, VIO, { seams: false });
  for (const x of [25, 28, 31]) rect(b, x, 37, 1, 3, VIO[0]);
  eye(b, 23, 18, 3, 5);
  eye(b, 33, 18, 3, 5);
  rect(b, 21, 24, 3, 2, BLUSH);
  rect(b, 35, 24, 3, 2, BLUSH);
  path(
    b,
    [
      [27, 24],
      [29, 26],
      [31, 24],
    ],
    INK,
  );
  return b;
}

function carboyle() {
  const b = buf();
  // Four thick tentacles, each ending in a tight curl.
  const curl = (cx: number, cy: number, R: number, d: number, from: Pt) => {
    const pts: Pt[] = [from];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22,
        a = -Math.PI / 2 + d * t * 5.6,
        q = R * (1 - t * 0.62);
      pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]);
    }
    tube(b, pts, 2.8, 1.3, VIO);
  };
  curl(9, 43, 8, -1, [21, 39]);
  curl(49, 43, 8, 1, [37, 39]);
  curl(21, 48, 5.5, -1, [27, 40]);
  curl(37, 48, 5.5, 1, [31, 40]);
  // The great jar, neck down.
  ell(b, 29, 21, 23, 19, AQUA);
  poly(
    b,
    [
      [19, 36],
      [39, 36],
      [35, 42],
      [23, 42],
    ],
    AQUA[0],
  );
  // Violet brine sloshing in the bottom half, seen through the glass.
  for (let y = 29; y < 40; y++)
    for (let x = 6; x < 53; x++) {
      const c = get(b, x, y);
      if (
        y > 29 + Math.sin(x / 4) * 1.6 &&
        (c === AQUA[0] || c === AQUA[1]) &&
        ((x - 29) / 20) ** 2 + ((y - 21) / 16.5) ** 2 < 1
      )
        set(b, x, y, c === AQUA[1] ? VIO[1] : VIO[0]);
    }
  // Glass handle loops and glint.
  mirror(b, (h) =>
    tube(
      h,
      [
        [9, 14],
        [3, 16],
        [2, 23],
        [8, 27],
      ],
      2,
      2,
      AQUA,
    ),
  );
  path(
    b,
    [
      [13, 18],
      [15, 11],
      [21, 6],
    ],
    SHINE,
    2,
  );
  rect(b, 12, 21, 2, 3, SHINE);
  // Collar at the mouth.
  ell(b, 29, 42, 11, 3.8, VIO, { seams: false });
  for (let x = 21; x < 39; x += 4) rect(b, x, 42, 1, 3, VIO[0]);
  // Heavy-lidded eyes and a broad smile.
  eye(b, 19, 17, 4, 6);
  eye(b, 35, 17, 4, 6);
  line(b, 17, 15, 23, 17, INK, 2);
  line(b, 35, 17, 41, 15, INK, 2);
  path(
    b,
    [
      [23, 26],
      [26, 28],
      [32, 28],
      [35, 26],
    ],
    INK,
  );
  rect(b, 15, 24, 4, 2, BLUSH);
  rect(b, 39, 24, 4, 2, BLUSH);
  return b;
}

/* Pond line: the same huge mouth and three gill fronds; the back rises into a river delta. */
const SKY = ["#3884c4", "#70c0ec"],
  SAND = ["#c89454", "#ecc478"],
  DEEP = ["#245494", "#3470c4"],
  WATER = "#2858a8";
const gills = (h: Sprite, x: number, y: number, k: number) => {
  for (const [dx, dy] of [
    [-9, -6],
    [-11, 1],
    [-8, 8],
  ]) {
    tube(
      h,
      [
        [x, y + dy * 0.3],
        [x + dx * k, y + dy * k],
      ],
      2.2 * k,
      1.6 * k,
      DEEP,
    );
  }
};

function muddlet() {
  const b = buf(),
    r = SKY;
  // Paddle tail.
  tube(
    b,
    [
      [36, 48],
      [44, 49],
      [49, 45],
      [50, 39],
    ],
    4,
    2.5,
    r,
  );
  ell(b, 50, 39, 4, 6, DEEP, { rot: 0.5 });
  ell(b, 29, 46, 10, 8, r);
  ell(b, 29, 48, 6, 5, SAND, { seams: false });
  ell(b, 20, 52, 5, 2.8, r);
  ell(b, 38, 52, 5, 2.8, r);
  mirror(b, (h) => gills(h, 15, 32, 1));
  ell(b, 29, 33, 17, 12, r);
  eye(b, 17, 26, 4, 5);
  eye(b, 37, 26, 4, 5);
  rect(b, 26, 28, 1, 2, r[0]);
  rect(b, 31, 28, 1, 2, r[0]);
  // Wide open grin.
  poly(
    b,
    [
      [17, 35],
      [23, 36],
      [35, 36],
      [41, 35],
      [37, 41],
      [32, 43],
      [26, 43],
      [21, 41],
    ],
    INK,
  );
  ell(b, 29, 41.5, 6, 2.5, PINK, { seams: false });
  rect(b, 13, 33, 3, 2, BLUSH);
  rect(b, 42, 33, 3, 2, BLUSH);
  // A dab of mud.
  ell(b, 30, 22, 4, 2, SAND, { seams: false });
  rect(b, 36, 23, 2, 2, SAND[0]);
  return b;
}

function deltoad() {
  const b = buf(),
    r = SKY;
  // Haunches.
  ell(b, 9, 43, 9, 9, r);
  ell(b, 49, 43, 9, 9, r);
  // The great humped back.
  ell(b, 29, 27, 24, 24, r, { clip: (_, y) => y < 46 });
  // Delta: a fan of sand, one river at the peak splitting again and again.
  poly(
    b,
    [
      [26, 3],
      [32, 3],
      [38, 11],
      [45, 20],
      [49, 30],
      [9, 30],
      [13, 20],
      [20, 11],
    ],
    (x, y) => (x + y * 0.5 > 48 ? SAND[0] : SAND[1]),
  );
  tube(
    b,
    [
      [29, 3],
      [28, 9],
      [29, 14],
    ],
    2,
    2,
    [WATER, WATER],
  );
  for (const pts of [
    [
      [29, 14],
      [23, 18],
      [21, 24],
      [21, 30],
    ],
    [
      [23, 18],
      [16, 22],
      [12, 29],
    ],
    [
      [29, 14],
      [35, 19],
      [36, 25],
      [37, 30],
    ],
    [
      [35, 19],
      [42, 23],
      [46, 29],
    ],
    [
      [29, 14],
      [30, 21],
      [29, 30],
    ],
  ] as Pt[][])
    path(b, pts, WATER, 2);
  // Gill fronds, as on Muddlet but bigger.
  mirror(b, (h) => gills(h, 11, 34, 0.9));
  // Eye bumps and the wide head.
  ell(b, 17, 28, 7, 6.5, r);
  ell(b, 41, 28, 7, 6.5, r);
  ell(b, 29, 39, 22, 11, r);
  eye(b, 15, 26, 4, 5);
  eye(b, 39, 26, 4, 5);
  line(b, 13, 23, 21, 25, INK, 2);
  line(b, 37, 25, 45, 23, INK, 2);
  path(
    b,
    [
      [13, 38],
      [17, 42],
      [23, 43],
      [35, 43],
      [41, 42],
      [45, 38],
    ],
    INK,
    2,
  );
  ell(b, 29, 48, 13, 4, SAND, { seams: false });
  rect(b, 9, 37, 3, 2, BLUSH);
  rect(b, 46, 37, 3, 2, BLUSH);
  rect(b, 26, 34, 2, 1, r[0]);
  rect(b, 31, 34, 2, 1, r[0]);
  // Front feet with round toes.
  for (const x of [13, 45]) {
    ell(b, x, 51, 7, 3, r);
    for (const i of [-5, 0, 5]) ell(b, x + i, 53, 2.3, 2, r, { seams: false });
  }
  return b;
}

/* Kett line: copper, a spout for a snout, a lid knob on the head, the tail or crest arching as the handle. */
const COPPER = ["#a44428", "#dc7840"],
  IRON = ["#5c3c3c", "#7c5044"],
  FLAME = ["#f0a028", "#ffdc68"],
  STEAM = ["#98b4d0", "#d4e4f4"];

function kettlit() {
  const b = buf(),
    r = COPPER;
  // Tail swings up and over as the handle, tipped with a flame.
  // Lizard crest down the outside of the tail.
  for (const [x, y, u, v] of [
    [52, 39, 57, 37],
    [54, 31, 57, 26],
    [52, 21, 56, 15],
    [46, 13, 48, 7],
  ])
    poly(
      b,
      [
        [x - 3, y],
        [u, v],
        [x, y + 4],
      ],
      FLAME[0],
    );
  tube(
    b,
    [
      [44, 45],
      [51, 39],
      [53, 28],
      [49, 18],
      [42, 13],
      [34, 13],
    ],
    3.8,
    2.6,
    r,
  );
  poly(
    b,
    [
      [34, 15],
      [28, 13],
      [31, 11],
      [28, 6],
      [34, 9],
      [36, 7],
      [37, 14],
    ],
    FLAME[0],
  );
  poly(
    b,
    [
      [35, 14],
      [31, 12],
      [32, 10],
      [36, 12],
    ],
    FLAME[1],
  );
  ell(b, 20, 51, 5, 3.5, r);
  ell(b, 43, 51, 5, 3.5, r);
  // Squat kettle body.
  poly(
    b,
    [
      [19, 27],
      [41, 27],
      [47, 36],
      [49, 45],
      [46, 50],
      [17, 50],
      [14, 45],
      [15, 36],
    ],
    (x, y) => (x + y * 0.4 > 59 || y > 46 ? r[0] : r[1]),
  );
  ell(b, 31, 44, 9, 6, ["#e8c49c", "#fff0d4"], { seams: false });
  for (const y of [42, 45]) line(b, 24, y, 37, y, "#e8c49c");
  // Lid and knob.
  ell(b, 30, 27, 13, 4, r);
  ell(b, 30, 22, 3.5, 3, IRON);
  // Little clawed arms.
  for (const [x, d] of [
    [20, -1],
    [43, 1],
  ]) {
    tube(
      b,
      [
        [x, 42],
        [x + d * 4, 45],
        [x + d * 4, 47],
      ],
      2.8,
      2.5,
      r,
    );
    for (const i of [-2, 0, 2]) set(b, x + d * 4 + i, 49, WHITE);
  }
  // Spout snout, with a puff.
  tube(
    b,
    [
      [21, 39],
      [12, 37],
      [7, 30],
    ],
    5,
    3,
    r,
  );
  ell(b, 7, 29, 4, 2, [IRON[0], IRON[0]], { rot: 0.5, seams: false });
  ell(b, 7, 21, 3.5, 3, STEAM, { seams: false });
  ell(b, 12, 15, 2.5, 2.2, STEAM, { seams: false });
  eye(b, 23, 30, 4, 5);
  eye(b, 37, 30, 4, 5);
  rect(b, 40, 37, 4, 2, BLUSH);
  path(
    b,
    [
      [27, 37],
      [30, 39],
      [33, 37],
    ],
    INK,
  );
  rect(b, 19, 52, 1, 2, WHITE);
  rect(b, 43, 52, 1, 2, WHITE);
  return b;
}

function mulltide() {
  const b = buf(),
    r = COPPER,
    water = ["#3470c4", "#4c90dc"];
  const puff = (l: number[][]) => l.forEach(([x, y, p, q]) => ell(b, x, y, p, q, STEAM));
  // Tail rising clear of the neck, ending in a splash of water.
  tube(
    b,
    [
      [37, 47],
      [48, 46],
      [53, 39],
      [50, 31],
      [51, 24],
    ],
    4.5,
    2,
    r,
  );
  poly(
    b,
    [
      [51, 27],
      [44, 22],
      [49, 21],
      [47, 13],
      [52, 18],
      [57, 12],
      [55, 23],
    ],
    water[1],
  );
  poly(
    b,
    [
      [51, 26],
      [55, 23],
      [57, 12],
      [53, 19],
    ],
    water[0],
  );
  // Coil, then a long S of a neck, water-blue down the throat.
  tube(
    b,
    [
      [40, 43],
      [29, 40],
      [16, 42],
      [13, 47],
    ],
    4,
    4.5,
    r,
  );
  tube(
    b,
    [
      [13, 46],
      [18, 50],
      [30, 50],
      [41, 47],
    ],
    4.5,
    5,
    r,
  );
  tube(
    b,
    [
      [33, 49],
      [39, 42],
      [37, 35],
      [29, 31],
      [25, 26],
      [27, 21],
    ],
    5,
    4.5,
    r,
  );
  tube(
    b,
    [
      [30, 48],
      [36, 42],
      [34, 37],
      [27, 33],
      [23, 27],
      [24, 22],
    ],
    1.8,
    1.8,
    water,
  );
  puff([
    [8, 51, 7, 4.5],
    [19, 52, 8, 3.5],
    [47, 52, 9, 4],
    [34, 53, 7, 3],
  ]);
  // Kettle head: handle crest, lid, and a long whistling spout.
  tube(
    b,
    [
      [21, 11],
      [24, 3],
      [33, 2],
      [40, 6],
      [38, 15],
    ],
    2,
    2,
    IRON,
  );
  tube(
    b,
    [
      [21, 19],
      [12, 17],
      [7, 9],
    ],
    4.8,
    2.6,
    r,
  );
  ell(b, 29, 17, 12, 10, r);
  ell(b, 30, 8, 8.5, 2.8, r);
  ell(b, 30, 5, 3, 2.3, IRON);
  ell(b, 7, 8, 3.8, 2, [IRON[0], IRON[0]], { rot: 0.6, seams: false });
  puff([
    [4, 3, 3, 2.5],
    [12, 3, 3, 2.2],
    [5, 27, 3.5, 3],
  ]);
  // Fire under the lid.
  for (const x of [23, 29, 35]) {
    poly(
      b,
      [
        [x - 2, 11],
        [x, 6],
        [x + 1, 9],
        [x + 3, 5],
        [x + 3, 11],
      ],
      FLAME[0],
    );
    rect(b, x, 10, 2, 2, FLAME[1]);
  }
  eye(b, 22, 15, 4, 5);
  eye(b, 33, 15, 4, 5);
  line(b, 20, 12, 27, 15, INK, 2);
  line(b, 32, 15, 39, 12, INK, 2);
  path(
    b,
    [
      [25, 22],
      [28, 24],
      [31, 24],
      [34, 22],
    ],
    INK,
  );
  rect(b, 37, 20, 3, 2, BLUSH);
  return b;
}

/* Backs: drawn on a full 58x56 canvas and cut at the waist, so no helper shades or hems along the crop. */
const waist = (b: Sprite): Sprite => ({ w: 58, h: 50, p: b.p.slice(0, 58 * 50) });

function mewsliBack() {
  const b = buf(),
    r = ["#cc6420", "#f49c40"],
    stripe = "#a84414";
  // Head beyond the loaf.
  poly(
    b,
    [
      [22, 18],
      [25, 1],
      [35, 11],
    ],
    r[1],
  );
  poly(
    b,
    [
      [41, 11],
      [52, 1],
      [54, 19],
    ],
    r[0],
  );
  ell(b, 38, 20, 17, 14, r);
  for (const x of [31, 37, 43]) rect(b, x, 7, 3, x === 37 ? 10 : 7, stripe);
  rect(b, 50, 20, 5, 2, stripe);
  rect(b, 49, 25, 5, 2, stripe);
  // The loaf seen from behind, its stripes crossing the back.
  ell(b, 26, 48, 26, 21, r);
  ell(b, 26, 56, 26, 22, r, { seams: false });
  for (const y of [32, 39, 46])
    poly(
      b,
      [
        [14, y],
        [25, y + 3],
        [37, y],
        [38, y + 3],
        [25, y + 7],
        [13, y + 3],
      ],
      stripe,
    );
  // Tail wrapped round the side.
  tube(
    b,
    [
      [12, 56],
      [6, 49],
      [5, 40],
      [9, 34],
    ],
    4.5,
    3.2,
    r,
  );
  for (const y of [37, 44]) rect(b, 2, y, 8, 2, stripe);
  return waist(b);
}

function gulpetBack() {
  const b = buf();
  // A tangle of tentacle-strings: two curling out, three trailing off the bottom.
  tube(
    b,
    [
      [23, 37],
      [15, 40],
      [9, 39],
      [5, 34],
      [7, 29],
      [11, 30],
      [10, 33],
    ],
    2.2,
    1.2,
    VIO,
  );
  tube(
    b,
    [
      [37, 37],
      [45, 41],
      [51, 39],
      [54, 33],
      [51, 29],
      [48, 31],
      [49, 34],
    ],
    2.2,
    1.2,
    VIO,
  );
  tube(
    b,
    [
      [24, 39],
      [18, 45],
      [13, 47],
      [10, 56],
    ],
    2.2,
    1.6,
    VIO,
  );
  tube(
    b,
    [
      [30, 39],
      [33, 45],
      [27, 50],
      [30, 56],
    ],
    2.2,
    1.6,
    VIO,
  );
  tube(
    b,
    [
      [36, 39],
      [40, 45],
      [46, 48],
      [45, 56],
    ],
    2.2,
    1.6,
    VIO,
  );
  const body: Pt[] = [
    [13, 9],
    [16, 4],
    [22, 1],
    [38, 1],
    [44, 4],
    [47, 9],
    [47, 23],
    [43, 28],
    [36, 31],
    [36, 35],
    [24, 35],
    [24, 31],
    [17, 28],
    [13, 23],
  ];
  poly(b, body, (x, y) => (x + y * 0.35 > 52 || x > 42 ? AQUA[0] : AQUA[1]));
  // Glass: ridged base, mould seam down the back, glints and trapped bubbles.
  line(b, 14, 8, 46, 8, AQUA[0]);
  for (const x of [20, 26, 32, 38]) line(b, x, 3, x, 7, AQUA[0]);
  line(b, 35, 10, 35, 25, AQUA[0]);
  line(b, 35, 26, 33, 29, AQUA[0]);
  rect(b, 17, 12, 3, 11, SHINE);
  rect(b, 17, 25, 3, 2, SHINE);
  line(b, 39, 11, 43, 13, SHINE);
  for (const [x, y] of [
    [26, 22],
    [29, 16],
  ])
    path(
      b,
      [
        [x, y + 1],
        [x + 1, y],
        [x + 2, y + 1],
        [x + 1, y + 2],
        [x, y + 1],
      ],
      SHINE,
    );
  ell(b, 30, 37, 9, 4, VIO, { seams: false });
  for (const x of [25, 29, 33]) rect(b, x, 36, 1, 4, VIO[0]);
  return waist(b);
}

function carboyleBack() {
  const b = buf();
  const curl = (cx: number, cy: number, R: number, d: number, from: Pt) => {
    const pts: Pt[] = [from];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22,
        a = -Math.PI / 2 + d * t * 5.6,
        q = R * (1 - t * 0.62);
      pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]);
    }
    tube(b, pts, 3.4, 1.5, VIO);
  };
  tube(
    b,
    [
      [25, 44],
      [20, 49],
      [18, 56],
    ],
    4,
    3,
    VIO,
  );
  tube(
    b,
    [
      [35, 44],
      [40, 49],
      [42, 56],
    ],
    4,
    3,
    VIO,
  );
  ell(b, 30, 22, 24, 22, AQUA);
  poly(
    b,
    [
      [19, 39],
      [41, 39],
      [37, 45],
      [23, 45],
    ],
    AQUA[0],
  );
  for (let y = 28; y < 44; y++)
    for (let x = 5; x < 56; x++) {
      const c = get(b, x, y);
      if (
        y > 30 + Math.sin(x / 4 + 2) * 1.8 &&
        (c === AQUA[0] || c === AQUA[1]) &&
        ((x - 30) / 21) ** 2 + ((y - 22) / 19.5) ** 2 < 1
      )
        set(b, x, y, c === AQUA[1] ? VIO[1] : VIO[0]);
    }
  // Handle loops and glint.
  tube(
    b,
    [
      [9, 13],
      [3, 16],
      [2, 24],
      [8, 28],
    ],
    2,
    2,
    AQUA,
  );
  tube(
    b,
    [
      [51, 13],
      [55, 16],
      [55, 24],
      [51, 28],
    ],
    2,
    2,
    AQUA,
  );
  path(
    b,
    [
      [13, 19],
      [15, 11],
      [22, 5],
    ],
    SHINE,
    2,
  );
  rect(b, 12, 22, 2, 4, SHINE);
  ell(b, 30, 45, 12, 4, VIO, { seams: false });
  for (let x = 22; x < 40; x += 4) rect(b, x, 45, 1, 3, VIO[0]);
  curl(8, 42, 7.5, -1, [21, 45]);
  curl(50, 42, 7.5, 1, [39, 45]);
  return waist(b);
}

// The front's gill fronds on a head centred on cx.
const bgills = (b: Sprite, cx: number, dx: number, y: number, k: number) => {
  const h = buf();
  gills(h, 29 - dx, y, k);
  const o = flip(h);
  for (let j = 0; j < b.h; j++)
    for (let i = 0; i < b.w; i++) {
      set(b, i + cx - 29, j, get(h, i, j));
      set(b, i + cx - 29, j, get(o, i, j));
    }
};

function muddletBack() {
  const b = buf(),
    r = SKY;
  bgills(b, 31, 17, 23, 1.15);
  ell(b, 28, 50, 17, 15, r);
  ell(b, 31, 24, 20, 15, r);
  // The dab of mud.
  ell(b, 29, 13, 6, 3, SAND, { seams: false });
  rect(b, 37, 15, 3, 2, SAND[0]);
  // Paddle tail, raised low on the near side, clear of the gills.
  tube(
    b,
    [
      [25, 56],
      [14, 53],
      [9, 47],
    ],
    5,
    3,
    r,
  );
  poly(
    b,
    [
      [7, 50],
      [2, 44],
      [1, 36],
      [3, 32],
      [9, 35],
      [13, 41],
      [13, 47],
    ],
    (x, y) => (x + y * 0.4 > 24 ? DEEP[0] : DEEP[1]),
  );
  path(
    b,
    [
      [9, 46],
      [6, 40],
      [4, 35],
    ],
    r[1],
  );
  return waist(b);
}

function deltoadBack() {
  const b = buf(),
    r = SKY;
  // Eye bumps and the wide head beyond the hump.
  ell(b, 20, 10, 7.5, 7, r);
  ell(b, 44, 10, 7.5, 7, r);
  bgills(b, 32, 19, 19, 0.95);
  ell(b, 32, 19, 21, 12, r);
  ell(b, 28, 49, 26, 29, r);
  // The delta, flowing back off the peak.
  poly(
    b,
    [
      [25, 22],
      [31, 22],
      [38, 29],
      [45, 39],
      [50, 56],
      [6, 56],
      [11, 39],
      [18, 29],
    ],
    (x, y) => (x + y * 0.4 > 59 ? SAND[0] : SAND[1]),
  );
  tube(
    b,
    [
      [28, 22],
      [27, 28],
      [28, 33],
    ],
    2.2,
    2.2,
    [WATER, WATER],
  );
  for (const pts of [
    [
      [28, 33],
      [21, 37],
      [18, 43],
      [18, 52],
    ],
    [
      [21, 37],
      [14, 42],
      [11, 50],
    ],
    [
      [28, 33],
      [35, 38],
      [37, 44],
      [38, 52],
    ],
    [
      [35, 38],
      [42, 43],
      [45, 50],
    ],
    [
      [28, 33],
      [29, 41],
      [27, 52],
    ],
  ] as Pt[][])
    path(b, pts, WATER, 2);
  ell(b, 2, 50, 9, 10, r);
  ell(b, 55, 50, 9, 10, r);
  return waist(b);
}

function kettlitBack() {
  const b = buf(),
    r = COPPER;
  // Spout snout poking past, with its puff.
  tube(
    b,
    [
      [40, 39],
      [50, 36],
      [53, 28],
    ],
    5.5,
    3,
    r,
  );
  ell(b, 53, 27, 3.8, 2, [IRON[0], IRON[0]], { rot: -0.3, seams: false });
  ell(b, 53, 19, 3.5, 3, STEAM, { seams: false });
  ell(b, 49, 13, 2.5, 2.2, STEAM, { seams: false });
  poly(
    b,
    [
      [19, 22],
      [43, 22],
      [50, 33],
      [53, 46],
      [50, 56],
      [12, 56],
      [9, 46],
      [12, 33],
    ],
    (x, y) => (x + y * 0.4 > 65 ? r[0] : r[1]),
  );
  ell(b, 31, 22, 15, 4.5, r);
  ell(b, 31, 17, 4, 3.5, IRON);
  // Tail arching up as the handle, crested, its flame at the tip.
  for (const [x, y, u, v] of [
    [7, 42, 0, 40],
    [6, 32, 0, 27],
    [8, 22, 2, 15],
    [15, 12, 13, 4],
  ])
    poly(
      b,
      [
        [x + 3, y - 2],
        [u, v],
        [x, y + 5],
      ],
      FLAME[0],
    );
  tube(
    b,
    [
      [20, 54],
      [10, 47],
      [7, 33],
      [10, 19],
      [18, 11],
      [28, 9],
    ],
    4.5,
    3,
    r,
  );
  poly(
    b,
    [
      [27, 11],
      [33, 13],
      [32, 9],
      [38, 9],
      [33, 6],
      [35, 1],
      [29, 5],
      [26, 2],
      [25, 9],
    ],
    FLAME[0],
  );
  poly(
    b,
    [
      [27, 10],
      [32, 9],
      [31, 7],
      [28, 7],
    ],
    FLAME[1],
  );
  return waist(b);
}

function mulltideBack() {
  const b = buf(),
    r = COPPER,
    water = ["#3470c4", "#4c90dc"];
  // Long whistling spout, past the head.
  tube(
    b,
    [
      [44, 22],
      [52, 16],
      [54, 7],
    ],
    4.8,
    2.6,
    r,
  );
  ell(b, 54, 6, 3.8, 2, [IRON[0], IRON[0]], { rot: -0.6, seams: false });
  ell(b, 48, 3, 3, 2.4, STEAM, { seams: false });
  // The coil it rests on, then the S of the neck, water-blue showing at the throat.
  tube(
    b,
    [
      [14, 50],
      [24, 43],
      [36, 45],
      [44, 52],
    ],
    5,
    5,
    r,
  );
  tube(
    b,
    [
      [33, 56],
      [40, 45],
      [36, 36],
      [30, 30],
      [33, 21],
    ],
    8,
    5,
    r,
  );
  tube(
    b,
    [
      [41, 51],
      [47, 44],
      [43, 36],
      [37, 31],
      [39, 24],
    ],
    1.8,
    1.8,
    water,
  );
  tube(
    b,
    [
      [28, 13],
      [31, 4],
      [40, 3],
      [47, 8],
      [46, 16],
    ],
    2,
    2,
    IRON,
  );
  ell(b, 37, 19, 13, 11, r);
  ell(b, 37, 9, 9.5, 3, r);
  ell(b, 37, 6, 3, 2.3, IRON);
  for (const x of [29, 36, 43]) {
    poly(
      b,
      [
        [x - 2, 13],
        [x, 8],
        [x + 1, 11],
        [x + 3, 7],
        [x + 3, 13],
      ],
      FLAME[0],
    );
    rect(b, x, 12, 2, 2, FLAME[1]);
  }
  // Tail up on the near side, ending in its splash.
  tube(
    b,
    [
      [26, 56],
      [13, 50],
      [8, 39],
      [11, 30],
      [11, 23],
    ],
    5.5,
    2.4,
    r,
  );
  poly(
    b,
    [
      [11, 27],
      [3, 21],
      [9, 20],
      [5, 11],
      [12, 17],
      [18, 10],
      [16, 22],
    ],
    water[1],
  );
  poly(
    b,
    [
      [11, 26],
      [16, 22],
      [18, 10],
      [13, 18],
    ],
    water[0],
  );
  for (const [x, y, p, q] of [
    [5, 50, 8, 5],
    [51, 50, 9, 5],
    [18, 52, 7, 4],
  ])
    ell(b, x, y, p, q, STEAM);
  return waist(b);
}

export const SHEETS = {
  mewsli: () => sheet("creatures", [[mewsli(), mewsliBack()]]),
  gulpet: () => sheet("creatures", [[gulpet(), gulpetBack()]]),
  carboyle: () => sheet("creatures", [[carboyle(), carboyleBack()]]),
  muddlet: () => sheet("creatures", [[muddlet(), muddletBack()]]),
  deltoad: () => sheet("creatures", [[deltoad(), deltoadBack()]]),
  kettlit: () => sheet("creatures", [[kettlit(), kettlitBack()]]),
  mulltide: () => sheet("creatures", [[mulltide(), mulltideBack()]]),
};
