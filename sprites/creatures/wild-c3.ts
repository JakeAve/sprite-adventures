// The Brine line, Kitefin, Inkwell, Siltlure and Cactot.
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

const BLUSH = "#f4848c";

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

/* Brine line: a plated barnacle with feathery cirri; it becomes the keep of a coral castle on a crab. */
const SHELL = ["#c49468", "#ecd0a0"],
  CORAL = ["#c8485c", "#f47c74"],
  HOLE = "#7c3048";

// Cone of upright plates from the rim (y0, half width a) to the base (y1, half width c), centred on x=29.
function plates(b: Sprite, y0: number, y1: number, a: number, c: number, n: number) {
  for (let i = 0; i < n; i++) {
    const at = (k: number, w: number) => 29 - w + (2 * w * k) / n,
      lit = i < Math.ceil(n * 0.6);
    // Each plate peaks above the rim, so the top edge is a crown of points.
    poly(
      b,
      [
        [at(i, a), y0],
        [at(i + 0.5, a), y0 - 4],
        [at(i + 1, a), y0],
        [at(i + 1, c), y1],
        [at(i, c), y1],
      ],
      SHELL[lit ? 1 : 0],
    );
    if (i) line(b, at(i, a), y0, at(i, c), y1 - 1, SHELL[0]);
  }
}
// A feathery cirrus: a curling stem with barbs on the outer side.
function cirrus(b: Sprite, pts: Pt[], d: number) {
  tube(b, pts, 2, 1.6, CORAL);
  pts.slice(2).forEach(([x, y]) => rect(b, x + (d > 0 ? 1 : -2), y - 3, 2, 3, CORAL[1]));
}

function brinepod() {
  const b = buf();
  for (const x of [20, 38]) {
    ell(b, x, 51, 5.5, 3, CORAL);
    for (const i of [-3, 0, 3]) set(b, x + i, 53, CORAL[0]);
  }
  ell(b, 29, 29, 10, 4.5, [HOLE, HOLE], { seams: false });
  cirrus(
    b,
    [
      [27, 29],
      [22, 23],
      [18, 21],
      [15, 22],
    ],
    -1,
  );
  cirrus(
    b,
    [
      [29, 29],
      [29, 22],
      [31, 17],
      [35, 16],
    ],
    1,
  );
  cirrus(
    b,
    [
      [32, 29],
      [36, 24],
      [40, 22],
      [43, 24],
    ],
    1,
  );
  plates(b, 31, 50, 10, 16, 5);
  // Lip in front of the opening.
  line(b, 19, 31, 38, 31, SHELL[0], 1);
  eye(b, 21, 37, 4, 5);
  eye(b, 34, 37, 4, 5);
  rect(b, 18, 43, 3, 2, BLUSH);
  rect(b, 38, 43, 3, 2, BLUSH);
  path(
    b,
    [
      [26, 44],
      [28, 46],
      [30, 46],
      [32, 44],
    ],
    INK,
  );
  // Small coral buds clinging to the foot.
  ell(b, 15, 47, 2.5, 2.5, CORAL);
  ell(b, 43, 46, 2, 2, CORAL);
  return b;
}

