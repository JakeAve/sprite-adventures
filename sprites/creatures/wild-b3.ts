// The Spore line, the Sheet line and Mothball.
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

/* Spore line: one cream stalk and face; the cap goes from one, to three, to a honeycomb crown. */
const STEM = ["#d8a878", "#ffe4bc"],
  RED = ["#a83030", "#e4503c"],
  SPOT = ["#ecc090", "#fff6e4"],
  GILL = ["#9c6458", "#c48c74"];
const ORANGE = ["#b85418", "#f08c28"],
  VIOLET = ["#54307c", "#8458b4"];
const dome = (
  b: Sprite,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  spots: [number, number, number][],
) => {
  ell(b, cx, cy, rx - 2, 3.5, GILL, { seams: false });
  ell(b, cx, cy, rx, ry, RED, { clip: (_, y) => y < cy });
  for (const [x, y, r] of spots) ell(b, cx + x, cy + y, r, r * 0.8, SPOT, { seams: false });
};
const foot = (b: Sprite, x: number, y: number, rx: number) => ell(b, x, y, rx, 3.5, STEM);

function toadstub() {
  const b = buf();
  foot(b, 21, 51, 6);
  foot(b, 37, 51, 6);
  shape(
    b,
    [
      [20, 32],
      [38, 32],
      [41, 44],
      [39, 50],
      [33, 52],
      [25, 52],
      [19, 50],
      [17, 44],
    ],
    STEM,
    4,
  );
  dome(b, 29, 34, 21, 19, [
    [-10, -9, 4.5],
    [7, -13, 3.5],
    [13, -5, 3],
    [-2, -4, 2.5],
  ]);
  eye(b, 22, 39);
  eye(b, 33, 39);
  blush(b, 18, 37, 45);
  smile(b, 29, 45);
  return b;
}

function ringcap() {
  const b = buf();
  // Two young caps sprout either side, lower and smaller than the parent, from one ring at the base.
  for (const [x, y] of [
    [10, 40],
    [48, 43],
  ])
    shape(
      b,
      [
        [x - 4, y - 7],
        [x + 4, y - 7],
        [x + (x < 29 ? 9 : -3), 52],
        [x + (x < 29 ? 3 : -9), 52],
      ],
      STEM,
    );
  dome(b, 11, 32, 11, 12, [
    [-4, -6, 2.5],
    [4, -3, 2],
  ]);
  dome(b, 48, 39, 9.5, 10, [
    [2, -5, 2.5],
    [-4, -3, 1.6],
  ]);
  // The fairy ring: a loop of knotted root that all three grow from, sprouting buttons.
  const ring = (back: boolean) => {
    for (let i = 0; i < 18; i++) {
      const a = ((i + 0.5) / 18) * 6.283,
        x = 29 + Math.cos(a) * 24,
        y = 50 + Math.sin(a) * 4;
      if (Math.sin(a) < 0 !== back) continue;
      ell(b, x, y, 4, 2.8, STEM, { seams: false });
      if ([4, 8, 9, 13].includes(i)) {
        rect(b, x - 1, y - 3, 2, 3, STEM[0]);
        ell(b, x, y - 3, 3.5, 3.5, RED, { clip: (_, v) => v < y - 3, seams: false });
      }
    }
  };
  ring(true);
  foot(b, 20, 51, 7);
  foot(b, 39, 51, 7);
  ring(false);
  shape(
    b,
    [
      [22, 24],
      [36, 24],
      [39, 38],
      [41, 48],
      [35, 52],
      [23, 52],
      [17, 48],
      [19, 38],
    ],
    STEM,
    4,
  );
  dome(b, 30, 27, 19, 20, [
    [-9, -10, 4],
    [5, -15, 3],
    [11, -6, 3.5],
    [-3, -5, 2],
  ]);
  eye(b, 23, 32);
  eye(b, 33, 32);
  blush(b, 19, 37, 38);
  smile(b, 29, 39);
  for (const [x, y] of [
    [6, 49],
    [52, 49],
    [30, 53],
  ]) {
    rect(b, x - 1, y - 1, 3, 3, STEM[1]);
    ell(b, x + 0.5, y, 4, 4, RED, { clip: (_, v) => v < y });
  }
  return b;
}

