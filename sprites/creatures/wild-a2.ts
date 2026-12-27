// The Inch line (a sewing family) and the Dew line.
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
  sheet,
  type Sprite,
  type Pt,
} from "../lib.ts";

/* Inch line: lemon body, red pin-head antennae. Tape measure, then thread spool, then quilt. */
const LEMON = ["#d8a018", "#ffe45c"],
  RED = ["#a83030", "#e4503c"],
  CLOTH = ["#b8b4cc", "#fff6e4"],
  SKY = ["#2c7c94", "#4cb4c4"];
const pin = (b: Sprite, x0: number, y0: number, x: number, y: number) => {
  line(b, x0, y0, x, y, INK);
  ell(b, x + 0.5, y + 0.5, 2.5, 2.5, RED, { seams: false });
  set(b, x - 1, y - 1, WHITE);
};

function inchlet() {
  const b = buf(),
    r = LEMON;
  // The loop: segments from the tail foot, up over the arch, down to the neck.
  const seg: Pt[] = [
    [48, 49],
    [47, 43],
    [46, 36],
    [43, 30],
    [38, 27],
    [32, 28],
    [29, 33],
    [27, 39],
    [25, 45],
  ];
  ell(b, 49, 52, 6, 3, r);
  seg.forEach(([x, y]) => ell(b, x, y, 5.8, 5.8, r));
  // Tape-measure ticks round the outside of the arch.
  for (const [x0, y0, x1, y1] of [
    [53, 43, 50, 43],
    [51, 35, 49, 36],
    [47, 26, 45, 28],
    [39, 22, 39, 26],
    [31, 23, 32, 25],
  ])
    line(b, x0, y0, x1, y1, INK);
  ell(b, 23, 52, 7, 3, r);
  pin(b, 12, 31, 8, 21);
  pin(b, 22, 30, 25, 20);
  ell(b, 17, 40, 11, 10.5, r);
  eye(b, 11, 36, 3, 5);
  eye(b, 20, 36, 3, 5);
  rect(b, 8, 43, 2, 2, RED[1]);
  rect(b, 24, 43, 2, 2, RED[1]);
  path(
    b,
    [
      [15, 44],
      [17, 45],
      [19, 44],
    ],
    INK,
  );
  return b;
}

function cocoil() {
  const b = buf(),
    r = CLOTH;
  const flange = (y: number) => {
    ell(b, 28, y + 2, 19, 4.5, [RED[0], RED[0]], { seams: false });
    ell(b, 28, y, 19, 4.5, [RED[1], RED[1]], { seams: false });
  };
  flange(48);
  // Wound cocoon, bulging in the middle.
  poly(
    b,
    [
      [16, 15],
      [40, 15],
      [44, 25],
      [45, 33],
      [43, 41],
      [39, 47],
      [17, 47],
      [13, 41],
      [11, 33],
      [12, 25],
    ],
    (x, y) => (x + (y >> 1) > 47 || x > 39 ? r[0] : r[1]),
  );
  for (const y of [16, 20, 24, 37, 41]) line(b, 13, y + 4, 43, y - 1, r[0]);
  flange(12);
  ell(b, 28, 11, 4, 1.8, [RED[0], RED[0]], { seams: false });
  pin(b, 22, 10, 17, 3);
  pin(b, 33, 10, 38, 3);
  // The inchworm's face peeking out of the winding.
  ell(b, 27, 30, 11, 8, [r[0], r[0]], { seams: false });
  ell(b, 27, 30, 9.5, 6.8, LEMON, { seams: false });
  eye(b, 21, 27, 3, 4);
  eye(b, 30, 27, 3, 4);
  path(
    b,
    [
      [25, 33],
      [27, 34],
      [29, 33],
    ],
    INK,
  );
  // Loose end of red thread.
  path(
    b,
    [
      [43, 40],
      [49, 42],
      [53, 39],
      [55, 43],
      [52, 47],
      [49, 45],
      [50, 51],
      [55, 53],
    ],
    RED[1],
  );
  path(
    b,
    [
      [13, 40],
      [28, 44],
      [43, 40],
    ],
    RED[1],
    2,
  );
  return b;
}