function reefort() {
  const b = buf();
  // Crab legs.
  mirror(b, (h) => {
    for (const pts of [
      [
        [18, 47],
        [9, 49],
        [7, 54],
      ],
      [
        [22, 50],
        [16, 51],
        [16, 54],
      ],
    ] as Pt[][])
      tube(h, pts, 2.2, 1.5, ["#8c2c48", "#cc4c5c"]);
  });
  // Coral turrets branching out behind the keep.
  mirror(b, (h) => {
    tube(
      h,
      [
        [9, 34],
        [8, 22],
        [9, 12],
      ],
      3.2,
      2,
      CORAL,
    );
    tube(
      h,
      [
        [8, 24],
        [3, 19],
        [3, 13],
      ],
      2.2,
      1.6,
      CORAL,
    );
    for (const [x, y] of [
      [9, 11],
      [3, 12],
    ])
      ell(h, x, y, 2.6, 2.6, CORAL);
    // Side tower with battlements.
    poly(
      h,
      [
        [8, 26],
        [19, 26],
        [20, 42],
        [7, 42],
      ],
      SHELL[1],
    );
    poly(
      h,
      [
        [16, 26],
        [19, 26],
        [20, 42],
        [16, 42],
      ],
      SHELL[0],
    );
    for (const x of [7, 13, 18]) rect(h, x, 22, 3, 5, SHELL[x > 12 ? 0 : 1]);
    rect(h, 11, 31, 3, 5, HOLE);
  });
  // Keep: the old barnacle grown tall.
  ell(b, 29, 15, 11, 4, [HOLE, HOLE], { seams: false });
  cirrus(
    b,
    [
      [26, 15],
      [21, 10],
      [17, 9],
      [15, 11],
    ],
    -1,
  );
  cirrus(
    b,
    [
      [29, 15],
      [29, 8],
      [31, 3],
      [36, 2],
    ],
    1,
  );
  cirrus(
    b,
    [
      [33, 15],
      [37, 9],
      [41, 8],
      [44, 11],
    ],
    1,
  );
  plates(b, 17, 40, 11, 15, 5);
  line(b, 18, 17, 40, 17, SHELL[0]);
  eye(b, 21, 23, 4, 5);
  eye(b, 34, 23, 4, 5);
  line(b, 19, 21, 26, 22, INK, 1);
  line(b, 32, 22, 39, 21, INK, 1);
  rect(b, 18, 29, 3, 2, BLUSH);
  rect(b, 38, 29, 3, 2, BLUSH);
  path(
    b,
    [
      [25, 31],
      [27, 33],
      [31, 33],
      [33, 31],
    ],
    INK,
  );
  // Low crab shell as the foundation, in a deeper red than the coral above it.
  const crab = ["#8c2c48", "#cc4c5c"];
  ell(b, 29, 46, 16, 7, crab);
  for (let x = 17; x < 42; x += 6) rect(b, x, 39, 3, 3, crab[x < 32 ? 1 : 0]);
  // Gate.
  rect(b, 26, 44, 7, 7, HOLE);
  rect(b, 27, 43, 5, 1, HOLE);
  for (const x of [27, 30]) rect(b, x, 44, 1, 7, SHELL[0]);
  // Raised pincers held out from the walls, jaws open.
  mirror(b, (h) => {
    tube(
      h,
      [
        [17, 47],
        [11, 46],
        [8, 42],
      ],
      2.4,
      2.4,
      crab,
    );
    ell(h, 8, 37, 7, 7, crab, {
      clip: (x, y) => !(y < 37 && Math.abs(x + 0.5 - 8) < (37 - y) * 0.55),
    });
  });
  return b;
}