function morelisk() {
  const b = buf();
  // Arms held wide, a skirt of stalk, broad feet.
  ell(b, 9, 40, 8, 4, STEM, { rot: -0.6 });
  ell(b, 49, 40, 8, 4, STEM, { rot: 0.6 });
  for (const x of [4, 54]) ell(b, x, 35, 3.5, 3.5, STEM);
  foot(b, 18, 52, 8);
  foot(b, 40, 52, 8);
  shape(
    b,
    [
      [19, 30],
      [39, 30],
      [42, 42],
      [47, 50],
      [38, 53],
      [20, 53],
      [11, 50],
      [16, 42],
    ],
    STEM,
    4,
  );
  // The tall comb: orange ridges round violet hollows.
  shape(
    b,
    [
      [29, 0],
      [36, 3],
      [42, 9],
      [46, 18],
      [47, 26],
      [44, 31],
      [14, 31],
      [11, 26],
      [12, 18],
      [16, 9],
      [22, 3],
    ],
    ORANGE,
    4,
  );
  // Packed hex cells with thin orange ridges between; only pixels well inside the crown are pitted.
  const crown = b.p.slice(),
    inCrown = (i: number, j: number) =>
      [
        [0, 0],
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2],
      ].every(([u, v]) => ORANGE.includes(crown[(j + v) * b.w + i + u]!));
  for (let k = -3; k <= 3; k++)
    for (let r = 0; r < 5; r++) {
      const x = 29 + k * 7,
        y = (4 + r * 7 + (k & 1 ? 3.5 : 0)) | 0,
        m = buf();
      poly(
        m,
        [
          [x - 1, y - 3],
          [x + 2, y - 3],
          [x + 4, y],
          [x + 2, y + 3],
          [x - 1, y + 3],
          [x - 3, y],
        ],
        INK,
      );
      for (let j = 0; j < b.h; j++)
        for (let i = 0; i < b.w; i++)
          if (get(m, i, j) && inCrown(i, j))
            set(b, i, j, !get(m, i, j - 2) || !get(m, i - 2, j) ? VIOLET[0] : VIOLET[1]);
    }
  // Violet frill where the crown sits on the stalk.
  shape(
    b,
    [
      [11, 29],
      [47, 29],
      [50, 33],
      [44, 36],
      [39, 33],
      [34, 37],
      [29, 33],
      [24, 37],
      [19, 33],
      [14, 36],
      [8, 33],
    ],
    VIOLET,
    2,
  );
  eye(b, 22, 39, 4, 5);
  eye(b, 33, 39, 4, 5);
  line(b, 21, 37, 26, 38, INK);
  line(b, 32, 38, 37, 37, INK);
  blush(b, 18, 38, 45);
  smile(b, 29, 46);
  return b;
}

/* Sheet line: pale cloth with the same eyes. Its hem goes blue, then deeper, then sea teal. */
const CLOTH = ["#a4b8d8", "#e4ecf8"],
  HEM = ["#2858a8", "#4c90dc"],
  PEG = ["#a87050", "#d09c70"],
  SAIL = ["#7c8ca0", "#bcc8d4"],
  TEAL = ["#2c8c88", "#5cc4b4"],
  MAST = ["#5c3c3c", "#a87050"];
// Recolours the lowest n pixels of every column of cloth: a hem, along the bottom edge only.
const hem = (b: Sprite, [s, c]: string[], [hs, hc]: string[], n: number, minY = 0) => {
  const old = b.p.slice();
  for (let y = minY; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      const v = old[y * b.w + x];
      if (
        ((v === s || v === c) && y + n < b.h && !old[(y + n) * b.w + x]) ||
        ((v === s || v === c) && y + n >= b.h)
      )
        set(b, x, y, v === s ? hs : hc);
    }
};

function booLet() {
  const b = buf();
  // A hanky: a knotted tuft on top, four corners drooping.
  shape(
    b,
    [
      [27, 16],
      [23, 8],
      [28, 10],
      [32, 6],
      [34, 9],
      [33, 17],
    ],
    CLOTH,
  );
  shape(
    b,
    [
      [24, 16],
      [34, 15],
      [41, 21],
      [43, 30],
      [52, 43],
      [43, 40],
      [39, 51],
      [33, 43],
      [28, 48],
      [22, 42],
      [14, 49],
      [15, 39],
      [6, 41],
      [14, 31],
      [16, 22],
    ],
    CLOTH,
    4,
  );
  hem(b, CLOTH, HEM, 3);
  ell(b, 29, 14.5, 5.5, 2, HEM, { seams: false });
  path(
    b,
    [
      [36, 28],
      [39, 36],
      [45, 40],
    ],
    CLOTH[0],
  );
  path(
    b,
    [
      [20, 31],
      [18, 39],
    ],
    CLOTH[0],
  );
  eye(b, 22, 25, 4, 5);
  eye(b, 32, 25, 4, 5);
  blush(b, 18, 37, 31);
  smile(b, 29, 32);
  return b;
}

