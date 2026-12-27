// The Pip line and the Nib line.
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

const RED = ["#a83030", "#dc4c3c"],
  CREAM = ["#e8c49c", "#fff0d4"],
  BROWN = ["#5c3c3c", "#8c5844"],
  PINK = ["#c85078", "#f490a8"];
const GOLD = ["#c88820", "#f0b430"],
  LEAF = GOLD,
  TAN = ["#845034", "#ac744c"],
  ROSE = ["#cc6c78", "#f4a4a4"],
  BLUE = ["#3464b4", "#5494dc"];

const leaf = (b: Sprite, x: number, y: number, dx: number, dy: number) => {
  const px = -dy * 0.4,
    py = dx * 0.4;
  poly(
    b,
    [
      [x, y],
      [x + dx * 0.45 + px, y + dy * 0.45 + py],
      [x + dx, y + dy],
    ],
    LEAF[1],
  );
  poly(
    b,
    [
      [x, y],
      [x + dx * 0.45 - px, y + dy * 0.45 - py],
      [x + dx, y + dy],
    ],
    LEAF[0],
  );
};
const feet = (b: Sprite, xs: number[], y: number) => {
  for (const x of xs) {
    rect(b, x, y, 2, 54 - y, GOLD[0]);
    rect(b, x - 2, 53, 6, 2, GOLD[1]);
  }
};
const beak = (b: Sprite, x: number, y: number, w: number, h: number) => {
  poly(
    b,
    [
      [x - w, y],
      [x + w, y],
      [x, y + h],
    ],
    GOLD[1],
  );
  poly(
    b,
    [
      [x, y],
      [x + w, y],
      [x, y + h],
    ],
    GOLD[0],
  );
};

/* Pip line: an apple chick, then a swallow-tail, then a blossom drake. The stalk crest grows with it. */
function pomlet() {
  const b = buf();
  feet(b, [23, 33], 49);
  ell(b, 23, 39, 12, 13, RED);
  ell(b, 35, 39, 12, 13, RED, { seams: false });
  ell(b, 29, 42, 13, 11, RED, { seams: false });
  ell(b, 29, 45, 8, 6.5, CREAM, { seams: false });
  mirror(b, (h) => {
    poly(
      h,
      [
        [19, 37],
        [11, 36],
        [7, 33],
        [8, 39],
        [6, 40],
        [10, 43],
        [9, 45],
        [15, 46],
        [20, 45],
      ],
      BROWN[1],
    );
    poly(
      h,
      [
        [20, 45],
        [9, 45],
        [10, 43],
        [20, 41],
      ],
      BROWN[0],
    );
  });
  rect(b, 28, 23, 2, 7, BROWN[1]);
  rect(b, 29, 20, 2, 4, BROWN[1]);
  leaf(b, 30, 23, 12, -6);
  eye(b, 21, 35);
  eye(b, 34, 35);
  beak(b, 29, 39, 3, 4);
  rect(b, 19, 32, 3, 2, "#ff9068");
  return b;
}

function pommartin() {
  const b = buf();
  // Forked tail: two long prongs with a wide gap.
  poly(
    b,
    [
      [31, 35],
      [45, 22],
      [57, 2],
      [54, 19],
      [43, 39],
    ],
    BROWN[1],
  );
  poly(
    b,
    [
      [35, 38],
      [43, 39],
      [57, 47],
      [55, 52],
      [34, 45],
    ],
    BROWN[0],
  );
  line(b, 44, 27, 54, 9, RED[1], 2);
  line(b, 43, 42, 53, 48, RED[1], 2);
  feet(b, [21, 31], 47);
  ell(b, 26, 38, 13, 11, RED, { rot: -0.25 });
  ell(b, 20, 41, 7, 8, CREAM, { rot: 0.3, seams: false });
  // Folded wing.
  poly(
    b,
    [
      [26, 32],
      [36, 32],
      [42, 42],
      [36, 42],
      [29, 42],
    ],
    BROWN[1],
  );
  poly(
    b,
    [
      [29, 40],
      [42, 42],
      [35, 45],
    ],
    BROWN[0],
  );
  ell(b, 19, 22, 11, 10, RED);
  ell(b, 18, 27, 6.5, 4.5, CREAM, { seams: false });
  poly(
    b,
    [
      [23, 15],
      [34, 17],
      [27, 20],
      [33, 24],
      [25, 24],
    ],
    BROWN[1],
  );
  line(b, 19, 8, 19, 13, BROWN[1], 2);
  line(b, 21, 6, 20, 8, BROWN[1], 2);
  leaf(b, 21, 9, 13, -4);
  leaf(b, 19, 9, -9, -6);
  eye(b, 15, 19);
  poly(
    b,
    [
      [10, 22],
      [1, 26],
      [10, 26],
    ],
    GOLD[1],
  );
  poly(
    b,
    [
      [10, 26],
      [2, 26],
      [10, 29],
    ],
    GOLD[0],
  );
  return b;
}