/* Kitefin: a ray cut like a diamond kite, trailing a tail of bows. */
function kitefin() {
  const b = buf(),
    blue = ["#3884c4", "#70c0ec"],
    sun = ["#e06c30", "#f89c48"],
    bow = ["#c88820", "#ffdc68"];
  // Tail with bows.
  const tail: Pt[] = [
    [29, 38],
    [31, 45],
    [37, 48],
    [44, 46],
    [49, 48],
    [52, 53],
  ];
  path(b, tail, blue[0], 2);
  for (const [x, y] of [
    [34, 47],
    [44, 46],
    [51, 52],
  ] as Pt[]) {
    poly(
      b,
      [
        [x, y],
        [x - 5, y - 4],
        [x - 5, y + 3],
      ],
      bow[1],
    );
    poly(
      b,
      [
        [x, y],
        [x + 5, y - 3],
        [x + 5, y + 4],
      ],
      bow[0],
    );
    rect(b, x - 1, y - 1, 2, 2, sun[0]);
  }
  // Four panels of the diamond; wingtips flick upward.
  const T: Pt = [29, 2],
    L: Pt = [1, 18],
    R: Pt = [57, 18],
    B: Pt = [29, 41],
    C: Pt = [29, 21];
  poly(b, [T, C, L, [10, 17], [20, 11]], blue[1]);
  poly(b, [T, [38, 11], [48, 17], R, C], sun[1]);
  poly(b, [L, C, B, [21, 32], [11, 25]], sun[1]);
  poly(b, [R, [47, 25], [37, 32], B, C], blue[0]);
  // Cross spars, and a small pale muzzle.
  line(b, 29, 3, 29, 40, "#2c5c8c");
  line(b, 3, 18, 55, 18, "#2c5c8c");
  ell(b, 29, 28, 7, 4.5, ["#d4e4f0", "#fff6e4"], { seams: false });
  // Two curled head fins, the ray's giveaway.
  tube(
    b,
    [
      [24, 6],
      [22, 2],
      [25, 1],
    ],
    1.6,
    1,
    blue,
  );
  tube(
    b,
    [
      [34, 6],
      [36, 2],
      [33, 1],
    ],
    1.6,
    1,
    blue,
  );
  for (const x of [22, 36]) {
    ell(b, x, 20, 4, 4.5, [WHITE, WHITE], { seams: false });
    rect(b, x - 1, 19, 3, 4, INK);
    set(b, x - 1, 19, WHITE);
  }
  rect(b, 15, 24, 4, 2, BLUSH);
  rect(b, 40, 24, 4, 2, BLUSH);
  path(
    b,
    [
      [26, 28],
      [28, 30],
      [30, 30],
      [32, 28],
    ],
    INK,
  );
  return b;
}

/* Inkwell: a squat stoneware pot, the octopus heaped out over its lip. */
function inkwell() {
  const b = buf(),
    pot = ["#74483c", "#ac7454"],
    skin = ["#7c3466", "#b0548c"],
    ink = "#3c2858";
  // Squat ink bottle: flat base, chamfered shoulders, short neck.
  poly(
    b,
    [
      [16, 36],
      [42, 36],
      [55, 43],
      [55, 51],
      [52, 54],
      [6, 54],
      [3, 51],
      [3, 43],
    ],
    (x, y) => (x + y * 0.6 > 76 || y > 50 ? pot[0] : pot[1]),
  );
  rect(b, 18, 30, 22, 6, pot[1]);
  rect(b, 35, 30, 5, 6, pot[0]);
  // Thick lip.
  rect(b, 14, 27, 30, 5, pot[1]);
  rect(b, 36, 27, 8, 5, pot[0]);
  line(b, 14, 31, 43, 31, pot[0]);
  // Head bulging up out of the neck.
  ell(b, 29, 15, 14, 15, skin, { clip: (_, y) => y < 28 });
  // Ink slopping over the lip.
  for (const [x, h] of [
    [18, 6],
    [37, 13],
  ]) {
    rect(b, x, 28, 3, h, ink);
    ell(b, x + 1.5, 28 + h, 2, 2, [ink, ink], { seams: false });
  }
  // Arms: two curl out over the lip, two trail down the front.
  mirror(b, (h) => {
    tube(
      h,
      [
        [19, 25],
        [12, 25],
        [7, 28],
        [5, 33],
        [7, 36],
        [10, 35],
        [10, 32],
      ],
      3,
      1.3,
      skin,
    );
  });
  tube(
    b,
    [
      [24, 26],
      [23, 31],
      [21, 35],
      [18, 37],
      [17, 35],
    ],
    2.6,
    1.3,
    skin,
  );
  tube(
    b,
    [
      [32, 26],
      [33, 32],
      [32, 36],
      [34, 39],
      [36, 38],
    ],
    2.6,
    1.3,
    skin,
  );
  // Paper label with a blot.
  rect(b, 22, 42, 15, 10, "#fff6e4");
  ell(b, 29.5, 47, 3.5, 3, [ink, ink], { seams: false });
  poly(
    b,
    [
      [27, 46],
      [29.5, 42],
      [32, 46],
    ],
    ink,
  );
  set(b, 25, 45, ink);
  set(b, 34, 49, ink);
  // Pale eyes so they carry at night.
  for (const x of [24, 35]) {
    ell(b, x, 15, 4, 4.5, [WHITE, WHITE], { seams: false });
    rect(b, x - 1, 14, 3, 4, INK);
    set(b, x - 1, 14, WHITE);
  }
  rect(b, 18, 20, 3, 2, BLUSH);
  rect(b, 38, 20, 3, 2, BLUSH);
  path(
    b,
    [
      [26, 21],
      [28, 23],
      [30, 23],
      [32, 21],
    ],
    INK,
  );
  return b;
}

