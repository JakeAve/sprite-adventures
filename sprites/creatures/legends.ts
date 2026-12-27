// The six legendaries: morning, day, night, the pair and the secret one.
import {
  INK,
  WHITE,
  buf,
  get,
  set,
  rect,
  mix,
  line,
  path,
  poly,
  ell,
  eye,
  mirror,
  sheet,
  type Pt,
} from "../lib.ts";

const DAWN = {
  fur: ["#dc8890", "#ffc0b0"],
  cloud: ["#ccb8dc", "#fff6e4"],
  sun: ["#f0a028", "#ffdc68"],
};
const NOON = {
  shell: ["#c88820", "#f0b430"],
  skin: ["#8c4c48", "#b8705c"],
  stone: ["#d8b890", "#fff6e4"],
};
const DUSK = {
  wing: ["#5c3c8c", "#8c64bc"],
  low: ["#44306c", "#6c4c9c"],
  fur: ["#b8b4c8", "#f0ecf4"],
  glow: ["#f8b838", "#ffdc78"],
};
const FOLD = { paper: ["#c4d0e0", "#fff6e4"], back: ["#cc4030", "#ee6444"] };

function harebinger() {
  const b = buf(),
    r = DAWN;
  mirror(b, (h) => {
    const arc = (k: number, c: string) => {
      for (let i = 0; i <= 80; i++) {
        const t = i / 80,
          q = 1 - t,
          x = q * q * q * 23 + 3 * q * q * t * 3 + 3 * q * t * t * 3 + t * t * t * 25,
          y = q * q * q * 27 + 3 * q * q * t * 22 + 3 * q * t * t * 3 + t * t * t * 2,
          w = (1.6 + 3.6 * Math.sin(Math.PI * t ** 0.8)) * k;
        for (let v = -6; v <= 6; v++)
          for (let u = -6; u <= 6; u++) if (u * u + v * v <= w * w) set(h, x + u, y + v, c);
      }
    };
    arc(1, r.fur[1]);
    arc(0.42, r.fur[0]);
  });
  ell(b, 29, 13, 7.5, 7.5, r.sun, { seams: false });
  ell(b, 20, 52, 8, 4, r.fur);
  ell(b, 38, 52, 8, 4, r.fur);
  ell(b, 29, 45, 12, 10, r.fur);
  [
    [8, 42, 7, 5],
    [50, 42, 7, 5],
    [16, 40, 8, 6],
    [42, 40, 8, 6],
    [29, 42, 10, 6],
  ].forEach(([x, y, p, q]) => ell(b, x, y, p, q, r.cloud));
  ell(b, 29, 31, 11, 8.5, r.fur);
  ell(b, 29, 35, 5, 3.5, r.cloud, { seams: false });
  eye(b, 21, 29);
  eye(b, 34, 29);
  rect(b, 28, 33, 2, 1, INK);
  path(
    b,
    [
      [27, 35],
      [29, 36],
      [31, 35],
    ],
    INK,
  );
  return b;
}
function dialith() {
  const b = buf(),
    r = NOON,
    far = [mix(r.skin[0], INK, 0.3), r.skin[0]];
  rect(b, 25, 42, 8, 12, far[1]);
  rect(b, 41, 42, 7, 12, far[1]);
  poly(
    b,
    [
      [52, 38],
      [58, 48],
      [48, 44],
    ],
    r.skin[0],
  );
  for (const x of [15, 46]) {
    rect(b, x, 40, 10, 15, r.skin[1]);
    rect(b, x + 7, 40, 3, 15, r.skin[0]);
    for (const i of [0, 3, 6]) rect(b, x + i, 53, 2, 2, r.stone[1]);
  }
  ell(b, 16, 38, 7, 6, r.skin);
  ell(b, 36, 42, 21, 25, r.shell, { clip: (_, y) => y > 19 && y < 43 });
  path(
    b,
    [
      [28, 22],
      [23, 33],
      [27, 43],
    ],
    r.shell[0],
  );
  path(
    b,
    [
      [23, 33],
      [45, 33],
    ],
    r.shell[0],
  );
  path(
    b,
    [
      [43, 22],
      [46, 33],
      [43, 43],
    ],
    r.shell[0],
  );
  rect(b, 15, 42, 42, 2, r.stone[0]);
  ell(b, 37, 22, 20, 6.5, [r.stone[0], r.stone[0]], { seams: false });
  ell(b, 37, 20, 20, 6.5, [r.stone[1], r.stone[1]], { seams: false });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    rect(b, 36 + Math.cos(a) * 16.5, 20 + Math.sin(a) * 4.6, i % 3 ? 1 : 2, 1, INK);
  }
  poly(
    b,
    [
      [38, 20],
      [52, 20],
      [50, 22],
      [38, 22],
    ],
    r.shell[0],
  );
  poly(
    b,
    [
      [26, 21],
      [40, 1],
      [40, 21],
    ],
    r.shell[1],
  );
  poly(
    b,
    [
      [40, 1],
      [43, 4],
      [43, 20],
      [40, 21],
    ],
    r.shell[0],
  );
  ell(b, 10, 31, 9.5, 8.5, r.skin);
  poly(
    b,
    [
      [3, 37],
      [13, 38],
      [8, 50],
    ],
    r.stone[1],
  );
  poly(
    b,
    [
      [9, 38],
      [13, 38],
      [8, 50],
    ],
    r.stone[0],
  );
  path(
    b,
    [
      [4, 31],
      [6, 32],
      [9, 31],
    ],
    INK,
  );
  path(
    b,
    [
      [3, 28],
      [6, 27],
      [10, 28],
    ],
    r.stone[1],
    2,
  );
  line(b, 2, 36, 7, 36, INK);
  return b;
}
function lanternoct() {
  const b = buf(),
    r = DUSK;
  mirror(b, (h) => {
    poly(
      h,
      [
        [27, 30],
        [8, 34],
        [6, 44],
        [12, 54],
        [15, 46],
        [24, 44],
      ],
      (x, y) => (x + y < 48 ? r.low[1] : r.low[0]),
    );
    poly(
      h,
      [
        [27, 18],
        [14, 5],
        [1, 3],
        [0, 16],
        [5, 31],
        [16, 36],
        [27, 32],
      ],
      r.wing[1],
    );
    poly(
      h,
      [
        [5, 31],
        [16, 36],
        [27, 32],
        [27, 28],
        [15, 32],
        [3, 25],
      ],
      r.wing[0],
    );
    line(h, 2, 4, 14, 6, r.fur[1]);
    line(h, 1, 4, 1, 16, r.fur[1]);
    rect(h, 7, 12, 11, 12, r.low[0]);
    rect(h, 8, 13, 4, 4, r.glow[1]);
    rect(h, 13, 13, 4, 4, r.glow[1]);
    rect(h, 8, 18, 4, 5, r.glow[1]);
    rect(h, 13, 18, 4, 5, r.glow[0]);
    path(
      h,
      [
        [26, 11],
        [25, 6],
        [22, 3],
        [17, 1],
      ],
      r.low[0],
      2,
    );
    for (const [x, y] of [
      [25, 8],
      [24, 5],
      [21, 3],
      [18, 2],
    ])
      line(h, x, y, x - 3, y + 3, r.low[0]);
  });
  ell(b, 29, 40, 6.5, 12, r.glow);
  for (const y of [34, 40, 46]) rect(b, 23, y, 12, 1, r.low[0]);
  rect(b, 28.5, 30, 1, 21, r.low[0]);
  ell(b, 29, 52, 3, 2, [r.low[0], r.low[0]]);
  ell(b, 29, 25, 9, 7, r.fur);
  ell(b, 29, 16, 7, 6.5, r.fur);
  rect(b, 23, 14, 4, 5, INK);
  rect(b, 31, 14, 4, 5, INK);
  set(b, 24, 15, r.glow[1]);
  set(b, 32, 15, r.glow[1]);
  rect(b, 28, 20, 2, 2, INK);
  return b;
}
function leviafold() {
  const b = buf(),
    [S, C] = FOLD.paper,
    [D, R] = FOLD.back,
    B = "#4c90dc";
  // Tail stock, then flukes showing the red back of the sheet.
  poly(
    b,
    [
      [36, 22],
      [46, 30],
      [53, 14],
      [49, 13],
    ],
    S,
  );
  poly(
    b,
    [
      [51, 15],
      [34, 10],
      [43, 3],
    ],
    R,
  );
  poly(
    b,
    [
      [51, 15],
      [43, 3],
      [49, 8],
    ],
    D,
  );
  poly(
    b,
    [
      [51, 15],
      [58, 1],
      [58, 13],
    ],
    R,
  );
  poly(
    b,
    [
      [51, 15],
      [52, 8],
      [58, 1],
    ],
    D,
  );
  // Body facets.
  poly(
    b,
    [
      [1, 26],
      [7, 14],
      [24, 12],
    ],
    C,
  );
  poly(
    b,
    [
      [1, 26],
      [24, 12],
      [26, 30],
    ],
    C,
  );
  poly(
    b,
    [
      [24, 12],
      [40, 20],
      [26, 30],
    ],
    S,
  );
  poly(
    b,
    [
      [40, 20],
      [47, 28],
      [26, 30],
    ],
    C,
  );
  poly(
    b,
    [
      [1, 26],
      [26, 30],
      [4, 38],
    ],
    C,
  );
  poly(
    b,
    [
      [4, 38],
      [26, 30],
      [16, 47],
    ],
    S,
  );
  poly(
    b,
    [
      [26, 30],
      [47, 28],
      [38, 42],
    ],
    S,
  );
  poly(
    b,
    [
      [26, 30],
      [38, 42],
      [16, 47],
    ],
    C,
  );
  line(b, 1, 26, 26, 30, S);
  line(b, 24, 12, 26, 30, S);
  // Belly pleats and mouth.
  for (const [x, y] of [
    [8, 41],
    [12, 44],
    [20, 45],
    [26, 44],
  ])
    line(b, x, y, x + 7, y - 7, x < 16 ? C : S);
  path(
    b,
    [
      [1, 33],
      [13, 35],
      [18, 32],
    ],
    INK,
  );
  poly(
    b,
    [
      [24, 35],
      [34, 34],
      [37, 54],
    ],
    R,
  );
  poly(
    b,
    [
      [24, 35],
      [37, 54],
      [27, 47],
    ],
    D,
  );
  rect(b, 16, 27, 3, 3, INK);
  set(b, 16, 27, WHITE);
  // Folded spout.
  poly(
    b,
    [
      [15, 12],
      [6, 1],
      [14, 4],
    ],
    B,
  );
  poly(
    b,
    [
      [15, 12],
      [14, 4],
      [23, 1],
    ],
    "#a8d4f4",
  );
  return b;
}