// A clothes peg: the slats splay open above the spring and pinch the cloth below it.
const peg = (b: Sprite, x: number, y: number) => {
  for (const s of [-1, 1])
    shape(
      b,
      [
        [x + s * 2, y],
        [x + s * 5, y],
        [x + s * 3, y + 7],
        [x + s * 3, y + 15],
        [x, y + 15],
        [x, y + 7],
      ],
      PEG,
      1,
    );
  line(b, x, y + 9, x, y + 14, "#5c3c3c");
  rect(b, x - 3, y + 7, 7, 2, "#4c6490");
  rect(b, x - 3, y + 7, 7, 1, "#e0ecf4");
};

function linenshade() {
  const b = buf();
  // A bedsheet thrown over something tall, arms raised under it, one long trailing corner.
  shape(
    b,
    [
      [23, 6],
      [29, 3],
      [36, 5],
      [40, 12],
      [41, 20],
      [50, 18],
      [53, 24],
      [50, 29],
      [44, 29],
      [45, 40],
      [49, 48],
      [57, 50],
      [52, 54],
      [43, 52],
      [38, 46],
      [33, 53],
      [27, 46],
      [20, 54],
      [16, 46],
      [9, 51],
      [13, 38],
      [14, 29],
      [8, 29],
      [5, 24],
      [8, 18],
      [17, 20],
      [18, 11],
    ],
    CLOTH,
    4,
  );
  hem(b, CLOTH, HEM, 4, 40);
  for (const p of [
    [
      [18, 22],
      [15, 27],
      [11, 27],
    ],
    [
      [40, 22],
      [43, 27],
      [47, 27],
    ],
    [
      [22, 32],
      [20, 43],
    ],
    [
      [36, 33],
      [39, 42],
      [45, 49],
    ],
    [
      [29, 36],
      [28, 44],
    ],
  ] as Pt[][])
    path(b, p, CLOTH[0]);
  peg(b, 7, 13);
  peg(b, 51, 13);
  eye(b, 22, 14, 4, 5);
  eye(b, 33, 14, 4, 5);
  line(b, 21, 11, 26, 13, INK);
  line(b, 32, 13, 37, 11, INK);
  blush(b, 18, 38, 20);
  ell(b, 29.5, 24, 3.5, 3, [INK, INK], { seams: false });
  rect(b, 28, 25, 4, 1, "#e4503c");
  return b;
}

