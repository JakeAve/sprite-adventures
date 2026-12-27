// The Snout line, the Think line, Cragant and Twiggard.
import {
  INK,
  buf,
  set,
  rect,
  blit,
  line,
  path,
  poly,
  ell,
  eye,
  flip,
  mirror,
  sheet,
  type Sprite,
  type Pt,
} from "../lib.ts";

const HIDE = ["#d8707c", "#f8a0a4"],
  SNOUT = ["#c05068", "#e87c8c"],
  PATCH = ["#6c3c34", "#985c48"],
  HOOF = ["#5c3c3c", "#7c5044"];
const BLADE = ["#8ca4c0", "#e0ecf4"],
  CREAM = ["#e8c49c", "#fff0d4"],
  MINT = ["#48b4a0", "#a0ecd0"],
  DEEP = ["#17605e", "#258a80"];
const GOLD = ["#c88820", "#f0b430"],
  ROCK = ["#64708c", "#98a4bc"],
  GEM = ["#6c3c9c", "#a86cd8"],
  WOOD = ["#845034", "#b87c4c"];
const RED = ["#a83030", "#e0503c"],
  STRAW = ["#d89020", "#ffd458"],
  BLUSH = "#e0606c";

/* Snout line: the same disc nose, leaf ears and brown patches; the boar grows a plough. */
const snout = (b: Sprite, x: number, y: number, rx: number, ry: number) => {
  ell(b, x, y, rx, ry, SNOUT, { seams: false });
  ell(b, x, y - 1, rx - 1.5, ry - 1.5, [HIDE[0], HIDE[1]], { seams: false });
  for (const d of [-rx * 0.45, rx * 0.45 - 1]) rect(b, x + d, y - 2, 2, 3, PATCH[0]);
};

function snoutruff() {
  const b = buf();
  // Curly tail.
  path(
    b,
    [
      [41, 40],
      [47, 38],
      [49, 33],
      [45, 31],
      [43, 34],
      [46, 36],
    ],
    SNOUT[0],
    2,
  );
  for (const x of [19, 34]) {
    rect(b, x, 49, 6, 5, HIDE[0]);
    rect(b, x, 52, 6, 2, HOOF[0]);
  }
  ell(b, 31, 42, 14, 10, HIDE);
  ell(b, 39, 39, 6, 5, PATCH, { seams: false });
  for (const x of [15, 29]) {
    rect(b, x, 49, 6, 5, HIDE[1]);
    rect(b, x, 52, 6, 2, HOOF[1]);
  }
  // Ears: one pink, one patched.
  ell(b, 26, 33, 14, 12, HIDE);
  ell(b, 33, 29, 6, 6.5, PATCH, { seams: false });
  poly(
    b,
    [
      [22, 22],
      [14, 18],
      [8, 22],
      [6, 34],
      [11, 33],
      [14, 27],
      [19, 26],
    ],
    HIDE[1],
  );
  poly(
    b,
    [
      [14, 22],
      [9, 23],
      [6, 34],
      [11, 33],
      [14, 27],
    ],
    SNOUT[0],
  );
  poly(
    b,
    [
      [29, 21],
      [38, 18],
      [44, 22],
      [47, 34],
      [41, 32],
      [37, 27],
      [32, 25],
    ],
    PATCH[1],
  );
  poly(
    b,
    [
      [38, 22],
      [44, 22],
      [47, 34],
      [41, 32],
      [37, 27],
    ],
    PATCH[0],
  );
  eye(b, 18, 28, 3, 5);
  eye(b, 31, 28, 3, 5);
  snout(b, 25.5, 38, 7, 5);
  path(
    b,
    [
      [22, 43],
      [24, 44],
      [27, 44],
      [29, 43],
    ],
    INK,
  );
  rect(b, 14, 36, 3, 2, BLUSH);
  rect(b, 35, 36, 3, 2, BLUSH);
  // The truffle it has just dug up.
  ell(b, 48, 50, 6, 4.5, ["#44302c", "#6c4c40"]);
  for (const [x, y] of [
    [46, 48],
    [50, 49],
    [48, 52],
  ])
    set(b, x, y, CREAM[0]);
  return b;
}

