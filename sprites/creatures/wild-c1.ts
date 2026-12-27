// Cobblossus, Zapthorn, the Scrap line, Mantiskick, Sumole.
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
  mirror,
  sheet,
  type Sprite,
  type Pt,
} from "../lib.ts";

const BLUSH = "#f0809c";
const smile = (b: Sprite, x: number, y: number) => {
  line(b, x, y, x + 3, y, INK);
  set(b, x - 1, y - 1, INK);
  set(b, x + 4, y - 1, INK);
};
// Discs or polygons with a single light side, so a clump reads as one shape.
function merged(b: Sprite, draw: (m: Sprite) => void, [s, c]: string[], d = 3) {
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
          x + i >= 0 && x + i < b.w && !get(m, x + i, y + j) && old[(y + j) * b.w + x + i],
      );
      set(b, x, y, !seam && get(m, x + d, y + d) ? c : s);
    }
}
const shape = (b: Sprite, pts: Pt[], r: string[], d = 2) =>
  merged(b, (m) => poly(m, pts, INK), r, d);
const discs = (b: Sprite, l: [number, number, number][], r: string[], d = 3) =>
  merged(
    b,
    (m) => {
      for (const [x, y, q] of l) ell(m, x, y, q, q, [INK, INK], { seams: false });
    },
    r,
    d,
  );
// Thick limb through pts.
const limb = (b: Sprite, pts: Pt[], w: number, r: string[]) =>
  merged(
    b,
    (m) =>
      path(
        m,
        pts.map(([x, y]) => [x - w / 2, y - w / 2]),
        INK,
        w,
      ),
    r,
    2,
  );

/* Cobblossus: the Cob stones raised into one great arch, its face on the keystone */
const MID = ["#64789c", "#94aacc"],
  LOW = ["#56688c", "#8096ba"],
  FLECK = "#d4e4f0";
function cobblossus() {
  const b = buf();
  // Footings and pillars, leaving an open doorway between them.
  shape(
    b,
    [
      [5, 42],
      [18, 41],
      [18, 55],
      [2, 55],
      [2, 47],
    ],
    LOW,
  );
  shape(
    b,
    [
      [40, 41],
      [53, 42],
      [56, 47],
      [56, 55],
      [40, 55],
    ],
    LOW,
  );
  shape(
    b,
    [
      [6, 29],
      [17, 31],
      [18, 42],
      [5, 43],
    ],
    MID,
  );
  shape(
    b,
    [
      [41, 31],
      [52, 29],
      [53, 43],
      [40, 42],
    ],
    MID,
  );
  // Curve of wedge stones.
  shape(
    b,
    [
      [3, 21],
      [15, 26],
      [17, 32],
      [5, 30],
    ],
    LOW,
  );
  shape(
    b,
    [
      [55, 21],
      [43, 26],
      [41, 32],
      [53, 30],
    ],
    LOW,
  );
  shape(
    b,
    [
      [9, 9],
      [21, 19],
      [16, 28],
      [3, 22],
    ],
    MID,
  );
  shape(
    b,
    [
      [49, 9],
      [37, 19],
      [42, 28],
      [55, 22],
    ],
    MID,
  );
  shape(
    b,
    [
      [19, 5],
      [22, 21],
      [14, 19],
      [9, 10],
      [12, 7],
    ],
    LOW,
  );
  shape(
    b,
    [
      [39, 5],
      [36, 21],
      [44, 19],
      [49, 10],
      [46, 7],
    ],
    LOW,
  );
  // Keystone, standing proud above and below.
  shape(
    b,
    [
      [17, 3],
      [22, 0],
      [36, 0],
      [41, 3],
      [37, 27],
      [33, 29],
      [25, 29],
      [21, 27],
    ],
    MID,
    3,
  );
  // Coping stones carried over from Cobblock.
  shape(
    b,
    [
      [6, 5],
      [10, 1],
      [15, 3],
      [14, 8],
      [8, 9],
    ],
    MID,
  );
  shape(
    b,
    [
      [43, 3],
      [48, 1],
      [52, 5],
      [50, 9],
      [44, 8],
    ],
    MID,
  );
  // Cracks and crystal flecks.
  path(
    b,
    [
      [12, 12],
      [13, 16],
      [10, 18],
    ],
    MID[0],
  );
  path(
    b,
    [
      [9, 46],
      [13, 48],
      [12, 52],
    ],
    LOW[0],
  );
  path(
    b,
    [
      [48, 45],
      [45, 48],
      [49, 51],
    ],
    LOW[0],
  );
  path(
    b,
    [
      [47, 33],
      [44, 36],
      [46, 39],
    ],
    MID[0],
  );
  for (const [x, y] of [
    [25, 3],
    [45, 14],
    [10, 35],
    [47, 52],
    [16, 8],
  ])
    rect(b, x, y, 2, 2, FLECK);
  // Face.
  for (const x of [22, 31]) {
    rect(b, x, 11, 5, 6, INK);
    rect(b, x + 1, 11, 2, 2, WHITE);
    set(b, x + 3, 15, WHITE);
  }
  line(b, 21, 8, 26, 10, INK);
  line(b, 37, 8, 32, 10, INK);
  smile(b, 27, 21);
  for (const x of [20, 35]) rect(b, x, 19, 3, 2, "#c890b0");
  // Boulder fists.
  shape(
    b,
    [
      [0, 36],
      [4, 32],
      [11, 34],
      [12, 42],
      [7, 46],
      [1, 43],
    ],
    MID,
  );
  shape(
    b,
    [
      [46, 34],
      [53, 32],
      [57, 36],
      [56, 43],
      [50, 46],
      [45, 42],
    ],
    MID,
  );
  for (const x of [3, 7, 49, 53]) line(b, x, 41, x, 44, LOW[0]);
  line(b, 3, 36, 6, 35, FLECK);
  line(b, 50, 36, 53, 35, FLECK);
  return b;
}

