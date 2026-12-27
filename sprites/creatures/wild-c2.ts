// The Tin line, Magpike, the Soot line and Pilfer.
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
} from "../lib.ts";

const TIN = ["#6c8098", "#a4bccc"],
  BLUE = ["#3c5c94", "#6488c0"],
  STEEL = ["#7890b4", "#d4e4f0"],
  CORAL = ["#a84858", "#dc7880"];
const DARK = ["#584458", "#8a6e84"],
  SMOKE = ["#8c84a0", "#bcb4cc"],
  PALE = ["#d8c4cc", "#fff0e4"],
  EMBER = ["#d85820", "#ffa028"],
  FLAME = "#ffdc68";
const PIED = ["#1c1e2c", "#3c4054"],
  PALE_PIED = ["#ccd4e0", "#fffaf0"],
  BEAK = ["#4c5268", "#747c94"],
  LEG = "#8890a4",
  TEAL = ["#1c6870", "#2c9c94"],
  GOLD = ["#c88820", "#f0b430"];
const COON = ["#646c80", "#98a0b0"],
  MASK = ["#54506c", "#706c8c"],
  SACK = ["#2c7c54", "#48a460"],
  BLUSH = "#e0606c";

// A round-ended bar, light on top.
const bar = (
  b: Sprite,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  w: number,
  [s, c]: string[],
) => {
  line(b, x0, y0, x1, y1, s, w);
  line(b, x0, y0, x1, y1, c, w - 2);
};

/* Tin line: the same blue-grey metal, coral underside and big eyes; the pan's handle and rim become an anvil. */
function tinpan() {
  const b = buf();
  // Little legs.
  for (const s of [-1, 1])
    for (const [x, y, u, v] of [
      [11, 44, 18, 51],
      [7, 42, 25, 47],
    ])
      path(
        b,
        [
          [29 + s * x - 1, y - 2],
          [29 + s * u - 1, y],
          [29 + s * (u + 1) - 1, v],
        ],
        CORAL[0],
        3,
      );
  // Soft crab front peeking out under the pan.
  ell(b, 29, 43, 14, 9, CORAL);
  // Claws, one held up.
  // A pincer: round claw with a notch cut from the top.
  const claw = (x: number, y: number, d: number) => {
    ell(b, x, y, 7, 7, CORAL);
    for (let j = -8; j < 0; j++)
      for (let i = -3; i <= 3; i++)
        if (Math.abs(i) <= -j / 2.5 - 0.3) b.p[(y + j + 1) * b.w + x + i + d] = null;
  };
  bar(b, 18, 43, 11, 39, 4, CORAL);
  bar(b, 40, 43, 47, 40, 4, CORAL);
  // Saucepan shell, tipped back on its head like a helmet.
  bar(b, 39, 27, 49, 18, 5, TIN);
  ell(b, 50, 18, 3.5, 3.5, TIN);
  rect(b, 49, 17, 2, 2, INK);
  poly(
    b,
    [
      [15, 24],
      [43, 24],
      [41, 34],
      [38, 36],
      [20, 36],
      [17, 34],
    ],
    TIN[1],
  );
  poly(
    b,
    [
      [36, 24],
      [43, 24],
      [41, 34],
      [38, 36],
      [33, 36],
      [37, 32],
    ],
    TIN[0],
  );
  ell(b, 29, 24, 15, 4.5, [TIN[1], TIN[1]], { seams: false });
  ell(b, 29, 23, 11, 2.4, [TIN[0], TIN[0]], { seams: false });
  rect(b, 20, 29, 2, 4, STEEL[1]);
  rect(b, 16, 34, 26, 3, TIN[0]);
  // Face.
  eye(b, 20, 39, 4, 5);
  eye(b, 34, 39, 4, 5);
  path(
    b,
    [
      [26, 46],
      [28, 48],
      [30, 48],
      [32, 46],
    ],
    INK,
  );
  rect(b, 17, 45, 3, 2, "#f8a0a4");
  rect(b, 38, 45, 3, 2, "#f8a0a4");
  claw(10, 37, -1);
  claw(48, 39, 1);
  return b;
}