const BIND = ["#7450a8", "#a884d4"];
// A square of n x n cloth pieces with running stitches, turned by angle a about its centre.
const quilter =
  (b: Sprite) =>
  (cx: number, cy: number, size: number, n: number, cols: string[][], k: number, a: number) => {
    const c = size / n,
      cos = Math.cos(a),
      sin = Math.sin(a);
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const dx = x + 0.5 - cx,
          dy = y + 0.5 - cy,
          i = Math.floor(dx * cos + dy * sin + size / 2),
          j = Math.floor(-dx * sin + dy * cos + size / 2);
        if (i < 0 || j < 0 || i >= size || j >= size) continue;
        const u = Math.floor(i / c),
          v = Math.floor(j / c),
          p = cols[(u + v * k) % cols.length],
          du = i - u * c,
          dv = j - v * c;
        // A bound edge holds the wing together as one square; pale stitches run along each join.
        const q = i + j > size * 1.15 ? 0 : 1,
          edge = i < 2 || j < 2 || i >= size - 2 || j >= size - 2,
          stitch = !edge && ((u && du < 1 && j % 3 < 1.5) || (v && dv < 1 && i % 3 < 1.5));
        set(b, x, y, edge ? BIND[q] : stitch ? INK : p[q]);
      }
  };

function quiltwing() {
  const b = buf();
  const quilt = quilter(b);
  quilt(14, 42, 17, 2, [SKY, RED], 1, -0.2);
  quilt(44, 42, 17, 2, [RED, SKY], 1, 0.2);
  quilt(13, 19, 23, 3, [RED, CLOTH, SKY], 1, 0.18);
  quilt(45, 19, 23, 3, [SKY, CLOTH, RED], 1, -0.18);
  // Where each wing is pinned to the body.
  for (const [x, y] of [
    [20, 27],
    [38, 27],
    [20, 39],
    [38, 39],
  ] as Pt[])
    line(b, 29, y < 30 ? 28 : 36, x, y, LEMON[0], 3);
  for (const [y, rx] of [
    [49, 3],
    [45, 4],
    [40, 5],
    [34, 5.5],
  ])
    ell(b, 29, y, rx, 4, LEMON);
  pin(b, 25, 15, 18, 4);
  pin(b, 32, 15, 39, 4);
  ell(b, 29, 23, 9, 8.5, LEMON);
  eye(b, 23, 20, 3, 5);
  eye(b, 32, 20, 3, 5);
  rect(b, 22, 26, 2, 2, RED[1]);
  rect(b, 34, 26, 2, 2, RED[1]);
  path(
    b,
    [
      [27, 27],
      [29, 28],
      [31, 27],
    ],
    INK,
  );
  return b;
}

/* Dew line: violet bodies carrying a glossy drop, which grows into a lantern. */
const MITE = ["#9468c4", "#c8a0ec"],
  DROP = ["#6c2c9c", "#a450d0"],
  VIO = ["#6c48a8", "#a47cd8"],
  GLOW = ["#e478d0", "#ffc4ec"];

function dewmite() {
  const b = buf(),
    r = MITE;
  // Stubby legs.
  for (const [a, c, d] of [
    [
      [19, 44],
      [11, 44],
      [10, 50],
    ],
    [
      [22, 48],
      [16, 49],
      [16, 53],
    ],
    [
      [39, 44],
      [47, 44],
      [48, 50],
    ],
    [
      [36, 48],
      [42, 49],
      [42, 53],
    ],
  ] as Pt[][])
    path(b, [a, c, d], r[0], 2);
  ell(b, 29, 44, 13, 9, r);
  // The drop, riding high on its back.
  poly(
    b,
    [
      [30, 8],
      [39, 20],
      [21, 22],
    ],
    DROP[1],
  );
  ell(b, 29, 27, 14, 13, DROP);
  poly(
    b,
    [
      [30, 8],
      [35, 15],
      [38, 20],
      [31, 17],
    ],
    DROP[0],
  );
  ell(b, 22, 23, 2.5, 4, [WHITE, WHITE], { rot: 0.6, seams: false });
  rect(b, 26, 18, 2, 2, WHITE);
  ell(b, 29, 44, 10, 7.5, r);
  eye(b, 23, 41, 3, 4);
  eye(b, 33, 41, 3, 4);
  path(
    b,
    [
      [27, 47],
      [29, 48],
      [31, 47],
    ],
    INK,
  );
  rect(b, 26, 51, 2, 2, r[0]);
  rect(b, 31, 51, 2, 2, r[0]);
  return b;
}