/* Zapthorn: Zapkin's head and plug tail on a porcupine, quills bursting from a storm cloud */
const ZAP = ["#d88c18", "#ffd23c"],
  CREAM = ["#f0cc90", "#fff0d4"],
  NAVY = ["#2c3c64", "#4c6490"],
  STEEL = ["#7890b4", "#e0ecf4"],
  CLOUD = ["#66769c", "#97a8c8"];
function zapthorn() {
  const b = buf();
  // Quills: a fan of long thin needles raking up and out from the broad back, navy tipped.
  const needle = (deg: number, R: number) => {
    const a = (deg * Math.PI) / 180,
      c = Math.cos(a),
      n = Math.sin(a),
      at = (t: number, w = 0): Pt => [25 + c * R * t - n * w, 43 + n * R * t + c * w];
    shape(b, [at(0.3, 3.5), at(1), at(0.3, -3.5)], ZAP, 1);
    poly(b, [at(0.77, 1.4), at(1), at(0.77, -1.4)], NAVY[1]);
  };
  for (const [d, R] of [
    [-184, 26],
    [-167, 27],
    [-150, 29],
    [-133, 28],
    [-47, 27],
    [-30, 29],
    [-13, 27],
    [4, 26],
  ])
    needle(d, R);
  // Plug tail on a thick cord.
  limb(
    b,
    [
      [39, 50],
      [51, 48],
      [54, 38],
      [52, 20],
    ],
    5,
    ZAP,
  );
  for (const x of [47, 54]) {
    rect(b, x, 3, 3, 9, STEEL[1]);
    rect(b, x + 2, 4, 1, 8, STEEL[0]);
  }
  shape(
    b,
    [
      [44, 11],
      [58, 11],
      [58, 16],
      [55, 21],
      [48, 21],
      [44, 16],
    ],
    NAVY,
  );
  // Storm cloud piled over its head.
  discs(b, [[25, 15, 11]], CLOUD);
  for (const [x, y, r] of [
    [9, 23, 6],
    [41, 23, 6],
    [11, 15, 7],
    [39, 15, 7],
    [18, 8, 7.5],
    [33, 9, 7.5],
    [26, 6, 6],
  ])
    ell(b, x, y, r, r, CLOUD);
  // Bulky body and planted feet.
  ell(b, 25, 43, 14, 12, ZAP);
  ell(b, 25, 46, 8, 7, CREAM, { seams: false });
  ell(b, 12, 52, 7.5, 3.5, ZAP);
  ell(b, 38, 52, 7.5, 3.5, ZAP);
  for (const x of [8, 11, 39, 42]) rect(b, x, 53, 1, 2, ZAP[0]);
  // Tufted ears, as on Zapkin and Zapquill.
  for (const [x, d] of [
    [15, -1],
    [35, 1],
  ]) {
    poly(
      b,
      [
        [x - 4, 21],
        [x + d * 5, 10],
        [x + 4, 21],
      ],
      ZAP[1],
    );
    poly(
      b,
      [
        [x + d * 2, 14],
        [x + d * 5, 10],
        [x + d * 4, 16],
      ],
      NAVY[0],
    );
    ell(b, x, 22, 4.5, 5.5, ZAP, { rot: d * 0.45 });
    ell(b, x, 23, 2, 3, CREAM, { rot: d * 0.45, seams: false });
  }
  // Head.
  ell(b, 25, 30, 12, 10, ZAP);
  ell(b, 21, 36, 6, 4, CREAM, { seams: false });
  ell(b, 30, 36, 6, 4, CREAM, { seams: false });
  poly(
    b,
    [
      [20, 23],
      [30, 12],
      [28, 18],
      [35, 17],
      [30, 23],
    ],
    ZAP[1],
  );
  for (const x of [17, 30]) {
    rect(b, x, 28, 4, 6, INK);
    rect(b, x, 28, 2, 2, WHITE);
    set(b, x + 2, 32, WHITE);
  }
  line(b, 16, 25, 21, 27, INK, 2);
  line(b, 34, 25, 29, 27, INK, 2);
  rect(b, 24, 34, 3, 2, INK);
  smile(b, 24, 38);
  // Forepaws.
  ell(b, 17, 45, 3.5, 4, ZAP, { rot: 0.5 });
  ell(b, 33, 45, 3.5, 4, ZAP, { rot: -0.5 });
  return b;
}