function anvilodon() {
  const b = buf();
  // Thick tail ending in the old pan handle, ring and all.
  bar(b, 39, 43, 52, 37, 7, BLUE);
  bar(b, 52, 37, 53, 27, 5, TIN);
  ell(b, 54, 25, 3.8, 3.8, TIN);
  rect(b, 53, 24, 2, 2, INK);
  // Far legs, body, near legs.
  for (const x of [11, 39]) {
    rect(b, x, 42, 8, 11, BLUE[0]);
  }
  ell(b, 29, 38, 18, 13, BLUE);
  ell(b, 29, 43, 10, 9, CORAL, { seams: false });
  for (const y of [40, 44, 48]) rect(b, 21, y, 17, 1, CORAL[0]);
  for (const x of [9, 40]) {
    ell(b, x + 5, 44, 7, 8, BLUE);
    rect(b, x, 46, 10, 8, BLUE[1]);
    rect(b, x + 7, 46, 3, 8, BLUE[0]);
    for (const i of [0, 4, 8]) rect(b, x + i, 52, 2, 3, STEEL[1]);
  }
  // Rock studs along the shoulders.
  for (const [x, y] of [
    [13, 30],
    [45, 30],
  ]) {
    poly(
      b,
      [
        [x - 5, y + 5],
        [x - 2, y - 4],
        [x + 3, y - 3],
        [x + 5, y + 5],
      ],
      "#98a4bc",
    );
    poly(
      b,
      [
        [x + 1, y - 3],
        [x + 3, y - 3],
        [x + 5, y + 5],
        [x, y + 5],
      ],
      "#64708c",
    );
  }
  // Neck.
  poly(
    b,
    [
      [20, 20],
      [38, 20],
      [36, 34],
      [22, 34],
    ],
    BLUE[0],
  );
  // Anvil head: long horn to the left, flat face on top, square heel to the right.
  poly(
    b,
    [
      [0, 9],
      [12, 4],
      [52, 4],
      [52, 13],
      [43, 14],
      [40, 18],
      [41, 24],
      [17, 24],
      [18, 18],
      [13, 15],
      [6, 13],
    ],
    BLUE[1],
  );
  poly(
    b,
    [
      [0, 9],
      [13, 13],
      [52, 11],
      [52, 13],
      [43, 14],
      [40, 18],
      [41, 24],
      [37, 24],
      [36, 17],
      [18, 18],
      [13, 15],
      [6, 13],
    ],
    BLUE[0],
  );
  rect(b, 12, 4, 40, 4, STEEL[1]);
  rect(b, 46, 4, 6, 4, STEEL[0]);
  rect(b, 49, 5, 2, 2, INK);
  // Jaw.
  ell(b, 29, 29, 13, 8, BLUE);
  for (const x of [18, 34]) rect(b, x, 16, 6, 7, "#fff0d4");
  eye(b, 19, 17, 4, 5);
  eye(b, 35, 17, 4, 5);
  line(b, 17, 14, 24, 16, INK, 2);
  line(b, 40, 14, 33, 16, INK, 2);
  for (const x of [24, 33]) rect(b, x, 27, 2, 2, INK);
  path(
    b,
    [
      [21, 32],
      [24, 33],
      [34, 33],
      [37, 32],
    ],
    INK,
  );
  for (const x of [23, 34]) rect(b, x, 34, 2, 2, WHITE);
  return b;
}

/* Magpike: a magpie leaning forward, long teal tail cocked high with a carving knife along it; its wing ends in a fork and a spoon. */
function magpike() {
  const b = buf();
  // Long graduated tail, sweeping up to the corner.
  poly(
    b,
    [
      [29, 33],
      [50, 7],
      [57, 2],
      [56, 11],
      [52, 13],
      [52, 19],
      [47, 21],
      [37, 41],
    ],
    TEAL[0],
  );
  poly(
    b,
    [
      [29, 33],
      [50, 7],
      [57, 2],
      [53, 11],
      [35, 37],
    ],
    TEAL[1],
  );
  // Carving knife laid along it: riveted wooden handle, brass collar, straight-spined blade.
  bar(b, 31, 34, 37, 27, 4, ["#5c3c3c", "#a87050"]);
  line(b, 36, 25, 39, 28, GOLD[1], 2);
  poly(
    b,
    [
      [37, 26],
      [53, 5],
      [49, 17],
      [40, 29],
    ],
    STEEL[1],
  );
  poly(
    b,
    [
      [40, 29],
      [49, 17],
      [53, 5],
      [45, 20],
    ],
    STEEL[0],
  );
  // Far wing raised, a spoon at its tip.
  bar(b, 30, 31, 36, 16, 4, PIED);
  ell(b, 37, 13, 3.5, 5, STEEL, { rot: 0.4, seams: false });
  // Thin legs.
  for (const x of [20, 28]) {
    line(b, x, 44, x + 1, 52, LEG, 2);
    rect(b, x - 3, 53, 8, 2, LEG);
  }
  // Body tipped forward, white belly.
  ell(b, 25, 37, 14, 10, PIED, { rot: -0.45 });
  ell(b, 21, 41, 9, 7, PALE_PIED, { rot: -0.45, seams: false });
  // Near wing: white shoulder, teal flight feathers, fork tines for the tips.
  poly(
    b,
    [
      [26, 29],
      [35, 30],
      [44, 39],
      [50, 47],
      [36, 45],
      [27, 38],
    ],
    PIED[0],
  );
  poly(
    b,
    [
      [31, 35],
      [38, 36],
      [46, 44],
      [37, 43],
    ],
    TEAL[1],
  );
  ell(b, 30, 33, 6, 3.5, PALE_PIED, { rot: 0.55, seams: false });
  bar(b, 38, 43, 46, 47, 3, STEEL);
  bar(b, 47, 44, 45, 50, 3, STEEL);
  for (const k of [0, 3, 6])
    line(b, 47 - k * 0.6, 44 + k, 54 - k * 0.6, 47 + k, STEEL[k ? 0 : 1], 2);
  // Head, crest of three fork tines.
  poly(
    b,
    [
      [13, 14],
      [11, 3],
      [16, 10],
      [20, 1],
      [22, 10],
      [29, 4],
      [25, 15],
    ],
    TEAL[1],
  );
  ell(b, 18, 22, 11, 10, PIED);
  // Long sharp beak.
  poly(
    b,
    [
      [10, 22],
      [0, 28],
      [12, 29],
    ],
    BEAK[1],
  );
  poly(
    b,
    [
      [0, 28],
      [12, 26],
      [12, 29],
    ],
    BEAK[0],
  );
  for (const x of [11, 21]) {
    rect(b, x, 18, 6, 7, WHITE);
    eye(b, x + 1, 19, 4, 5);
  }
  // A ring hanging from its beak.
  ell(b, 5, 32, 3.5, 3.5, GOLD, { seams: false });
  ell(b, 5, 32, 1.5, 1.5, ["#fff6e4", WHITE], { seams: false });
  return b;
}

