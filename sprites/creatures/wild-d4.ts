// Bellowmoo, Sludgeon, Orrery and Boltoro.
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
const blush = (b: Sprite, x1: number, x2: number, y: number, c = "#f0809c") => {
  for (const x of [x1, x2]) rect(b, x, y, 3, 2, c);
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

/* Bellowmoo: a black-and-cream cow whose whole barrel is a red accordion bellows, with a buttoned end-board. */
const HIDE = ["#d8b890", "#fff0d4"],
  PLEAT = ["#a83030", "#e05038"],
  BOARD = ["#2c3448", "#485470"],
  MUZZLE = ["#e09c8c", "#ffc4b0"],
  HORN = ["#c89c68", "#f4dca4"],
  HOOF = ["#5c3c3c", "#7c5044"];

function bellowmoo() {
  const b = buf();
  // Legs, far pair darker.
  for (const x of [27, 44]) {
    rect(b, x, 40, 5, 12, HIDE[0]);
    rect(b, x, 50, 5, 3, HOOF[0]);
  }
  for (const x of [20, 50]) {
    rect(b, x, 40, 6, 14, HIDE[1]);
    rect(b, x + 4, 40, 2, 11, HIDE[0]);
    rect(b, x, 51, 6, 3, HOOF[1]);
  }
  // Front board, then four folds: lit face, shaded face, zigzag along top and bottom.
  shape(
    b,
    [
      [20, 17],
      [29, 17],
      [29, 46],
      [20, 46],
    ],
    BOARD,
    2,
  );
  for (let i = 0; i < 4; i++) {
    const x = 28 + i * 5.5;
    poly(
      b,
      [
        [x, 22],
        [x + 3, 15],
        [x + 3, 49],
        [x, 42],
      ],
      PLEAT[1],
    );
    poly(
      b,
      [
        [x + 3, 15],
        [x + 5.5, 22],
        [x + 5.5, 42],
        [x + 3, 49],
      ],
      PLEAT[0],
    );
    line(b, x + 2, 17, x + 2, 46, MUZZLE[1]);
  }
  // Rear board with its buttons.
  shape(
    b,
    [
      [49, 16],
      [55, 16],
      [57, 18],
      [57, 45],
      [55, 47],
      [49, 47],
    ],
    BOARD,
    2,
  );
  for (const y of [20, 27, 34, 41]) {
    rect(b, 51, y, 3, 3, MUZZLE[1]);
    set(b, 53, y + 2, MUZZLE[0]);
  }
  // Tail with a tuft, flicked up off the board.
  path(
    b,
    [
      [53, 16],
      [54, 10],
      [51, 7],
    ],
    HIDE[0],
    2,
  );
  shape(
    b,
    [
      [47, 3],
      [53, 5],
      [52, 10],
      [49, 11],
      [46, 8],
    ],
    BOARD,
    2,
  );
  // Horns, ears, head.
  shape(
    b,
    [
      [6, 17],
      [3, 11],
      [5, 6],
      [8, 11],
      [11, 14],
    ],
    HORN,
    2,
  );
  shape(
    b,
    [
      [20, 14],
      [23, 11],
      [26, 6],
      [28, 11],
      [25, 17],
    ],
    HORN,
    2,
  );
  ell(b, 4, 21, 5, 3.5, BOARD, { rot: 0.35 });
  ell(b, 27, 21, 5, 3.5, BOARD, { rot: -0.35 });
  ell(b, 4, 21.5, 2.5, 1.5, MUZZLE, { rot: 0.35, seams: false });
  ell(b, 27, 21.5, 2.5, 1.5, MUZZLE, { rot: -0.35, seams: false });
  ell(b, 15.5, 26, 11.5, 13, HIDE);
  // A patch over one eye and a tuft.
  ell(b, 22, 21, 6, 7, BOARD, {
    seams: false,
    clip: (x, y) => ((x + 0.5 - 15.5) / 11.5) ** 2 + ((y + 0.5 - 26) / 13) ** 2 <= 1,
  });
  shape(
    b,
    [
      [11, 13],
      [14, 10],
      [15, 13],
      [18, 9],
      [19, 14],
      [15, 17],
    ],
    BOARD,
    2,
  );
  // Cream eye-whites so both eyes read, patch or not.
  for (const x of [8, 18]) {
    rect(b, x, 20, 5, 7, WHITE);
    eye(b, x + 1, 21, 3, 5);
  }
  ell(b, 15.5, 34, 11, 6.5, MUZZLE);
  rect(b, 10, 31, 2, 3, HOOF[0]);
  rect(b, 19, 31, 2, 3, HOOF[0]);
  smile(b, 15, 36);
  blush(b, 5, 23, 28);
  return b;
}

/* Sludgeon: a violet sewer fish wearing a yellow rubber boot, tail burst out through the toe. */
const BOOT = ["#c08418", "#f4c436"],
  SOLE = ["#5c3c3c", "#7c5044"],
  FISH = ["#7c4c9c", "#b87ccc"],
  GILL = ["#c8a0d8", "#ecd4f4"],
  FIN = ["#c43c6c", "#f06c8c"],
  GOO = ["#6c9c24", "#b4dc3c"];

function sludgeon() {
  const b = buf();
  // Inside of the boot.
  ell(b, 23, 28, 15, 5, ["#70481c", "#70481c"], { seams: false });
  // The fish, standing up out of it: back fin, head, pale belly.
  shape(
    b,
    [
      [27, 6],
      [35, 2],
      [34, 8],
      [41, 9],
      [36, 13],
      [42, 18],
      [32, 19],
    ],
    FIN,
    2,
  );
  form(
    b,
    (m) => {
      ell(m, 22, 16, 13.5, 12, FISH, { seams: false });
      poly(
        m,
        [
          [10, 18],
          [34, 17],
          [33, 31],
          [13, 31],
        ],
        FISH[1],
      );
    },
    FISH,
    3,
  );
  ell(b, 20, 26, 9, 6, GILL, { seams: false });
  // Big lips and catfish barbels.
  path(
    b,
    [
      [11, 23],
      [5, 24],
      [3, 29],
      [5, 33],
    ],
    FISH[1],
    2,
  );
  path(
    b,
    [
      [29, 23],
      [34, 23],
      [37, 25],
      [37, 28],
    ],
    FISH[1],
    2,
  );
  ell(b, 20, 23, 7, 4, FIN);
  line(b, 15, 23, 24, 23, INK, 1);
  set(b, 14, 22, INK);
  set(b, 25, 22, INK);
  // Bulging eyes, one half-lidded.
  for (const x of [14, 27]) {
    ell(b, x, 13, 5, 5.5, ["#e8d8a0", "#fff6c8"]);
    rect(b, x - 1, 12, 3, 4, INK);
    set(b, x - 1, 12, WHITE);
  }
  rect(b, 23, 8, 9, 3, FISH[0]);
  line(b, 23, 11, 31, 11, INK);
  blush(b, 9, 29, 19);
  // Boot: flared cuff, pinched ankle, long low toe out to the right, heeled sole.
  form(
    b,
    (m) => {
      poly(
        m,
        [
          [9, 29],
          [15, 31],
          [23, 32],
          [31, 31],
          [37, 29],
          [34, 42],
          [36, 45],
          [46, 44],
          [53, 45],
          [56, 48],
          [56, 50],
          [9, 50],
          [12, 41],
        ],
        BOOT[1],
      );
    },
    BOOT,
    3,
  );
  shape(
    b,
    [
      [7, 27],
      [15, 30],
      [23, 31],
      [31, 30],
      [39, 27],
      [38, 31],
      [31, 34],
      [23, 35],
      [15, 34],
      [8, 31],
    ],
    BOOT,
    2,
  );
  shape(
    b,
    [
      [8, 49],
      [57, 49],
      [57, 52],
      [53, 55],
      [25, 55],
      [22, 52],
      [19, 55],
      [8, 55],
    ],
    SOLE,
    2,
  );
  line(b, 13, 37, 14, 46, WHITE, 2);
  // Tail burst through the toe on a narrow stalk, fin flaring above.
  ell(b, 49, 45, 4.5, 2.2, ["#70481c", "#70481c"], { seams: false });
  shape(
    b,
    [
      [47, 46],
      [47, 39],
      [42, 37],
      [39, 31],
      [39, 25],
      [46, 28],
      [49, 33],
      [52, 26],
      [57, 23],
      [57, 31],
      [55, 36],
      [51, 39],
      [51, 46],
    ],
    FIN,
    2,
  );
  path(
    b,
    [
      [49, 43],
      [49, 37],
      [42, 29],
    ],
    FIN[0],
  );
  path(
    b,
    [
      [49, 37],
      [55, 27],
    ],
    FIN[0],
  );
  path(
    b,
    [
      [47, 36],
      [43, 34],
    ],
    FIN[0],
  );
  path(
    b,
    [
      [51, 35],
      [54, 33],
    ],
    FIN[0],
  );
  // Sludge slopping over the cuff, and two bubbles.
  shape(
    b,
    [
      [27, 31],
      [37, 28],
      [38, 32],
      [35, 33],
      [35, 40],
      [32, 40],
      [32, 34],
      [30, 34],
      [30, 37],
      [28, 37],
    ],
    GOO,
    2,
  );
  shape(
    b,
    [
      [9, 29],
      [14, 31],
      [13, 37],
      [11, 37],
    ],
    GOO,
    2,
  );
  ell(b, 43, 8, 3.5, 3.5, GOO);
  ell(b, 49, 15, 2.2, 2.2, GOO);
  set(b, 42, 6, WHITE);
  // Fin-hand hooked over the cuff.
  shape(
    b,
    [
      [14, 28],
      [21, 29],
      [22, 35],
      [19, 33],
      [18, 37],
      [16, 33],
      [13, 35],
    ],
    FIN,
    2,
  );
  return b;
}

/* Orrery: a one-faced sun on a brass spindle, three tilted rings around it with a planet threaded on each. */
const STEEL = ["#566a94", "#8ca4c8"],
  BRASS = ["#a86820", "#e09c30"],
  VERD = ["#1c7468", "#2ca890"],
  SUN = ["#e89c24", "#ffd850"];

function orrery() {
  const b = buf(),
    cx = 29,
    cy = 27;
  type Ring = { rx: number; ry: number; rot: number; c: string[] };
  const rings: Ring[] = [
    { rx: 26, ry: 12, rot: -0.34, c: STEEL },
    { rx: 23, ry: 15, rot: 0.55, c: VERD },
  ];
  const at = ({ rx, ry, rot }: Ring, t: number): Pt => {
    const u = Math.cos(t) * rx,
      v = Math.sin(t) * ry;
    return [cx + u * Math.cos(rot) - v * Math.sin(rot), cy + u * Math.sin(rot) + v * Math.cos(rot)];
  };
  // Half of each ring passes behind the sun (-1), half in front (1).
  const half = (r: Ring, side: number) => {
    for (let t = 0; t < Math.PI * 2; t += 0.01) {
      if ((Math.sin(t) > 0 ? 1 : -1) !== side) continue;
      const [x, y] = at(r, t);
      rect(b, x - 1, y - 1, 2, 2, r.c[side > 0 ? 1 : 0]);
    }
  };
  for (const r of rings) half(r, -1);
  // Spindle: finial above, weighted point below.
  rect(b, 28, 3, 3, 44, BRASS[0]);
  rect(b, 28, 3, 2, 44, BRASS[1]);
  ell(b, 29.5, 4, 3.5, 3.5, BRASS);
  shape(
    b,
    [
      [25, 45],
      [34, 45],
      [29.5, 53],
    ],
    BRASS,
    2,
  );
  // The sun, with one calm face.
  ell(b, cx, cy, 9.5, 9.5, SUN);
  eye(b, 23, 23, 3, 5);
  eye(b, 32, 23, 3, 5);
  blush(b, 21, 34, 29, "#f07854");
  smile(b, 29, 31);
  for (const r of rings) half(r, 1);
  // Planets: banded red, blue with land, a ringed violet one, a pale moon.
  const planet = (p: Pt, r: number, c: string[]) => ell(b, p[0], p[1], r, r, c, { seams: false });
  const a = at(rings[0], Math.PI * 0.9);
  planet(a, 6, ["#a83030", "#ee6444"]);
  line(b, a[0] - 4, a[1] + 1, a[0] + 2, a[1] - 1, "#ff9068", 2);
  const c = at(rings[0], -0.06);
  planet(c, 5.5, ["#2858a8", "#4c90dc"]);
  rect(b, c[0] - 3, c[1] - 3, 3, 3, "#a4dc7c");
  rect(b, c[0], c[1] + 1, 4, 2, "#6cba5c");
  const d = at(rings[1], Math.PI * 1.12);
  planet(d, 4.5, ["#7c3c98", "#b878d0"]);
  line(b, d[0] - 7, d[1] + 3, d[0] + 6, d[1] - 3, "#e09c30", 1);
  const e = at(rings[1], 0.45);
  planet(e, 4, ["#98a4c0", "#e8ecf8"]);
  rect(b, e[0], e[1], 2, 2, "#98a4c0");
  return b;
}

/* Boltoro: a charcoal-indigo bull, head low under a great shoulder hump, tall forked lightning for horns, no tail. */
const HIDE_R = ["#3c4468", "#626c9c"],
  SNOUT = ["#d89c70", "#fae2b8"],
  BOLT = ["#e09414", "#ffd83c"],
  DARK = ["#22283c", "#343c5c"];

function boltoro() {
  const b = buf();
  // Legs: slight hind pair, heavy front pair.
  for (const [x, w, y, c] of [
    [38, 5, 50, HIDE_R[0]],
    [47, 6, 53, HIDE_R[1]],
  ] as const) {
    rect(b, x, 36, w, y - 36, c);
    rect(b, x, y - 3, w, 3, DARK[0]);
  }
  // Small hindquarters and a huge hump.
  ell(b, 45, 34, 9, 9, HIDE_R);
  form(
    b,
    (m) => {
      ell(m, 36, 28, 14, 12, HIDE_R, { seams: false });
      poly(
        m,
        [
          [14, 29],
          [47, 30],
          [46, 42],
          [16, 44],
        ],
        HIDE_R[1],
      );
    },
    HIDE_R,
    4,
  );
  // Bolt on the flank.
  poly(
    b,
    [
      [43, 22],
      [37, 32],
      [42, 32],
      [38, 42],
      [49, 29],
      [44, 29],
      [48, 22],
    ],
    BOLT[1],
  );
  for (const x of [6, 27]) {
    rect(b, x, 42, 8, 12, HIDE_R[1]);
    rect(b, x + 6, 42, 2, 9, HIDE_R[0]);
    rect(b, x, 50, 8, 4, DARK[0]);
    rect(b, x + 3, 52, 1, 2, SNOUT[0]);
  }
  // Horns: a wide crescent out from the brow, each rising into a tall lightning bolt.
  for (const d of [-1, 1]) {
    const x = (v: number) => 19.5 + d * v;
    shape(
      b,
      [
        [x(7), 25],
        [x(13), 23],
        [x(15), 18],
        [x(11), 12],
        [x(15), 11],
        [x(13), 1],
        [x(20), 13],
        [x(16), 14],
        [x(19), 23],
        [x(15), 29],
        [x(8), 30],
      ],
      BOLT,
      2,
    );
  }
  // Ears out sideways, then the broad head.
  ell(b, 5, 32, 5, 3, HIDE_R, { rot: 0.3 });
  ell(b, 34, 32, 5, 3, HIDE_R, { rot: -0.3 });
  shape(
    b,
    [
      [9, 24],
      [30, 24],
      [32, 31],
      [29, 44],
      [10, 44],
      [7, 31],
    ],
    HIDE_R,
    3,
  );
  shape(
    b,
    [
      [14, 23],
      [25, 23],
      [23, 28],
      [20, 26],
      [18, 30],
      [16, 27],
    ],
    DARK,
    2,
  );
  // Heavy brows over the eyes.
  for (const x of [11, 24]) {
    eye(b, x, 31, 4, 4);
  }
  line(b, 10, 29, 16, 31, DARK[0], 2);
  line(b, 28, 29, 22, 31, DARK[0], 2);
  // Broad muzzle, nose ring.
  ell(b, 19.5, 41, 11, 7, SNOUT);
  rect(b, 13, 38, 3, 3, DARK[0]);
  rect(b, 23, 38, 3, 3, DARK[0]);
  smile(b, 20, 43);
  for (const [x, y] of [
    [16, 42],
    [16, 44],
    [17, 46],
    [18, 47],
    [19, 47],
    [20, 47],
    [21, 47],
    [22, 46],
    [23, 44],
    [23, 42],
  ])
    rect(b, x, y, 2, 2, BOLT[0]);
  return b;
}

/* Backs: 58x50, seen from behind, facing away and to the right. */
const back = () => buf(58, 50);

function bellowmooBack() {
  const b = back();
  // Head beyond the bellows: horns, ears, the back of a two-colour poll.
  shape(
    b,
    [
      [34, 11],
      [31, 6],
      [33, 0],
      [36, 6],
      [40, 8],
    ],
    HORN,
    2,
  );
  shape(
    b,
    [
      [47, 8],
      [51, 6],
      [54, 1],
      [57, 7],
      [52, 13],
    ],
    HORN,
    2,
  );
  ell(b, 43, 19, 11.5, 12, HIDE);
  ell(b, 38, 14, 7, 8, BOARD, {
    seams: false,
    clip: (x, y) => ((x + 0.5 - 43) / 11.5) ** 2 + ((y + 0.5 - 19) / 12) ** 2 <= 1,
  });
  ell(b, 53, 27, 4.5, 4, MUZZLE);
  ell(b, 31, 15, 5.5, 3.5, BOARD, { rot: 0.35 });
  ell(b, 31, 15.5, 2.5, 1.5, MUZZLE, { rot: 0.35, seams: false });
  shape(
    b,
    [
      [39, 9],
      [42, 5],
      [43, 8],
      [47, 5],
      [47, 10],
      [43, 11],
    ],
    BOARD,
    2,
  );
  // Front board, then the folds coming toward us.
  shape(
    b,
    [
      [35, 21],
      [44, 20],
      [48, 28],
      [48, 55],
      [35, 55],
    ],
    BOARD,
    2,
  );
  for (let i = 2; i >= 0; i--) {
    const x = 20 + i * 7,
      y = 18 + i * 2.5;
    poly(
      b,
      [
        [x, y + 5],
        [x + 4, y - 3],
        [x + 4, 55],
        [x, 55],
      ],
      PLEAT[1],
    );
    poly(
      b,
      [
        [x + 4, y - 3],
        [x + 8, y + 7],
        [x + 8, 55],
        [x + 4, 55],
      ],
      PLEAT[0],
    );
    line(b, x + 3, y, x + 3, 49, MUZZLE[1]);
  }
  // Rear end-board, nearest, with its buttons.
  shape(
    b,
    [
      [2, 21],
      [6, 17],
      [20, 20],
      [22, 23],
      [22, 55],
      [2, 55],
    ],
    BOARD,
    3,
  );
  for (const x of [6, 16])
    for (const y of [24, 33, 42]) {
      rect(b, x, y, 3, 3, MUZZLE[1]);
      set(b, x + 2, y + 2, MUZZLE[0]);
    }
  // Tail with its tuft, flicked up.
  path(
    b,
    [
      [11, 20],
      [10, 13],
      [14, 9],
    ],
    HIDE[0],
    3,
  );
  shape(
    b,
    [
      [13, 5],
      [19, 5],
      [21, 10],
      [18, 14],
      [14, 12],
      [12, 9],
    ],
    BOARD,
    2,
  );
  return b;
}

function sludgeonBack() {
  const b = back();
  ell(b, 35, 32, 18, 6, ["#70481c", "#70481c"], { seams: false });
  // Back of the fish's head; the eye bumps and a barbel poke past the right side.
  for (const [x, y] of [
    [47, 11],
    [33, 6],
  ]) {
    ell(b, x, y, 5.5, 6, FISH);
  }
  path(
    b,
    [
      [49, 28],
      [54, 30],
      [55, 34],
    ],
    FISH[1],
    2,
  );
  form(
    b,
    (m) => {
      ell(m, 35, 18, 15, 13.5, FISH, { seams: false });
      poly(
        m,
        [
          [21, 20],
          [49, 19],
          [47, 36],
          [23, 36],
        ],
        FISH[1],
      );
    },
    FISH,
    4,
  );
  // Gill slits and the tall back fin.
  path(
    b,
    [
      [45, 23],
      [43, 27],
      [44, 31],
    ],
    FISH[0],
  );
  path(
    b,
    [
      [48, 23],
      [46, 27],
      [47, 30],
    ],
    FISH[0],
  );
  shape(
    b,
    [
      [34, 4],
      [24, 1],
      [26, 7],
      [18, 8],
      [24, 13],
      [17, 18],
      [25, 19],
      [22, 25],
      [34, 31],
      [31, 17],
    ],
    FIN,
    2,
  );
  path(
    b,
    [
      [32, 7],
      [26, 5],
    ],
    FIN[0],
  );
  path(
    b,
    [
      [30, 13],
      [24, 11],
    ],
    FIN[0],
  );
  path(
    b,
    [
      [30, 19],
      [23, 17],
    ],
    FIN[0],
  );
  // The boot from behind: cuff and heel, running off the bottom.
  form(
    b,
    (m) => {
      poly(
        m,
        [
          [18, 34],
          [27, 37],
          [36, 38],
          [46, 37],
          [53, 33],
          [50, 55],
          [17, 55],
        ],
        BOOT[1],
      );
    },
    BOOT,
    4,
  );
  shape(
    b,
    [
      [16, 31],
      [24, 35],
      [36, 37],
      [47, 35],
      [55, 30],
      [54, 35],
      [46, 40],
      [35, 42],
      [24, 40],
      [17, 36],
    ],
    BOOT,
    2,
  );
  line(b, 24, 43, 23, 49, WHITE, 2);
  // Sludge over the cuff, and bubbles.
  shape(
    b,
    [
      [39, 37],
      [52, 33],
      [51, 38],
      [49, 38],
      [48, 47],
      [45, 47],
      [45, 40],
      [42, 40],
      [42, 43],
      [40, 43],
    ],
    GOO,
    2,
  );
  ell(b, 10, 7, 3.5, 3.5, GOO);
  ell(b, 5, 15, 2.2, 2.2, GOO);
  set(b, 9, 5, WHITE);
  // Fin-hand on the cuff.
  shape(
    b,
    [
      [49, 31],
      [56, 29],
      [57, 36],
      [54, 34],
      [53, 39],
      [51, 34],
      [48, 36],
    ],
    FIN,
    2,
  );
  // Tail burst out through the toe, off to the left.
  ell(b, 11, 46, 6, 5, BOOT);
  ell(b, 10, 45, 4, 2.5, ["#70481c", "#70481c"], { seams: false });
  shape(
    b,
    [
      [8, 45],
      [8, 38],
      [3, 35],
      [0, 29],
      [0, 22],
      [7, 26],
      [11, 32],
      [13, 24],
      [19, 20],
      [20, 29],
      [17, 35],
      [13, 38],
      [13, 46],
    ],
    FIN,
    2,
  );
  path(
    b,
    [
      [10, 42],
      [10, 36],
      [3, 27],
    ],
    FIN[0],
  );
  path(
    b,
    [
      [10, 36],
      [17, 24],
    ],
    FIN[0],
  );
  return b;
}

function orreryBack() {
  const b = back(),
    cx = 29,
    cy = 31;
  type Ring = { rx: number; ry: number; rot: number; c: string[] };
  const rings: Ring[] = [
    { rx: 25, ry: 14, rot: 0.34, c: STEEL },
    { rx: 25, ry: 19, rot: -0.6, c: VERD },
  ];
  const at = ({ rx, ry, rot }: Ring, t: number): Pt => {
    const u = Math.cos(t) * rx,
      v = Math.sin(t) * ry;
    return [cx + u * Math.cos(rot) - v * Math.sin(rot), cy + u * Math.sin(rot) + v * Math.cos(rot)];
  };
  const half = (r: Ring, side: number) => {
    for (let t = 0; t < Math.PI * 2; t += 0.01) {
      if ((Math.sin(t) > 0 ? 1 : -1) !== side) continue;
      const [x, y] = at(r, t);
      rect(b, x - 1, y - 1, 3, 3, r.c[side > 0 ? 1 : 0]);
    }
  };
  for (const r of rings) half(r, -1);
  rect(b, 28, 3, 4, 47, BRASS[0]);
  rect(b, 28, 3, 2, 47, BRASS[1]);
  ell(b, 30, 4.5, 4.5, 4.5, BRASS);
  // The sun from behind: the brass cap that holds it on the spindle.
  ell(b, cx, cy, 12, 12, SUN);
  ell(b, cx, cy, 4.5, 4.5, BRASS, { seams: false });
  rect(b, 28, 30, 3, 3, BRASS[0]);
  for (const r of rings) half(r, 1);
  const planet = (p: Pt, r: number, c: string[]) => ell(b, p[0], p[1], r, r, c, { seams: false });
  const a = at(rings[0], -0.1);
  planet(a, 7, ["#a83030", "#ee6444"]);
  line(b, a[0] - 4, a[1] + 1, a[0] + 3, a[1] - 1, "#ff9068", 2);
  const c = at(rings[0], Math.PI * 1.05);
  planet(c, 6, ["#2858a8", "#4c90dc"]);
  rect(b, c[0] - 3, c[1] - 3, 4, 3, "#a4dc7c");
  rect(b, c[0], c[1] + 1, 4, 3, "#6cba5c");
  const d = at(rings[1], -0.15);
  planet(d, 5.5, ["#7c3c98", "#b878d0"]);
  line(b, d[0] - 8, d[1] + 3, d[0] + 7, d[1] - 3, "#e09c30", 1);
  const e = at(rings[1], Math.PI * 0.75);
  planet(e, 5, ["#98a4c0", "#e8ecf8"]);
  rect(b, e[0], e[1], 2, 2, "#98a4c0");
  return b;
}

function boltoroBack() {
  const b = back();
  // Horns: the two tall bolts, far one peeking over the brow.
  for (const d of [-1, 1]) {
    const x = (v: number) => 40 + d * v;
    shape(
      b,
      [
        [x(6), 24],
        [x(12), 22],
        [x(14), 17],
        [x(10), 11],
        [x(14), 10],
        [x(12), 0],
        [x(18), 12],
        [x(15), 13],
        [x(18), 22],
        [x(14), 28],
        [x(7), 29],
      ],
      BOLT,
      2,
    );
  }
  // Ears, head, and the muzzle with its ring past the right side.
  ell(b, 27, 27, 6, 3.5, HIDE_R, { rot: 0.3 });
  ell(b, 53, 27, 5, 3.5, HIDE_R, { rot: -0.3 });
  ell(b, 54, 35, 5, 5, SNOUT);
  for (const [x, y] of [
    [55, 37],
    [55, 39],
    [53, 41],
    [51, 40],
  ])
    rect(b, x, y, 2, 2, BOLT[0]);
  shape(
    b,
    [
      [30, 21],
      [50, 21],
      [53, 29],
      [50, 42],
      [31, 42],
      [28, 29],
    ],
    HIDE_R,
    3,
  );
  shape(
    b,
    [
      [34, 20],
      [46, 20],
      [44, 26],
      [41, 23],
      [39, 28],
      [36, 24],
    ],
    DARK,
    2,
  );
  // The great hump, then the hindquarters.
  form(
    b,
    (m) => {
      ell(m, 27, 42, 21, 16, HIDE_R, { seams: false });
      poly(
        m,
        [
          [7, 42],
          [48, 40],
          [50, 55],
          [5, 55],
        ],
        HIDE_R[1],
      );
    },
    HIDE_R,
    5,
  );
  shape(
    b,
    [
      [22, 27],
      [30, 24],
      [35, 27],
      [31, 30],
      [29, 35],
      [26, 31],
      [22, 33],
      [21, 29],
    ],
    DARK,
    2,
  );
  ell(b, 9, 51, 12, 11, HIDE_R);
  // Bolt on the flank.
  poly(
    b,
    [
      [34, 31],
      [25, 43],
      [31, 43],
      [26, 55],
      [40, 40],
      [34, 40],
      [40, 31],
    ],
    BOLT[1],
  );
  return b;
}

export const SHEETS = {
  bellowmoo: () => sheet("creatures", [[bellowmoo(), bellowmooBack()]]),
  sludgeon: () => sheet("creatures", [[sludgeon(), sludgeonBack()]]),
  orrery: () => sheet("creatures", [[orrery(), orreryBack()]]),
  boltoro: () => sheet("creatures", [[boltoro(), boltoroBack()]]),
};