/* Scrap line: a russet hound with long ears and big red mitts */
const FUR = ["#a4482c", "#d0743c"],
  EAR = ["#5c3438", "#845048"],
  MUZ = ["#ecd4ac", "#fff0d4"],
  MITT = ["#a82434", "#ec4438"],
  ROPE = ["#b4842c", "#ecc85c"];
// A mitt: round fist, thumb to the inner side, plain cuff.
function mitt(b: Sprite, x: number, y: number, r: number, d: number) {
  discs(
    b,
    [
      [x, y, r],
      [x + d * r * 0.85, y + r * 0.35, r * 0.48],
    ],
    MITT,
    2,
  );
  line(b, x + d * r * 0.55, y - r * 0.1, x + d * r * 0.45, y + r * 0.7, MITT[0]);
}
function face(b: Sprite, x: number, y: number) {
  // centred on x, eyes at y
  ell(b, x, y + 8, 8.5, 6, MUZ, { seams: false });
  for (const dx of [-8, 4]) {
    rect(b, x + dx, y, 4, 5, INK);
    rect(b, x + dx, y, 2, 2, WHITE);
  }
  rect(b, x - 2, y + 4, 5, 3, INK);
  set(b, x - 1, y + 4, WHITE);
  line(b, x, y + 7, x, y + 8, INK);
  smile(b, x - 2, y + 10);
  for (const dx of [-11, 9]) rect(b, x + dx, y + 6, 3, 2, BLUSH);
}

function scrappup() {
  const b = buf();
  // Stubby tail, body, feet.
  limb(
    b,
    [
      [38, 45],
      [46, 42],
      [48, 35],
    ],
    4,
    FUR,
  );
  ell(b, 29, 43, 11, 10, FUR);
  ell(b, 29, 45, 6, 7, MUZ, { seams: false });
  ell(b, 21, 52, 6, 3.5, EAR);
  ell(b, 37, 52, 6, 3.5, EAR);
  // Head: one ear hangs, one sticks out half-cocked.
  ell(b, 29, 22, 15, 13, FUR);
  shape(
    b,
    [
      [19, 10],
      [11, 11],
      [6, 18],
      [5, 30],
      [10, 33],
      [15, 27],
      [17, 17],
    ],
    EAR,
  );
  shape(
    b,
    [
      [37, 11],
      [45, 7],
      [53, 11],
      [54, 19],
      [49, 17],
      [44, 18],
      [41, 18],
    ],
    EAR,
  );
  ell(b, 36, 20, 6, 6.5, EAR, { seams: false });
  face(b, 29, 19);
  // Mitts far too big for him.
  mitt(b, 11, 43, 9.5, 1);
  mitt(b, 47, 43, 9.5, -1);
  return b;
}

function boxhound() {
  const b = buf();
  // Whip tail.
  limb(
    b,
    [
      [39, 40],
      [50, 38],
      [53, 30],
      [51, 26],
    ],
    4,
    FUR,
  );
  // Long legs in a wide stance.
  limb(
    b,
    [
      [24, 41],
      [18, 46],
      [17, 52],
    ],
    7,
    FUR,
  );
  limb(
    b,
    [
      [35, 41],
      [41, 46],
      [42, 52],
    ],
    7,
    FUR,
  );
  ell(b, 15, 53, 7, 3, EAR);
  ell(b, 44, 53, 7, 3, EAR);
  // Tall chest.
  shape(
    b,
    [
      [19, 22],
      [39, 22],
      [41, 28],
      [36, 43],
      [23, 43],
      [17, 28],
    ],
    FUR,
    3,
  );
  ell(b, 29, 31, 6, 9, MUZ, { seams: false });
  // Twisted rope belt with a knot and two ends.
  shape(
    b,
    [
      [22, 39],
      [37, 39],
      [37, 43],
      [22, 43],
    ],
    ROPE,
  );
  for (let x = 22; x < 37; x += 4) line(b, x, 41, x + 2, 39, ROPE[0]);
  limb(
    b,
    [
      [28, 42],
      [25, 47],
      [25, 50],
    ],
    3,
    ROPE,
  );
  limb(
    b,
    [
      [31, 42],
      [34, 46],
      [35, 49],
    ],
    3,
    ROPE,
  );
  ell(b, 29.5, 41.5, 3.5, 3.5, ROPE);
  // Head with heavy jowls and long ears.
  ell(b, 29, 14, 12, 11, FUR);
  ell(b, 29, 22, 11, 6, MUZ, { seams: false });
  shape(
    b,
    [
      [21, 3],
      [15, 5],
      [11, 12],
      [11, 25],
      [15, 28],
      [19, 23],
      [19, 11],
    ],
    EAR,
  );
  shape(
    b,
    [
      [37, 3],
      [43, 5],
      [47, 12],
      [47, 25],
      [43, 28],
      [39, 23],
      [39, 11],
    ],
    EAR,
  );
  for (const x of [22, 33]) {
    rect(b, x, 12, 4, 4, INK);
    rect(b, x, 12, 2, 2, WHITE);
  }
  line(b, 21, 9, 26, 11, INK, 2);
  line(b, 36, 9, 31, 11, INK, 2);
  rect(b, 27, 17, 5, 3, INK);
  set(b, 28, 17, WHITE);
  line(b, 29, 20, 29, 21, INK);
  smile(b, 27, 23);
  // Guard up: arms out from the shoulders, mitts beside the chin.
  limb(
    b,
    [
      [20, 28],
      [12, 35],
      [9, 31],
    ],
    6,
    FUR,
  );
  limb(
    b,
    [
      [38, 28],
      [46, 35],
      [49, 31],
    ],
    6,
    FUR,
  );
  mitt(b, 9, 27, 8, 1);
  mitt(b, 49, 27, 8, -1);
  return b;
}

