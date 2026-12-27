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
  type Quad,
  type Sprite,
} from "../lib.ts";

const OAK = {
  main: ["#94603c", "#c08450"],
  far: ["#7c5044", "#94603c"],
  cap: ["#1c6870", "#2c8c88"],
  pale: ["#ecd4ac", "#fff0d4"],
  leaf: ["#c88820", "#f0b430"],
};
const WICK = {
  main: ["#cc4434", "#f06c48"],
  alt: ["#e8c49c", "#fff0d4"],
  glow: ["#f8b838", "#ffdc68"],
  rock: ["#64344c", "#8c4860"],
  smoke: ["#c0b4c8", "#f0ecf4"],
};
const STILL = {
  main: ["#3464b4", "#5494dc"],
  alt: ["#34466c", "#4c6490"],
  pale: ["#d4e4f0", "#fff6e4"],
  beak: ["#c88820", "#f0a028"],
};
/* Oak line: the acorn cap grows into a canopy */
function caps(b: Sprite, cx: number, cy: number, rx: number, ry: number, cut: number) {
  const r = OAK.cap;
  ell(b, cx, cy, rx, ry, r, { clip: (_, y) => y < cut });
  for (let y = (cy - ry + 3) | 0; y < cut - 2; y += 4)
    for (let x = (cx - rx + 4) | 0; x < cx + rx - 4; x += 5)
      rect(b, x + (y % 8 < 4 ? 2 : 0), y, 2, 2, r[0]);
  rect(b, cx - 1, cy - ry - 5, 3, 6, OAK.main[0]);
  poly(
    b,
    [
      [cx + 2, cy - ry - 2],
      [cx + 7, cy - ry - 7],
      [cx + 14, cy - ry - 6],
      [cx + 9, cy - ry],
    ],
    OAK.leaf[1],
  );
}
function oakub() {
  const b = buf(),
    r = OAK;
  ell(b, 20, 51, 7, 4, r.main);
  ell(b, 37, 51, 7, 4, r.main);
  ell(b, 28, 42, 14, 11, r.main);
  ell(b, 28, 44, 8, 8, r.pale);
  ell(b, 14, 41, 4, 7, r.main, { rot: 0.5 });
  ell(b, 43, 41, 4, 7, r.main, { rot: -0.5 });
  ell(b, 12, 19, 5, 5, r.main);
  ell(b, 45, 19, 5, 5, r.main);
  ell(b, 28, 26, 17, 12, r.main);
  ell(b, 28, 31, 6, 5, r.pale);
  caps(b, 28, 18, 18, 11, 20);
  eye(b, 18, 25);
  eye(b, 36, 25);
  rect(b, 27, 28, 3, 2, INK);
  set(b, 28, 31, INK);
  line(b, 26, 33, 30, 33, INK);
  return b;
}
const leaf = (b: Sprite, x: number, y: number, dx: number, dy: number, r = OAK.leaf) => {
  const px = -dy * 0.38,
    py = dx * 0.38;
  poly(
    b,
    [
      [x, y],
      [x + dx * 0.45 + px, y + dy * 0.45 + py],
      [x + dx, y + dy],
    ],
    r[1],
  );
  poly(
    b,
    [
      [x, y],
      [x + dx * 0.45 - px, y + dy * 0.45 - py],
      [x + dx, y + dy],
    ],
    r[0],
  );
};
function bruinut() {
  const b = buf(),
    r = OAK;
  ell(b, 29, 46, 5, 8, r.far);
  ell(b, 53, 45, 4.5, 8, r.far);
  ell(b, 39, 34, 18, 13, r.main);
  ell(b, 46, 46, 6, 9, r.main);
  ell(b, 20, 45, 6.5, 10, r.main);
  for (const [x, y] of [
    [45, 52],
    [19, 53],
  ])
    for (const i of [0, 3]) set(b, x - 3 + i, y, r.pale[1]);
  for (let i = 0; i < 8; i++) {
    const a = -0.75 + i * 0.36;
    leaf(b, 17 + Math.cos(a) * 8, 26 + Math.sin(a) * 8, Math.cos(a) * 11, Math.sin(a) * 10);
  }
  ell(b, 25, 17, 4.5, 4.5, r.main);
  ell(b, 15, 27, 13, 11, r.main);
  ell(b, 7, 31, 6.5, 5, r.pale);
  rect(b, 1, 28, 4, 3, INK);
  path(
    b,
    [
      [3, 33],
      [6, 34],
      [9, 33],
    ],
    INK,
  );
  const tilt = (x: number, y: number) => y < 22 + (x - 15) * 0.18;
  ell(b, 17, 17, 15, 10, r.cap, { clip: tilt });
  for (let y = 10; y < 21; y += 4)
    for (let x = 6; x < 30; x += 5) {
      const u = x + (y % 8 < 4 ? 2 : 0);
      if (get(b, u, y) === r.cap[1]) rect(b, u, y, 2, 2, r.cap[0]);
    }
  rect(b, 19, 3, 3, 6, r.main[0]);
  leaf(b, 21, 6, 12, -4);
  leaf(b, 20, 5, -10, -3);
  eye(b, 12, 24);
  return b;
}
function grizzloak() {
  const b = buf(),
    r = OAK;
  ell(b, 20, 51, 9, 5, r.main);
  ell(b, 38, 51, 9, 5, r.main);
  ell(b, 29, 40, 14, 13, r.main);
  for (const [x, y] of [
    [24, 45],
    [32, 43],
    [28, 49],
    [35, 48],
  ])
    rect(b, x, y, 1, 4, r.main[0]);
  ell(b, 13, 35, 6, 5, r.main);
  ell(b, 45, 35, 6, 5, r.main);
  ell(b, 7, 43, 5.5, 10, r.main, { rot: 0.12 });
  ell(b, 51, 43, 5.5, 10, r.main, { rot: -0.12 });
  for (const x of [3, 6, 9, 48, 51, 54]) rect(b, x, 51, 1, 2, r.pale[1]);
  for (let i = 0; i < 9; i++) {
    const a = 0.1 + i * 0.37;
    leaf(b, 29 + Math.cos(a) * 9, 29 + Math.sin(a) * 5, Math.cos(a) * 9, Math.sin(a) * 11);
  }
  ell(b, 29, 25, 12, 10, r.main);
  ell(b, 29, 29, 7, 5, r.pale);
  [
    [9, 17, 9, 7],
    [49, 17, 9, 7],
    [18, 11, 10, 9],
    [40, 11, 10, 9],
    [29, 9, 11, 9],
    [21, 17, 7, 5],
    [37, 17, 7, 5],
  ].forEach(([x, y, p, q]) => ell(b, x, y, p, q, r.cap));
  [
    [13, 13],
    [24, 6],
    [33, 12],
    [43, 8],
    [50, 17],
    [20, 16],
  ].forEach(([x, y]) => leaf(b, x, y, 5, -3));
  for (const x of [4, 53]) {
    rect(b, x, 23, 1, 3, r.far[0]);
    rect(b, x - 1, 26, 3, 1, r.cap[0]);
    rect(b, x - 1, 27, 3, 3, r.leaf[1]);
  }
  eye(b, 20, 23);
  eye(b, 35, 23);
  rect(b, 27, 26, 4, 2, INK);
  rect(b, 28, 28, 2, 2, INK);
  path(
    b,
    [
      [25, 31],
      [29, 30],
      [33, 31],
    ],
    INK,
  );
  return b;
}