function galleghast() {
  const b = buf();
  // Broken mast behind, then the yard it flies from.
  shape(
    b,
    [
      [26, 8],
      [27, 1],
      [29, 4],
      [31, 0],
      [32, 8],
      [32, 48],
      [30, 55],
      [29, 51],
      [27, 54],
      [26, 46],
    ],
    MAST,
    2,
  );
  shape(
    b,
    [
      [0, 7],
      [2, 5],
      [29, 8],
      [56, 3],
      [58, 6],
      [29, 13],
      [1, 10],
    ],
    MAST,
    2,
  );
  // The sail: swollen by wind, ragged at the foot, its corners clawing forward.
  shape(
    b,
    [
      [6, 10],
      [52, 8],
      [50, 16],
      [52, 24],
      [57, 32],
      [57, 45],
      [53, 40],
      [52, 50],
      [47, 42],
      [43, 52],
      [40, 43],
      [35, 48],
      [31, 40],
      [25, 53],
      [22, 43],
      [17, 49],
      [15, 41],
      [8, 52],
      [7, 40],
      [1, 45],
      [2, 32],
      [7, 23],
      [8, 16],
    ],
    SAIL,
    4,
  );
  hem(b, SAIL, TEAL, 5, 34);
  // Tears right through, and seams where the canvas strips were sewn.
  const hole = (pts: Pt[]) => {
    const m = buf();
    poly(m, pts, INK);
    m.p.forEach((c, i) => {
      if (c) b.p[i] = null;
    });
  };
  hole([
    [11, 29],
    [15, 31],
    [13, 34],
    [16, 39],
    [11, 36],
    [12, 33],
  ]);
  hole([
    [46, 27],
    [50, 26],
    [48, 31],
    [51, 36],
    [46, 34],
  ]);
  hole([
    [37, 12],
    [42, 16],
    [39, 16],
    [40, 20],
    [36, 16],
  ]);
  for (const x of [17, 42])
    path(
      b,
      [
        [x, 12],
        [x - 1, 26],
        [x + (x < 29 ? -2 : 2), 38],
      ],
      SAIL[0],
    );
  for (const x of [9, 19, 39, 48]) line(b, x, 8, x + 1, 12, "#ecc090", 2);
  // Face: two hollows with teal fire, and a ragged grin.
  for (const [x, d] of [
    [20, 1],
    [33, -1],
  ]) {
    poly(
      b,
      [
        [x, 19 + (d < 0 ? 3 : 0)],
        [x + 7, 19 + (d > 0 ? 3 : 0)],
        [x + 7, 27],
        [x + 5, 29],
        [x + 2, 29],
        [x, 27],
      ],
      INK,
    );
    rect(b, x + 2, 23, 3, 4, "#7ce8d8");
    rect(b, x + 2, 23, 2, 2, WHITE);
  }
  poly(
    b,
    [
      [21, 32],
      [25, 34],
      [27, 32],
      [30, 35],
      [33, 32],
      [35, 34],
      [39, 32],
      [36, 38],
      [31, 40],
      [25, 38],
    ],
    INK,
  );
  return b;
}

/* Mothball: a round ball of lilac fluff. No spread wings: only comb feelers, tiny feet and two stubs. */
const LILAC = ["#9c84c4", "#cdb8ec"],
  FLUFF = ["#c4b4e0", "#f0e8fc"];
function mothball() {
  const b = buf();
  // Feather feelers, curling out.
  for (const s of [-1, 1]) {
    const X = (d: number) => 29 + s * d - (s < 0 ? 1 : 0),
      stem: Pt[] = [
        [X(5), 21],
        [X(9), 12],
        [X(14), 7],
        [X(20), 6],
      ];
    path(b, stem, "#7450a8", 2);
    // A fluffy comb plume along the outer half.
    ell(b, X(15) + 0.5, 8, 9, 4.5, ["#9c84c4", "#f0e8fc"], { rot: -s * 0.42, seams: false });
    for (const d of [10, 13, 16, 19]) {
      const y = (12 - (d - 9) * 0.55) | 0;
      line(b, X(d), y, X(d + 2), y - 5, "#a884d4");
      line(b, X(d), y, X(d + 3), y + 2, "#a884d4");
    }
    path(b, stem, "#7450a8");
  }

  ell(b, 22, 52, 4, 3, [LILAC[0], LILAC[0]]);
  ell(b, 36, 52, 4, 3, [LILAC[0], LILAC[0]]);
  // The ball, with tufts all round its edge in the same light.
  form(
    b,
    (m) => {
      ell(m, 29, 35, 18, 17, [INK, INK], { seams: false });
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 6.283 + 0.2,
          x = 29 + Math.cos(a) * 16.5,
          y = 35 + Math.sin(a) * 15.5,
          px = -Math.sin(a) * 2.5,
          py = Math.cos(a) * 2.5;
        poly(
          m,
          [
            [x + px, y + py],
            [x + Math.cos(a) * 3.8 - px * 0.4, y + Math.sin(a) * 3.5 - py * 0.4],
            [x - px, y - py],
          ],
          INK,
        );
      }
    },
    LILAC,
    4,
  );
  // A pale ruff across the middle, and loose curls of fuzz.
  form(
    b,
    (m) => {
      for (const [x, y, r] of [
        [18, 43, 5],
        [24, 45, 6],
        [31, 46, 6],
        [38, 44, 5],
        [29, 42, 7],
      ])
        ell(m, x, y, r, r, [INK, INK], { seams: false });
    },
    FLUFF,
    2,
  );
  for (const [x, y] of [
    [18, 25],
    [27, 22],
    [36, 24],
    [42, 32],
    [14, 34],
  ])
    path(
      b,
      [
        [x, y + 2],
        [x + 2, y],
        [x + 4, y + 2],
      ],
      LILAC[0],
    );
  for (const [x, y] of [
    [20, 22],
    [14, 30],
    [31, 20],
  ])
    path(
      b,
      [
        [x, y + 2],
        [x + 2, y],
        [x + 4, y + 1],
      ],
      FLUFF[1],
    );
  eye(b, 19, 29, 6, 7);
  eye(b, 33, 29, 6, 7);
  blush(b, 15, 40, 37);
  smile(b, 29, 38);
  return b;
}