/* Soot line: warm plum fur, ember eyes, sweep's-brush tail; the soot on its tail becomes a mantle of smoke. */
const ember = (b: Sprite, x: number, y: number, w: number, h: number) => {
  rect(b, x, y, w, h, EMBER[1]);
  rect(b, x, y, w, 1, FLAME);
  rect(b, x + (w >> 1) - 1, y + 1, 2, h - 1, INK);
  set(b, x, y + 1, WHITE);
};

function sootkit() {
  const b = buf();
  // Chimney-sweep brush tail: a fat cylinder of stiff bristles on a stem, with its end knob on top.
  path(
    b,
    [
      [30, 49],
      [41, 49],
      [47, 44],
      [48, 32],
    ],
    DARK[1],
    3,
  );
  for (let y = 8; y < 33; y++) {
    const tip = y % 3 === 0 ? 0 : y % 3 === 1 ? 2 : 1,
      w = (y < 11 || y > 29 ? 5 : 7) + tip;
    rect(b, 49 - w, y, w, 1, y % 3 === 2 ? SMOKE[0] : SMOKE[1]);
    rect(b, 49, y, w, 1, y % 3 === 2 ? DARK[1] : SMOKE[0]);
  }
  rect(b, 48, 4, 3, 4, DARK[1]);
  ell(b, 49.5, 3.5, 3, 3, [DARK[1], DARK[1]], { seams: false });
  rect(b, 49, 3, 1, 1, SMOKE[1]);
  // Smuts floating off it.
  for (const [x, y] of [
    [36, 4],
    [33, 10],
  ]) {
    rect(b, x, y, 2, 2, SMOKE[1]);
    set(b, x + 1, y + 1, SMOKE[0]);
  }
  const tail = b.p.slice();
  b.p.fill(null);
  // Sitting body, pale bib, white paws.
  ell(b, 25, 44, 11, 10, DARK);
  poly(
    b,
    [
      [18, 37],
      [32, 37],
      [29, 43],
      [27, 42],
      [25, 47],
      [23, 42],
      [21, 43],
    ],
    PALE[1],
  );
  for (const x of [19, 31]) {
    ell(b, x, 52, 4.5, 3, DARK);
    rect(b, x - 3, 53, 6, 2, PALE[1]);
  }
  // Big ears.
  poly(
    b,
    [
      [9, 25],
      [7, 6],
      [21, 17],
    ],
    DARK[1],
  );
  poly(
    b,
    [
      [11, 21],
      [10, 11],
      [17, 17],
    ],
    EMBER[0],
  );
  poly(
    b,
    [
      [41, 25],
      [43, 6],
      [29, 17],
    ],
    DARK[0],
  );
  poly(
    b,
    [
      [39, 21],
      [40, 11],
      [33, 17],
    ],
    EMBER[0],
  );
  // Head with cheek tufts.
  poly(
    b,
    [
      [12, 26],
      [4, 35],
      [14, 36],
    ],
    DARK[1],
  );
  poly(
    b,
    [
      [38, 26],
      [46, 35],
      [36, 36],
    ],
    DARK[0],
  );
  ell(b, 25, 27, 15, 12, DARK);
  poly(
    b,
    [
      [16, 31],
      [34, 31],
      [27, 40],
      [23, 40],
    ],
    PALE[1],
  );
  poly(
    b,
    [
      [29, 31],
      [34, 31],
      [27, 40],
      [25, 40],
    ],
    PALE[0],
  );
  ember(b, 15, 24, 5, 7);
  ember(b, 31, 24, 5, 7);
  rect(b, 23, 31, 4, 2, INK);
  path(
    b,
    [
      [22, 35],
      [24, 36],
      [26, 36],
      [28, 35],
    ],
    INK,
  );
  rect(b, 12, 32, 3, 2, BLUSH);
  rect(b, 36, 32, 3, 2, BLUSH);
  // Sit the kit a little left of its brush.
  b.p = tail.map((c, i) => (i % 58 < 55 && b.p[i + 3]) || c);
  return b;
}