/* Wick line: the shell grows into a volcano. Lava runs down the groove between the whorls. */
const stalk = (b: Sprite, x0: number, y0: number, x: number, y: number, R = 4) => {
  line(b, x0, y0, x, y, WICK.alt[0], 2);
  ell(b, x, y, R, R + 0.5, [WHITE, WHITE], { seams: false });
  rect(b, x - 2, y - 1, 3, 4, INK);
};
const puffs = (b: Sprite, list: Quad[]) => list.forEach((a) => ell(b, ...a, WICK.smoke));
// Whorls listed bottom to top; each one sits on a lip of lava.
const cone = (b: Sprite, tiers: Quad[]) =>
  tiers.forEach(([x, y, p, q], i) => {
    if (i) ell(b, x, y + 3, p + 1, q, WICK.glow, { rot: -0.14, seams: false });
    ell(b, x, y, p, q, WICK.rock, { rot: -0.14, seams: false });
  });
function crater(b: Sprite, x: number, y: number, w: number) {
  ell(b, x, y, w, 3, [WICK.main[0], WICK.main[1]], { seams: false });
  ell(b, x, y, w - 2, 1.6, [WICK.glow[1], WICK.glow[1]], { seams: false });
}
function wickling() {
  const b = buf(),
    r = WICK;
  puffs(b, [
    [41, 5, 4, 3.5],
    [36, 9, 3.5, 3],
  ]);
  ell(b, 28, 48, 25, 6, r.alt);
  ell(b, 12, 41, 7, 10, r.alt);
  poly(
    b,
    [
      [24, 24],
      [31, 12],
      [42, 12],
      [49, 24],
    ],
    (x) => (x > 40 ? r.main[0] : r.main[1]),
  );
  ell(b, 36, 32, 19, 17, r.main, { seams: false });
  ell(b, 36, 33, 12, 11, r.glow);
  for (let a = 0; a < 10.4; a += 0.04) {
    const d = 1.2 + a * 0.98;
    for (const k of [0, 1])
      set(b, 36 + k + Math.cos(a + 1) * d * 1.05, 33 + Math.sin(a + 1) * d, r.main[0]);
  }
  crater(b, 36.5, 13, 6);
  rect(b, 33, 14, 2, 5, r.glow[1]);
  rect(b, 38, 14, 2, 3, r.glow[0]);
  stalk(b, 8, 29, 5, 15);
  stalk(b, 15, 29, 18, 14);
  ell(b, 11, 33, 9, 8, r.alt);
  line(b, 5, 37, 9, 38, INK);
  set(b, 10, 37, INK);
  return b;
}
function glowhorl() {
  const b = buf(),
    r = WICK;
  puffs(b, [
    [47, 5, 6, 4.5],
    [40, 8, 5, 4],
  ]);
  ell(b, 30, 50, 27, 5.5, r.alt);
  ell(b, 12, 42, 7, 11, r.alt);
  cone(b, [
    [38, 41, 19, 9],
    [38, 32, 14.5, 8],
    [38, 23, 9.5, 7],
  ]);
  rect(b, 31, 15, 15, 5, r.rock[1]);
  rect(b, 41, 15, 5, 5, r.rock[0]);
  crater(b, 38.5, 15, 8);
  rect(b, 34, 16, 3, 8, r.glow[1]);
  rect(b, 41, 16, 2, 5, r.glow[0]);
  stalk(b, 7, 31, 4, 17);
  stalk(b, 13, 31, 15, 14);
  ell(b, 11, 34, 9, 8, r.alt);
  path(
    b,
    [
      [4, 37],
      [7, 39],
      [10, 38],
    ],
    INK,
  );
  return b;
}
function volconch() {
  const b = buf(),
    r = WICK;
  puffs(b, [
    [52, 8, 6, 5],
    [23, 7, 6, 4.5],
    [44, 5, 8, 5],
    [31, 4.5, 8, 4.5],
    [38, 8, 8, 5],
  ]);
  ell(b, 31, 51, 27, 5, r.alt);
  ell(b, 10, 45, 7, 9, r.alt);
  cone(b, [
    [37, 44, 20.5, 8],
    [37, 36, 16.5, 7.5],
    [37, 28, 12.5, 7],
    [37, 21, 8.5, 6],
  ]);
  rect(b, 31, 14, 13, 6, r.rock[1]);
  rect(b, 40, 14, 4, 6, r.rock[0]);
  crater(b, 37.5, 14, 7.5);
  rect(b, 32, 15, 3, 9, r.glow[1]);
  rect(b, 38, 15, 3, 6, r.glow[1]);
  rect(b, 42, 15, 2, 11, r.glow[0]);
  for (const [x, y] of [
    [26, 15],
    [50, 17],
    [54, 24],
  ]) {
    rect(b, x, y, 3, 3, r.main[1]);
    set(b, x, y, r.glow[1]);
  }
  stalk(b, 6, 38, 4, 25);
  stalk(b, 12, 38, 15, 22);
  ell(b, 10, 40, 9.5, 8, r.alt);
  path(
    b,
    [
      [2, 43],
      [6, 45],
      [10, 44],
    ],
    INK,
  );
  return b;
}