/* Backs: drawn on a full 58x56 canvas and cut at the waist, so no helper shades or hems along the crop. */
const waist = (b: Sprite): Sprite => ({ w: 58, h: 50, p: b.p.slice(0, 58 * 50) });

function toadstubBack() {
  const b = buf();
  shape(
    b,
    [
      [22, 30],
      [40, 30],
      [44, 44],
      [43, 56],
      [19, 56],
      [18, 44],
    ],
    STEM,
    4,
  );
  // Little feet either side.
  ell(b, 17, 47, 8, 4.5, STEM);
  ell(b, 45, 47, 8, 4.5, STEM);
  // Gills fanning out under the cap.
  ell(b, 31, 29, 24, 8, [GILL[1], GILL[1]], { seams: false });
  dome(b, 31, 29, 27, 27, [
    [9, -16, 6],
    [-10, -20, 4.5],
    [-18, -7, 4],
    [1, -7, 3.5],
    [20, -5, 2.5],
  ]);
  for (let i = -4; i <= 4; i++)
    line(b, 31 + i * 3.5, 30, 31 + i * 4.6, 36 - Math.abs(i) * 0.7, GILL[0]);
  for (const [x, y] of [
    [27, 7],
    [23, 19],
    [43, 26],
    [35, 23],
    [17, 26],
  ])
    rect(b, x, y, 2, 2, SPOT[0]);
  return waist(b);
}

function ringcapBack() {
  const b = buf();
  for (const [x, y] of [
    [9, 45],
    [49, 38],
  ])
    shape(
      b,
      [
        [x - 5, y - 7],
        [x + 5, y - 7],
        [x + 5, 56],
        [x - 5, 56],
      ],
      STEM,
    );
  shape(
    b,
    [
      [21, 22],
      [39, 22],
      [43, 40],
      [45, 56],
      [15, 56],
      [17, 40],
    ],
    STEM,
    4,
  );
  dome(b, 30, 29, 21, 27, [
    [9, -14, 4.5],
    [-5, -20, 3.5],
    [-12, -7, 4],
    [4, -6, 2.5],
  ]);
  dome(b, 47, 38, 11, 13, [
    [3, -7, 3],
    [-4, -3, 2],
  ]);
  dome(b, 10, 45, 10, 11, [
    [-2, -6, 2.5],
    [4, -3, 1.8],
  ]);
  // The near side of the fairy ring, with its buttons.
  for (const [x, y] of [
    [3, 51],
    [11, 49],
    [19, 48],
    [27, 49],
    [35, 48],
    [43, 49],
    [51, 49],
    [57, 51],
  ])
    ell(b, x, y, 5, 3.2, STEM, { seams: false });
  for (const x of [19, 40]) {
    rect(b, x - 1, 43, 3, 5, STEM[1]);
    ell(b, x + 0.5, 44, 4.5, 5, RED, { clip: (_, v) => v < 44 });
  }
  return waist(b);
}