function smogre() {
  const b = buf();
  // Smoke: a great rolling mane and a tail plume, lit embers inside.
  const puff = (x: number, y: number, r: number) => ell(b, x, y, r, r, SMOKE);
  for (const [x, y, r] of [
    [48, 45, 7],
    [50, 35, 6.5],
    [47, 27, 5],
    [51, 20, 4],
    [49, 13, 3],
  ])
    puff(x, y, r);
  for (const [x, y, r] of [
    [10, 30, 8],
    [48, 30, 6],
    [9, 20, 6.5],
    [45, 18, 7],
    [15, 12, 6],
    [40, 10, 6],
    [23, 8, 6.5],
    [33, 7, 7],
    [13, 39, 6],
    [43, 39, 6],
  ])
    puff(x, y, r);
  // Licks of flame out of the smoke.
  const flame = (x: number, y: number, h: number, d: number) => {
    poly(
      b,
      [
        [x - 4, y],
        [x - 3, y - h * 0.5],
        [x + d, y - h],
        [x + 1, y - h * 0.5],
        [x + 4, y - h * 0.6],
        [x + 4, y],
      ],
      EMBER[1],
    );
    poly(
      b,
      [
        [x - 2, y],
        [x + d * 0.3, y - h * 0.55],
        [x + 2, y],
      ],
      FLAME,
    );
  };
  flame(10, 15, 11, -3);
  flame(46, 13, 10, 3);
  flame(51, 12, 8, 1);
  // Long forelegs, planted wide.
  for (const [x, r] of [
    [13, DARK],
    [36, DARK],
  ] as [number, string[]][]) {
    poly(
      b,
      [
        [x + 1, 36],
        [x + 9, 36],
        [x + 8, 52],
        [x + 1, 52],
      ],
      r[1],
    );
    rect(b, x + 6, 38, 3, 14, r[0]);
    ell(b, x + 4, 52, 6, 3.5, r);
    for (const i of [0, 4, 7]) rect(b, x + i, 53, 2, 2, PALE[1]);
  }
  // Chest with a glowing heart of coals.
  ell(b, 29, 37, 12, 11, DARK);
  poly(
    b,
    [
      [21, 33],
      [37, 33],
      [34, 38],
      [36, 40],
      [32, 42],
      [29, 49],
      [26, 42],
      [22, 40],
      [24, 38],
    ],
    EMBER[0],
  );
  poly(
    b,
    [
      [24, 33],
      [34, 33],
      [31, 38],
      [32, 40],
      [29, 45],
      [26, 40],
      [27, 38],
    ],
    EMBER[1],
  );
  // Tall ears, narrow wolf head with a long muzzle.
  poly(
    b,
    [
      [17, 19],
      [12, 1],
      [27, 13],
    ],
    DARK[1],
  );
  poly(
    b,
    [
      [18, 15],
      [15, 6],
      [23, 13],
    ],
    EMBER[0],
  );
  poly(
    b,
    [
      [41, 19],
      [46, 1],
      [31, 13],
    ],
    DARK[0],
  );
  poly(
    b,
    [
      [40, 15],
      [43, 6],
      [35, 13],
    ],
    EMBER[0],
  );
  poly(
    b,
    [
      [19, 12],
      [39, 12],
      [44, 21],
      [50, 28],
      [40, 28],
      [35, 32],
      [33, 37],
      [25, 37],
      [23, 32],
      [18, 28],
      [8, 28],
      [14, 21],
    ],
    DARK[1],
  );
  poly(
    b,
    [
      [39, 12],
      [44, 21],
      [50, 28],
      [40, 28],
      [35, 32],
      [33, 37],
      [29, 37],
      [33, 31],
      [39, 24],
    ],
    DARK[0],
  );
  poly(
    b,
    [
      [23, 27],
      [35, 27],
      [33, 36],
      [25, 36],
    ],
    PALE[1],
  );
  poly(
    b,
    [
      [32, 27],
      [35, 27],
      [33, 36],
      [30, 36],
    ],
    PALE[0],
  );
  ember(b, 19, 20, 6, 4);
  ember(b, 33, 20, 6, 4);
  line(b, 17, 17, 24, 19, INK, 2);
  line(b, 40, 17, 33, 19, INK, 2);
  rect(b, 26, 28, 6, 3, INK);
  path(
    b,
    [
      [24, 32],
      [27, 34],
      [31, 34],
      [34, 32],
    ],
    INK,
  );
  return b;
}