function shearial() {
  const b = buf(),
    H = ["#a83030", "#dc4c3c"],
    far = ["#7c2838", "#a83030"],
    B = ["#8ca4c0", "#e0ecf4"],
    brass = ["#c88820", "#ffdc68"];
  // Tail curls up into a scissor handle.
  for (let a = 0; a < 6.3; a += 0.03)
    for (let d = 6; d < 10; d += 0.4)
      set(
        b,
        47 + Math.cos(a) * d,
        14 + Math.sin(a) * d * 1.15,
        Math.cos(a) + Math.sin(a) > 0.5 ? H[0] : H[1],
      );
  poly(
    b,
    [
      [49, 23],
      [56, 18],
      [58, 34],
      [56, 46],
      [46, 44],
    ],
    H[0],
  );
  ell(b, 37, 50, 5, 4, far);
  ell(b, 54, 50, 4, 4, far);
  ell(b, 42, 43, 16, 8, H);
  poly(
    b,
    [
      [29, 46],
      [55, 46],
      [51, 51],
      [33, 51],
    ],
    brass[1],
  );
  for (const x of [36, 41, 46])
    poly(
      b,
      [
        [x, 36],
        [x + 3, 31],
        [x + 6, 37],
      ],
      H[0],
    );
  for (const x of [31, 49]) {
    ell(b, x, 48, 5, 5, H);
    for (const i of [-4, -1, 2]) rect(b, x + i, 52, 2, 2, WHITE);
  }
  // Jaws: steel blades with teeth cut into the inside edge, hinged on a brass pin.
  const saw = (x0: number, y0: number, x1: number, y1: number, up: boolean) => {
    for (let k = 0; k < 6; k++) {
      const f = k / 6,
        g = (k + 1) / 6,
        x = x0 + (x1 - x0) * f,
        y = y0 + (y1 - y0) * f,
        u = x0 + (x1 - x0) * g,
        v = y0 + (y1 - y0) * g;
      poly(
        b,
        [
          [x, y],
          [u, v],
          [(x + u) / 2 + 1, (y + v) / 2 + (up ? -5 : 5)],
        ],
        B[1],
      );
    }
  };
  saw(2, 46, 30, 37, true);
  poly(
    b,
    [
      [2, 46],
      [30, 36],
      [34, 43],
      [24, 47],
      [3, 50],
    ],
    H[0],
  );
  poly(
    b,
    [
      [2, 46],
      [30, 36],
      [30, 39],
      [2, 48],
    ],
    B[0],
  );
  saw(1, 14, 29, 31, false);
  poly(
    b,
    [
      [0, 10],
      [3, 8],
      [23, 18],
      [37, 20],
      [40, 34],
      [30, 36],
      [1, 15],
    ],
    H[1],
  );
  poly(
    b,
    [
      [0, 12],
      [30, 30],
      [30, 34],
      [1, 15],
    ],
    B[0],
  );
  ell(b, 33, 30, 8, 7.5, H);
  ell(b, 5, 9, 3, 2.5, H);
  ell(b, 29, 24, 4.5, 4.5, H);
  eye(b, 27, 22, 3, 4);
  ell(b, 30, 34, 3, 3, brass);
  line(b, 28, 35, 31, 33, INK);
  return b;
}
function snippet() {
  const b = buf();
  // One folded scrap, cut once: three identical figures, creased down the middle.
  const C = [
    ["#dc8890", "#ffc0b0"],
    ["#d89820", "#fcd058"],
    ["#7450a8", "#a884d4"],
  ];
  [10, 29, 48].forEach((x, i) => {
    const [s, c] = C[i],
      y = 3,
      two = (u: number) => (u < x ? c : s);
    poly(
      b,
      [
        [x - 10, 30 + y],
        [x, 26 + y],
        [x + 10, 30 + y],
        [x + 10, 34 + y],
        [x + 4, 33 + y],
        [x - 4, 33 + y],
        [x - 10, 34 + y],
      ],
      two,
    );
    poly(
      b,
      [
        [x, 24 + y],
        [x + 8, 45 + y],
        [x + 4, 45 + y],
        [x + 4, 50 + y],
        [x + 1, 50 + y],
        [x, 46 + y],
        [x - 1, 50 + y],
        [x - 4, 50 + y],
        [x - 4, 45 + y],
        [x - 8, 45 + y],
      ],
      two,
    );
    poly(
      b,
      [
        [x - 8, 18 + y],
        [x - 7, 6 + y],
        [x - 1, 12 + y],
        [x + 1, 12 + y],
        [x + 7, 6 + y],
        [x + 8, 18 + y],
        [x + 5, 25 + y],
        [x - 5, 25 + y],
      ],
      two,
    );
    rect(b, x - 5, 16 + y, 2, 4, INK);
    rect(b, x + 3, 16 + y, 2, 4, INK);
    rect(b, x - 1, 21 + y, 2, 1, INK);
    poly(
      b,
      [
        [x, 34 + y],
        [x + 3, 38 + y],
        [x, 42 + y],
        [x - 3, 38 + y],
      ],
      WHITE,
    );
  });
  return b;
}

