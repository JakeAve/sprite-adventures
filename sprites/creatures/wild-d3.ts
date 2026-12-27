// The fossils Stegleaf and Amberfly, Mimicoffer, Baskwraith and Gongoose.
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

/* Stegleaf: a low stone reptile in side view, one row of dark veined leaves down its arched back. */
const STONE = ["#84685c", "#b89c88"],
  LEAF = ["#1c5c48", "#2c7c54"],
  LEAF2 = ["#1c6460", "#2c9488"],
  VEIN = "#c8ec9c",
  THORN = ["#c8b090", "#fff0d4"];

// A broad pointed leaf from its stalk (x,y) to its tip (u,v).
function leaf(b: Sprite, x: number, y: number, u: number, v: number, w: number, ramp: string[]) {
  const dx = u - x,
    dy = v - y,
    n = Math.hypot(dx, dy),
    nx = (-dy / n) * w,
    ny = (dx / n) * w,
    at = (t: number, s: number): Pt => [x + dx * t + nx * s, y + dy * t + ny * s];
  shape(
    b,
    [at(0, 0.3), at(0.3, 1), at(0.62, 0.8), [u, v], at(0.62, -0.8), at(0.3, -1), at(0, -0.3)],
    ramp,
  );
  line(b, x, y, ...at(0.75, 0), VEIN);
  for (const s of [0.7, -0.7]) line(b, ...at(0.3, 0), ...at(0.52, s), VEIN);
}

function stegleaf() {
  const b = buf();
  // Far legs, then the tail with its two bone thorns.
  for (const x of [22, 37]) rect(b, x, 44, 6, 9, STONE[0]);
  shape(
    b,
    [
      [40, 36],
      [50, 37],
      [57, 33],
      [55, 40],
      [49, 45],
      [41, 46],
    ],
    STONE,
  );
  shape(
    b,
    [
      [50, 37],
      [50, 26],
      [54, 36],
    ],
    THORN,
    1,
  );
  shape(
    b,
    [
      [53, 36],
      [58, 27],
      [57, 35],
    ],
    THORN,
    1,
  );
  // Plates: small at the neck and tail, huge over the hips.
  leaf(b, 19, 31, 11, 12, 6, LEAF2);
  leaf(b, 26, 29, 22, 2, 9, LEAF);
  leaf(b, 41, 31, 48, 8, 8, LEAF);
  leaf(b, 34, 30, 37, 0, 10, LEAF2);
  ell(b, 32, 39, 17, 11, STONE);
  // Near legs.
  for (const x of [17, 33]) {
    shape(
      b,
      [
        [x + 1, 40],
        [x + 9, 40],
        [x + 10, 53],
        [x, 53],
      ],
      STONE,
      2,
    );
    for (const i of [1, 4, 7]) rect(b, x + i, 52, 2, 2, THORN[1]);
  }
  ell(b, 38, 42, 7, 7, STONE);
  // Head held low and forward, beaked.
  ell(b, 13, 39, 11, 9, STONE);
  ell(b, 9, 43, 8, 5, THORN, { seams: false });
  eye(b, 8, 34, 3, 5);
  eye(b, 17, 34, 3, 5);
  blush(b, 4, 19, 41);
  set(b, 6, 42, INK);
  set(b, 11, 42, INK);
  smile(b, 9, 44);
  // Fossil spiral on the hip.
  path(
    b,
    [
      [41, 42],
      [41, 40],
      [37, 39],
      [35, 42],
      [36, 46],
      [40, 47],
      [44, 45],
      [45, 41],
    ],
    STONE[0],
  );
  return b;
}

/* Amberfly: a dragonfly still wearing the lump it was found in; four straight narrow wings and a needle tail. */
const AMBER = ["#b85410", "#ec8c18"],
  HONEY = ["#f8b830", "#ffe070"],
  GLASS = ["#5c94c0", "#a8d8ec"],
  CHITIN = ["#1c6460", "#2c9488"];