function moreliskBack() {
  const b = buf();
  ell(b, 8, 45, 9, 4.5, STEM, { rot: -0.6 });
  ell(b, 50, 45, 9, 4.5, STEM, { rot: 0.6 });
  for (const x of [4, 54]) ell(b, x, 39, 4, 4, STEM);
  shape(
    b,
    [
      [18, 36],
      [40, 36],
      [45, 47],
      [49, 56],
      [9, 56],
      [13, 47],
    ],
    STEM,
    4,
  );
  shape(
    b,
    [
      [29, 0],
      [37, 3],
      [45, 9],
      [50, 18],
      [51, 29],
      [47, 35],
      [11, 35],
      [7, 29],
      [8, 18],
      [13, 9],
      [21, 3],
    ],
    ORANGE,
    4,
  );
  const crown = b.p.slice(),
    inCrown = (i: number, j: number) =>
      [
        [0, 0],
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2],
      ].every(([u, v]) => ORANGE.includes(crown[(j + v) * b.w + i + u]!));
  for (let k = -3; k <= 3; k++)
    for (let r = 0; r < 5; r++) {
      const x = 29 + k * 8,
        y = 4 + r * 8 + (k & 1 ? 4 : 0),
        m = buf();
      poly(
        m,
        [
          [x - 2, y - 3],
          [x + 2, y - 3],
          [x + 4, y],
          [x + 2, y + 4],
          [x - 2, y + 4],
          [x - 4, y],
        ],
        INK,
      );
      for (let j = 0; j < b.h; j++)
        for (let i = 0; i < b.w; i++)
          if (get(m, i, j) && inCrown(i, j))
            set(b, i, j, !get(m, i, j - 2) || !get(m, i - 2, j) ? VIOLET[0] : VIOLET[1]);
    }
  shape(
    b,
    [
      [7, 33],
      [51, 33],
      [55, 38],
      [48, 42],
      [42, 39],
      [36, 43],
      [29, 39],
      [22, 43],
      [16, 39],
      [10, 42],
      [3, 38],
    ],
    VIOLET,
    2,
  );
  return waist(b);
}

function booLetBack() {
  const b = buf();
  shape(
    b,
    [
      [28, 11],
      [24, 2],
      [30, 5],
      [35, 0],
      [36, 5],
      [35, 12],
    ],
    CLOTH,
  );
  shape(
    b,
    [
      [24, 10],
      [37, 9],
      [46, 16],
      [49, 28],
      [57, 43],
      [47, 39],
      [44, 56],
      [14, 56],
      [12, 42],
      [1, 45],
      [10, 31],
      [12, 18],
    ],
    CLOTH,
    4,
  );
  hem(b, CLOTH, HEM, 4);
  ell(b, 31, 10, 7, 2.8, HEM, { seams: false });
  for (const p of [
    [
      [22, 16],
      [19, 28],
      [13, 37],
    ],
    [
      [40, 18],
      [41, 30],
      [46, 36],
    ],
    [
      [30, 17],
      [29, 34],
      [31, 50],
    ],
  ] as Pt[][])
    path(b, p, CLOTH[0]);
  return waist(b);
}

function linenshadeBack() {
  const b = buf();
  shape(
    b,
    [
      [24, 4],
      [31, 0],
      [40, 3],
      [45, 12],
      [45, 19],
      [52, 18],
      [56, 23],
      [52, 30],
      [45, 30],
      [47, 40],
      [52, 56],
      [12, 56],
      [2, 51],
      [0, 45],
      [9, 47],
      [14, 38],
      [15, 30],
      [7, 30],
      [2, 24],
      [6, 17],
      [15, 19],
      [17, 10],
    ],
    CLOTH,
    4,
  );
  hem(b, CLOTH, HEM, 5, 26);
  for (const p of [
    [
      [18, 23],
      [14, 27],
      [9, 27],
    ],
    [
      [42, 23],
      [46, 27],
      [51, 27],
    ],
    [
      [24, 30],
      [20, 40],
      [10, 48],
    ],
    [
      [38, 32],
      [40, 49],
    ],
    [
      [31, 27],
      [29, 49],
    ],
  ] as Pt[][])
    path(b, p, CLOTH[0]);
  peg(b, 6, 13);
  peg(b, 52, 13);
  return waist(b);
}

function galleghastBack() {
  const b = buf();
  // The same sail from behind, so the wind hollows it toward us.
  shape(
    b,
    [
      [6, 9],
      [52, 11],
      [50, 17],
      [51, 25],
      [56, 33],
      [57, 50],
      [52, 44],
      [49, 56],
      [42, 46],
      [36, 56],
      [30, 45],
      [24, 56],
      [18, 44],
      [12, 56],
      [7, 45],
      [1, 48],
      [1, 33],
      [8, 24],
      [6, 17],
    ],
    SAIL,
    4,
  );
  hem(b, SAIL, TEAL, 6, 34);
  const hole = (pts: Pt[]) => {
    const m = buf();
    poly(m, pts, INK);
    m.p.forEach((c, i) => {
      if (c) b.p[i] = null;
    });
  };
  hole([
    [45, 29],
    [41, 31],
    [43, 34],
    [40, 39],
    [46, 36],
    [44, 33],
  ]);
  hole([
    [11, 27],
    [7, 28],
    [9, 32],
    [6, 37],
    [12, 34],
  ]);
  hole([
    [21, 13],
    [16, 17],
    [20, 17],
    [19, 22],
    [23, 17],
  ]);
  for (const x of [18, 43])
    path(
      b,
      [
        [x, 13],
        [x + 1, 28],
        [x + (x < 29 ? -2 : 2), 40],
      ],
      SAIL[0],
    );
  // Mast and yard are on the near side.
  shape(
    b,
    [
      [25, 9],
      [26, 1],
      [28, 5],
      [31, 0],
      [32, 9],
      [33, 56],
      [25, 56],
    ],
    MAST,
    2,
  );
  shape(
    b,
    [
      [0, 9],
      [2, 6],
      [29, 7],
      [56, 5],
      [58, 8],
      [29, 13],
      [1, 12],
    ],
    MAST,
    2,
  );
  for (const x of [9, 18, 40, 49]) line(b, x, 7, x - 1, 13, "#ecc090", 2);
  for (const y of [9, 11]) line(b, 25, y - 2, 32, y + 2, "#ecc090");
  return waist(b);
}