/* Still line: the wings grow into an umbrella */
function stillet() {
  const b = buf(),
    r = STILL,
    d = r.alt[0];
  line(b, 29, 40, 27, 53, "#22304c", 2);
  line(b, 37, 40, 39, 53, "#22304c", 2);
  line(b, 23, 53, 28, 53, "#22304c");
  line(b, 35, 53, 40, 53, "#22304c");
  poly(
    b,
    [
      [40, 28],
      [55, 34],
      [53, 38],
      [42, 38],
    ],
    d,
  );
  [
    [25, 30],
    [21, 26],
    [19, 21],
    [19, 16],
    [20, 13],
  ].forEach(([x, y], i) => ell(b, x, y, 5 - i * 0.3, 5, r.pale));
  ell(b, 33, 33, 13, 9, r.main);
  ell(b, 37, 33, 9, 5.5, r.alt, { rot: 0.25 });
  ell(b, 20, 11, 8, 7, r.main);
  poly(
    b,
    [
      [13, 9],
      [1, 13],
      [13, 15],
    ],
    r.beak[1],
  );
  ell(b, 29, 5, 3.5, 3.5, r.main);
  poly(
    b,
    [
      [23, 7],
      [27, 2],
      [31, 8],
      [25, 11],
    ],
    r.main[1],
  );
  eye(b, 16, 9, 3, 4);
  return b;
}
function wadelle() {
  const b = buf(),
    r = STILL;
  path(
    b,
    [
      [39, 37],
      [47, 42],
      [37, 46],
    ],
    INK,
    2,
  );
  line(b, 34, 46, 37, 46, INK);
  line(b, 34, 37, 33, 54, INK, 2);
  line(b, 28, 54, 35, 54, INK);
  poly(
    b,
    [
      [44, 30],
      [58, 40],
      [54, 43],
      [42, 38],
    ],
    r.alt[0],
  );
  poly(
    b,
    [
      [31, 28],
      [39, 6],
      [46, 4],
      [45, 30],
    ],
    r.alt[1],
  );
  poly(
    b,
    [
      [36, 28],
      [46, 8],
      [53, 9],
      [48, 32],
    ],
    r.alt[0],
  );
  poly(
    b,
    [
      [40, 29],
      [52, 15],
      [57, 19],
      [48, 35],
    ],
    r.alt[1],
  );
  [
    [30, 29],
    [26, 28],
    [22, 25],
    [21, 21],
    [23, 17],
    [24, 13],
  ].forEach(([x, y], i) => ell(b, x, y, 4.6 - i * 0.25, 4.4, r.pale));
  ell(b, 37, 32, 12, 8, r.main, { rot: 0.2 });
  ell(b, 42, 30, 8, 5, r.main, { rot: -0.6 });
  poly(
    b,
    [
      [23, 4],
      [37, 0],
      [27, 8],
    ],
    r.main[1],
  );
  poly(
    b,
    [
      [24, 7],
      [38, 8],
      [26, 11],
    ],
    r.main[0],
  );
  ell(b, 21, 9, 7, 5.5, r.main);
  poly(
    b,
    [
      [15, 7],
      [0, 13],
      [15, 13],
    ],
    (_, y) => (y > 10 ? r.beak[0] : r.beak[1]),
  );
  eye(b, 18, 7, 3, 3);
  return b;
}
function brollern() {
  const b = buf(),
    r = STILL,
    cx = 29;
  const half = (y: number) => 27.5 * Math.sqrt(Math.max(0, 1 - ((28 - y) / 24) ** 2));
  // Underside of the wings: a dark hollow joining dome to body, with feather tips below the rim.
  for (let k = 0; k < 9; k++) {
    const x = 4 + k * 6.25;
    poly(
      b,
      [
        [x - 4, 23],
        [x + 4, 23],
        [x + (x - cx) * 0.05, 35 - Math.abs(k - 4) * 0.4],
      ],
      k % 2 ? r.alt[0] : "#283858",
    );
  }
  line(b, 28, 44, 27, 54, INK, 2);
  line(b, 35, 44, 36, 54, INK, 2);
  line(b, 22, 54, 28, 54, INK);
  line(b, 31, 54, 37, 54, INK);
  poly(
    b,
    [
      [36, 36],
      [48, 47],
      [44, 49],
      [32, 45],
    ],
    r.alt[0],
  );
  poly(
    b,
    [
      [29, 40],
      [20, 24],
      [33, 24],
    ],
    r.main[1],
  );
  poly(
    b,
    [
      [38, 40],
      [33, 24],
      [50, 24],
    ],
    r.main[0],
  );
  ell(b, 32, 38, 8.5, 8.5, r.main);
  [
    [27, 38],
    [24, 35],
    [20, 34],
  ].forEach(([x, y]) => ell(b, x, y, 4.3, 4.3, r.pale));
  for (let y = 4; y < 28; y++)
    for (let x = 0; x < 58; x++) {
      const w = half(y),
        u = (x + 0.5 - cx) / w;
      if (!(Math.abs(u) <= 1)) continue;
      const s = ((u + 1) / 2) * 7,
        k = Math.min(6, s | 0),
        e = s - k;
      if (y > 25 && (e < 0.18 || e > 0.82)) continue;
      set(
        b,
        x,
        y,
        e < 0.13 && k
          ? r.alt[0]
          : y > 21
            ? k > 4
              ? r.alt[0]
              : r.alt[1]
            : k > 4
              ? r.main[0]
              : r.main[1],
      );
    }
  poly(
    b,
    [
      [26, 6],
      [30, 0],
      [33, 6],
    ],
    r.main[1],
  );
  poly(
    b,
    [
      [17, 29],
      [31, 30],
      [19, 33],
    ],
    r.main[0],
  );
  ell(b, 15, 34, 7, 5.5, r.main);
  poly(
    b,
    [
      [10, 32],
      [0, 45],
      [14, 39],
    ],
    (x, y) => (x + y > 46 ? r.beak[0] : r.beak[1]),
  );
  eye(b, 12, 32, 3, 3);
  return b;
}