function webwick() {
  const b = buf(),
    r = VIO;
  // Four legs a side: up to a high knee, then down to a fine foot.
  const leg = (hip: Pt, knee: Pt, foot: Pt, c: string) => {
    line(b, ...hip, ...knee, c, 2);
    line(b, ...knee, ...foot, c, 2);
    ell(b, knee[0] + 1, knee[1] + 1, 2, 2, [c, c], { seams: false });
  };
  for (const s of [-1, 1]) {
    const X = (d: number): number => (s < 0 ? 28 : 29) + s * d,
      c = s < 0 ? r[1] : "#8c60c8";
    leg([X(6), 36], [X(18), 10], [X(27), 31], c);
    leg([X(6), 39], [X(22), 25], [X(26), 53], c);
    leg([X(6), 43], [X(15), 39], [X(16), 53], c);
    leg([X(4), 45], [X(8), 47], [X(8), 53], c);
  }
  // Drop-shaped lantern abdomen.
  line(b, 28, 1, 28, 5, r[1], 2);
  poly(
    b,
    [
      [29, 3],
      [38, 14],
      [20, 14],
    ],
    GLOW[1],
  );
  ell(b, 29, 19, 12, 12, GLOW);
  ell(b, 29, 19, 6, 8, [GLOW[1], WHITE], { seams: false });
  for (const s of [-1, 1])
    path(
      b,
      [
        [29, 5],
        [29 + s * 7, 12],
        [29 + s * 8, 21],
        [29 + s * 4, 30],
      ],
      r[0],
    );
  line(b, 29, 4, 29, 30, r[0]);
  rect(b, 23, 8, 13, 2, r[1]);
  rect(b, 23, 29, 13, 3, r[0]);
  ell(b, 29, 39, 9.5, 8, r);
  eye(b, 23, 36, 3, 4);
  eye(b, 33, 36, 3, 4);
  for (const x of [26, 31]) {
    rect(b, x, 34, 2, 2, INK);
  }
  // Fangs, each with a bead of venom.
  for (const x of [25, 32]) {
    rect(b, x, 45, 2, 4, WHITE);
    rect(b, x, 49, 2, 2, DROP[1]);
  }
  return b;
}