/* Backs, for the player's side in battle: 58x50, cropped at the waist, facing away and to the right */
const back = () => buf(58, 50);
function leviafoldBack() {
  const b = back(),
    [S, C] = FOLD.paper,
    [D, R] = FOLD.back,
    B = "#4c90dc";
  // Folded spout on the far head.
  poly(
    b,
    [
      [40, 14],
      [30, 2],
      [39, 5],
    ],
    B,
  );
  poly(
    b,
    [
      [40, 14],
      [39, 5],
      [49, 0],
    ],
    "#a8d4f4",
  );
  // Tail raised on the left, red side of the sheet up.
  poly(
    b,
    [
      [8, 50],
      [7, 24],
      [13, 18],
      [24, 40],
    ],
    S,
  );
  poly(
    b,
    [
      [8, 50],
      [7, 24],
      [11, 30],
      [16, 48],
    ],
    C,
  );
  poly(
    b,
    [
      [10, 23],
      [0, 3],
      [8, 8],
    ],
    R,
  );
  poly(
    b,
    [
      [10, 23],
      [8, 8],
      [13, 13],
    ],
    D,
  );
  poly(
    b,
    [
      [10, 23],
      [25, 6],
      [13, 13],
    ],
    R,
  );
  poly(
    b,
    [
      [10, 23],
      [25, 6],
      [21, 19],
    ],
    D,
  );
  // Far fin, then the body facets folding down from the spine.
  poly(
    b,
    [
      [48, 31],
      [58, 46],
      [45, 42],
    ],
    D,
  );
  poly(
    b,
    [
      [21, 23],
      [40, 11],
      [34, 30],
    ],
    C,
  );
  poly(
    b,
    [
      [40, 11],
      [52, 17],
      [34, 30],
    ],
    C,
  );
  poly(
    b,
    [
      [52, 17],
      [57, 29],
      [34, 30],
    ],
    S,
  );
  poly(
    b,
    [
      [57, 29],
      [51, 41],
      [34, 30],
    ],
    S,
  );
  poly(
    b,
    [
      [21, 23],
      [34, 30],
      [10, 40],
    ],
    C,
  );
  poly(
    b,
    [
      [10, 40],
      [34, 30],
      [6, 50],
    ],
    C,
  );
  poly(
    b,
    [
      [6, 50],
      [34, 30],
      [28, 50],
    ],
    S,
  );
  poly(
    b,
    [
      [34, 30],
      [51, 41],
      [47, 50],
      [28, 50],
    ],
    S,
  );
  poly(
    b,
    [
      [34, 30],
      [47, 50],
      [38, 50],
    ],
    C,
  );
  line(b, 40, 11, 34, 30, S);
  line(b, 34, 30, 21, 23, S);
  // Near fin.
  poly(
    b,
    [
      [14, 38],
      [0, 47],
      [2, 50],
      [19, 48],
    ],
    R,
  );
  poly(
    b,
    [
      [19, 48],
      [2, 50],
      [15, 44],
    ],
    D,
  );
  return b;
}
function shearialBack() {
  const b = back(),
    H = ["#a83030", "#dc4c3c"],
    far = ["#7c2838", "#a83030"],
    B = ["#8ca4c0", "#e0ecf4"],
    brass = ["#c88820", "#ffdc68"];
  // Jaws opening away to the right.
  poly(
    b,
    [
      [30, 33],
      [36, 32],
      [57, 37],
      [56, 41],
      [34, 43],
    ],
    far[1],
  );
  poly(
    b,
    [
      [36, 33],
      [57, 37],
      [57, 39],
      [36, 36],
    ],
    B[0],
  );
  poly(
    b,
    [
      [27, 17],
      [34, 14],
      [54, 3],
      [58, 4],
      [57, 8],
      [38, 24],
      [31, 28],
    ],
    H[1],
  );
  poly(
    b,
    [
      [36, 20],
      [57, 6],
      [57, 9],
      [37, 24],
    ],
    B[0],
  );
  ell(b, 54, 5, 3, 2.5, H);
  // Head from behind.
  ell(b, 32, 24, 10, 9.5, H);
  ell(b, 37, 18, 4, 4, H);
  ell(b, 32, 33, 4, 4, brass);
  // Back and haunches, then the scissor-handle tail nearest us.
  ell(b, 28, 48, 19, 14, H);
  for (const [x, y] of [
    [21, 36],
    [28, 34],
    [35, 37],
  ])
    poly(
      b,
      [
        [x - 3, y + 3],
        [x, y - 4],
        [x + 4, y + 3],
      ],
      far[0],
    );
  ell(b, 47, 48, 7, 8, far);
  ell(b, 28, 51, 12, 6, [brass[0], brass[1]], { seams: false });
  ell(b, 28, 45, 14, 8, H);
  poly(
    b,
    [
      [5, 26],
      [14, 23],
      [17, 40],
      [28, 50],
      [9, 50],
    ],
    H[0],
  );
  poly(
    b,
    [
      [5, 26],
      [10, 25],
      [13, 43],
      [19, 50],
      [9, 50],
    ],
    H[1],
  );
  for (let a = 0; a < 6.3; a += 0.02)
    for (let d = 6; d < 12; d += 0.4)
      set(
        b,
        11.5 + Math.cos(a) * d,
        16 + Math.sin(a) * d * 1.15,
        Math.cos(a) + Math.sin(a) > 0.5 ? H[0] : H[1],
      );
  return b;
}
function harebingerBack() {
  const b = back(),
    r = DAWN;
  // Crescent ears, the far one a touch narrower.
  const ear = (x0: number, d: number, w0: number) => {
    const arc = (k: number, c: string) => {
      for (let i = 0; i <= 90; i++) {
        const t = i / 90,
          q = 1 - t,
          x = x0 + d * (3 * q * q * t * 26 + 3 * q * t * t * 27 + t * t * t * 3),
          y = q * q * q * 27 + 3 * q * q * t * 22 + 3 * q * t * t * 3 + t * t * t * 2,
          w = (1.8 + w0 * Math.sin(Math.PI * t ** 0.8)) * k;
        for (let v = -7; v <= 7; v++)
          for (let u = -7; u <= 7; u++) if (u * u + v * v <= w * w) set(b, x + u, y + v, c);
      }
    };
    arc(1, r.fur[1]);
    arc(0.42, r.fur[0]);
  };
  ear(25, -1, 3.8);
  ear(36, 0.9, 3.4);
  ell(b, 30, 12, 8.5, 8.5, r.sun, { seams: false });
  ell(b, 29, 49, 17, 13, r.fur);
  ell(b, 31, 29, 13, 10, r.fur);
  ell(b, 43, 32, 4, 3.5, r.fur);
  [
    [8, 42, 8, 6],
    [50, 42, 7, 6],
    [18, 39, 9, 7],
    [43, 39, 8, 6.5],
    [31, 41, 11, 7],
  ].forEach(([x, y, p, q]) => ell(b, x, y, p, q, r.cloud));
  // Cloud-puff tail.
  ell(b, 26, 50, 7, 5.5, r.cloud);
  return b;
}
function dialithBack() {
  const b = back(),
    r = NOON,
    far = [mix(r.skin[0], INK, 0.3), r.skin[0]];
  // Head craning off to the right, beard under the chin.
  poly(
    b,
    [
      [47, 30],
      [55, 29],
      [53, 44],
    ],
    r.stone[1],
  );
  poly(
    b,
    [
      [51, 30],
      [55, 29],
      [53, 44],
    ],
    r.stone[0],
  );
  ell(b, 44, 34, 8, 9, far);
  ell(b, 49, 24, 8.5, 8, r.skin);
  rect(b, 45, 38, 9, 12, far[1]);
  rect(b, 45, 38, 3, 12, far[0]);
  rect(b, 0, 40, 9, 10, r.skin[1]);
  rect(b, 6, 40, 3, 10, r.skin[0]);
  // Domed shell, plates and stone rim running off the bottom.
  ell(b, 25, 48, 25, 27, r.shell);
  path(
    b,
    [
      [13, 27],
      [11, 37],
      [14, 50],
    ],
    r.shell[0],
  );
  path(
    b,
    [
      [11, 37],
      [38, 37],
    ],
    r.shell[0],
  );
  path(
    b,
    [
      [37, 27],
      [38, 37],
      [35, 50],
    ],
    r.shell[0],
  );
  path(
    b,
    [
      [24, 37],
      [24, 50],
    ],
    r.shell[0],
  );
  for (let x = 0; x < 52; x++)
    for (let y = 45; y < 48; y++)
      if (get(b, x, y) && get(b, x, y) !== r.skin[0] && get(b, x, y) !== r.skin[1])
        set(b, x, y, r.stone[x > 38 ? 0 : 1]);
  // The sundial.
  ell(b, 25, 24, 23, 8, [r.stone[0], r.stone[0]], { seams: false });
  ell(b, 25, 22, 23, 8, [r.stone[1], r.stone[1]], { seams: false });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    rect(b, 24 + Math.cos(a) * 19, 22 + Math.sin(a) * 5.8, i % 3 ? 1 : 2, 1, INK);
  }
  poly(
    b,
    [
      [24, 22],
      [9, 27],
      [14, 27],
      [27, 23],
    ],
    r.stone[0],
  );
  poly(
    b,
    [
      [16, 23],
      [30, 0],
      [30, 23],
    ],
    r.shell[1],
  );
  poly(
    b,
    [
      [30, 0],
      [35, 4],
      [35, 22],
      [30, 23],
    ],
    r.shell[0],
  );
  return b;
}
function lanternoctBack() {
  const b = back(),
    r = DUSK;
  const win = (x: number, y: number, w: number) => {
    rect(b, x, y, w * 2 + 3, 15, r.low[0]);
    for (const i of [0, 1])
      for (const j of [0, 1])
        rect(b, x + 1 + i * (w + 1), y + 1 + j * 7, w, 6, r.glow[i && j ? 0 : 1]);
  };
  // Wings: near one broad on the left, far one foreshortened.
  poly(
    b,
    [
      [28, 22],
      [15, 7],
      [0, 5],
      [0, 22],
      [5, 38],
      [18, 42],
      [28, 38],
    ],
    r.wing[1],
  );
  poly(
    b,
    [
      [5, 38],
      [18, 42],
      [28, 38],
      [28, 32],
      [16, 37],
      [2, 30],
    ],
    r.wing[0],
  );
  poly(
    b,
    [
      [35, 22],
      [44, 9],
      [57, 5],
      [57, 20],
      [53, 36],
      [43, 40],
      [35, 36],
    ],
    r.wing[1],
  );
  poly(
    b,
    [
      [35, 36],
      [43, 40],
      [53, 36],
      [55, 29],
      [43, 35],
      [35, 31],
    ],
    r.wing[0],
  );
  line(b, 1, 6, 15, 8, r.fur[1]);
  line(b, 0, 6, 0, 21, r.fur[1]);
  line(b, 44, 9, 56, 6, r.fur[1]);
  win(5, 13, 5);
  win(44, 13, 3);
  poly(
    b,
    [
      [28, 36],
      [8, 42],
      [5, 50],
      [27, 50],
    ],
    r.low[1],
  );
  poly(
    b,
    [
      [16, 46],
      [27, 41],
      [27, 50],
      [14, 50],
    ],
    r.low[0],
  );
  poly(
    b,
    [
      [36, 35],
      [52, 40],
      [54, 50],
      [38, 50],
    ],
    r.low[0],
  );
  // Lantern abdomen, ruff, head and antennae.
  ell(b, 31, 47, 8.5, 14, r.glow);
  for (const y of [40, 47]) rect(b, 23, y, 16, 1, r.low[0]);
  line(b, 31, 34, 31, 50, r.low[0]);
  for (const [pts, d] of [
    [
      [
        [29, 11],
        [27, 5],
        [22, 2],
        [16, 1],
      ],
      -1,
    ],
    [
      [
        [36, 11],
        [39, 5],
        [43, 2],
        [49, 1],
      ],
      1,
    ],
  ] as [Pt[], number][]) {
    path(b, pts, r.low[0], 2);
    for (const [x, y] of pts.slice(1)) line(b, x, y, x + d * -1, y + 5, r.low[0]);
  }
  ell(b, 31, 30, 12, 8.5, r.fur);
  ell(b, 33, 18, 9, 8, r.fur);
  for (const [x, y] of [
    [24, 31],
    [30, 34],
    [36, 31],
  ])
    path(
      b,
      [
        [x, y],
        [x + 2, y + 2],
        [x + 4, y],
      ],
      r.fur[0],
    );
  return b;
}
function snippetBack() {
  const b = back();
  // The same three cut figures from behind, creases turned to the right.
  const C = [
    ["#dc8890", "#ffc0b0"],
    ["#d89820", "#fcd058"],
    ["#7450a8", "#a884d4"],
  ];
  [10, 29, 48].forEach((x, i) => {
    const [s, c] = C[i],
      y = i === 1 ? 0 : 3,
      two = (u: number, v: number) => (u < x + 3 - (v - y > 30 ? 2 : 0) ? c : s);
    poly(
      b,
      [
        [x - 11, 37 + y],
        [x, 30 + y],
        [x + 10, 37 + y],
        [x + 10, 42 + y],
        [x + 3, 40 + y],
        [x - 3, 40 + y],
        [x - 11, 42 + y],
      ],
      two,
    );
    poly(
      b,
      [
        [x - 1, 27 + y],
        [x + 2, 27 + y],
        [x + 9, 50],
        [x - 9, 50],
      ],
      two,
    );
    poly(
      b,
      [
        [x - 9, 20 + y],
        [x - 8, 4 + y],
        [x - 2, 11 + y],
        [x + 2, 11 + y],
        [x + 8, 4 + y],
        [x + 9, 18 + y],
        [x + 11, 22 + y],
        [x + 8, 23 + y],
        [x + 5, 29 + y],
        [x - 5, 29 + y],
      ],
      two,
    );
  });
  return b;
}

export const SHEETS = {
  leviafold: () => sheet("creatures", [[leviafold(), leviafoldBack()]]),
  shearial: () => sheet("creatures", [[shearial(), shearialBack()]]),
  harebinger: () => sheet("creatures", [[harebinger(), harebingerBack()]]),
  dialith: () => sheet("creatures", [[dialith(), dialithBack()]]),
  lanternoct: () => sheet("creatures", [[lanternoct(), lanternoctBack()]]),
  snippet: () => sheet("creatures", [[snippet(), snippetBack()]]),
};