function orchardrake() {
  const b = buf();
  // Two raised wings, each a fan of separate notched petals with a cream heart.
  mirror(b, (h) => {
    const petal = (a: number, len: number, wide: number, c: string) => {
      const u = Math.cos(a),
        v = Math.sin(a),
        at = (l: number, s: number): Pt => [22 + u * l - v * s, 31 + v * l + u * s];
      poly(
        h,
        [
          at(0, -2),
          at(len * 0.6, -wide),
          at(len * 0.9, -wide * 0.9),
          at(len, -wide * 0.4),
          at(len * 0.82, 0),
          at(len, wide * 0.4),
          at(len * 0.9, wide * 0.9),
          at(len * 0.6, wide),
          at(0, 2),
        ],
        c,
      );
    };
    (
      [
        [-2.12, 31],
        [-2.68, 25],
        [3.03, 23],
        [2.42, 20],
      ] as const
    ).forEach(([a, len], i) => {
      petal(a, len, 5.6, PINK[i % 2 ? 0 : 1]);
      petal(a, len * 0.55, 2.2, CREAM[i % 2 ? 0 : 1]);
    });
  });
  // Blossom-tipped tail sweeping out to one side.
  path(
    b,
    [
      [33, 44],
      [40, 49],
      [46, 50],
    ],
    PINK[0],
    3,
  );
  for (const [x, y] of [
    [50, 47],
    [52, 52],
    [47, 52],
  ] as const)
    ell(b, x, y, 3.5, 3, PINK, { seams: false });
  rect(b, 49, 49, 3, 3, GOLD[1]);
  feet(b, [23, 33], 48);
  ell(b, 29, 39, 9.5, 12, PINK);
  ell(b, 29, 41, 6, 9, CREAM, { seams: false });
  for (const y of [40, 44]) line(b, 26, y, 32, y, CREAM[0]);
  // Red collar bridges back to the younger stages.
  poly(
    b,
    [
      [21, 29],
      [37, 29],
      [37, 33],
      [33, 32],
      [29, 37],
      [25, 32],
      [21, 33],
    ],
    RED[1],
  );
  ell(b, 29, 21, 9, 8.5, PINK);
  ell(b, 29, 25, 5.5, 4, CREAM, { seams: false });
  // Antler-like apple stalks.
  path(
    b,
    [
      [28, 13],
      [28, 7],
      [29, 4],
    ],
    BROWN[1],
    2,
  );
  leaf(b, 29, 9, 10, -7);
  leaf(b, 29, 10, -10, -7);
  leaf(b, 29, 5, 3, -5);
  eye(b, 23, 18);
  eye(b, 33, 18);
  beak(b, 29, 23, 3, 5);
  line(b, 22, 16, 25, 17, RED[0]);
  line(b, 33, 17, 36, 16, RED[0]);
  return b;
}

/* Nib line: the same round ears, button nose and curled tail on both. */
const ear = (b: Sprite, x: number, y: number, R: number) => {
  ell(b, x, y, R, R, TAN);
  ell(b, x, y + 0.5, R - 2.5, R - 2.5, ROSE, { seams: false });
};
const tail = (b: Sprite, pts: Pt[]) => path(b, pts, ROSE[0], 2);
const nose = (b: Sprite, x: number, y: number) => {
  ell(b, x, y, 3.5, 3, [ROSE[0], ROSE[0]], { seams: false });
  ell(b, x - 0.5, y - 0.5, 2.5, 2, [ROSE[1], ROSE[1]], { seams: false });
  set(b, x - 2, y - 1, INK);
  set(b, x, y - 1, INK);
};
const whisk = (b: Sprite, x: number, y: number, d: number) => {
  line(b, x, y, x + d * 6, y - 1, WHITE);
  line(b, x, y + 3, x + d * 6, y + 4, WHITE);
};