function amberfly() {
  const b = buf();
  // Wings: two flat pairs, rounded at the ends, veined down the middle.
  for (const [x, y, u, v] of [
    [23, 25, 1, 8],
    [35, 25, 57, 8],
    [23, 31, 2, 39],
    [35, 31, 56, 39],
  ]) {
    const dx = u - x,
      dy = v - y,
      n = Math.hypot(dx, dy),
      nx = (-dy / n) * 3.8,
      ny = (dx / n) * 3.8,
      at = (t: number, s: number): Pt => [x + dx * t + nx * s, y + dy * t + ny * s];
    shape(
      b,
      [
        at(0, 0.3),
        at(0.35, 0.9),
        at(0.82, 1),
        at(1, 0.4),
        at(1, -0.4),
        at(0.82, -1),
        at(0.35, -0.9),
        at(0, -0.3),
      ],
      GLASS,
      2,
    );
    line(b, x, y, ...at(0.88, 0), GLASS[0]);
    rect(b, ...at(0.8, 0.2), 2, 2, CHITIN[0]);
  }
  // Tail: straight beads running down to one corner, ending in open pincers.
  for (let i = 0; i < 6; i++)
    ell(b, 31 + i * 3.6, 45 + i * 1.5, 3.6 - i * 0.3, 3.6 - i * 0.3, CHITIN);
  path(
    b,
    [
      [50, 52],
      [55, 50],
    ],
    CHITIN[0],
    2,
  );
  path(
    b,
    [
      [50, 53],
      [53, 55],
    ],
    CHITIN[0],
    2,
  );
  // The amber: a faceted drop around the body, a lit face and two trapped bubbles.
  shape(
    b,
    [
      [22, 24],
      [36, 24],
      [42, 31],
      [39, 41],
      [30, 47],
      [20, 41],
      [16, 31],
    ],
    AMBER,
    4,
  );
  poly(
    b,
    [
      [22, 27],
      [28, 27],
      [24, 39],
      [19, 32],
    ],
    HONEY[0],
  );
  path(
    b,
    [
      [21, 31],
      [23, 28],
    ],
    HONEY[1],
    2,
  );
  rect(b, 34, 33, 3, 3, HONEY[1]);
  rect(b, 32, 40, 2, 2, HONEY[1]);
  // Stubby legs gripping the lump from behind.
  for (const x of [-1, 1])
    path(
      b,
      [
        [29 + x * 10, 39],
        [29 + x * 13, 42],
      ],
      CHITIN[0],
      2,
    );
  // Head with two huge domed eyes.
  ell(b, 29, 18, 11, 9, CHITIN);
  for (const x of [18, 40]) {
    ell(b, x, 14, 7, 7.5, AMBER);
    rect(b, x - 4, 10, 3, 3, HONEY[1]);
    ell(b, x + (x < 29 ? 1 : -1), 15, 3, 3.8, [INK, INK], { seams: false });
    set(b, x + (x < 29 ? 0 : -2), 13, WHITE);
  }
  blush(b, 21, 35, 21);
  smile(b, 29, 22);
  path(
    b,
    [
      [26, 10],
      [23, 3],
      [20, 2],
    ],
    CHITIN[0],
  );
  path(
    b,
    [
      [32, 10],
      [35, 3],
      [38, 2],
    ],
    CHITIN[0],
  );
  return b;
}

/* Mimicoffer: an iron-strapped plum strongbox, three-quarter, lid thrown up and full of teeth. */
const PLUM = ["#62305c", "#94548c"],
  IRON = ["#64749c", "#a8b8d4"],
  MAW = ["#2c1430", "#4c1c44"],
  TONGUE = ["#c03c58", "#f06c80"],
  TOOTH = ["#d8c4a8", "#fff6e4"],
  LAMP = "#ffdc78";