/* Mantiskick: an orange mantis balanced on one leg, the other in a side kick */
const ORG = ["#bc3c1c", "#f06c20"],
  GOLD = ["#d88c18", "#ffc43c"],
  LIME = ["#6c9c2c", "#c4e458"];
function mantiskick() {
  const b = buf();
  // Abdomen swung back as a counterweight.
  shape(
    b,
    [
      [24, 32],
      [16, 35],
      [6, 43],
      [2, 50],
      [10, 49],
      [21, 43],
      [27, 37],
    ],
    GOLD,
  );
  for (const x of [9, 14, 19]) line(b, x, 42 - (x - 9) * 0.6, x + 3, 47 - (x - 9) * 0.6, GOLD[0]);
  // Standing leg: thigh, shin, splayed foot.
  limb(
    b,
    [
      [25, 36],
      [20, 44],
      [24, 52],
    ],
    5,
    ORG,
  );
  limb(
    b,
    [
      [24, 52],
      [18, 54],
    ],
    3,
    ORG,
  );
  limb(
    b,
    [
      [24, 52],
      [30, 54],
    ],
    3,
    ORG,
  );
  // Kicking leg, straight out and high.
  limb(
    b,
    [
      [28, 36],
      [37, 35],
    ],
    7,
    ORG,
  );
  limb(
    b,
    [
      [37, 35],
      [52, 27],
    ],
    5,
    ORG,
  );
  shape(
    b,
    [
      [48, 25],
      [53, 17],
      [57, 18],
      [56, 26],
      [54, 32],
      [50, 31],
    ],
    GOLD,
  );
  line(b, 54, 19, 53, 28, GOLD[0]);
  // Slim upright thorax.
  shape(
    b,
    [
      [20, 21],
      [29, 21],
      [32, 35],
      [28, 39],
      [23, 38],
    ],
    ORG,
  );
  line(b, 25, 27, 28, 27, GOLD[1]);
  line(b, 26, 31, 29, 31, GOLD[1]);
  // Arms folded in guard: upper arm down, saw-toothed forearm raised to a hooked claw.
  limb(
    b,
    [
      [22, 24],
      [11, 33],
    ],
    4,
    ORG,
  );
  limb(
    b,
    [
      [28, 24],
      [40, 29],
    ],
    4,
    ORG,
  );
  shape(
    b,
    [
      [7, 34],
      [9, 23],
      [14, 16],
      [18, 17],
      [18, 20],
      [15, 20],
      [16, 23],
      [14, 24],
      [15, 27],
      [13, 28],
      [13, 34],
    ],
    GOLD,
  );
  shape(
    b,
    [
      [43, 30],
      [44, 19],
      [40, 12],
      [36, 13],
      [36, 16],
      [39, 16],
      [38, 19],
      [40, 21],
      [38, 23],
      [40, 25],
      [37, 30],
    ],
    GOLD,
  );
  // Antennae.
  path(
    b,
    [
      [21, 6],
      [17, 1],
      [12, 1],
      [10, 4],
    ],
    ORG[0],
    2,
  );
  path(
    b,
    [
      [29, 6],
      [33, 1],
      [38, 1],
      [40, 4],
    ],
    ORG[0],
    2,
  );
  // Triangle head with big lime eyes.
  shape(
    b,
    [
      [13, 7],
      [20, 5],
      [31, 5],
      [38, 7],
      [30, 19],
      [27, 22],
      [24, 22],
      [21, 19],
    ],
    ORG,
    3,
  );
  for (const x of [17, 34]) {
    ell(b, x, 10, 5, 5.5, LIME);
    rect(b, x - 1, 9, 3, 5, INK);
    rect(b, x - 1, 9, 2, 2, WHITE);
  }
  line(b, 21, 9, 24, 11, INK);
  line(b, 30, 9, 27, 11, INK);
  smile(b, 24, 17);
  for (const x of [20, 30]) rect(b, x, 14, 2, 2, BLUSH);
  return b;
}