/* Backs, for the player's side in battle: 58x50, cropped at the waist, facing away and to the right */
const back = () => buf(58, 50);
function oakubBack() {
  const b = back(),
    r = OAK;
  ell(b, 26, 50, 21, 16, r.main);
  ell(b, 5, 46, 5, 9, r.main, { rot: 0.4 });
  ell(b, 47, 46, 5, 9, r.main, { rot: -0.4 });
  ell(b, 6, 22, 6, 6, r.main);
  ell(b, 46, 22, 6, 6, r.main);
  ell(b, 26, 28, 20, 14, r.main);
  caps(b, 26, 21, 21, 13, 25);
  ell(b, 26, 48, 5, 4, r.pale);
  return b;
}
function bruinutBack() {
  const b = back(),
    r = OAK;
  ell(b, 24, 22, 5, 5, r.main);
  ell(b, 53, 22, 4.5, 5, r.main);
  ell(b, 39, 25, 15, 11, r.main);
  ell(b, 39, 18, 17, 12, r.cap, { clip: (_, y) => y < 23 });
  for (let y = 9; y < 21; y += 4)
    for (let x = 24; x < 55; x += 5) {
      const u = x + (y % 8 < 4 ? 2 : 0);
      if (get(b, u, y) === r.cap[1]) rect(b, u, y, 2, 2, r.cap[0]);
    }
  rect(b, 38, 3, 3, 5, r.main[0]);
  leaf(b, 40, 6, 12, -4);
  leaf(b, 39, 6, -12, -3);
  ell(b, 32, 42, 20, 13, r.main);
  for (let i = 0; i < 10; i++) {
    const a = -0.15 + i * 0.38;
    leaf(b, 38 + Math.cos(a) * 13, 27 + Math.sin(a) * 5, Math.cos(a) * 9, 3 + Math.sin(a) * 9);
  }
  ell(b, 23, 50, 21, 16, r.main);
  ell(b, 8, 50, 9, 11, r.main, { rot: 0.2 });
  ell(b, 37, 50, 9, 11, r.main, { rot: -0.2 });
  ell(b, 22, 41, 4.5, 4, r.main);
  rect(b, 20, 39, 3, 1, r.pale[0]);
  return b;
}
function grizzloakBack() {
  const b = back(),
    r = OAK;
  ell(b, 29, 49, 17, 17, r.main);
  for (const [x, y] of [
    [22, 45],
    [34, 44],
    [28, 46],
    [39, 46],
    [18, 46],
  ])
    rect(b, x, y, 1, 4, r.main[0]);
  ell(b, 12, 37, 8, 6.5, r.main);
  ell(b, 46, 37, 8, 6.5, r.main);
  ell(b, 5.5, 46, 5.5, 10, r.main, { rot: 0.25 });
  ell(b, 52.5, 46, 5.5, 10, r.main, { rot: -0.25 });
  for (let i = 0; i < 9; i++) {
    const a = 0.1 + i * 0.37;
    leaf(b, 29 + Math.cos(a) * 11, 31 + Math.sin(a) * 4, Math.cos(a) * 8, 1 + Math.sin(a) * 9);
  }
  ell(b, 29, 25, 14, 10, r.main);
  [
    [9, 17, 9, 7],
    [49, 17, 9, 7],
    [17, 10, 11, 8.5],
    [41, 10, 11, 8.5],
    [21, 18, 9, 6],
    [37, 18, 9, 6],
    [29, 9, 11, 8.5],
    [29, 17, 7, 5],
  ].forEach(([x, y, p, q]) => ell(b, x, y, p, q, r.cap));
  [
    [11, 13],
    [20, 6],
    [33, 9],
    [44, 8],
    [50, 16],
    [21, 17],
    [36, 18],
  ].forEach(([x, y]) => leaf(b, x, y, 6, -3));
  for (const x of [4, 53]) {
    rect(b, x, 23, 1, 3, r.far[0]);
    rect(b, x - 1, 26, 3, 1, r.cap[0]);
    rect(b, x - 1, 27, 3, 3, r.leaf[1]);
  }
  return b;
}