function mimicoffer() {
  const b = buf();
  // Clawed iron feet.
  for (const x of [5, 35, 49]) {
    rect(b, x, 49, 7, 5, IRON[0]);
    for (const i of [0, 3, 6]) set(b, x + i, 54, TOOTH[1]);
  }
  // Open throat.
  poly(
    b,
    [
      [16, 32],
      [11, 19],
      [53, 16],
      [54, 30],
      [44, 34],
    ],
    MAW[1],
  );
  poly(
    b,
    [
      [11, 19],
      [53, 16],
      [52, 23],
      [13, 25],
    ],
    MAW[0],
  );
  // Lid: domed, tipped back.
  shape(
    b,
    [
      [5, 21],
      [4, 13],
      [10, 5],
      [18, 2],
      [46, 1],
      [53, 5],
      [56, 13],
      [55, 19],
      [45, 19],
    ],
    PLUM,
    4,
  );
  for (const x of [13, 40])
    shape(
      b,
      [
        [x, 3],
        [x + 5, 3],
        [x + 5, 20],
        [x, 20],
      ],
      IRON,
      2,
    );
  // Eyes sit in the lid, under heavy brows.
  for (const x of [21, 32]) {
    rect(b, x, 9, 6, 7, LAMP);
    rect(b, x + (x < 29 ? 3 : 1), 10, 2, 5, INK);
    set(b, x + 1, 10, WHITE);
  }
  line(b, 19, 7, 27, 10, MAW[0], 2);
  line(b, 38, 7, 31, 10, MAW[0], 2);
  // Upper teeth.
  for (let x = 12, y = 20; x < 50; x += 8)
    poly(
      b,
      [
        [x, y],
        [x + 6, y],
        [x + 3, y + 6],
      ],
      TOOTH[1],
    );
  // Box: front and receding side.
  shape(
    b,
    [
      [44, 34],
      [55, 28],
      [55, 46],
      [44, 52],
    ],
    [PLUM[0], PLUM[0]],
  );
  shape(
    b,
    [
      [3, 31],
      [44, 34],
      [44, 52],
      [3, 49],
    ],
    PLUM,
    3,
  );
  for (const x of [9, 33])
    shape(
      b,
      [
        [x, 31],
        [x + 5, 32],
        [x + 5, 51],
        [x, 51],
      ],
      IRON,
      2,
    );
  line(b, 49, 31, 49, 49, IRON[0], 3);
  // Lower teeth and a long tongue flopping over the front.
  for (let x = 5; x < 43; x += 8) {
    const y = 31 + (x - 3) / 14;
    poly(
      b,
      [
        [x, y + 1],
        [x + 3, y - 5],
        [x + 6, y + 1],
      ],
      TOOTH[1],
    );
  }
  shape(
    b,
    [
      [18, 27],
      [29, 27],
      [27, 35],
      [19, 40],
      [10, 44],
      [5, 48],
      [0, 46],
      [0, 41],
      [9, 37],
      [16, 32],
    ],
    TONGUE,
    2,
  );
  path(
    b,
    [
      [23, 29],
      [18, 36],
      [9, 41],
      [3, 44],
    ],
    TONGUE[0],
  );
  // Padlock hanging from the corner of the lid's hasp.
  path(
    b,
    [
      [53, 20],
      [51, 24],
      [51, 27],
    ],
    IRON[0],
    2,
  );
  shape(
    b,
    [
      [47, 27],
      [56, 27],
      [56, 36],
      [47, 36],
    ],
    IRON,
    2,
  );
  rect(b, 51, 29, 2, 3, INK);
  rect(b, 50, 32, 4, 2, INK);
  return b;
}

/* Baskwraith: a hollow figure of woven willow; lamp eyes in the dark of its empty head, ivy through the gaps. */
const WILLOW = ["#784428", "#985c34"],
  OSIER = ["#a06834", "#c89050"],
  HOLLOW = "#241830",
  IVY = ["#2c7c54", "#7cc870"],
  GLOW = ["#ffdc78", "#fff0b0"];