/* Siltlure: a flounder lying in its mud bank, fishing with a glowing bead. */
function siltlure() {
  const b = buf(),
    r = ["#645058", "#94787c"],
    fin = ["#247478", "#44a8a0"],
    mud = ["#4c343c", "#74505c"],
    glow = ["#f8b838", "#fff0b0"];
  // Tail fan.
  poly(
    b,
    [
      [46, 41],
      [57, 31],
      [55, 41],
      [57, 51],
      [46, 45],
    ],
    fin[1],
  );
  poly(
    b,
    [
      [46, 43],
      [55, 41],
      [57, 51],
      [46, 45],
    ],
    fin[0],
  );
  // Fin fringe: saw-edged ribbons down both long sides.
  ell(b, 28, 42, 25, 13, fin);
  for (let x = 8; x < 46; x += 5) {
    const h = 13 * Math.sqrt(1 - ((x + 2 - 28) / 25) ** 2);
    poly(
      b,
      [
        [x, 43 - h],
        [x + 5, 39 - h],
        [x + 5, 43 - h],
      ],
      fin[1],
    );
    poly(
      b,
      [
        [x, 41 + h],
        [x + 5, 45 + h],
        [x + 5, 41 + h],
      ],
      fin[0],
    );
  }
  // Flat body.
  ell(b, 27, 42, 25, 9, r);
  for (const [x, y] of [
    [34, 39],
    [41, 43],
    [33, 47],
    [45, 40],
  ])
    ell(b, x, y, 2.2, 1.6, [r[0], r[0]], { seams: false });
  // Both eyes crowded together on one side, the flounder's tell.
  eye(b, 11, 37, 4, 5);
  eye(b, 18, 35, 4, 5);
  line(b, 10, 35, 14, 36, r[0], 2);
  line(b, 18, 33, 23, 32, r[0], 2);
  // Sideways mouth under them.
  ell(b, 13, 46, 8, 3, ["#c4a4a0", "#e4ccc0"], { seams: false });
  path(
    b,
    [
      [6, 44],
      [10, 46],
      [17, 46],
      [21, 43],
    ],
    INK,
  );
  rect(b, 9, 44, 2, 2, WHITE);
  rect(b, 15, 44, 2, 2, WHITE);
  rect(b, 5, 41, 3, 2, BLUSH);
  rect(b, 24, 42, 3, 2, BLUSH);
  // A thin lip of mud.
  ell(b, 29, 53, 26, 3, mud, { seams: false });
  b.p.fill(null, 54 * b.w);
  // Lure: a whippy stalk from the brow with a bare bead.
  path(
    b,
    [
      [18, 33],
      [20, 25],
      [19, 19],
      [14, 15],
      [9, 16],
      [7, 19],
    ],
    r[1],
    2,
  );
  ell(b, 8, 24, 4.5, 5, glow, { seams: false });
  poly(
    b,
    [
      [5, 22],
      [8, 17],
      [11, 22],
    ],
    glow[1],
  );
  rect(b, 6, 22, 2, 2, WHITE);
  return b;
}