function tillusk() {
  const b = buf();
  // Bristle ridge along a high hump.
  poly(
    b,
    [
      [14, 23],
      [14, 11],
      [19, 14],
      [20, 4],
      [25, 10],
      [29, 0],
      [33, 10],
      [38, 4],
      [39, 14],
      [44, 11],
      [44, 23],
    ],
    PATCH[1],
  );
  poly(
    b,
    [
      [29, 0],
      [33, 10],
      [38, 4],
      [39, 14],
      [44, 11],
      [44, 23],
      [29, 23],
    ],
    PATCH[0],
  );
  for (const x of [13, 37]) {
    rect(b, x, 44, 9, 10, HIDE[0]);
    rect(b, x, 51, 9, 3, HOOF[0]);
  }
  ell(b, 29, 27, 17, 18, HIDE);
  ell(b, 40, 21, 6, 7, PATCH, { seams: false });
  ell(b, 16, 31, 4, 5, PATCH, { seams: false });
  for (const x of [19, 31]) {
    rect(b, x, 46, 9, 8, HIDE[1]);
    rect(b, x, 51, 9, 3, HOOF[1]);
  }
  poly(
    b,
    [
      [21, 24],
      [11, 10],
      [14, 29],
    ],
    HIDE[1],
  );
  poly(
    b,
    [
      [19, 23],
      [13, 15],
      [16, 26],
    ],
    SNOUT[0],
  );
  poly(
    b,
    [
      [37, 24],
      [47, 10],
      [44, 29],
    ],
    PATCH[1],
  );
  poly(
    b,
    [
      [39, 23],
      [45, 15],
      [42, 26],
    ],
    PATCH[0],
  );
  ell(b, 29, 32, 14, 12, HIDE);
  ell(b, 35, 28, 5.5, 6, PATCH, { seams: false });
  eye(b, 21, 27, 3, 5);
  eye(b, 34, 27, 3, 5);
  line(b, 18, 23, 25, 26, PATCH[0], 2);
  line(b, 39, 23, 32, 26, PATCH[0], 2);
  // Plough blades: sickle mouldboards from the jaw, sharp points turned up with daylight between them and the body.
  mirror(b, (h) => {
    poly(
      h,
      [
        [26, 42],
        [18, 42],
        [11, 41],
        [8, 36],
        [7, 28],
        [8, 20],
        [3, 12],
        [1, 22],
        [0, 33],
        [2, 43],
        [8, 49],
        [16, 51],
        [23, 48],
        [27, 45],
      ],
      BLADE[1],
    );
    poly(
      h,
      [
        [0, 33],
        [2, 43],
        [8, 49],
        [16, 51],
        [23, 48],
        [27, 45],
        [18, 46],
        [10, 44],
        [4, 39],
      ],
      BLADE[0],
    );
    rect(h, 20, 43, 2, 2, ROCK[0]);
  });
  snout(b, 29, 39, 9, 6.5);
  path(
    b,
    [
      [25, 48],
      [29, 47],
      [33, 48],
    ],
    INK,
  );
  return b;
}