function mothballBack() {
  const b = buf();
  for (const s of [-1, 1]) {
    const X = (d: number) => 32 + s * d - (s < 0 ? 1 : 0),
      stem: Pt[] = [
        [X(5), 20],
        [X(10), 10],
        [X(16), 5],
        [X(23), 4],
      ];
    path(b, stem, "#7450a8", 2);
    ell(b, X(17) + 0.5, 7, 10.5, 5, ["#9c84c4", "#f0e8fc"], { rot: -s * 0.4, seams: false });
    for (const d of [11, 15, 19, 22]) {
      const y = (11 - (d - 10) * 0.55) | 0;
      line(b, X(d), y, X(d + 2), y - 5, "#a884d4");
      line(b, X(d), y, X(d + 3), y + 2, "#a884d4");
    }
    path(b, stem, "#7450a8");
  }
  // The two stubs.
  ell(b, 6, 39, 5, 6, LILAC, { rot: -0.5 });
  ell(b, 55, 39, 4, 6, LILAC, { rot: 0.5 });
  form(
    b,
    (m) => {
      ell(m, 31, 38, 23, 22, [INK, INK], { seams: false });
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * 6.283 + 0.2,
          x = 31 + Math.cos(a) * 21.5,
          y = 38 + Math.sin(a) * 20.5,
          px = -Math.sin(a) * 2.8,
          py = Math.cos(a) * 2.8;
        poly(
          m,
          [
            [x + px, y + py],
            [x + Math.cos(a) * 4.5 - px * 0.4, y + Math.sin(a) * 4.2 - py * 0.4],
            [x - px, y - py],
          ],
          INK,
        );
      }
    },
    LILAC,
    5,
  );
  // The ruff's ends wrapping round from the front.
  form(
    b,
    (m) => {
      for (const [x, y, r] of [
        [11, 48, 5],
        [16, 52, 6],
        [51, 46, 5],
        [47, 51, 6],
      ])
        ell(m, x, y, r, r, [INK, INK], { seams: false });
    },
    FLUFF,
    2,
  );
  for (const [x, y] of [
    [17, 26],
    [28, 21],
    [40, 26],
    [22, 36],
    [35, 34],
    [44, 39],
    [29, 45],
    [13, 34],
  ])
    path(
      b,
      [
        [x, y + 3],
        [x + 3, y],
        [x + 6, y + 3],
      ],
      LILAC[0],
    );
  for (const [x, y] of [
    [19, 23],
    [31, 28],
    [16, 41],
  ])
    path(
      b,
      [
        [x, y + 2],
        [x + 2, y],
        [x + 4, y + 1],
      ],
      FLUFF[1],
    );
  return waist(b);
}

export const SHEETS = {
  toadstub: () => sheet("creatures", [[toadstub(), toadstubBack()]]),
  ringcap: () => sheet("creatures", [[ringcap(), ringcapBack()]]),
  morelisk: () => sheet("creatures", [[morelisk(), moreliskBack()]]),
  "boo-let": () => sheet("creatures", [[booLet(), booLetBack()]]),
  linenshade: () => sheet("creatures", [[linenshade(), linenshadeBack()]]),
  galleghast: () => sheet("creatures", [[galleghast(), galleghastBack()]]),
  mothball: () => sheet("creatures", [[mothball(), mothballBack()]]),
};