/* Cactot: stacked prickly-pear pads with flower boxing gloves. */
function cactot() {
  const b = buf(),
    r = ["#1c645c", "#3c9480"],
    pink = ["#c83c78", "#f870a8"],
    spine = "#e8f4c8";
  const spines = (l: number[][]) =>
    l.forEach(([x, y]) => {
      set(b, x, y, spine);
      set(b, x + 1, y - 1, spine);
    });
  // Feet pads.
  ell(b, 19, 50, 7, 4, r, { rot: -0.2 });
  ell(b, 39, 50, 7, 4, r, { rot: 0.2 });
  // Top pad, then the big face pad.
  ell(b, 31, 17, 8, 10, r, { rot: 0.25 });
  ell(b, 29, 37, 13, 15, r);
  // Head bloom.
  for (const [x, y] of [
    [29, 6],
    [39, 8],
    [34, 3],
  ])
    ell(b, x, y, 3.5, 3.5, pink);
  ell(b, 34, 7, 2.5, 2.5, ["#c88820", "#ffdc68"]);
  spines([
    [27, 16],
    [34, 20],
    [35, 13],
    [21, 46],
    [37, 46],
    [29, 49],
    [19, 29],
    [39, 29],
  ]);
  // Arms: a small pad each, then a bloom the shape of a glove.
  tube(
    b,
    [
      [20, 42],
      [12, 44],
      [9, 39],
    ],
    3.5,
    3,
    r,
  );
  tube(
    b,
    [
      [38, 39],
      [45, 36],
      [48, 28],
    ],
    3.5,
    3,
    r,
  );
  const glove = (cx: number, cy: number, d: number) => {
    // Petal cuff, then a smooth round mitt and its thumb.
    for (const x of [-5, 0, 5])
      poly(
        b,
        [
          [cx + x - 3, cy + 5],
          [cx + x + 3, cy + 5],
          [cx + x * 1.4, cy + 12],
        ],
        pink[x > 0 ? 0 : 1],
      );
    ell(b, cx, cy, 8, 7.5, pink);
    ell(b, cx + d * 5.5, cy + 2, 3.5, 4, pink);
    line(b, cx - 5, cy + 6, cx + 4, cy + 6, pink[0]);
  };
  glove(9, 34, 1);
  glove(47, 21, -1);
  eye(b, 22, 33, 4, 5);
  eye(b, 33, 33, 4, 5);
  line(b, 20, 30, 27, 32, INK, 2);
  line(b, 31, 32, 38, 30, INK, 2);
  rect(b, 19, 40, 3, 2, BLUSH);
  rect(b, 37, 40, 3, 2, BLUSH);
  path(
    b,
    [
      [26, 42],
      [28, 44],
      [30, 44],
      [32, 42],
    ],
    INK,
  );
  return b;
}

/* Backs: 58x50, seen from behind and facing right. */
const back = () => buf(58, 50);

function brinepodBack() {
  const b = back();
  ell(b, 29, 21, 12, 5, [HOLE, HOLE], { seams: false });
  cirrus(
    b,
    [
      [26, 21],
      [21, 12],
      [16, 9],
      [12, 11],
    ],
    -1,
  );
  cirrus(
    b,
    [
      [30, 21],
      [31, 11],
      [35, 5],
      [40, 4],
    ],
    1,
  );
  cirrus(
    b,
    [
      [34, 21],
      [40, 15],
      [46, 13],
      [50, 16],
    ],
    1,
  );
  plates(b, 23, 52, 12, 23, 6);
  line(b, 17, 23, 41, 23, SHELL[0]);
  // Growth ridges on the back plates, and coral buds.
  for (const [x, y] of [
    [18, 34],
    [28, 40],
    [37, 32],
    [21, 45],
    [39, 44],
  ])
    line(b, x, y, x + 3, y, SHELL[x > 33 ? 1 : 0]);
  ell(b, 11, 45, 3.5, 3.5, CORAL);
  ell(b, 17, 39, 2, 2, CORAL);
  ell(b, 46, 48, 3, 3, CORAL);
  return b;
}