function nibbin() {
  const b = buf();
  tail(b, [
    [36, 50],
    [46, 51],
    [50, 47],
    [50, 42],
    [46, 40],
    [44, 43],
  ]);
  ell(b, 29, 45, 10, 9, TAN);
  ell(b, 29, 47, 6, 6, CREAM, { seams: false });
  ell(b, 22, 53, 5, 2.5, ROSE);
  ell(b, 36, 53, 5, 2.5, ROSE);
  ear(b, 17, 24, 9);
  ear(b, 41, 24, 9);
  ell(b, 29, 34, 12, 10, TAN);
  ell(b, 29, 39, 7, 4.5, CREAM, { seams: false });
  eye(b, 21, 31);
  eye(b, 34, 31);
  nose(b, 29, 37);
  whisk(b, 19, 37, -1);
  whisk(b, 39, 37, 1);
  rect(b, 28, 41, 2, 2, WHITE);
  ell(b, 23, 45, 3, 2.5, ROSE);
  ell(b, 35, 45, 3, 2.5, ROSE);
  return b;
}

function hoardle() {
  const b = buf();
  tail(b, [
    [38, 50],
    [50, 52],
    [55, 48],
    [55, 41],
    [51, 39],
    [49, 42],
  ]);
  // Things poking out of the bundle: a spoon and a stick.
  line(b, 13, 14, 6, 4, "#8ca4c0", 2);
  ell(b, 6, 4, 3.5, 4, ["#8ca4c0", "#e0ecf4"], { rot: -0.6 });
  line(b, 43, 14, 50, 3, BROWN[1], 2);
  leaf(b, 48, 6, 7, 4);
  // Knot ends, then the bundle.
  poly(
    b,
    [
      [28, 8],
      [17, 0],
      [19, 9],
    ],
    BLUE[1],
  );
  poly(
    b,
    [
      [30, 8],
      [41, 0],
      [39, 9],
    ],
    BLUE[0],
  );
  ell(b, 29, 21, 23, 15, BLUE);
  ell(b, 29, 8, 4, 3.5, BLUE);
  path(
    b,
    [
      [26, 10],
      [18, 18],
      [14, 29],
    ],
    BLUE[0],
    2,
  );
  path(
    b,
    [
      [32, 10],
      [40, 17],
      [44, 28],
    ],
    BLUE[0],
    2,
  );
  for (const [x, y] of [
    [20, 13],
    [34, 16],
    [11, 21],
    [26, 22],
    [46, 20],
    [37, 27],
  ])
    rect(b, x, y, 2, 2, CREAM[1]);
  // The rat underneath, arms up to hold it.
  ell(b, 29, 46, 10, 8, TAN);
  ell(b, 29, 48, 6, 5, CREAM, { seams: false });
  ell(b, 21, 53, 5.5, 2.5, ROSE);
  ell(b, 37, 53, 5.5, 2.5, ROSE);
  ear(b, 19, 35, 7);
  ear(b, 39, 35, 7);
  ell(b, 29, 39, 11, 9, TAN);
  ell(b, 29, 43, 7, 4.5, CREAM, { seams: false });
  eye(b, 22, 36);
  eye(b, 33, 36);
  nose(b, 29, 41);
  whisk(b, 20, 41, -1);
  whisk(b, 38, 41, 1);
  rect(b, 28, 45, 2, 2, WHITE);
  mirror(b, (h) => {
    poly(
      h,
      [
        [21, 44],
        [13, 43],
        [11, 39],
        [11, 32],
        [5, 32],
        [4, 42],
        [6, 47],
        [11, 50],
        [21, 50],
      ],
      TAN[1],
    );
    poly(
      h,
      [
        [4, 42],
        [6, 45],
        [11, 48],
        [21, 48],
        [21, 50],
        [11, 50],
        [6, 47],
      ],
      TAN[0],
    );
    ell(h, 7, 31, 4.5, 3.5, ROSE, { seams: false });
    for (const x of [5, 8]) rect(h, x, 28, 1, 3, ROSE[0]);
  });
  return b;
}