/* Pilfer: a sly raccoon peering sideways, a knotted sack slung over one shoulder. */
function pilfer() {
  const b = buf();
  // Ringed tail.
  const seg: [number, number, number, string[]][] = [
    [16, 48, 5.5, COON],
    [10, 45, 5.5, MASK],
    [7, 39, 5.5, COON],
    [7, 33, 5, MASK],
    [9, 28, 4, COON],
  ];
  for (const [x, y, r, c] of seg) ell(b, x, y, r, r, c);
  // The sack behind the shoulder: bulging, tied off, loot poking out.
  ell(b, 43, 29, 14, 15, SACK);
  poly(
    b,
    [
      [38, 16],
      [34, 6],
      [40, 10],
      [43, 5],
      [46, 11],
      [52, 8],
      [46, 17],
    ],
    SACK[1],
  );
  rect(b, 38, 14, 10, 3, GOLD[1]);
  ell(b, 48, 31, 4, 4, GOLD, { seams: false });
  rect(b, 47, 30, 2, 2, FLAME);
  // Crouched body and feet.
  ell(b, 26, 43, 11, 10, COON);
  ell(b, 25, 45, 6.5, 7, PALE, { seams: false });
  for (const x of [18, 34]) {
    ell(b, x, 52, 5.5, 3, MASK);
  }
  // Paws: one gripping the sack's neck, one sneaking a coin.
  path(
    b,
    [
      [32, 40],
      [38, 33],
      [40, 19],
    ],
    COON[0],
    4,
  );
  ell(b, 42, 18, 3.5, 3.5, MASK);
  // Head: wide, pointed cheeks.
  poly(
    b,
    [
      [9, 18],
      [9, 6],
      [20, 13],
    ],
    COON[1],
  );
  poly(
    b,
    [
      [11, 15],
      [11, 10],
      [16, 13],
    ],
    MASK[0],
  );
  poly(
    b,
    [
      [39, 18],
      [39, 6],
      [28, 13],
    ],
    COON[0],
  );
  poly(
    b,
    [
      [37, 15],
      [37, 10],
      [32, 13],
    ],
    MASK[0],
  );
  ell(b, 24, 23, 15, 12, COON);
  poly(
    b,
    [
      [11, 23],
      [3, 31],
      [14, 31],
    ],
    COON[1],
  );
  poly(
    b,
    [
      [37, 23],
      [45, 31],
      [34, 31],
    ],
    COON[0],
  );
  // Mask, pale brows and muzzle.
  poly(
    b,
    [
      [9, 22],
      [14, 18],
      [21, 20],
      [24, 24],
      [27, 20],
      [34, 18],
      [39, 22],
      [36, 29],
      [28, 29],
      [24, 26],
      [20, 29],
      [12, 29],
    ],
    MASK[0],
  );
  line(b, 13, 16, 20, 18, PALE[1], 2);
  line(b, 34, 16, 27, 18, PALE[1], 2);
  ell(b, 24, 30.5, 7, 4.5, PALE, { seams: false });
  for (const x of [14, 29]) {
    rect(b, x, 22, 5, 4, PALE[1]);
    rect(b, x + 2, 22, 3, 4, INK);
    set(b, x + 2, 22, WHITE);
  }
  rect(b, 22, 28, 4, 2, INK);
  path(
    b,
    [
      [21, 32],
      [24, 33],
      [27, 32],
      [29, 31],
    ],
    INK,
  );
  ell(b, 19, 42, 4, 3.5, MASK);
  ell(b, 18, 39, 3, 3, GOLD, { seams: false });
  rect(b, 17, 38, 2, 2, FLAME);
  return b;
}

/* Backs: 58x50, seen from behind and facing right. */
const back = () => buf(58, 50);

function tinpanBack() {
  const b = back();
  // Legs, then the crab's broad back running off the bottom.
  for (const s of [-1, 1])
    path(
      b,
      [
        [29 + s * 14, 43],
        [29 + s * 23, 42],
        [29 + s * 25, 49],
      ],
      CORAL[0],
      3,
    );
  ell(b, 29, 47, 19, 15, CORAL);
  // Claws, one held up.
  const claw = (x: number, y: number, d: number) => {
    ell(b, x, y, 8, 8, CORAL);
    for (let j = -9; j < 0; j++)
      for (let i = -4; i <= 4; i++)
        if (Math.abs(i) <= -j / 2.5 - 0.3) set2(b, x + i + d, y + j + 1);
  };
  bar(b, 14, 44, 9, 39, 5, CORAL);
  bar(b, 44, 44, 49, 40, 5, CORAL);
  claw(8, 35, -1);
  claw(49, 37, 1);
  // The pan, handle out to the upper left.
  bar(b, 17, 19, 6, 8, 6, TIN);
  ell(b, 5, 7, 4.5, 4.5, TIN);
  rect(b, 4, 6, 3, 3, INK);
  poly(
    b,
    [
      [12, 13],
      [46, 13],
      [43, 34],
      [39, 37],
      [19, 37],
      [15, 34],
    ],
    TIN[1],
  );
  poly(
    b,
    [
      [38, 13],
      [46, 13],
      [43, 34],
      [39, 37],
      [33, 37],
      [39, 31],
    ],
    TIN[0],
  );
  ell(b, 29, 13, 17, 5, [TIN[1], TIN[1]], { seams: false });
  ell(b, 29, 12.5, 13, 2.8, [TIN[0], TIN[0]], { seams: false });
  rect(b, 19, 19, 2, 6, STEEL[1]);
  rect(b, 15, 33, 28, 3, TIN[0]);
  return b;
}
const set2 = (b: Sprite, x: number, y: number) => {
  if (x >= 0 && y >= 0 && x < b.w && y < b.h) b.p[y * b.w + x] = null;
};