/* Sumole: a heavyweight mole squatting in a rope sash */
const MOLE = ["#70507c", "#9c78a8"],
  SKIN = ["#cc6c78", "#f4a4a4"],
  BELLY = ["#c4a0c0", "#e0c4dc"];
function sumole() {
  const b = buf();
  // Haunches and turned-out feet.
  mirror(b, (h) => {
    discs(h, [[12, 43, 8.5]], MOLE);
    shape(
      h,
      [
        [3, 49],
        [16, 48],
        [18, 55],
        [1, 55],
      ],
      SKIN,
    );
    for (const x of [5, 9]) line(h, x, 53, x, 55, SKIN[0]);
  });
  // One great mound of head and body.
  merged(
    b,
    (m) =>
      poly(
        m,
        [
          [24, 5],
          [34, 5],
          [41, 9],
          [44, 18],
          [50, 28],
          [51, 40],
          [45, 49],
          [36, 51],
          [22, 51],
          [13, 49],
          [7, 40],
          [8, 28],
          [14, 18],
          [17, 9],
        ],
        INK,
      ),
    MOLE,
    4,
  );
  ell(b, 29, 36, 14, 13, BELLY, { seams: false });
  // Topknot.
  shape(
    b,
    [
      [27, 6],
      [22, 3],
      [21, 0],
      [26, 2],
      [28, 0],
      [31, 0],
      [32, 2],
      [37, 0],
      [36, 3],
      [31, 6],
    ],
    ["#7c5490", "#a87cbc"],
  );
  rect(b, 26, 4, 6, 2, MITT[1]);
  // Tiny determined eyes, a long tapering muzzle with the nose at its tip, whiskers, buck teeth.
  shape(
    b,
    [
      [23, 15],
      [35, 15],
      [40, 25],
      [37, 31],
      [21, 31],
      [18, 25],
    ],
    BELLY,
  );
  for (const x of [18, 37]) {
    rect(b, x, 16, 3, 3, INK);
    set(b, x, 16, WHITE);
  }
  line(b, 16, 12, 22, 15, INK, 2);
  line(b, 41, 12, 35, 15, INK, 2);
  for (const [x0, x1] of [
    [21, 11],
    [37, 47],
  ]) {
    line(b, x0, 25, x1, 23, INK);
    line(b, x0, 27, x1, 29, INK);
  }
  ell(b, 29, 21, 5.5, 4.5, SKIN);
  rect(b, 26, 19, 2, 2, WHITE);
  line(b, 29, 25, 29, 27, INK);
  smile(b, 27, 28);
  for (const x of [14, 41]) rect(b, x, 21, 3, 2, BLUSH);
  // Thick twisted rope sash, knot and hanging apron.
  shape(
    b,
    [
      [9, 35],
      [20, 39],
      [38, 39],
      [49, 35],
      [50, 42],
      [39, 47],
      [19, 47],
      [8, 42],
    ],
    ROPE,
  );
  for (let x = 11; x < 47; x += 5) {
    const y = x < 20 ? 36 + (x - 9) * 0.35 : x > 38 ? 40 - (x - 38) * 0.35 : 40;
    line(b, x, y + 5, x + 4, y, ROPE[0], 2);
  }
  for (const x of [22, 27, 32])
    shape(
      b,
      [
        [x, 46],
        [x + 5, 46],
        [x + 4, 53],
        [x + 1, 53],
      ],
      ["#2c3c64", "#4c6490"],
      1,
    );
  ell(b, 29.5, 43, 5, 4.5, ROPE);
  // Broad digging hands braced on the knees.
  mirror(b, (h) => {
    limb(
      h,
      [
        [13, 29],
        [8, 35],
      ],
      8,
      MOLE,
    );
    discs(h, [[8, 38, 6.5]], SKIN, 2);
    for (const [x, y] of [
      [0, 39],
      [2, 43],
      [6, 45],
      [10, 44],
    ])
      shape(
        h,
        [
          [x, y],
          [x + 4, y],
          [x + 1, y + 5],
        ],
        ["#d4e4f0", WHITE],
        1,
      );
  });
  return b;
}

/* Backs: seen from behind, facing away to the right, cropped at the waist. */
const back = () => buf(58, 50);