/* Backs: 58x50, seen from behind, facing away and to the right. */
const back = () => buf(58, 50);
function pomletBack() {
  const b = back();
  ell(b, 20, 36, 17, 20, RED);
  ell(b, 36, 36, 16, 19, RED, { seams: false });
  ell(b, 28, 41, 19, 17, RED, { seams: false });
  rect(b, 11, 26, 4, 3, "#ff9068");
  rect(b, 10, 29, 2, 3, "#ff9068");
  beak(b, 53, 29, 4, 5);
  ell(b, 45, 30, 6, 8, RED, { seams: false });
  // Wings out at the sides, and a stub of tail feathers.
  poly(
    b,
    [
      [13, 35],
      [4, 33],
      [0, 28],
      [0, 36],
      [1, 38],
      [0, 39],
      [4, 43],
      [3, 46],
      [10, 46],
      [16, 44],
    ],
    BROWN[1],
  );
  poly(
    b,
    [
      [16, 44],
      [3, 46],
      [4, 43],
      [16, 40],
    ],
    BROWN[0],
  );
  poly(
    b,
    [
      [43, 37],
      [51, 35],
      [57, 30],
      [56, 38],
      [54, 39],
      [56, 41],
      [50, 44],
      [52, 47],
      [42, 46],
      [39, 43],
    ],
    BROWN[1],
  );
  poly(
    b,
    [
      [39, 43],
      [52, 47],
      [50, 44],
      [41, 40],
    ],
    BROWN[0],
  );
  poly(
    b,
    [
      [23, 42],
      [33, 42],
      [35, 50],
      [31, 47],
      [28, 50],
      [25, 47],
      [21, 50],
    ],
    BROWN[1],
  );
  poly(
    b,
    [
      [28, 42],
      [33, 42],
      [35, 50],
      [31, 47],
      [28, 50],
    ],
    BROWN[0],
  );
  rect(b, 27, 13, 3, 8, BROWN[1]);
  rect(b, 28, 9, 3, 5, BROWN[1]);
  leaf(b, 30, 13, 15, -7);
  return b;
}
function pommartinBack() {
  const b = back();
  // Forked tail lifted up and away to the left.
  poly(
    b,
    [
      [20, 44],
      [9, 27],
      [1, 1],
      [10, 11],
      [23, 37],
    ],
    BROWN[1],
  );
  poly(
    b,
    [
      [19, 46],
      [9, 44],
      [0, 31],
      [4, 28],
      [23, 40],
    ],
    BROWN[0],
  );
  line(b, 5, 7, 13, 26, RED[1], 2);
  line(b, 4, 32, 11, 40, RED[1], 2);
  ell(b, 37, 22, 12, 11, RED);
  poly(
    b,
    [
      [38, 13],
      [25, 16],
      [32, 19],
      [24, 24],
      [36, 24],
    ],
    BROWN[1],
  );
  line(b, 37, 6, 37, 11, BROWN[1], 2);
  leaf(b, 38, 8, 14, -5);
  leaf(b, 37, 8, -10, -7);
  poly(
    b,
    [
      [47, 21],
      [57, 25],
      [47, 26],
    ],
    GOLD[1],
  );
  poly(
    b,
    [
      [47, 26],
      [56, 25],
      [47, 29],
    ],
    GOLD[0],
  );
  ell(b, 29, 45, 19, 16, RED);
  // Folded wings cross over the base of the tail.
  poly(
    b,
    [
      [30, 33],
      [17, 35],
      [9, 50],
      [21, 50],
      [28, 43],
    ],
    BROWN[1],
  );
  poly(
    b,
    [
      [28, 43],
      [9, 50],
      [21, 50],
    ],
    BROWN[0],
  );
  poly(
    b,
    [
      [32, 33],
      [44, 36],
      [50, 50],
      [37, 50],
      [31, 43],
    ],
    BROWN[0],
  );
  return b;
}
function orchardrakeBack() {
  const b = back();
  // Two raised wings, the same notched petals as the front, held clear of the head.
  mirror(b, (h) => {
    const petal = (a: number, len: number, wide: number, c: string) => {
      const u = Math.cos(a),
        v = Math.sin(a),
        at = (l: number, s: number): Pt => [24 + u * l - v * s, 35 + v * l + u * s];
      poly(
        h,
        [
          at(0, -2),
          at(len * 0.6, -wide),
          at(len * 0.9, -wide * 0.9),
          at(len, -wide * 0.4),
          at(len * 0.82, 0),
          at(len, wide * 0.4),
          at(len * 0.9, wide * 0.9),
          at(len * 0.6, wide),
          at(0, 2),
        ],
        c,
      );
    };
    (
      [
        [-2.08, 37],
        [-2.72, 28],
        [2.98, 23],
      ] as const
    ).forEach(([a, len], i) => {
      petal(a, len, 5.2, PINK[i % 2 ? 0 : 1]);
      petal(a, len * 0.45, 2, CREAM[i % 2 ? 0 : 1]);
    });
  });
  ell(b, 29, 48, 11, 17, PINK);
  ell(b, 34, 22, 11, 10, PINK);
  beak(b, 47, 24, 4, 6);
  ell(b, 41, 23, 6, 7, PINK, { seams: false });
  poly(
    b,
    [
      [22, 29],
      [43, 29],
      [43, 34],
      [38, 33],
      [32, 40],
      [26, 33],
      [20, 35],
    ],
    RED[1],
  );
  path(
    b,
    [
      [33, 13],
      [33, 7],
      [34, 4],
    ],
    BROWN[1],
    2,
  );
  leaf(b, 34, 9, 12, -8);
  leaf(b, 34, 10, -12, -8);
  leaf(b, 34, 5, 3, -5);
  // Blossom tail, nearest to us.
  path(
    b,
    [
      [29, 49],
      [20, 46],
      [14, 45],
    ],
    PINK[0],
    4,
  );
  for (const [x, y] of [
    [11, 39],
    [6, 45],
    [13, 47],
  ] as const) {
    ell(b, x, y, 5, 4.5, CREAM);
    ell(b, x, y, 3.5, 3, PINK, { seams: false });
  }
  rect(b, 9, 43, 3, 3, GOLD[1]);
  return b;
}