// Fill a shape with basket weave: 3px courses passing alternately over and under upright stakes.
function weave(b: Sprite, pts: Pt[]) {
  const m = buf(),
    old = b.p.slice();
  poly(m, pts, HOLLOW);
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      if (!get(m, x, y)) continue;
      const over = (Math.floor(x / 4) + Math.floor(y / 3)) % 2 === 0,
        lit = get(m, x + 3, y + 3),
        seam = [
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
      set(b, x, y, (over ? OSIER : WILLOW)[lit && !seam ? 1 : 0]);
    }
}
// A rolled rim or handle: two willow rods twisted together.
function twist(b: Sprite, pts: Pt[]) {
  path(b, pts, WILLOW[1], 3);
  let n = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i - 1],
      [u, v] = pts[i],
      d = Math.hypot(u - x, v - y);
    for (let t = 0; t < d; t++)
      if (n++ % 5 < 2) rect(b, x + ((u - x) * t) / d, y + ((v - y) * t) / d, 3, 3, OSIER[1]);
  }
}

function baskwraith() {
  const b = buf();
  // Splayed stilt legs of bundled rods, frayed at the foot.
  for (const s of [-1, 1]) {
    const x = 28 + s * 7;
    weave(b, [
      [x - 3, 42],
      [x + 4, 42],
      [x + s * 4 + 4, 52],
      [x + s * 4 - 3, 52],
    ]);
    for (const i of [-4, 0, 4]) line(b, x + s * 4, 51, x + s * 4 + i, 54, WILLOW[1], 2);
  }
  // Long hanging arms ending in loose rods.
  for (const s of [-1, 1]) {
    const m = (x: number) => 29 + s * (x - 29);
    weave(b, [
      [m(38), 27],
      [m(47), 30],
      [m(53), 39],
      [m(52), 46],
      [m(47), 46],
      [m(46), 39],
      [m(38), 35],
    ]);
    for (const [x, y] of [
      [46, 53],
      [50, 54],
      [55, 51],
    ])
      line(b, m(50), 45, m(x), y, WILLOW[1], 2);
  }
  // Barrel body with a broken hole right through to the dark.
  weave(b, [
    [20, 24],
    [38, 24],
    [43, 33],
    [40, 46],
    [18, 46],
    [15, 33],
  ]);
  poly(
    b,
    [
      [24, 31],
      [28, 29],
      [31, 31],
      [35, 30],
      [36, 37],
      [33, 42],
      [29, 40],
      [25, 43],
      [22, 37],
    ],
    HOLLOW,
  );
  for (const [x, y, u, v] of [
    [24, 31, 28, 34],
    [36, 37, 32, 36],
    [25, 43, 27, 39],
  ])
    line(b, x, y, u, v, OSIER[1], 2);
  twist(b, [
    [17, 45],
    [39, 45],
  ]);
  twist(b, [
    [19, 24],
    [37, 24],
  ]);
  // Head: a tall upturned basket with a hoop handle and nothing inside.
  twist(b, [
    [18, 10],
    [20, 4],
    [25, 1],
    [32, 1],
    [37, 4],
    [39, 10],
  ]);
  weave(b, [
    [19, 6],
    [39, 6],
    [43, 24],
    [36, 28],
    [22, 28],
    [15, 24],
  ]);
  poly(
    b,
    [
      [22, 11],
      [36, 11],
      [39, 17],
      [37, 23],
      [21, 23],
      [19, 17],
    ],
    HOLLOW,
  );
  twist(b, [
    [18, 7],
    [37, 7],
  ]);
  for (const x of [23, 32]) {
    rect(b, x, 15, 4, 5, GLOW[0]);
    rect(b, x + 1, 16, 2, 2, GLOW[1]);
  }
  // Ivy creeping over one shoulder.
  path(
    b,
    [
      [13, 8],
      [18, 9],
      [17, 18],
      [20, 26],
      [17, 34],
      [21, 41],
      [30, 45],
    ],
    IVY[0],
    2,
  );
  for (const [x, y, u, v] of [
    [15, 9, 8, 5],
    [17, 15, 10, 17],
    [19, 27, 12, 27],
    [18, 37, 11, 40],
    [30, 44, 35, 49],
    [37, 7, 44, 4],
  ] as const) {
    const mx = (x + u) / 2,
      my = (y + v) / 2,
      nx = -(v - y) / 2.5,
      ny = (u - x) / 2.5;
    shape(
      b,
      [
        [x, y],
        [mx + nx, my + ny],
        [u, v],
        [mx - nx, my - ny],
      ],
      IVY,
      2,
    );
  }
  return b;
}