const bstalk = (b: Sprite, x0: number, y0: number, x: number, y: number) => {
  line(b, x0, y0, x, y, WICK.alt[0], 2);
  ell(b, x + 0.5, y, 4.5, 5, WICK.alt, { seams: false });
};
const bcone = (b: Sprite, tiers: Quad[]) =>
  tiers.forEach(([x, y, p, q], i) => {
    if (i) ell(b, x, y + 4, p + 1, q, WICK.glow, { rot: 0.14, seams: false });
    ell(b, x, y, p, q, WICK.rock, { rot: 0.14, seams: false });
  });
function wicklingBack() {
  const b = back(),
    r = WICK;
  puffs(b, [
    [19, 4, 5, 4],
    [25, 8, 4, 3],
  ]);
  bstalk(b, 46, 26, 44, 13);
  bstalk(b, 52, 26, 53, 16);
  ell(b, 49, 31, 8.5, 8.5, r.alt);
  ell(b, 48, 42, 8, 10, r.alt, { seams: false });
  ell(b, 29, 51, 30, 7, r.alt);
  poly(
    b,
    [
      [9, 26],
      [18, 12],
      [31, 12],
      [40, 26],
    ],
    (x) => (x > 29 ? r.main[0] : r.main[1]),
  );
  ell(b, 24, 35, 23.5, 20, r.main, { seams: false });
  ell(b, 30, 36, 11, 13, r.glow);
  for (let a = 0; a < 11; a += 0.03) {
    const d = 1.2 + a * 1.05;
    for (const k of [0, 1])
      set(b, 29.5 + k + Math.cos(1 - a) * d * 0.84, 36 + Math.sin(1 - a) * d, r.main[0]);
  }
  crater(b, 24.5, 13, 7);
  rect(b, 20, 14, 3, 6, r.glow[1]);
  rect(b, 27, 14, 2, 4, r.glow[0]);
  return b;
}
function glowhorlBack() {
  const b = back(),
    r = WICK;
  puffs(b, [
    [13, 5, 7, 5],
    [21, 8, 5, 4],
  ]);
  bstalk(b, 47, 29, 45, 15);
  bstalk(b, 53, 29, 53, 18);
  ell(b, 49, 34, 8.5, 8.5, r.alt);
  ell(b, 48, 45, 8, 9, r.alt, { seams: false });
  ell(b, 29, 52, 30, 7, r.alt);
  bcone(b, [
    [24, 44, 23.5, 11],
    [24, 33, 17.5, 9.5],
    [24, 22, 11.5, 8],
  ]);
  rect(b, 15, 13, 18, 6, r.rock[1]);
  rect(b, 27, 13, 6, 6, r.rock[0]);
  crater(b, 24, 13, 9.5);
  rect(b, 18, 14, 4, 10, r.glow[1]);
  rect(b, 27, 14, 3, 6, r.glow[0]);
  return b;
}
function volconchBack() {
  const b = back(),
    r = WICK;
  puffs(b, [
    [6, 8, 7, 5.5],
    [42, 8, 7, 5],
    [15, 5, 9, 5.5],
    [33, 5, 9, 5.5],
    [24, 8, 9, 5.5],
  ]);
  bstalk(b, 48, 33, 46, 20);
  bstalk(b, 54, 33, 54, 23);
  ell(b, 50, 37, 8, 8, r.alt);
  ell(b, 49, 47, 8, 8, r.alt, { seams: false });
  ell(b, 29, 53, 30, 6, r.alt);
  bcone(b, [
    [24, 47, 24.5, 9.5],
    [24, 38, 20, 8.5],
    [24, 29, 15, 8],
    [24, 21, 10, 7],
  ]);
  rect(b, 16, 14, 16, 6, r.rock[1]);
  rect(b, 27, 14, 5, 6, r.rock[0]);
  crater(b, 24, 14, 8.5);
  rect(b, 17, 15, 4, 11, r.glow[1]);
  rect(b, 23, 15, 3, 6, r.glow[1]);
  rect(b, 28, 15, 2, 14, r.glow[0]);
  for (const [x, y] of [
    [8, 18],
    [3, 26],
  ]) {
    rect(b, x, y, 3, 3, r.main[1]);
    set(b, x, y, r.glow[1]);
  }
  return b;
}