function cobblossusBack() {
  const b = back();
  // Pillars running off the bottom, the doorway left open between them.
  shape(
    b,
    [
      [5, 31],
      [18, 33],
      [19, 56],
      [2, 56],
    ],
    LOW,
  );
  shape(
    b,
    [
      [40, 33],
      [53, 31],
      [56, 56],
      [39, 56],
    ],
    LOW,
  );
  // Curve of wedge stones.
  shape(
    b,
    [
      [3, 23],
      [15, 28],
      [17, 34],
      [5, 32],
    ],
    LOW,
  );
  shape(
    b,
    [
      [55, 23],
      [43, 28],
      [41, 34],
      [53, 32],
    ],
    LOW,
  );
  shape(
    b,
    [
      [9, 11],
      [21, 21],
      [16, 30],
      [3, 24],
    ],
    MID,
  );
  shape(
    b,
    [
      [49, 11],
      [37, 21],
      [42, 30],
      [55, 24],
    ],
    MID,
  );
  shape(
    b,
    [
      [19, 7],
      [22, 23],
      [14, 21],
      [9, 12],
      [12, 9],
    ],
    LOW,
  );
  shape(
    b,
    [
      [39, 7],
      [36, 23],
      [44, 21],
      [49, 12],
      [46, 9],
    ],
    LOW,
  );
  // Back of the keystone and the coping stones.
  shape(
    b,
    [
      [19, 5],
      [24, 2],
      [38, 2],
      [43, 5],
      [39, 29],
      [35, 31],
      [27, 31],
      [23, 29],
    ],
    MID,
    3,
  );
  shape(
    b,
    [
      [6, 7],
      [10, 3],
      [15, 5],
      [14, 10],
      [8, 11],
    ],
    MID,
  );
  shape(
    b,
    [
      [43, 5],
      [48, 3],
      [52, 7],
      [50, 11],
      [44, 10],
    ],
    MID,
  );
  // Cracks and crystal flecks.
  path(
    b,
    [
      [31, 6],
      [29, 13],
      [33, 18],
      [31, 25],
    ],
    MID[0],
  );
  path(
    b,
    [
      [29, 13],
      [25, 15],
    ],
    MID[0],
  );
  path(
    b,
    [
      [12, 14],
      [13, 18],
      [10, 20],
    ],
    MID[0],
  );
  path(
    b,
    [
      [48, 16],
      [45, 19],
      [47, 23],
    ],
    MID[0],
  );
  path(
    b,
    [
      [9, 43],
      [13, 45],
      [11, 49],
    ],
    LOW[0],
  );
  path(
    b,
    [
      [49, 42],
      [45, 45],
      [48, 49],
    ],
    LOW[0],
  );
  for (const [x, y] of [
    [36, 9],
    [25, 21],
    [11, 26],
    [47, 29],
    [10, 39],
    [46, 48],
    [15, 9],
  ])
    rect(b, x, y, 2, 2, FLECK);
  // Fists held at the sides.
  shape(
    b,
    [
      [0, 34],
      [4, 30],
      [11, 32],
      [12, 40],
      [7, 44],
      [1, 41],
    ],
    MID,
  );
  shape(
    b,
    [
      [46, 32],
      [53, 30],
      [57, 34],
      [57, 41],
      [50, 44],
      [45, 40],
    ],
    MID,
  );
  line(b, 3, 34, 6, 33, FLECK);
  line(b, 50, 34, 53, 33, FLECK);
  return b;
}

function zapthornBack() {
  const b = back();
  // Storm cloud piled high, with the head and ear tips against it.
  discs(b, [[38, 13, 11]], CLOUD);
  for (const [x, y, r] of [
    [25, 17, 6],
    [52, 18, 6],
    [25, 9, 6],
    [51, 9, 6],
    [33, 5, 6],
    [44, 5, 6.5],
  ])
    ell(b, x, y, r, r, CLOUD);
  for (const [x, d] of [
    [33, -1],
    [47, 1],
  ]) {
    poly(
      b,
      [
        [x - 4, 18],
        [x + d * 5, 7],
        [x + 4, 18],
      ],
      ZAP[1],
    );
    poly(
      b,
      [
        [x + d * 2, 11],
        [x + d * 5, 7],
        [x + d * 4, 13],
      ],
      NAVY[0],
    );
  }
  ell(b, 40, 22, 10, 9, ZAP);
  // Nine long quills in a fan from the rump, each split light and dark, with a long navy tip and sky between them.
  for (const [d, R] of [
    [-168, 29],
    [-147, 33],
    [-126, 35],
    [-106, 32],
    [-86, 31],
    [-66, 34],
    [-46, 36],
    [-26, 32],
    [-6, 27],
  ]) {
    const a = (d * Math.PI) / 180,
      c = Math.cos(a),
      n = Math.sin(a),
      at = (r: number, w = 0): Pt => [31 + c * r - n * w, 53 + n * r + c * w];
    for (const k of [-1, 1]) {
      const z = ZAP[k * (0.45 * n - 0.6 * c) > 0 ? 1 : 0],
        v = NAVY[1];
      poly(b, [at(0), at(0, k * 4.5), at(R * 0.6, k * 3), at(R * 0.6)], z);
      poly(b, [at(R * 0.6), at(R * 0.6, k * 3), at(R)], v);
    }
  }
  ell(b, 31, 53, 11, 10, ZAP);
  // Plug tail on its thick cord, in front on the left.
  limb(
    b,
    [
      [27, 54],
      [13, 48],
      [6, 37],
      [7, 22],
    ],
    5,
    ZAP,
  );
  for (const x of [2, 9]) {
    rect(b, x, 4, 3, 9, STEEL[1]);
    rect(b, x + 2, 5, 1, 8, STEEL[0]);
  }
  shape(
    b,
    [
      [0, 12],
      [15, 12],
      [15, 17],
      [11, 23],
      [4, 23],
      [0, 17],
    ],
    NAVY,
  );
  return b;
}