/* Gongoose: a white goose in a red headband, a flat bronze gong strapped on as a shield. */
const PLUME = ["#d4c0a4", "#fbf0da"],
  PALE = ["#e8dcc4", "#fffdf6"],
  BILL = ["#c85c18", "#f48c28"],
  BRONZE = ["#a86c1c", "#dca030"],
  SASH = ["#a83030", "#e0503c"];

function gongoose() {
  const b = buf();
  // Planted feet in a wide stance.
  for (const x of [31, 48]) {
    rect(b, x, 46, 3, 7, BILL[0]);
    shape(
      b,
      [
        [x - 4, 54],
        [x, 50],
        [x + 3, 50],
        [x + 7, 54],
      ],
      BILL,
      1,
    );
  }
  // Body and cocked tail.
  shape(
    b,
    [
      [45, 36],
      [57, 27],
      [55, 37],
      [57, 40],
      [50, 45],
    ],
    PLUME,
  );
  ell(b, 39, 39, 15, 11, PLUME);
  ell(b, 37, 45, 9, 4, PALE, { seams: false });
  // S neck and head, facing left.
  form(
    b,
    (m) => {
      for (const [x, y, r] of [
        [35, 33, 7],
        [33, 28, 5.5],
        [34, 23, 4.5],
        [34, 18, 4.5],
        [32, 13, 4.5],
      ])
        ell(m, x, y, r, r, PLUME, { seams: false });
    },
    PLUME,
    2,
  );
  ell(b, 29, 11, 10, 8.5, PLUME);
  // Bill, open in a honk.
  shape(
    b,
    [
      [21, 9],
      [12, 10],
      [6, 13],
      [13, 14],
      [21, 15],
    ],
    BILL,
    1,
  );
  shape(
    b,
    [
      [21, 16],
      [14, 17],
      [10, 19],
      [17, 20],
      [23, 18],
    ],
    BILL,
    1,
  );
  // Headband with two trailing tails.
  shape(
    b,
    [
      [20, 5],
      [37, 4],
      [39, 8],
      [20, 9],
    ],
    SASH,
    1,
  );
  shape(
    b,
    [
      [37, 4],
      [48, 1],
      [45, 5],
      [39, 8],
    ],
    SASH,
    1,
  );
  shape(
    b,
    [
      [38, 6],
      [47, 11],
      [42, 12],
      [37, 9],
    ],
    SASH,
    1,
  );
  eye(b, 23, 11, 3, 4);
  eye(b, 32, 11, 3, 4);
  line(b, 21, 9, 26, 11, INK);
  line(b, 36, 9, 31, 11, INK);
  blush(b, 21, 35, 15);
  // The gong: a flat disc, lit half and shaded half, with a raised boss and two rivet holes.
  const cx = 17,
    cy = 36,
    R = 15;
  for (let y = cy - R; y <= cy + R; y++)
    for (let x = cx - R; x <= cx + R; x++)
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= R)
        set(b, x, y, BRONZE[x - cx + (y - cy) < 8 ? 1 : 0]);
  ell(b, cx, cy, 6, 6, ["#c88820", "#f4c448"], { seams: false });
  ell(b, cx - 1, cy - 1, 2.5, 2.5, ["#f4c448", "#ffe878"], { seams: false });
  for (const x of [11, 22]) {
    rect(b, x, 24, 2, 2, INK);
    line(b, x, 24, x < 17 ? 15 : 19, 20, SASH[1], 2);
  }
  // Cord, then the wing gripping the rim.
  line(b, 15, 20, 19, 20, SASH[1], 2);
  shape(
    b,
    [
      [48, 35],
      [41, 31],
      [33, 32],
      [25, 32],
      [24, 35],
      [31, 36],
      [26, 37],
      [25, 40],
      [32, 40],
      [28, 42],
      [28, 45],
      [36, 44],
      [44, 44],
      [51, 39],
    ],
    PLUME,
  );
  path(
    b,
    [
      [31, 36],
      [38, 36],
    ],
    PLUME[0],
  );
  path(
    b,
    [
      [32, 40],
      [40, 40],
    ],
    PLUME[0],
  );
  return b;
}