function anvilodonBack() {
  const b = back();
  // Neck, then the anvil head with its horn leading to the right.
  poly(
    b,
    [
      [23, 20],
      [43, 20],
      [44, 36],
      [20, 36],
    ],
    BLUE[0],
  );
  ell(b, 45, 26, 8, 6, BLUE);
  poly(
    b,
    [
      [58, 9],
      [45, 3],
      [8, 3],
      [8, 13],
      [18, 14],
      [21, 19],
      [20, 25],
      [45, 25],
      [44, 19],
      [48, 16],
      [52, 14],
    ],
    BLUE[1],
  );
  poly(
    b,
    [
      [58, 9],
      [45, 13],
      [8, 11],
      [8, 13],
      [18, 14],
      [21, 19],
      [20, 25],
      [25, 25],
      [26, 18],
      [44, 19],
      [48, 16],
      [52, 14],
    ],
    BLUE[0],
  );
  rect(b, 8, 3, 39, 4, STEEL[1]);
  rect(b, 8, 3, 6, 4, STEEL[0]);
  // Broad back and hips.
  ell(b, 31, 47, 24, 18, BLUE);
  ell(b, 9, 47, 8, 11, BLUE);
  ell(b, 51, 47, 8, 11, BLUE);
  // Rock studs on the shoulders and down the spine.
  const stud = (x: number, y: number, k: number) => {
    poly(
      b,
      [
        [x - 5 * k, y + 5 * k],
        [x - 2 * k, y - 4 * k],
        [x + 3 * k, y - 3 * k],
        [x + 5 * k, y + 5 * k],
      ],
      "#98a4bc",
    );
    poly(
      b,
      [
        [x + k, y - 3 * k],
        [x + 3 * k, y - 3 * k],
        [x + 5 * k, y + 5 * k],
        [x, y + 5 * k],
      ],
      "#64708c",
    );
  };
  stud(14, 32, 1.2);
  stud(47, 32, 1.2);
  stud(32, 33, 0.8);
  stud(33, 43, 0.8);
  // Tail swinging round to the old pan handle, ring and all.
  bar(b, 27, 49, 11, 42, 9, BLUE);
  bar(b, 11, 42, 6, 29, 7, TIN);
  ell(b, 7, 25, 5, 5, TIN);
  rect(b, 6, 24, 3, 3, INK);
  return b;
}

function magpikeBack() {
  const b = back();
  // Spoon wing raised on the far side.
  bar(b, 38, 36, 49, 26, 5, PIED);
  ell(b, 51, 22, 4.5, 6, STEEL, { rot: 0.5, seams: false });
  // Head, crest of fork tines, beak and ring poking past on the right.
  poly(
    b,
    [
      [31, 11],
      [29, 1],
      [35, 8],
      [39, 0],
      [41, 8],
      [48, 3],
      [44, 13],
    ],
    TEAL[1],
  );
  poly(
    b,
    [
      [44, 17],
      [57, 22],
      [43, 25],
    ],
    BEAK[1],
  );
  poly(
    b,
    [
      [57, 22],
      [43, 22],
      [43, 25],
    ],
    BEAK[0],
  );
  ell(b, 53, 27, 3.5, 3.5, GOLD, { seams: false });
  ell(b, 53, 27, 1.5, 1.5, ["#fff6e4", WHITE], { seams: false });
  ell(b, 37, 18, 11.5, 11, PIED);
  // Back, white shoulder patches, teal flight feathers.
  ell(b, 31, 42, 16, 17, PIED);
  ell(b, 24, 35, 7, 5, PALE_PIED, { rot: -0.6, seams: false });
  ell(b, 40, 35, 7, 5, PALE_PIED, { rot: 0.6, seams: false });
  poly(
    b,
    [
      [38, 37],
      [45, 40],
      [43, 50],
      [36, 50],
    ],
    TEAL[1],
  );
  poly(
    b,
    [
      [41, 45],
      [45, 40],
      [43, 50],
      [40, 50],
    ],
    TEAL[0],
  );
  // Folded fork wing out to the left.
  poly(
    b,
    [
      [20, 31],
      [25, 38],
      [17, 47],
      [6, 46],
      [11, 38],
    ],
    PIED[0],
  );
  poly(
    b,
    [
      [19, 34],
      [23, 38],
      [16, 45],
      [10, 44],
    ],
    TEAL[1],
  );
  for (const k of [0, 4, 8])
    line(b, 13 - k * 0.3, 40 + k * 0.8, 1, 43 + k, STEEL[k === 8 ? 0 : 1], 2);
  // Long tail cocked high, the knife lying along it.
  poly(
    b,
    [
      [31, 50],
      [13, 12],
      [1, 2],
      [0, 13],
      [4, 16],
      [4, 25],
      [10, 28],
      [18, 50],
    ],
    TEAL[0],
  );
  poly(
    b,
    [
      [31, 50],
      [13, 12],
      [1, 2],
      [6, 17],
      [24, 50],
    ],
    TEAL[1],
  );
  bar(b, 19, 41, 15, 33, 5, ["#5c3c3c", "#a87050"]);
  line(b, 13, 31, 17, 30, GOLD[1], 2);
  poly(
    b,
    [
      [16, 31],
      [5, 9],
      [8, 22],
      [13, 32],
    ],
    STEEL[1],
  );
  poly(
    b,
    [
      [13, 32],
      [8, 22],
      [5, 9],
      [9, 26],
    ],
    STEEL[0],
  );
  return b;
}