function reefortBack() {
  const b = back();
  // Pincers held out past the walls.
  mirror(b, (h) => {
    tube(
      h,
      [
        [17, 45],
        [10, 44],
        [6, 39],
      ],
      2.8,
      2.8,
      ["#8c2c48", "#cc4c5c"],
    );
    ell(h, 7, 33, 7, 7, ["#8c2c48", "#cc4c5c"], {
      clip: (x, y) => !(y < 33 && Math.abs(x + 0.5 - 7) < (33 - y) * 0.55),
    });
  });
  mirror(b, (h) => {
    tube(
      h,
      [
        [11, 27],
        [10, 16],
        [11, 7],
      ],
      3.5,
      2.2,
      CORAL,
    );
    tube(
      h,
      [
        [10, 18],
        [4, 13],
        [4, 7],
      ],
      2.4,
      1.7,
      CORAL,
    );
    for (const [x, y] of [
      [11, 6],
      [4, 6],
    ])
      ell(h, x, y, 2.8, 2.8, CORAL);
    poly(
      h,
      [
        [10, 21],
        [20, 21],
        [21, 42],
        [9, 42],
      ],
      SHELL[1],
    );
    poly(
      h,
      [
        [17, 21],
        [20, 21],
        [21, 42],
        [17, 42],
      ],
      SHELL[0],
    );
    for (const x of [9, 14, 19]) rect(h, x, 17, 3, 5, SHELL[x > 13 ? 0 : 1]);
  });
  // Keep.
  ell(b, 29, 13, 12, 4.5, [HOLE, HOLE], { seams: false });
  cirrus(
    b,
    [
      [26, 13],
      [21, 8],
      [17, 7],
      [14, 9],
    ],
    -1,
  );
  cirrus(
    b,
    [
      [29, 13],
      [29, 7],
      [32, 2],
      [37, 1],
    ],
    1,
  );
  cirrus(
    b,
    [
      [33, 13],
      [38, 7],
      [42, 6],
      [45, 9],
    ],
    1,
  );
  plates(b, 15, 40, 13, 18, 6);
  line(b, 16, 15, 42, 15, SHELL[0]);
  // Crab shell across the foreground, legs out to the sides.
  const crab = ["#8c2c48", "#cc4c5c"];
  mirror(b, (h) => {
    for (const pts of [
      [
        [14, 43],
        [5, 44],
        [2, 49],
      ],
      [
        [16, 47],
        [10, 49],
        [10, 52],
      ],
    ] as Pt[][])
      tube(h, pts, 2.6, 1.8, crab);
  });
  ell(b, 29, 49, 23, 13, crab);
  for (let x = 13; x < 46; x += 8)
    rect(b, x, x < 17 || x > 40 ? 41 : 37, 3, 3, crab[x < 32 ? 1 : 0]);
  for (const [x, y] of [
    [20, 43],
    [37, 42],
    [29, 46],
  ])
    ell(b, x, y, 3, 2, CORAL, { seams: false });
  return b;
}

function kitefinBack() {
  const b = back(),
    blue = ["#3884c4", "#70c0ec"],
    sun = ["#e06c30", "#f89c48"],
    bow = ["#c88820", "#ffdc68"];
  // Head fins.
  tube(
    b,
    [
      [25, 7],
      [22, 2],
      [26, 1],
    ],
    2,
    1.2,
    blue,
  );
  tube(
    b,
    [
      [37, 7],
      [40, 2],
      [36, 1],
    ],
    2,
    1.2,
    blue,
  );
  // The same four panels, seen from the other side.
  const T: Pt = [31, 3],
    L: Pt = [0, 23],
    R: Pt = [58, 17],
    B: Pt = [27, 46],
    C: Pt = [30, 23];
  poly(b, [T, C, L, [10, 20], [21, 13]], sun[1]);
  poly(b, [T, [41, 11], [50, 16], R, C], blue[1]);
  poly(b, [L, C, B, [20, 37], [10, 29]], blue[1]);
  poly(b, [R, [48, 25], [37, 37], B, C], sun[0]);
  line(b, 31, 4, 27, 45, "#2c5c8c");
  line(b, 2, 23, 56, 17, "#2c5c8c");
  // Tail with bows, trailing toward the player.
  path(
    b,
    [
      [27, 41],
      [25, 47],
      [18, 45],
      [11, 43],
      [6, 48],
    ],
    blue[0],
    3,
  );
  for (const [x, y] of [
    [25, 46],
    [11, 43],
  ] as Pt[]) {
    poly(
      b,
      [
        [x, y],
        [x - 6, y - 5],
        [x - 6, y + 4],
      ],
      bow[1],
    );
    poly(
      b,
      [
        [x, y],
        [x + 6, y - 4],
        [x + 6, y + 5],
      ],
      bow[0],
    );
    rect(b, x - 1, y - 1, 3, 3, sun[0]);
  }
  return b;
}