/* Backs: 58x50, seen from behind, facing away and to the right. */
const back = () => buf(58, 50);

function stegleafBack() {
  const b = back();
  // Head low and forward, past the shoulders.
  ell(b, 46, 27, 10, 9, STONE);
  ell(b, 52, 32, 5, 4, THORN, { seams: false });
  ell(b, 29, 42, 22, 15, STONE, { rot: -0.3 });
  ell(b, 44, 49, 7, 8, STONE);
  // Fossil spiral on the hip.
  path(
    b,
    [
      [38, 45],
      [38, 43],
      [34, 42],
      [32, 45],
      [33, 49],
      [37, 50],
      [41, 48],
      [42, 44],
      [40, 40],
      [35, 38],
    ],
    STONE[0],
  );
  // The row of leaves along the spine, neck first so the nearer ones lie over it.
  leaf(b, 40, 29, 44, 11, 6, LEAF2);
  leaf(b, 34, 32, 32, 5, 9, LEAF);
  leaf(b, 25, 37, 15, 6, 11, LEAF2);
  leaf(b, 19, 43, 3, 19, 9, LEAF);
  // Hips and the thorned tail running out of frame.
  shape(
    b,
    [
      [20, 39],
      [10, 42],
      [0, 47],
      [0, 55],
      [24, 55],
    ],
    STONE,
    3,
  );
  shape(
    b,
    [
      [5, 45],
      [0, 34],
      [11, 43],
    ],
    THORN,
    1,
  );
  shape(
    b,
    [
      [12, 42],
      [10, 31],
      [18, 41],
    ],
    THORN,
    1,
  );
  return b;
}

function amberflyBack() {
  const b = back();
  // Tail, running down out of frame.
  for (let i = 0; i < 5; i++)
    ell(b, 27 - i * 1.5, 39 + i * 4, 4.6 - i * 0.2, 4.6 - i * 0.2, CHITIN);
  // Head from behind: two domed eyes, feelers.
  path(
    b,
    [
      [30, 7],
      [29, 2],
      [26, 0],
    ],
    CHITIN[0],
  );
  path(
    b,
    [
      [40, 7],
      [43, 2],
      [46, 1],
    ],
    CHITIN[0],
  );
  for (const x of [25, 46]) {
    ell(b, x, 11, 7.5, 8, AMBER);
    rect(b, x - 4, 7, 3, 3, HONEY[1]);
  }
  ell(b, 35, 14, 11, 9, CHITIN);
  for (const x of [-1, 1])
    path(
      b,
      [
        [31 + x * 13, 32],
        [31 + x * 17, 36],
      ],
      CHITIN[0],
      2,
    );
  shape(
    b,
    [
      [24, 19],
      [39, 19],
      [47, 27],
      [43, 38],
      [31, 45],
      [21, 38],
      [16, 28],
    ],
    AMBER,
    4,
  );
  poly(
    b,
    [
      [21, 28],
      [24, 23],
      [24, 36],
      [20, 33],
    ],
    HONEY[0],
  );
  rect(b, 39, 29, 3, 3, HONEY[1]);
  rect(b, 36, 37, 2, 2, HONEY[1]);
  // Wings lie over the back, rooted along its middle.
  for (const [x, y, u, v] of [
    [29, 23, 2, 6],
    [34, 23, 57, 14],
    [29, 29, 1, 40],
    [34, 29, 55, 45],
  ]) {
    const dx = u - x,
      dy = v - y,
      n = Math.hypot(dx, dy),
      nx = (-dy / n) * 4.5,
      ny = (dx / n) * 4.5,
      at = (t: number, s: number): Pt => [x + dx * t + nx * s, y + dy * t + ny * s];
    shape(
      b,
      [
        at(0, 0.3),
        at(0.35, 0.9),
        at(0.82, 1),
        at(1, 0.4),
        at(1, -0.4),
        at(0.82, -1),
        at(0.35, -0.9),
        at(0, -0.3),
      ],
      GLASS,
      2,
    );
    line(b, x, y, ...at(0.88, 0), GLASS[0]);
    rect(b, ...at(0.8, 0.2), 2, 2, CHITIN[0]);
  }
  ell(b, 31.5, 26, 4, 7, CHITIN);
  return b;
}