function sootkitBack() {
  const b = back(),
    BODY = ["#382838", "#584458"];
  // Haunches: darker than the head so the two part.
  ell(b, 37, 48, 15, 16, BODY);
  ell(b, 26, 50, 7, 9, BODY);
  ell(b, 49, 50, 7, 9, BODY);
  // Big ears, pale cheek tufts and the round head.
  poly(
    b,
    [
      [26, 21],
      [24, 1],
      [39, 13],
    ],
    DARK[1],
  );
  poly(
    b,
    [
      [28, 15],
      [27, 7],
      [34, 13],
    ],
    DARK[0],
  );
  poly(
    b,
    [
      [53, 21],
      [56, 1],
      [42, 13],
    ],
    DARK[0],
  );
  poly(
    b,
    [
      [28, 23],
      [20, 34],
      [33, 33],
    ],
    PALE[1],
  );
  poly(
    b,
    [
      [51, 23],
      [57, 32],
      [47, 33],
    ],
    PALE[0],
  );
  ell(b, 40, 23, 14, 12.5, DARK);
  // A tuft on the crown.
  poly(
    b,
    [
      [36, 12],
      [38, 6],
      [40, 11],
      [43, 7],
      [43, 12],
    ],
    DARK[1],
  );
  // Sweep's brush tail: stem from the rump, the brush held well clear of the head.
  path(
    b,
    [
      [35, 49],
      [25, 50],
      [14, 47],
      [9, 40],
    ],
    DARK[1],
    4,
  );
  for (let y = 10; y < 40; y++) {
    const tip = y % 3 === 0 ? 0 : y % 3 === 1 ? 2 : 1,
      w = (y < 13 || y > 36 ? 6 : 8) + tip;
    rect(b, 10 - w, y, w, 1, y % 3 === 2 ? SMOKE[0] : PALE[0]);
    rect(b, 10, y, w, 1, y % 3 === 2 ? DARK[0] : SMOKE[0]);
  }
  rect(b, 8, 5, 4, 5, DARK[1]);
  ell(b, 10, 5, 3.5, 3.5, [DARK[1], DARK[1]], { seams: false });
  rect(b, 9, 3, 2, 1, SMOKE[1]);
  for (const [x, y] of [
    [2, 3],
    [18, 4],
  ]) {
    rect(b, x, y, 2, 2, SMOKE[1]);
    set(b, x + 1, y + 1, SMOKE[0]);
  }
  return b;
}