function inkwellBack() {
  const b = back(),
    pot = ["#74483c", "#ac7454"],
    skin = ["#7c3466", "#b0548c"],
    ink = "#3c2858";
  // Pot running off the bottom, a corner of its label showing round the right side.
  poly(
    b,
    [
      [14, 35],
      [44, 35],
      [57, 43],
      [57, 50],
      [1, 50],
      [1, 43],
    ],
    (x, y) => (x + y * 0.6 > 80 ? pot[0] : pot[1]),
  );
  poly(
    b,
    [
      [50, 42],
      [55, 44],
      [55, 50],
      [50, 50],
    ],
    "#fff6e4",
  );
  rect(b, 16, 29, 26, 6, pot[1]);
  rect(b, 35, 29, 7, 6, pot[0]);
  rect(b, 11, 26, 36, 5, pot[1]);
  rect(b, 37, 26, 10, 5, pot[0]);
  line(b, 11, 30, 46, 30, pot[0]);
  // Head.
  ell(b, 29, 13, 17, 17, skin, { clip: (_, y) => y < 27 });
  for (const [x, y, r] of [
    [22, 8, 2.5],
    [31, 15, 2],
    [20, 17, 1.8],
  ])
    ell(b, x, y, r, r, [skin[0], skin[0]], { seams: false });
  for (const [x, h] of [
    [36, 7],
    [15, 12],
  ]) {
    rect(b, x, 27, 3, h, ink);
    ell(b, x + 1.5, 27 + h, 2, 2, [ink, ink], { seams: false });
  }
  // Arms over the lip.
  mirror(b, (h) => {
    tube(
      h,
      [
        [17, 23],
        [9, 23],
        [4, 28],
        [3, 34],
        [6, 37],
        [9, 35],
        [8, 32],
      ],
      3.5,
      1.5,
      skin,
    );
  });
  tube(
    b,
    [
      [22, 24],
      [20, 30],
      [21, 37],
      [25, 39],
      [27, 36],
    ],
    3,
    1.5,
    skin,
  );
  tube(
    b,
    [
      [35, 24],
      [34, 30],
      [32, 33],
      [33, 36],
    ],
    3,
    1.5,
    skin,
  );
  return b;
}