function mimicofferBack() {
  const b = back(),
    out = back();
  // The box: back and right side.
  shape(
    b,
    [
      [45, 37],
      [55, 32],
      [55, 52],
      [45, 55],
    ],
    [PLUM[0], PLUM[0]],
  );
  shape(
    b,
    [
      [3, 32],
      [45, 36],
      [45, 55],
      [3, 55],
    ],
    PLUM,
    3,
  );
  for (const x of [9, 34])
    shape(
      b,
      [
        [x, 33],
        [x + 6, 33],
        [x + 6, 55],
        [x, 55],
      ],
      IRON,
      2,
    );
  // Domed lid thrown up and forward, its outside to us.
  shape(
    b,
    [
      [5, 32],
      [5, 14],
      [12, 5],
      [21, 1],
      [48, 3],
      [55, 9],
      [54, 19],
      [46, 35],
    ],
    PLUM,
    4,
  );
  for (const x of [11, 36])
    shape(
      b,
      [
        [x + 1, 4],
        [x + 7, 2],
        [x + 6, 34],
        [x, 33],
      ],
      IRON,
      2,
    );
  // Hinges, and the hasp and padlock swinging at the corner.
  for (const x of [14, 31]) {
    rect(b, x, 30, 6, 8, IRON[0]);
    rect(b, x, 30, 5, 3, IRON[1]);
    rect(b, x + 2, 35, 2, 2, INK);
  }
  path(
    b,
    [
      [53, 9],
      [56, 12],
      [56, 15],
    ],
    IRON[0],
    2,
  );
  shape(
    b,
    [
      [50, 14],
      [58, 14],
      [58, 21],
      [50, 21],
    ],
    IRON,
    2,
  );
  rect(b, 53, 16, 2, 3, INK);
  for (let y = 0; y < 50; y++) for (let x = 0; x < 58; x++) set(out, x - 4, y, get(b, x, y));
  return out;
}

function baskwraithBack() {
  const b = back();
  // Long hanging arms.
  for (const s of [-1, 1]) {
    const m = (x: number) => 29 + s * (x - 29);
    weave(b, [
      [m(38), 27],
      [m(47), 30],
      [m(55), 39],
      [m(56), 50],
      [m(48), 50],
      [m(47), 40],
      [m(38), 38],
    ]);
  }
  // Back of the barrel body, with the break showing right through.
  weave(b, [
    [17, 23],
    [41, 23],
    [48, 35],
    [45, 52],
    [13, 52],
    [10, 35],
  ]);
  poly(
    b,
    [
      [23, 34],
      [28, 32],
      [31, 34],
      [36, 33],
      [37, 41],
      [33, 46],
      [29, 44],
      [25, 47],
      [21, 41],
    ],
    HOLLOW,
  );
  for (const [x, y, u, v] of [
    [23, 34, 28, 38],
    [37, 41, 32, 40],
    [25, 47, 27, 43],
  ])
    line(b, x, y, u, v, OSIER[1], 2);
  twist(b, [
    [18, 23],
    [40, 23],
  ]);
  // Upturned basket head, nothing of the face showing.
  twist(b, [
    [19, 9],
    [21, 3],
    [27, 0],
    [35, 0],
    [41, 3],
    [43, 9],
  ]);
  weave(b, [
    [19, 5],
    [43, 5],
    [47, 23],
    [40, 28],
    [23, 28],
    [16, 23],
  ]);
  twist(b, [
    [18, 7],
    [42, 7],
  ]);
  // Ivy trailing down the back.
  path(
    b,
    [
      [14, 7],
      [19, 10],
      [20, 19],
      [27, 25],
      [24, 31],
      [17, 36],
      [19, 44],
      [15, 50],
    ],
    IVY[0],
    2,
  );
  for (const [x, y, u, v] of [
    [16, 9, 8, 5],
    [20, 17, 11, 19],
    [27, 25, 35, 30],
    [18, 35, 10, 32],
    [19, 44, 28, 49],
    [41, 6, 49, 3],
  ] as const) {
    const mx = (x + u) / 2,
      my = (y + v) / 2,
      nx = -(v - y) / 2.3,
      ny = (u - x) / 2.3;
    shape(
      b,
      [
        [x, y],
        [mx + nx, my + ny],
        [u, v],
        [mx - nx, my - ny],
      ],
      IVY,
      2,
    );
  }
  return b;
}