function stilletBack() {
  const b = back(),
    r = STILL;
  poly(
    b,
    [
      [45, 10],
      [57, 14],
      [45, 17],
    ],
    r.beak[1],
  );
  [
    [32, 36],
    [35, 30],
    [37, 25],
    [38, 20],
  ].forEach(([x, y], i) => ell(b, x, y, 7 - i * 0.5, 6, r.pale));
  ell(b, 27, 6, 5, 4.5, r.main);
  poly(
    b,
    [
      [24, 8],
      [30, 2],
      [36, 9],
      [29, 13],
    ],
    r.main[1],
  );
  ell(b, 38, 13, 10.5, 9, r.main);
  ell(b, 25, 46, 21, 14, r.main);
  // Folded wings: layered feathers that meet over the tail.
  poly(
    b,
    [
      [3, 50],
      [5, 41],
      [14, 34],
      [23, 36],
      [26, 50],
    ],
    r.alt[1],
  );
  poly(
    b,
    [
      [26, 50],
      [29, 36],
      [38, 35],
      [45, 42],
      [46, 50],
    ],
    r.alt[0],
  );
  for (const [x, y] of [
    [9, 41],
    [15, 39],
    [7, 47],
    [14, 46],
    [20, 43],
  ]) {
    line(b, x, y, x + 3, y + 3, r.alt[0]);
    line(b, x + 3, y + 3, x + 5, y, r.alt[0]);
  }
  for (const [x, y] of [
    [31, 40],
    [37, 40],
    [33, 46],
    [40, 46],
  ]) {
    line(b, x, y, x + 2, y + 3, r.alt[1]);
    line(b, x + 2, y + 3, x + 5, y, r.alt[1]);
  }
  return b;
}
function wadelleBack() {
  const b = back(),
    r = STILL;
  poly(
    b,
    [
      [46, 8],
      [58, 12],
      [46, 14],
    ],
    (_, y) => (y > 11 ? r.beak[0] : r.beak[1]),
  );
  poly(
    b,
    [
      [22, 40],
      [1, 22],
      [0, 30],
      [10, 46],
    ],
    r.alt[1],
  );
  poly(
    b,
    [
      [24, 40],
      [3, 10],
      [0, 18],
      [12, 44],
    ],
    r.alt[0],
  );
  poly(
    b,
    [
      [28, 40],
      [14, 3],
      [6, 6],
      [14, 42],
    ],
    r.alt[1],
  );
  poly(
    b,
    [
      [30, 40],
      [24, 6],
      [16, 5],
      [18, 40],
    ],
    r.alt[0],
  );
  [
    [31, 40],
    [35, 35],
    [38, 29],
    [39, 23],
    [39, 18],
    [40, 14],
  ].forEach(([x, y], i) => ell(b, x, y, 6.5 - i * 0.35, 5.5, r.pale));
  poly(
    b,
    [
      [37, 4],
      [23, 1],
      [34, 10],
    ],
    r.main[1],
  );
  poly(
    b,
    [
      [36, 8],
      [24, 12],
      [37, 14],
    ],
    r.main[0],
  );
  ell(b, 41, 10, 8, 7, r.main);
  ell(b, 28, 48, 20, 12, r.main);
  ell(b, 17, 43, 10, 7, r.main, { rot: 0.6 });
  ell(b, 41, 47, 7, 11, r.alt, { rot: -0.35 });
  poly(
    b,
    [
      [23, 44],
      [31, 44],
      [33, 50],
      [21, 50],
    ],
    r.alt[0],
  );
  return b;
}
function brollernBack() {
  const b = back(),
    r = STILL,
    cx = 29;
  const half = (y: number) => 29 * Math.sqrt(Math.max(0, 1 - ((31 - y) / 27) ** 2));
  for (let k = 0; k < 9; k++) {
    const x = 4 + k * 6.25;
    poly(
      b,
      [
        [x - 4, 26],
        [x + 4, 26],
        [x + (x - cx) * 0.03, 40 - Math.abs(k - 4) * 0.5],
      ],
      k % 2 ? r.alt[0] : "#283858",
    );
  }
  poly(
    b,
    [
      [43, 33],
      [57, 43],
      [41, 40],
    ],
    (_, y) => (y > 38 ? r.beak[0] : r.beak[1]),
  );
  ell(b, 38, 36, 7, 6, r.main);
  // Raised shoulders run up into the wings.
  poly(
    b,
    [
      [16, 50],
      [9, 27],
      [50, 27],
      [43, 50],
    ],
    (x) => (x > 36 ? r.main[0] : r.main[1]),
  );
  poly(
    b,
    [
      [19, 27],
      [29, 40],
      [40, 27],
    ],
    r.main[0],
  );
  for (let k = 0; k < 5; k++)
    poly(
      b,
      [
        [29, 38],
        [17 + k * 5, 50],
        [22 + k * 5, 50],
      ],
      k % 2 ? r.alt[1] : r.alt[0],
    );
  for (let y = 4; y < 31; y++)
    for (let x = 0; x < 58; x++) {
      const w = half(y),
        u = (x + 0.5 - cx) / w;
      if (!(Math.abs(u) <= 1)) continue;
      const s = ((u + 1) / 2) * 7,
        k = Math.min(6, s | 0),
        e = s - k;
      if (y > 28 && (e < 0.18 || e > 0.82)) continue;
      set(
        b,
        x,
        y,
        e < 0.12 && k
          ? r.alt[0]
          : y > 23
            ? k > 4
              ? r.alt[0]
              : r.alt[1]
            : k > 4
              ? r.main[0]
              : r.main[1],
      );
    }
  poly(
    b,
    [
      [26, 6],
      [29, 0],
      [32, 6],
    ],
    r.main[1],
  );
  return b;
}

export const SHEETS = {
  oakub: () => sheet("creatures", [[oakub(), oakubBack()]]),
  bruinut: () => sheet("creatures", [[bruinut(), bruinutBack()]]),
  grizzloak: () => sheet("creatures", [[grizzloak(), grizzloakBack()]]),
  wickling: () => sheet("creatures", [[wickling(), wicklingBack()]]),
  glowhorl: () => sheet("creatures", [[glowhorl(), glowhorlBack()]]),
  volconch: () => sheet("creatures", [[volconch(), volconchBack()]]),
  stillet: () => sheet("creatures", [[stillet(), stilletBack()]]),
  wadelle: () => sheet("creatures", [[wadelle(), wadelleBack()]]),
  brollern: () => sheet("creatures", [[brollern(), brollernBack()]]),
};