function siltlureBack() {
  const b = back(),
    r = ["#645058", "#94787c"],
    fin = ["#247478", "#44a8a0"],
    glow = ["#f8b838", "#fff0b0"];
  // Lure arching out ahead of the head.
  path(
    b,
    [
      [38, 20],
      [39, 11],
      [43, 6],
      [49, 5],
      [52, 9],
    ],
    r[1],
    2,
  );
  ell(b, 52, 15, 5, 5.5, glow, { seams: false });
  poly(
    b,
    [
      [49, 13],
      [52, 7],
      [55, 13],
    ],
    glow[1],
  );
  rect(b, 50, 13, 2, 2, WHITE);
  // Fin fringe down both sides, saw-edged.
  const c = Math.cos(-0.62),
    s = Math.sin(-0.62),
    at = (u: number, v: number): Pt => [28 + u * c - v * s, 37 + u * s + v * c];
  ell(b, 28, 37, 27, 17, fin, { rot: -0.62 });
  for (let u = -18; u < 18; u += 6) {
    const h = 17 * Math.sqrt(1 - (u / 27) ** 2) - 1;
    poly(b, [at(u, -h), at(u, -h - 4), at(u + 6, -h)], fin[1]);
    poly(b, [at(u, h), at(u, h + 4), at(u + 6, h)], fin[0]);
  }
  // Flat mottled back, head up to the right.
  ell(b, 29, 36, 26, 11.5, r, { rot: -0.62 });
  for (const [x, y, p] of [
    [18, 42, 3],
    [27, 39, 2.2],
    [25, 47, 2],
    [34, 30, 2.5],
    [15, 49, 2.2],
    [36, 38, 1.8],
  ])
    ell(b, x, y, p, p * 0.75, [r[0], r[0]], { seams: false });
  line(b, 12, 48, 42, 26, r[0]);
  // The bumpy top of the head.
  for (const [x, y] of [
    [41, 19],
    [49, 25],
  ])
    ell(b, x, y, 4, 4, r, { seams: false });
  // Tail fan at the near end.
  poly(
    b,
    [
      [13, 46],
      [0, 37],
      [3, 46],
      [0, 50],
      [10, 50],
    ],
    fin[1],
  );
  poly(
    b,
    [
      [13, 47],
      [3, 47],
      [0, 50],
      [10, 50],
    ],
    fin[0],
  );
  return b;
}

function cactotBack() {
  const b = back(),
    r = ["#1c645c", "#3c9480"],
    pink = ["#c83c78", "#f870a8"],
    spine = "#e8f4c8";
  // Top pad, then the big body pad running off the bottom.
  ell(b, 28, 16, 10, 12, r, { rot: -0.25 });
  ell(b, 29, 42, 17, 19, r);
  for (const [x, y] of [
    [30, 5],
    [20, 7],
    [25, 2],
  ])
    ell(b, x, y, 4, 4, pink);
  ell(b, 25, 7, 3, 3, ["#c88820", "#ffdc68"]);
  for (const [x, y] of [
    [28, 14],
    [23, 20],
    [33, 19],
    [22, 31],
    [34, 29],
    [28, 36],
    [19, 42],
    [38, 40],
    [25, 46],
    [33, 45],
    [40, 31],
  ]) {
    set(b, x, y, spine);
    set(b, x + 1, y - 1, spine);
  }
  tube(
    b,
    [
      [19, 41],
      [12, 35],
      [10, 26],
    ],
    4,
    3.5,
    r,
  );
  tube(
    b,
    [
      [39, 44],
      [46, 48],
      [50, 42],
    ],
    4,
    3.5,
    r,
  );
  const glove = (cx: number, cy: number, d: number) => {
    for (const x of [-6, 0, 6])
      poly(
        b,
        [
          [cx + x - 3.5, cy + 6],
          [cx + x + 3.5, cy + 6],
          [cx + x * 1.4, cy + 14],
        ],
        pink[x > 0 ? 0 : 1],
      );
    ell(b, cx, cy, 9.5, 9, pink);
    ell(b, cx + d * 6.5, cy + 2, 4, 4.5, pink);
    line(b, cx - 6, cy + 7, cx + 5, cy + 7, pink[0]);
  };
  glove(10, 21, 1);
  glove(48, 35, -1);
  return b;
}

export const SHEETS = {
  brinepod: () => sheet("creatures", [[brinepod(), brinepodBack()]]),
  reefort: () => sheet("creatures", [[reefort(), reefortBack()]]),
  kitefin: () => sheet("creatures", [[kitefin(), kitefinBack()]]),
  inkwell: () => sheet("creatures", [[inkwell(), inkwellBack()]]),
  siltlure: () => sheet("creatures", [[siltlure(), siltlureBack()]]),
  cactot: () => sheet("creatures", [[cactot(), cactotBack()]]),
};