/* Nib line backs: ears from behind show only a rose rim. */
const bear = (b: Sprite, x: number, y: number, R: number, side: number) => {
  ell(b, x + side, y, R, R, [ROSE[0], ROSE[1]]);
  ell(b, x - side * 0.5, y + 0.5, R - 1, R - 0.5, TAN, { seams: false });
};
const snout = (b: Sprite, x: number, y: number) => ell(b, x, y, 3.5, 3, ROSE, { seams: false });
function nibbinBack() {
  const b = back();
  ell(b, 27, 49, 15, 14, TAN);
  bear(b, 15, 13, 11, -1);
  bear(b, 43, 13, 10, 1);
  snout(b, 46, 30);
  ell(b, 30, 26, 16, 13, TAN);
  path(
    b,
    [
      [25, 49],
      [14, 48],
      [7, 43],
      [6, 36],
      [10, 32],
      [15, 33],
      [15, 37],
    ],
    ROSE[0],
    3,
  );
  return b;
}
function hoardleBack() {
  const b = back();
  line(b, 44, 17, 52, 6, "#8ca4c0", 2);
  ell(b, 52, 6, 4, 4.5, ["#8ca4c0", "#e0ecf4"], { rot: 0.6 });
  line(b, 13, 16, 5, 4, BROWN[1], 2);
  leaf(b, 7, 7, -7, 3);
  // Rat: head pushed out to the right under the load.
  ell(b, 29, 52, 19, 9, TAN);
  bear(b, 46, 27, 8, 1);
  snout(b, 54, 40);
  ell(b, 45, 37, 10, 10, TAN);
  poly(
    b,
    [
      [24, 10],
      [12, 1],
      [14, 11],
    ],
    BLUE[1],
  );
  poly(
    b,
    [
      [28, 10],
      [39, 1],
      [37, 11],
    ],
    BLUE[0],
  );
  ell(b, 24, 27, 22, 19, BLUE);
  ell(b, 26, 9, 4.5, 4, BLUE);
  path(
    b,
    [
      [23, 11],
      [13, 22],
      [10, 39],
    ],
    BLUE[0],
    2,
  );
  path(
    b,
    [
      [29, 11],
      [38, 22],
      [41, 39],
    ],
    BLUE[0],
    2,
  );
  for (const [x, y] of [
    [17, 15],
    [31, 19],
    [5, 27],
    [21, 29],
    [44, 23],
    [32, 36],
    [15, 39],
  ])
    rect(b, x, y, 3, 3, CREAM[1]);
  // Hands gripping the bottom of the bundle, tail below.
  for (const x of [9, 42]) {
    ell(b, x, 45, 5, 4, ROSE);
    for (const i of [-2, 1]) rect(b, x + i, 41, 1, 3, ROSE[0]);
  }
  path(
    b,
    [
      [22, 49],
      [14, 47],
      [6, 49],
      [1, 46],
      [1, 40],
    ],
    ROSE[0],
    3,
  );
  return b;
}

export const SHEETS = {
  pomlet: () => sheet("creatures", [[pomlet(), pomletBack()]]),
  pommartin: () => sheet("creatures", [[pommartin(), pommartinBack()]]),
  orchardrake: () => sheet("creatures", [[orchardrake(), orchardrakeBack()]]),
  nibbin: () => sheet("creatures", [[nibbin(), nibbinBack()]]),
  hoardle: () => sheet("creatures", [[hoardle(), hoardleBack()]]),
};