function smogreBack() {
  const b = back(),
    COAT = ["#382838", "#5c465c"];
  const puff = (x: number, y: number, r: number) => ell(b, x, y, r, r, SMOKE);
  const flame = (x: number, y: number, h: number, d: number) => {
    poly(
      b,
      [
        [x - 4, y],
        [x - 3, y - h * 0.5],
        [x + d, y - h],
        [x + 1, y - h * 0.5],
        [x + 4, y - h * 0.6],
        [x + 4, y],
      ],
      EMBER[1],
    );
    poly(
      b,
      [
        [x - 2, y],
        [x + d * 0.3, y - h * 0.55],
        [x + 2, y],
      ],
      FLAME,
    );
  };
  // Smoke mane billowing out behind both shoulders, with flames licking off it.
  flame(9, 19, 12, -3);
  flame(20, 13, 10, 2);
  flame(52, 29, 11, 3);
  for (const [x, y, r] of [
    [22, 18, 7],
    [13, 23, 7],
    [8, 32, 7],
    [20, 28, 9],
    [47, 31, 6.5],
    [51, 38, 6.5],
  ])
    puff(x, y, r);
  // Neck and shoulders in one wolf shape, with a shaggy ruff edge, narrow enough to let the smoke show.
  shape2(
    b,
    [
      [28, 21],
      [45, 21],
      [46, 28],
      [49, 31],
      [46, 33],
      [49, 38],
      [46, 39],
      [50, 46],
      [52, 56],
      [14, 56],
      [16, 43],
      [21, 38],
      [18, 34],
      [25, 32],
      [23, 28],
      [28, 27],
    ],
    COAT,
  );
  // Wolf head in three-quarter from behind: tall ears, long muzzle clear of the smoke.
  poly(
    b,
    [
      [43, 11],
      [57, 18],
      [57, 22],
      [50, 23],
      [44, 27],
    ],
    DARK[1],
  );
  poly(
    b,
    [
      [46, 23],
      [57, 22],
      [50, 26],
      [44, 27],
    ],
    DARK[0],
  );
  poly(
    b,
    [
      [26, 15],
      [24, 0],
      [36, 9],
    ],
    DARK[1],
  );
  poly(
    b,
    [
      [41, 9],
      [50, 0],
      [48, 16],
    ],
    DARK[0],
  );
  ell(b, 37, 17, 12, 10.5, DARK);
  // A crooked seam of embers cracking down the spine, and stray sparks.
  path(
    b,
    [
      [35, 29],
      [32, 33],
      [35, 36],
      [31, 41],
      [34, 44],
      [32, 50],
    ],
    EMBER[0],
    3,
  );
  path(
    b,
    [
      [36, 30],
      [33, 34],
      [36, 37],
      [32, 42],
      [35, 45],
    ],
    EMBER[1],
  );
  path(
    b,
    [
      [31, 41],
      [27, 43],
    ],
    EMBER[0],
  );
  for (const [x, y] of [
    [24, 45],
    [42, 39],
    [40, 48],
  ]) {
    rect(b, x, y, 2, 2, EMBER[1]);
    set(b, x, y, FLAME);
  }
  // Smoke tail plume curling up in front, apart from the mane.
  for (const [x, y, r] of [
    [17, 52, 5],
    [10, 50, 5.5],
    [6, 45, 4.5],
  ])
    puff(x, y, r);
  flame(6, 42, 7, 2);
  return b;
}
// A polygon in one light: shaded where the shape ends down and right.
function shape2(b: Sprite, pts: [number, number][], [s, c]: string[]) {
  const m = buf(b.w, 64);
  poly(m, pts, s);
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) if (get(m, x, y)) set(b, x, y, get(m, x + 4, y + 4) ? c : s);
}

function pilferBack() {
  const b = back();
  // Crouched back.
  ell(b, 35, 46, 15, 15, COON);
  // Wide head, pointed ears and cheeks, a corner of the mask showing.
  poly(
    b,
    [
      [25, 13],
      [25, 0],
      [37, 8],
    ],
    COON[1],
  );
  poly(
    b,
    [
      [55, 13],
      [55, 0],
      [43, 8],
    ],
    COON[0],
  );
  poly(
    b,
    [
      [28, 9],
      [28, 4],
      [33, 8],
    ],
    MASK[0],
  );
  poly(
    b,
    [
      [27, 19],
      [19, 28],
      [31, 28],
    ],
    COON[1],
  );
  poly(
    b,
    [
      [50, 19],
      [57, 28],
      [48, 28],
    ],
    COON[0],
  );
  ell(b, 40, 18, 16, 13, COON);
  ell(b, 54.5, 25, 3, 2.2, PALE, { seams: false });
  // The sack, slung over the near shoulder.
  ell(b, 15, 35, 15, 17, SACK);
  poly(
    b,
    [
      [10, 20],
      [4, 8],
      [12, 13],
      [15, 5],
      [19, 13],
      [26, 8],
      [20, 21],
    ],
    SACK[1],
  );
  rect(b, 10, 18, 11, 3, GOLD[1]);
  ell(b, 9, 37, 4.5, 4.5, GOLD, { seams: false });
  rect(b, 8, 36, 2, 2, FLAME);
  path(
    b,
    [
      [39, 36],
      [30, 31],
      [18, 19],
    ],
    COON[0],
    5,
  );
  ell(b, 19, 20, 4, 4, MASK);
  // Ringed tail curling up in front.
  const seg: [number, number, number, string[]][] = [
    [34, 51, 7, ["#98a0b0", "#d8c4cc"]],
    [41, 49, 7.5, MASK],
    [47, 43, 7, ["#98a0b0", "#d8c4cc"]],
    [50, 36, 6, MASK],
    [50, 30, 4.5, ["#98a0b0", "#d8c4cc"]],
  ];
  for (const [x, y, r, c] of seg) ell(b, x, y, r, r, c);
  return b;
}

export const SHEETS = {
  tinpan: () => sheet("creatures", [[tinpan(), tinpanBack()]]),
  anvilodon: () => sheet("creatures", [[anvilodon(), anvilodonBack()]]),
  magpike: () => sheet("creatures", [[magpike(), magpikeBack()]]),
  sootkit: () => sheet("creatures", [[sootkit(), sootkitBack()]]),
  smogre: () => sheet("creatures", [[smogre(), smogreBack()]]),
  pilfer: () => sheet("creatures", [[pilfer(), pilferBack()]]),
};