/* Think line: a floating egg with one curl, then an owl that keeps the egg shape and the curl. */
// Spiral curl: rises from (x,y) and winds inwards.
function curl(b: Sprite, x: number, y: number, R: number, w: number) {
  const cx = x + R,
    cy = y - R * 0.6,
    pts: Pt[] = [[x + 1, y + 3]];
  for (let a = Math.PI; a < Math.PI * 3.3; a += 0.2) {
    const r = R * (1 - (a - Math.PI) / (Math.PI * 3.2));
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  path(b, pts, MINT[1], w);
}
const egg = (b: Sprite, cx: number, cy: number, rx: number, ry: number, r: string[]) => {
  ell(b, cx, cy + 2, rx, ry - 2, r);
  ell(b, cx, cy - 2, rx - 1, ry - 1, r, { seams: false });
};

function thinklet() {
  const b = buf();
  curl(b, 27, 15, 8.5, 3);
  egg(b, 29, 31, 13, 17, MINT);
  // Little hands held apart from the shell.
  ell(b, 12, 36, 3.5, 3, MINT);
  ell(b, 46, 36, 3.5, 3, MINT);
  eye(b, 21, 27, 4, 6);
  eye(b, 33, 27, 4, 6);
  path(
    b,
    [
      [26, 36],
      [28, 38],
      [30, 38],
      [32, 36],
    ],
    INK,
  );
  rect(b, 18, 34, 3, 2, "#f49c9c");
  rect(b, 37, 34, 3, 2, "#f49c9c");
  // Pebbles held up by thought.
  for (const [x, y, r] of [
    [20, 52, 2],
    [29, 53, 2.5],
    [39, 52, 2],
  ])
    ell(b, x, y, r, 1.8, MINT, { seams: false });
  return b;
}

function quillmind() {
  const b = buf();
  // Raised wings, cream-tipped flight feathers.
  mirror(b, (h) => {
    poly(
      h,
      [
        [20, 27],
        [11, 26],
        [1, 30],
        [4, 34],
        [1, 39],
        [7, 40],
        [5, 46],
        [12, 44],
        [13, 50],
        [22, 43],
      ],
      DEEP[1],
    );
    poly(
      h,
      [
        [20, 34],
        [5, 46],
        [12, 44],
        [13, 50],
        [22, 43],
      ],
      DEEP[0],
    );
    for (const [x0, y0, x, y] of [
      [9, 31, 1, 30],
      [10, 37, 1, 39],
      [12, 41, 5, 46],
      [16, 43, 13, 49],
    ])
      line(h, x0, y0, x, y, MINT[1], 2);
  });
  for (const x of [22, 32]) {
    rect(b, x, 49, 4, 4, GOLD[0]);
    rect(b, x - 1, 52, 6, 2, GOLD[1]);
  }
  egg(b, 29, 32, 14, 20, DEEP);
  ell(b, 29, 41, 9, 9, CREAM, { seams: false });
  for (const [x, y] of [
    [24, 39],
    [32, 39],
    [28, 43],
    [24, 46],
    [32, 46],
  ])
    path(
      b,
      [
        [x, y],
        [x + 1, y + 1],
        [x + 2, y],
      ],
      DEEP[1],
    );
  // Face discs.
  ell(b, 23, 26, 7, 7, CREAM, { seams: false });
  ell(b, 35, 26, 7, 7, CREAM, { seams: false });
  eye(b, 21, 24, 4, 6);
  eye(b, 33, 24, 4, 6);
  poly(
    b,
    [
      [26, 30],
      [32, 30],
      [29, 36],
    ],
    GOLD[1],
  );
  poly(
    b,
    [
      [29, 30],
      [32, 30],
      [29, 36],
    ],
    GOLD[0],
  );
  // Quill-pen brows: nib between the eyes, long barbed feather sweeping out past the head.
  mirror(b, (h) => {
    poly(
      h,
      [
        [23, 18],
        [16, 11],
        [9, 9],
        [1, 2],
        [3, 9],
        [6, 10],
        [5, 13],
        [10, 14],
        [10, 17],
        [16, 17],
        [22, 22],
      ],
      CREAM[1],
    );
    poly(
      h,
      [
        [1, 2],
        [3, 9],
        [6, 10],
        [5, 13],
        [10, 14],
        [10, 17],
        [16, 17],
        [22, 22],
        [16, 14],
        [9, 10],
      ],
      CREAM[0],
    );
    poly(
      h,
      [
        [1, 2],
        [12, 9],
        [10, 14],
        [5, 13],
        [6, 10],
        [3, 9],
      ],
      "#48588c",
    );
    line(h, 3, 4, 23, 20, INK);
    poly(
      h,
      [
        [22, 18],
        [28, 23],
        [22, 22],
      ],
      GOLD[1],
    );
  });
  curl(b, 28, 12, 6, 2);
  return b;
}

/* Cragant: a horned beetle hauling a split geode on its back. */
function cragant() {
  const b = buf();
  const leg = (pts: Pt[], c: string) => {
    path(b, pts, c, 4);
    const [x, y] = pts[pts.length - 1];
    rect(b, x - 1, y + 3, 7, 2, c);
  };
  // Far legs, short and thick.
  leg(
    [
      [40, 42],
      [47, 44],
      [49, 49],
    ],
    ROCK[0],
  );
  leg(
    [
      [24, 42],
      [26, 49],
    ],
    ROCK[0],
  );
  // Lumpy, lopsided stone rind.
  poly(
    b,
    [
      [13, 28],
      [12, 19],
      [18, 16],
      [19, 9],
      [27, 8],
      [32, 2],
      [43, 4],
      [46, 10],
      [54, 13],
      [53, 22],
      [57, 28],
      [53, 39],
      [44, 45],
      [24, 44],
    ],
    ROCK[1],
  );
  poly(
    b,
    [
      [54, 13],
      [53, 22],
      [57, 28],
      [53, 39],
      [44, 45],
      [24, 44],
      [40, 39],
      [50, 30],
    ],
    ROCK[0],
  );
  for (const [x, y] of [
    [16, 20],
    [24, 11],
    [36, 5],
    [52, 31],
    [46, 39],
  ])
    rect(b, x, y, 3, 2, x > 40 ? ROCK[1] : ROCK[0]);
  // Broken-open face: jagged pale lip round a hollow of uneven crystals.
  poly(
    b,
    [
      [20, 22],
      [24, 13],
      [31, 14],
      [36, 8],
      [44, 10],
      [50, 18],
      [47, 24],
      [51, 31],
      [42, 37],
      [30, 34],
      [22, 31],
    ],
    CREAM[1],
  );
  poly(
    b,
    [
      [23, 22],
      [26, 16],
      [32, 17],
      [37, 11],
      [43, 13],
      [47, 19],
      [44, 24],
      [47, 30],
      [41, 34],
      [31, 31],
      [25, 29],
    ],
    GEM[0],
  );
  for (const pts of [
    [
      [24, 28],
      [27, 17],
      [31, 29],
    ],
    [
      [29, 30],
      [38, 12],
      [38, 31],
    ],
    [
      [37, 32],
      [46, 20],
      [42, 33],
    ],
    [
      [31, 20],
      [33, 18],
      [36, 26],
    ],
  ] as Pt[][])
    poly(b, pts, GEM[1]);
  // Two shards breaking out of the top.
  for (const [x, y, u, v] of [
    [23, 13, 17, 1],
    [46, 11, 56, 2],
  ]) {
    poly(
      b,
      [
        [x - 3, y + 1],
        [u, v],
        [x + 4, y + 2],
      ],
      GEM[1],
    );
    poly(
      b,
      [
        [x + 1, y + 1],
        [u, v],
        [x + 4, y + 2],
      ],
      GEM[0],
    );
  }
  // Near legs.
  leg(
    [
      [10, 43],
      [5, 45],
      [3, 49],
    ],
    ROCK[1],
  );
  leg(
    [
      [31, 43],
      [36, 45],
      [37, 49],
    ],
    ROCK[1],
  );
  // Head with a big forked horn.
  ell(b, 19, 39, 13, 11, ROCK);
  poly(
    b,
    [
      [15, 31],
      [12, 22],
      [5, 17],
      [4, 11],
      [9, 15],
      [13, 16],
      [14, 9],
      [18, 16],
      [19, 24],
      [22, 30],
    ],
    CREAM[1],
  );
  poly(
    b,
    [
      [19, 24],
      [22, 30],
      [15, 31],
      [18, 29],
    ],
    CREAM[0],
  );
  eye(b, 11, 36, 4, 5);
  eye(b, 23, 36, 4, 5);
  path(
    b,
    [
      [16, 45],
      [18, 46],
      [20, 46],
      [22, 45],
    ],
    INK,
  );
  rect(b, 8, 42, 3, 2, "#f49c9c");
  rect(b, 27, 42, 3, 2, "#f49c9c");
  return b;
}

/* Twiggard: a scarecrow of bound sticks, standing stiffly as if it were a tree. */
function twiggard() {
  const b = buf();
  const stick = (pts: Pt[], w = 3) => {
    path(b, pts, WOOD[1], w);
    const [x, y] = pts[0],
      [u, v] = pts[pts.length - 1];
    line(b, x + 1, y + w - 1, u + 1, v + w - 1, WOOD[0]);
  };
  // Splayed root-stick legs and body bundle.
  stick([
    [26, 38],
    [21, 47],
    [15, 52],
  ]);
  stick([
    [30, 38],
    [35, 47],
    [41, 52],
  ]);
  stick([
    [28, 40],
    [28, 52],
  ]);
  for (const [x, d] of [
    [24, 0],
    [28, 1],
    [32, 0],
  ])
    stick(
      [
        [x, 26],
        [x + (x - 28) * 0.4, 42 + d],
      ],
      3,
    );
  // Arms held out, forked twig fingers.
  stick([
    [26, 30],
    [14, 27],
    [6, 29],
  ]);
  stick([
    [31, 30],
    [42, 26],
    [50, 27],
  ]);
  for (const pts of [
    [
      [8, 28],
      [3, 21],
    ],
    [
      [6, 29],
      [0, 30],
    ],
    [
      [8, 29],
      [4, 36],
    ],
    [
      [13, 27],
      [11, 20],
    ],
    [
      [49, 27],
      [55, 21],
    ],
    [
      [50, 28],
      [56, 31],
    ],
    [
      [48, 27],
      [51, 35],
    ],
    [
      [43, 26],
      [44, 19],
    ],
  ] as Pt[][])
    stick(pts, 2);
  // Straw bursting at the cuffs and the waist.
  for (const [x, d] of [
    [13, -1],
    [43, 1],
  ])
    for (const i of [-2, 2]) line(b, x, 28, x + i * d, 35, STRAW[i < 0 ? 0 : 1], 2);
  poly(
    b,
    [
      [23, 37],
      [35, 37],
      [41, 47],
      [36, 44],
      [33, 49],
      [29, 44],
      [25, 49],
      [22, 44],
      [17, 47],
    ],
    STRAW[1],
  );
  poly(
    b,
    [
      [29, 37],
      [35, 37],
      [41, 47],
      [36, 44],
      [33, 49],
      [29, 44],
    ],
    STRAW[0],
  );
  rect(b, 23, 37, 13, 2, RED[0]);
  // Straw sack head with tufts.
  for (const [x, y] of [
    [14, 17],
    [16, 25],
    [43, 17],
    [41, 25],
  ])
    line(b, 29, 19, x, y, STRAW[x < 29 ? 1 : 0], 2);
  ell(b, 29, 19, 11, 10, STRAW);
  eye(b, 22, 18, 3, 4);
  eye(b, 33, 18, 3, 4);
  path(
    b,
    [
      [25, 24],
      [27, 26],
      [30, 26],
      [33, 24],
    ],
    INK,
  );
  rect(b, 19, 23, 3, 2, "#f07850");
  rect(b, 36, 23, 3, 2, "#f07850");
  // Red scarf with one tail flapping.
  poly(
    b,
    [
      [20, 27],
      [38, 27],
      [37, 32],
      [29, 33],
      [21, 32],
    ],
    RED[1],
  );
  poly(
    b,
    [
      [33, 30],
      [38, 31],
      [47, 40],
      [43, 39],
      [42, 43],
      [32, 33],
    ],
    RED[1],
  );
  poly(
    b,
    [
      [33, 32],
      [42, 43],
      [38, 40],
      [30, 33],
    ],
    RED[0],
  );
  // Floppy red pointed hat.
  poly(
    b,
    [
      [18, 14],
      [23, 4],
      [30, 1],
      [41, 1],
      [46, 8],
      [41, 7],
      [34, 7],
      [39, 14],
    ],
    RED[1],
  );
  poly(
    b,
    [
      [41, 1],
      [46, 8],
      [41, 7],
      [34, 7],
      [39, 14],
      [31, 14],
      [33, 4],
    ],
    RED[0],
  );
  ell(b, 29, 13, 15, 3, RED, { seams: false });
  rect(b, 20, 10, 18, 2, RED[0]);
  return b;
}

/* Backs: seen from behind, facing away to the right, cropped at the waist. */
const back = () => buf(58, 50);

function snoutruffBack() {
  const b = back();
  // Snout disc tip past the far cheek.
  ell(b, 49, 30, 7, 6, SNOUT);
  ell(b, 35, 26, 15, 13, HIDE);
  ell(b, 29, 22, 7, 7.5, PATCH, { seams: false });
  // Ears swap sides from behind: patched on the left, pink on the right.
  poly(
    b,
    [
      [29, 14],
      [18, 8],
      [11, 13],
      [8, 29],
      [15, 29],
      [19, 21],
      [27, 19],
    ],
    PATCH[1],
  );
  poly(
    b,
    [
      [11, 13],
      [8, 29],
      [15, 29],
      [13, 21],
      [18, 11],
    ],
    PATCH[0],
  );
  poly(
    b,
    [
      [37, 15],
      [47, 7],
      [54, 11],
      [57, 27],
      [50, 25],
      [46, 19],
      [40, 18],
    ],
    SNOUT[0],
  );
  poly(
    b,
    [
      [39, 15],
      [47, 9],
      [52, 11],
      [54, 21],
      [50, 22],
      [46, 17],
      [41, 17],
    ],
    HIDE[1],
  );
  ell(b, 26, 50, 23, 17, HIDE);
  ell(b, 37, 44, 8, 6.5, PATCH, { seams: false });
  // Curly tail.
  path(
    b,
    [
      [19, 47],
      [13, 44],
      [10, 39],
      [12, 34],
      [18, 33],
      [21, 37],
      [18, 41],
      [15, 39],
    ],
    SNOUT[0],
    3,
  );
  return b;
}

function tilluskBack() {
  const b = back();
  // Plough blades rising either side of the head.
  poly(
    b,
    [
      [30, 42],
      [44, 40],
      [49, 33],
      [49, 22],
      [45, 11],
      [53, 17],
      [57, 29],
      [55, 40],
      [48, 47],
      [38, 48],
    ],
    BLADE[1],
  );
  poly(
    b,
    [
      [57, 29],
      [55, 40],
      [48, 47],
      [38, 48],
      [34, 44],
      [47, 42],
      [53, 36],
    ],
    BLADE[0],
  );
  poly(
    b,
    [
      [26, 38],
      [14, 35],
      [10, 28],
      [11, 19],
      [17, 9],
      [7, 14],
      [2, 25],
      [3, 36],
      [10, 44],
      [24, 46],
    ],
    BLADE[1],
  );
  poly(
    b,
    [
      [2, 25],
      [3, 36],
      [10, 44],
      [24, 46],
      [22, 42],
      [11, 39],
      [6, 33],
    ],
    BLADE[0],
  );
  ell(b, 33, 22, 13, 12, HIDE);
  poly(
    b,
    [
      [23, 19],
      [16, 7],
      [31, 12],
    ],
    PATCH[0],
  );
  poly(
    b,
    [
      [24, 18],
      [18, 10],
      [29, 13],
    ],
    PATCH[1],
  );
  poly(
    b,
    [
      [40, 13],
      [51, 5],
      [47, 21],
    ],
    HIDE[1],
  );
  poly(
    b,
    [
      [43, 14],
      [49, 8],
      [46, 18],
    ],
    SNOUT[0],
  );
  ell(b, 27, 47, 22, 21, HIDE);
  ell(b, 15, 37, 6, 7, PATCH, { seams: false });
  ell(b, 41, 44, 5, 6, PATCH, { seams: false });
  // Bristle ridge down the spine, head to rump.
  poly(
    b,
    [
      [36, 12],
      [33, 4],
      [30, 13],
      [24, 11],
      [26, 19],
      [20, 19],
      [23, 27],
      [17, 29],
      [21, 35],
      [16, 39],
      [21, 42],
      [17, 49],
      [21, 50],
      [28, 50],
      [29, 36],
      [33, 22],
    ],
    PATCH[1],
  );
  poly(
    b,
    [
      [36, 12],
      [33, 22],
      [29, 36],
      [28, 50],
      [21, 50],
      [24, 36],
      [28, 23],
      [31, 14],
    ],
    PATCH[0],
  );
  return b;
}

function thinkletBack() {
  const b = back(),
    h = back();
  egg(b, 29, 40, 17, 21, MINT);
  // The curl, seen from behind, sits on the back of the head.
  curl(h, 26, 20, 11, 4);
  const c = flip(h);
  c.p.forEach((v, i) => {
    if (v) set(b, (i % 58) + 1, ((i / 58) | 0) + 1, MINT[0]);
  });
  blit(b, c);
  // Pebbles adrift at odd heights.
  for (const [x, y, r] of [
    [44, 11, 3],
    [51, 22, 2],
    [8, 35, 2.5],
    [52, 44, 2.5],
    [6, 17, 1.6],
  ])
    ell(b, x, y, r, r * 0.8, MINT, { seams: false });
  return b;
}

function quillmindBack() {
  const b = back(),
    h = back();
  curl(h, 26, 13, 7, 3);
  blit(b, flip(h));
  // Quill-pen brows sweeping out past the head on both sides.
  mirror(b, (h) => {
    poly(
      h,
      [
        [24, 19],
        [17, 11],
        [9, 9],
        [1, 0],
        [3, 8],
        [6, 9],
        [5, 13],
        [10, 14],
        [10, 18],
        [18, 19],
        [22, 25],
      ],
      CREAM[1],
    );
    poly(
      h,
      [
        [1, 0],
        [13, 8],
        [10, 14],
        [5, 13],
        [6, 9],
        [3, 8],
      ],
      "#48588c",
    );
    line(h, 3, 2, 23, 21, CREAM[0]);
  });
  // Far side of the beak.
  poly(
    b,
    [
      [41, 24],
      [50, 28],
      [42, 33],
    ],
    GOLD[1],
  );
  poly(
    b,
    [
      [42, 28],
      [50, 28],
      [42, 33],
    ],
    GOLD[0],
  );
  ell(b, 31, 25, 14, 13, DEEP);
  ell(b, 29, 48, 17, 19, DEEP);
  // Wings, mint feather tips.
  mirror(b, (h) => {
    poly(
      h,
      [
        [21, 35],
        [12, 31],
        [0, 33],
        [4, 37],
        [0, 42],
        [6, 44],
        [3, 50],
        [24, 50],
      ],
      DEEP[1],
    );
    poly(
      h,
      [
        [24, 50],
        [21, 35],
        [17, 40],
        [14, 50],
      ],
      DEEP[0],
    );
    for (const [x0, y0, x, y] of [
      [10, 35, 1, 33],
      [11, 40, 1, 42],
      [13, 45, 4, 49],
    ])
      line(h, x0, y0, x, y, MINT[1], 2);
  });
  for (const [x, y] of [
    [27, 39],
    [23, 43],
    [31, 43],
    [27, 47],
  ])
    path(
      b,
      [
        [x, y],
        [x + 2, y + 2],
        [x + 4, y],
      ],
      MINT[0],
    );
  return b;
}

function cragantBack() {
  const b = back();
  // Horn and head beyond the geode.
  poly(
    b,
    [
      [44, 28],
      [46, 17],
      [41, 10],
      [42, 4],
      [46, 9],
      [50, 11],
      [53, 2],
      [56, 10],
      [55, 22],
      [53, 30],
    ],
    CREAM[1],
  );
  poly(
    b,
    [
      [53, 2],
      [56, 10],
      [55, 22],
      [53, 30],
      [50, 30],
      [53, 18],
    ],
    CREAM[0],
  );
  ell(b, 46, 33, 11, 10, ROCK);
  // Shards breaking out of the top, and the rim of the broken face.
  for (const [x, y, u, v] of [
    [13, 16, 4, 1],
    [35, 11, 41, 0],
  ]) {
    poly(
      b,
      [
        [x - 4, y + 2],
        [u, v],
        [x + 5, y + 3],
      ],
      GEM[1],
    );
    poly(
      b,
      [
        [x + 1, y + 2],
        [u, v],
        [x + 5, y + 3],
      ],
      GEM[0],
    );
  }
  poly(
    b,
    [
      [16, 15],
      [20, 5],
      [24, 10],
      [27, 3],
      [31, 12],
    ],
    GEM[1],
  );
  poly(
    b,
    [
      [27, 3],
      [31, 12],
      [26, 12],
    ],
    GEM[0],
  );
  poly(
    b,
    [
      [12, 16],
      [20, 9],
      [33, 10],
      [42, 16],
      [46, 27],
      [39, 27],
      [30, 17],
      [14, 19],
    ],
    CREAM[1],
  );
  // Far leg.
  path(
    b,
    [
      [41, 42],
      [50, 44],
      [52, 52],
    ],
    ROCK[0],
    6,
  );
  // Stone rind.
  poly(
    b,
    [
      [2, 50],
      [1, 35],
      [5, 30],
      [4, 23],
      [12, 15],
      [22, 13],
      [26, 16],
      [35, 14],
      [39, 21],
      [45, 24],
      [44, 34],
      [48, 40],
      [46, 50],
    ],
    ROCK[1],
  );
  poly(
    b,
    [
      [45, 24],
      [44, 34],
      [48, 40],
      [46, 50],
      [14, 50],
      [31, 45],
      [39, 36],
      [38, 26],
      [39, 21],
    ],
    ROCK[0],
  );
  // Cracks showing crystal inside.
  poly(
    b,
    [
      [15, 23],
      [19, 28],
      [17, 32],
      [23, 37],
      [18, 36],
      [13, 30],
      [15, 28],
    ],
    GEM[0],
  );
  path(
    b,
    [
      [16, 25],
      [18, 29],
      [16, 31],
      [20, 35],
    ],
    GEM[1],
  );
  poly(
    b,
    [
      [31, 22],
      [34, 26],
      [32, 30],
      [29, 25],
    ],
    GEM[0],
  );
  for (const [x, y] of [
    [8, 26],
    [23, 19],
    [8, 42],
    [27, 44],
  ])
    rect(b, x, y, 4, 3, ROCK[0]);
  for (const [x, y] of [
    [40, 40],
    [34, 46],
  ])
    rect(b, x, y, 4, 3, ROCK[1]);
  return b;
}

function twiggardBack() {
  const b = back();
  const stick = (pts: Pt[], w = 3) => {
    path(b, pts, WOOD[1], w);
    const [x, y] = pts[0],
      [u, v] = pts[pts.length - 1];
    line(b, x + 1, y + w - 1, u + 1, v + w - 1, WOOD[0]);
  };
  // Body bundle and arms.
  for (const [x, u] of [
    [23, 19],
    [27, 25],
    [31, 32],
    [35, 39],
  ])
    stick(
      [
        [x, 30],
        [u, 50],
      ],
      4,
    );
  stick(
    [
      [25, 33],
      [13, 31],
      [5, 34],
    ],
    4,
  );
  stick(
    [
      [34, 33],
      [45, 29],
      [52, 30],
    ],
    4,
  );
  for (const pts of [
    [
      [7, 33],
      [2, 25],
    ],
    [
      [5, 34],
      [0, 36],
    ],
    [
      [7, 34],
      [3, 42],
    ],
    [
      [12, 31],
      [10, 23],
    ],
    [
      [51, 30],
      [56, 23],
    ],
    [
      [52, 30],
      [56, 33],
    ],
    [
      [50, 31],
      [53, 40],
    ],
    [
      [45, 29],
      [45, 21],
    ],
  ] as Pt[][])
    stick(pts, 2);
  for (const [x, d] of [
    [12, -1],
    [44, 1],
  ])
    for (const i of [-2, 2]) line(b, x, 32, x + i * d, 41, STRAW[i < 0 ? 0 : 1], 3);
  // Straw skirt under the red waist tie.
  poly(
    b,
    [
      [23, 42],
      [36, 42],
      [46, 52],
      [39, 48],
      [35, 54],
      [30, 48],
      [25, 54],
      [20, 48],
      [13, 52],
    ],
    STRAW[1],
  );
  poly(
    b,
    [
      [31, 42],
      [36, 42],
      [46, 52],
      [39, 48],
      [35, 54],
      [30, 48],
    ],
    STRAW[0],
  );
  rect(b, 22, 41, 16, 3, RED[0]);
  // Straw sack head.
  for (const [x, y] of [
    [13, 18],
    [16, 28],
    [48, 18],
    [45, 28],
  ])
    line(b, 31, 21, x, y, STRAW[x < 31 ? 1 : 0], 3);
  ell(b, 31, 22, 13, 11, STRAW);
  // Scarf, its tail flapping out to the left from behind.
  poly(
    b,
    [
      [20, 29],
      [43, 29],
      [42, 35],
      [31, 37],
      [22, 35],
    ],
    RED[1],
  );
  poly(
    b,
    [
      [26, 32],
      [20, 33],
      [10, 44],
      [15, 43],
      [17, 47],
      [29, 35],
    ],
    RED[1],
  );
  poly(
    b,
    [
      [29, 35],
      [17, 47],
      [20, 42],
      [26, 33],
    ],
    RED[0],
  );
  // Hat, tip flopped to the left.
  poly(
    b,
    [
      [43, 16],
      [37, 4],
      [29, 0],
      [17, 1],
      [11, 8],
      [17, 7],
      [25, 8],
      [19, 16],
    ],
    RED[1],
  );
  poly(
    b,
    [
      [43, 16],
      [37, 4],
      [29, 0],
      [34, 6],
      [34, 16],
    ],
    RED[0],
  );
  ell(b, 31, 15, 17, 3.5, RED, { seams: false });
  rect(b, 21, 11, 21, 2, RED[0]);
  return b;
}

export const SHEETS = {
  snoutruff: () => sheet("creatures", [[snoutruff(), snoutruffBack()]]),
  tillusk: () => sheet("creatures", [[tillusk(), tilluskBack()]]),
  thinklet: () => sheet("creatures", [[thinklet(), thinkletBack()]]),
  quillmind: () => sheet("creatures", [[quillmind(), quillmindBack()]]),
  cragant: () => sheet("creatures", [[cragant(), cragantBack()]]),
  twiggard: () => sheet("creatures", [[twiggard(), twiggardBack()]]),
};