function gongooseBack() {
  const b = back();
  // The gong, carried in front: its rim shows past the right shoulder.
  const cx = 40,
    cy = 35,
    R = 16;
  for (let y = cy - R; y <= cy + R; y++)
    for (let x = cx - R; x <= cx + R; x++)
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= R)
        set(b, x, y, BRONZE[x - cx + (y - cy) < 8 ? 1 : 0]);
  // Neck and head, facing right.
  shape(
    b,
    [
      [44, 9],
      [52, 10],
      [57, 13],
      [51, 15],
      [44, 16],
    ],
    BILL,
    1,
  );
  shape(
    b,
    [
      [44, 16],
      [50, 17],
      [54, 20],
      [47, 21],
      [41, 18],
    ],
    BILL,
    1,
  );
  form(
    b,
    (m) => {
      for (const [x, y, r] of [
        [29, 37, 8],
        [33, 31, 6.5],
        [33, 25, 5.5],
        [33, 19, 5.5],
        [35, 14, 5.5],
      ])
        ell(m, x, y, r, r, PLUME, { seams: false });
    },
    PLUME,
    2,
  );
  ell(b, 35, 11, 11, 9.5, PLUME);
  // Headband and its two tails, streaming back.
  shape(
    b,
    [
      [24, 6],
      [45, 5],
      [46, 9],
      [24, 10],
    ],
    SASH,
    1,
  );
  shape(
    b,
    [
      [26, 6],
      [13, 4],
      [5, 8],
      [16, 9],
      [25, 10],
    ],
    SASH,
    1,
  );
  shape(
    b,
    [
      [26, 8],
      [17, 14],
      [10, 22],
      [20, 18],
      [28, 11],
    ],
    SASH,
    1,
  );
  // Body, with the gong's cord over the shoulders.
  ell(b, 26, 47, 21, 15, PLUME);
  path(
    b,
    [
      [31, 33],
      [37, 36],
      [43, 35],
      [47, 31],
    ],
    SASH[1],
    2,
  );
  // Cocked tail and two folded wings crossing over it.
  shape(
    b,
    [
      [9, 42],
      [0, 28],
      [8, 32],
      [10, 28],
      [17, 38],
    ],
    PLUME,
  );
  shape(
    b,
    [
      [45, 37],
      [41, 34],
      [34, 36],
      [28, 42],
      [24, 50],
      [34, 48],
      [32, 52],
      [46, 50],
    ],
    PLUME,
  );
  shape(
    b,
    [
      [6, 44],
      [9, 36],
      [18, 35],
      [25, 40],
      [31, 50],
      [22, 47],
      [23, 52],
      [7, 52],
    ],
    PALE,
  );
  path(
    b,
    [
      [11, 41],
      [19, 42],
      [24, 46],
    ],
    PLUME[0],
  );
  path(
    b,
    [
      [10, 46],
      [18, 47],
    ],
    PLUME[0],
  );
  path(
    b,
    [
      [41, 39],
      [34, 41],
      [30, 45],
    ],
    PLUME[0],
  );
  return b;
}

export const SHEETS = {
  stegleaf: () => sheet("creatures", [[stegleaf(), stegleafBack()]]),
  amberfly: () => sheet("creatures", [[amberfly(), amberflyBack()]]),
  mimicoffer: () => sheet("creatures", [[mimicoffer(), mimicofferBack()]]),
  baskwraith: () => sheet("creatures", [[baskwraith(), baskwraithBack()]]),
  gongoose: () => sheet("creatures", [[gongoose(), gongooseBack()]]),
};