/* Backs: 58x50, seen from behind, facing away and to the right. */
const back = () => buf(58, 50);
function inchletBack() {
  const b = back(),
    r = LEMON;
  pin(b, 40, 17, 36, 5);
  pin(b, 49, 17, 53, 6);
  // Head ahead on the right, its neck dipping behind the near arch.
  for (const [x, y] of [
    [36, 48],
    [40, 41],
    [42, 33],
  ])
    ell(b, x, y, 7, 7, r);
  ell(b, 44, 24, 11.5, 11, r);
  for (const [x, y] of [
    [9, 54],
    [9, 47],
    [10, 40],
    [13, 33],
    [19, 29],
    [26, 30],
    [30, 36],
    [31, 44],
    [30, 52],
  ])
    ell(b, x, y, 8, 8, r);
  for (const [x0, y0, x1, y1] of [
    [1, 48, 5, 47],
    [3, 36, 7, 38],
    [9, 25, 12, 29],
    [21, 20, 21, 25],
    [32, 24, 29, 27],
  ])
    line(b, x0, y0, x1, y1, INK);
  return b;
}
function cocoilBack() {
  const b = back(),
    r = CLOTH;
  poly(
    b,
    [
      [11, 13],
      [45, 13],
      [51, 27],
      [53, 39],
      [50, 50],
      [6, 50],
      [3, 39],
      [5, 27],
    ],
    (x, y) => (x + (y >> 1) > 55 || x > 46 ? r[0] : r[1]),
  );
  for (const y of [17, 22, 27, 42]) line(b, 6, y + 6, 49, y - 1, r[0]);
  // A sliver of the inchworm peeking round the right side.
  ell(b, 50, 28, 6, 8, LEMON);
  ell(b, 28, 12, 22, 6, [RED[0], RED[0]], { seams: false });
  ell(b, 28, 10, 22, 6, [RED[1], RED[1]], { seams: false });
  ell(b, 28, 9, 5, 2.2, [RED[0], RED[0]], { seams: false });
  pin(b, 21, 8, 15, 2);
  pin(b, 35, 8, 42, 2);
  path(
    b,
    [
      [4, 37],
      [28, 44],
      [52, 36],
    ],
    RED[1],
    3,
  );
  path(
    b,
    [
      [18, 41],
      [12, 44],
      [7, 41],
      [2, 44],
      [3, 49],
      [7, 48],
    ],
    RED[1],
    2,
  );
  return b;
}
function quiltwingBack() {
  const b = back(),
    quilt = quilter(b);
  pin(b, 29, 11, 22, 3);
  pin(b, 39, 11, 48, 3);
  ell(b, 35, 15, 10, 9, LEMON);
  quilt(12, 43, 21, 2, [SKY, RED], 1, -0.2);
  quilt(47, 43, 19, 2, [RED, SKY], 1, 0.2);
  quilt(13, 19, 26, 3, [RED, CLOTH, SKY], 1, 0.18);
  quilt(49, 28, 19, 3, [SKY, CLOTH, RED], 1, -0.18);
  for (const [x, y] of [
    [20, 28],
    [41, 29],
    [19, 40],
    [41, 40],
  ] as Pt[])
    line(b, 30, y < 35 ? 29 : 37, x, y, LEMON[0], 3);
  for (const [y, rx] of [
    [49, 4],
    [44, 5.5],
    [38, 6],
    [31, 7],
  ])
    ell(b, 30, y, rx, 4.5, LEMON);
  ell(b, 32, 25, 7, 6, LEMON);
  return b;
}
function dewmiteBack() {
  const b = back(),
    r = MITE;
  for (const pts of [
    [
      [12, 42],
      [4, 41],
      [2, 50],
    ],
    [
      [16, 46],
      [9, 49],
      [9, 54],
    ],
    [
      [44, 38],
      [53, 35],
      [56, 45],
    ],
    [
      [42, 45],
      [50, 46],
      [52, 54],
    ],
  ] as Pt[][])
    path(b, pts, r[0], 3);
  ell(b, 44, 35, 11, 10, r);
  ell(b, 28, 50, 21, 11, r);
  poly(
    b,
    [
      [28, 1],
      [42, 19],
      [11, 21],
    ],
    DROP[1],
  );
  ell(b, 26, 29, 19, 18, DROP);
  poly(
    b,
    [
      [28, 1],
      [36, 11],
      [40, 18],
      [30, 15],
    ],
    DROP[0],
  );
  ell(b, 17, 24, 3, 6, [WHITE, WHITE], { rot: 0.6, seams: false });
  rect(b, 22, 16, 3, 3, WHITE);
  return b;
}
function webwickBack() {
  const b = back(),
    r = VIO;
  const leg = (hip: Pt, knee: Pt, foot: Pt, c: string) => {
    line(b, ...hip, ...knee, c, 3);
    line(b, ...knee, ...foot, c, 3);
    ell(b, knee[0] + 1.5, knee[1] + 1.5, 2.5, 2.5, [c, c], { seams: false });
  };
  for (const s of [-1, 1]) {
    const X = (d: number): number => 28 + s * d,
      c = s < 0 ? r[1] : "#8c60c8";
    leg([X(8), 35], [X(20), 6], [X(27), 28], c);
    leg([X(8), 39], [X(25), 21], [X(28), 50], c);
    leg([X(8), 43], [X(19), 34], [X(21), 50], c);
  }
  // Head and fangs beyond the lantern.
  ell(b, 43, 22, 10, 9, r);
  ell(b, 27, 48, 13, 9, r);
  poly(
    b,
    [
      [26, 8],
      [37, 22],
      [15, 22],
    ],
    GLOW[1],
  );
  ell(b, 26, 29, 15.5, 15.5, GLOW);
  ell(b, 26, 29, 8, 10, [GLOW[1], WHITE], { seams: false });
  for (const s of [-1, 1])
    path(
      b,
      [
        [26, 11],
        [26 + s * 9, 19],
        [26 + s * 11, 31],
        [26 + s * 5, 44],
      ],
      r[0],
    );
  line(b, 26, 9, 26, 44, r[0]);
  line(b, 25, 2, 25, 9, r[1], 2);
  rect(b, 18, 14, 17, 3, r[1]);
  rect(b, 19, 42, 15, 4, r[0]);
  return b;
}

export const SHEETS = {
  inchlet: () => sheet("creatures", [[inchlet(), inchletBack()]]),
  cocoil: () => sheet("creatures", [[cocoil(), cocoilBack()]]),
  quiltwing: () => sheet("creatures", [[quiltwing(), quiltwingBack()]]),
  dewmite: () => sheet("creatures", [[dewmite(), dewmiteBack()]]),
  webwick: () => sheet("creatures", [[webwick(), webwickBack()]]),
};