function scrappupBack() {
  const b = back();
  ell(b, 31, 22, 17, 15, FUR);
  ell(b, 23, 19, 7, 7.5, EAR, { seams: false });
  // Ears swap sides: the cocked one on the left, the hanging one on the right.
  shape(
    b,
    [
      [22, 8],
      [14, 3],
      [5, 7],
      [3, 16],
      [9, 14],
      [14, 15],
      [19, 15],
    ],
    EAR,
  );
  shape(
    b,
    [
      [40, 8],
      [49, 9],
      [54, 17],
      [55, 31],
      [50, 34],
      [45, 27],
      [43, 15],
    ],
    EAR,
  );
  shape(
    b,
    [
      [20, 34],
      [40, 34],
      [46, 56],
      [13, 56],
    ],
    FUR,
    3,
  );
  limb(
    b,
    [
      [29, 48],
      [21, 43],
      [20, 35],
    ],
    5,
    FUR,
  );
  mitt(b, 8, 41, 10, 1);
  mitt(b, 49, 42, 10, -1);
  return b;
}

function boxhoundBack() {
  const b = back();
  ell(b, 30, 15, 13, 12, FUR);
  // Guard up: arms out from broad shoulders, mitts beside the head.
  limb(
    b,
    [
      [20, 31],
      [10, 35],
      [9, 26],
    ],
    7,
    FUR,
  );
  limb(
    b,
    [
      [39, 31],
      [49, 35],
      [50, 26],
    ],
    7,
    FUR,
  );
  mitt(b, 9, 20, 9, 1);
  mitt(b, 49, 20, 9, -1);
  shape(
    b,
    [
      [22, 24],
      [37, 24],
      [44, 28],
      [45, 34],
      [40, 44],
      [42, 56],
      [16, 56],
      [19, 44],
      [14, 34],
      [15, 28],
    ],
    FUR,
    3,
  );
  line(b, 30, 28, 30, 38, FUR[0]);
  shape(
    b,
    [
      [22, 4],
      [15, 6],
      [11, 13],
      [10, 28],
      [15, 31],
      [19, 25],
      [20, 12],
    ],
    EAR,
  );
  shape(
    b,
    [
      [38, 4],
      [45, 6],
      [48, 13],
      [49, 28],
      [44, 31],
      [40, 25],
      [40, 12],
    ],
    EAR,
  );
  // Rope belt, and the whip tail on the left.
  shape(
    b,
    [
      [18, 41],
      [41, 41],
      [42, 47],
      [17, 47],
    ],
    ROPE,
  );
  for (let x = 19; x < 39; x += 5) line(b, x, 45, x + 3, 42, ROPE[0]);
  limb(
    b,
    [
      [26, 42],
      [13, 43],
      [5, 39],
      [4, 32],
    ],
    4,
    FUR,
  );
  return b;
}

function mantiskickBack() {
  const b = back();
  // Antennae, and the wide corners of the head.
  path(
    b,
    [
      [25, 8],
      [20, 2],
      [13, 1],
      [10, 5],
    ],
    ORG[0],
    2,
  );
  path(
    b,
    [
      [40, 8],
      [46, 1],
      [52, 1],
      [55, 5],
    ],
    ORG[0],
    2,
  );
  for (const x of [24, 43]) ell(b, x, 11, 4.5, 4.5, ORG);
  shape(
    b,
    [
      [24, 7],
      [43, 7],
      [39, 18],
      [36, 22],
      [31, 22],
      [28, 18],
    ],
    ORG,
    3,
  );
  // Kicking leg, out to the left from behind.
  limb(
    b,
    [
      [26, 42],
      [16, 39],
    ],
    8,
    ORG,
  );
  limb(
    b,
    [
      [16, 39],
      [5, 29],
    ],
    5,
    ORG,
  );
  shape(
    b,
    [
      [9, 29],
      [5, 19],
      [1, 20],
      [1, 28],
      [4, 35],
      [8, 33],
    ],
    GOLD,
  );
  // Thorax.
  shape(
    b,
    [
      [28, 20],
      [39, 20],
      [42, 40],
      [25, 40],
    ],
    ORG,
    3,
  );
  // Saw-toothed forearms raised in guard.
  limb(
    b,
    [
      [30, 26],
      [18, 31],
    ],
    4,
    ORG,
  );
  limb(
    b,
    [
      [38, 26],
      [50, 33],
    ],
    4,
    ORG,
  );
  shape(
    b,
    [
      [14, 32],
      [14, 23],
      [19, 14],
      [23, 15],
      [23, 18],
      [20, 19],
      [21, 22],
      [19, 23],
      [21, 26],
      [19, 28],
      [20, 33],
    ],
    GOLD,
  );
  shape(
    b,
    [
      [53, 36],
      [55, 23],
      [51, 15],
      [47, 16],
      [47, 19],
      [50, 19],
      [49, 22],
      [51, 24],
      [49, 26],
      [51, 28],
      [47, 33],
    ],
    GOLD,
  );
  // Standing leg, and the long wing-covered abdomen nearest the viewer.
  limb(
    b,
    [
      [27, 40],
      [18, 46],
      [18, 54],
    ],
    6,
    ORG,
  );
  shape(
    b,
    [
      [27, 30],
      [39, 30],
      [45, 42],
      [46, 56],
      [30, 56],
      [26, 42],
    ],
    GOLD,
    3,
  );
  line(b, 33, 31, 36, 49, GOLD[0], 2);
  for (const y of [37, 43, 49]) {
    line(b, 28, y, 33, y + 3, GOLD[0]);
    line(b, 38, y + 3, 43, y, GOLD[0]);
  }
  return b;
}

function sumoleBack() {
  const b = back();
  // Nose tip past the far cheek.
  ell(b, 46, 20, 6, 5, SKIN);
  // Topknot.
  shape(
    b,
    [
      [29, 6],
      [23, 3],
      [22, 0],
      [28, 2],
      [31, 0],
      [34, 0],
      [35, 2],
      [41, 0],
      [39, 4],
      [34, 7],
    ],
    ["#7c5490", "#a87cbc"],
  );
  // One great mound of head and back.
  merged(
    b,
    (m) =>
      poly(
        m,
        [
          [25, 5],
          [38, 5],
          [45, 10],
          [48, 20],
          [53, 30],
          [54, 56],
          [4, 56],
          [5, 32],
          [11, 21],
          [17, 10],
        ],
        INK,
      ),
    MOLE,
    4,
  );
  rect(b, 29, 4, 6, 3, MITT[1]);
  // Twisted rope sash and its knot.
  shape(
    b,
    [
      [5, 35],
      [18, 39],
      [40, 39],
      [53, 35],
      [54, 43],
      [40, 47],
      [18, 47],
      [5, 43],
    ],
    ROPE,
  );
  for (let x = 7; x < 51; x += 5) {
    const y = x < 18 ? 36 + (x - 5) * 0.3 : x > 40 ? 40 - (x - 40) * 0.3 : 40;
    line(b, x, y + 5, x + 4, y, ROPE[0], 2);
  }
  shape(
    b,
    [
      [23, 45],
      [29, 43],
      [24, 56],
      [18, 54],
    ],
    ROPE,
  );
  shape(
    b,
    [
      [30, 43],
      [36, 45],
      [40, 54],
      [34, 56],
    ],
    ROPE,
  );
  ell(b, 29.5, 43, 7, 5.5, ROPE);
  // Digging hands and claw tips out at the sides.
  mirror(b, (h) => {
    limb(
      h,
      [
        [13, 27],
        [6, 34],
      ],
      8,
      MOLE,
    );
    discs(h, [[7, 37, 6.5]], SKIN, 2);
    for (const [x, y] of [
      [0, 39],
      [2, 43],
      [6, 44],
    ])
      shape(
        h,
        [
          [x, y],
          [x + 4, y],
          [x, y + 6],
        ],
        ["#d4e4f0", WHITE],
        1,
      );
  });
  return b;
}

export const SHEETS = {
  cobblossus: () => sheet("creatures", [[cobblossus(), cobblossusBack()]]),
  zapthorn: () => sheet("creatures", [[zapthorn(), zapthornBack()]]),
  scrappup: () => sheet("creatures", [[scrappup(), scrappupBack()]]),
  boxhound: () => sheet("creatures", [[boxhound(), boxhoundBack()]]),
  mantiskick: () => sheet("creatures", [[mantiskick(), mantiskickBack()]]),
  sumole: () => sheet("creatures", [[sumole(), sumoleBack()]]),
};
