import { ahead, isSlope, isTallGrass, keyOf, tileAt, watched, type World } from "./rules";
import { isDark, ZONES, type Place, type ZoneId } from "./staging";

/*
 * Draws a zone, one pixel per game pixel, in the Paper Cartridge style: no outlines, two tones per
 * colour, light from the upper left, hard shadows down and right. The terrain and people are
 * stand-ins until their own art is approved.
 */
export type When = "morning" | "day" | "night";
export const TILE = 16;

type Sprite = { w: number; h: number; p: (string | null)[] };
type Pair = [shade: string, base: string];

export const INK = "#22304c";
const LIT = "#ffdc78";
export const WHITE = "#ffffff";
const GRASS = ["#3c8c50", "#6cba5c", "#a4dc7c", "#c8ec9c"];
const TREE = ["#1c5c48", "#2c7c54", "#48a460", "#7cc870"];
const PATH = ["#d89c70", "#ecc090", "#fae2b8", "#fff2d8"];
export const WATER = ["#2858a8", "#3470c4", "#4c90dc", "#a8d4f4"];
const ROOF = ["#a83030", "#cc4030", "#ee6444", "#ff9068"];
const WALL = ["#d8b890", "#ecd4ac", "#fff0d4", "#fffaf0"];
const WOOD = ["#5c3c3c", "#7c5044", "#a87050", "#d09c70"];
const CLIFF = ["#7c5c60", "#9c7c78", "#bc9c8c", "#dcc0a4"];
const CAVE_WALL = ["#4c3c50", "#5c4858", "#74606c", "#8c7880"];
const CAVE_FLOOR = ["#a08484", "#b89c94"];
const ICE = ["#a8d4f4", "#d0f0f8", WHITE];

const sprite = (w: number, h: number): Sprite => ({
  w,
  h,
  p: Array.from({ length: w * h }, () => null),
});
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const hex = (v: number[]) =>
  `#${v
    .map((n) => Math.min(255, Math.round(n)))
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;
const mix = (a: string, b: string, t: number) => {
  const to = rgb(b);
  return hex(rgb(a).map((v, i) => v + (to[i] - v) * t));
};
/** Morning and night are colour shifts of the day art. Lit windows keep their brightness. */
export function grade(c: string, when: When) {
  if (when === "day" || c === LIT) return c;
  const [scale, lift] =
    when === "night"
      ? [
          [0.34, 0.4, 0.66],
          [14, 16, 42],
        ]
      : [
          [0.88, 0.76, 0.74],
          [34, 28, 38],
        ];
  return hex(rgb(c).map((n, i) => n * scale[i] + lift[i]));
}

/** People take only part of the time-of-day shift, so they stay easy to see. */
export const partGrade = (c: string, when: When) => mix(c, grade(c, when), 0.4);

function set(b: Sprite, x: number, y: number, c: string) {
  if (x >= 0 && y >= 0 && x < b.w && y < b.h) b.p[y * b.w + x] = c;
}
function rect(b: Sprite, x: number, y: number, w: number, h: number, c: string) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(b, x + i, y + j, c);
}
function stamp(b: Sprite, s: Sprite, x: number, y: number, tint?: string) {
  s.p.forEach((c, i) => c && set(b, x + (i % s.w), y + Math.floor(i / s.w), tint ?? c));
}
function poly(b: Sprite, pts: [number, number][], c: string) {
  const xs = pts.map(([x]) => x);
  const ys = pts.map(([, y]) => y);
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++)
    for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
      let on = false;
      pts.forEach(([xi, yi], i) => {
        const [xj, yj] = pts[(i + pts.length - 1) % pts.length];
        const v = y + 0.5;
        if (yi > v !== yj > v && x + 0.5 < ((xj - xi) * (v - yi)) / (yj - yi) + xi) on = !on;
      });
      if (on) set(b, x, y, c);
    }
}
function ball(b: Sprite, cx: number, cy: number, rx: number, ry: number, [shade, base]: Pair) {
  for (let y = Math.floor(cy - ry); y < cy + ry; y++)
    for (let x = Math.floor(cx - rx); x < cx + rx; x++) {
      const u = (x + 0.5 - cx) / rx;
      const v = (y + 0.5 - cy) / ry;
      const q = u * u + v * v;
      if (q <= 1) set(b, x, y, -0.45 * u - 0.6 * v + 0.66 * Math.sqrt(1 - q) < 0.1 ? shade : base);
    }
}
const flat = (c: string): Pair => [c, c];
/** A steady 0 to 1 for each tile, so the ground varies but never flickers. */
export const noise = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5;
  return n - Math.floor(n);
};

function floor(b: Sprite, zone: ZoneId, tx: number, ty: number) {
  const x = tx * TILE;
  const y = ty * TILE;
  if (zone === "room") {
    rect(b, x, y, 16, 16, PATH[1]);
    rect(b, x, y + 7, 16, 1, PATH[0]);
    rect(b, x, y + 15, 16, 1, PATH[0]);
    rect(b, x + (ty % 2 ? 4 : 11), y, 1, 7, PATH[0]);
    rect(b, x + (ty % 2 ? 11 : 3), y + 8, 1, 7, PATH[0]);
  } else if (zone === "cave") {
    rect(b, x, y, 16, 16, CAVE_FLOOR[1]);
    if (noise(tx, ty + 3) > 0.6) rect(b, x + 4, y + 9, 3, 2, CAVE_FLOOR[0]);
    if (noise(tx + 5, ty) > 0.7) rect(b, x + 11, y + 3, 2, 2, CAVE_FLOOR[0]);
  } else {
    rect(b, x, y, 16, 16, GRASS[2]);
    for (const [i, j] of [
      [2, 3],
      [10, 11],
    ])
      if (noise(tx + i, ty) > 0.6)
        poly(
          b,
          [
            [x + i, y + j + 4],
            [x + i + 2, y + j],
            [x + i + 4, y + j + 4],
          ],
          GRASS[3],
        );
  }
}

function rock(b: Sprite, x: number, y: number, pair: Pair, ground: string, cracked = false) {
  ball(b, x + 9.5, y + 10.5, 6.5, 6, flat(mix(ground, INK, 0.2)));
  ball(b, x + 8, y + 8.5, 7, 6.5, pair);
  if (!cracked) return;
  for (const [i, j] of [
    [7, 3],
    [8, 4],
    [7, 5],
    [8, 6],
    [9, 7],
    [8, 8],
    [7, 9],
    [8, 10],
    [10, 8],
    [11, 9],
    [5, 8],
    [6, 7],
  ])
    set(b, x + i, y + j, INK);
}

type Paint = {
  b: Sprite;
  x: number;
  y: number;
  /** The tile this many steps across and down from here, or "" off the map. */
  near: (dx: number, dy: number) => string;
  ground: string;
};
const wet = (tile: string) => tile !== "" && "~@rY".includes(tile);

function water({ b, x, y, near }: Paint) {
  rect(b, x, y, 16, 16, WATER[2]);
  const drift = (y / TILE) * 5;
  for (const [i, j] of [
    [2, 4],
    [9, 10],
  ])
    rect(b, x + ((i + drift) % 12), y + j, 4, 2, WATER[3]);
  if (!wet(near(0, -1))) rect(b, x, y, 16, 3, WATER[0]);
  if (!wet(near(-1, 0))) rect(b, x, y, 2, 16, WATER[1]);
}

function path({ b, x, y, near }: Paint) {
  const joins = (dx: number, dy: number) => ["", "p", "X", "=", "D"].includes(near(dx, dy));
  rect(b, x, y, 16, 16, PATH[2]);
  if (!joins(0, 1)) rect(b, x, y + 15, 16, 1, PATH[1]);
  for (const [i, j] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ])
    if (!joins(i, 0) && !joins(0, j)) set(b, x + (i < 0 ? 0 : 15), y + (j < 0 ? 0 : 15), GRASS[2]);
}

function wall({ b, x, y, near }: Paint, [seam, face, top, lip]: string[]) {
  const open = near(0, 1) !== "#" && near(0, 1) !== "";
  rect(b, x, y, 16, 16, open ? face : top);
  if (open) {
    rect(b, x, y, 16, 4, lip);
    rect(b, x + 3, y + 7, 1, 6, seam);
    rect(b, x + 10, y + 6, 1, 8, seam);
    rect(b, x, y + 15, 16, 1, seam);
  } else if (noise(x / TILE, y / TILE) > 0.5) rect(b, x + 5, y + 6, 5, 2, lip);
}

function sideLedge({ b, x, y }: Paint, right: boolean) {
  const band = (i: number, w: number, c: string) =>
    rect(b, x + (right ? i : 16 - i - w), y, w, 16, c);
  band(5, 3, GRASS[3]);
  band(8, 5, CLIFF[2]);
  band(11, 2, CLIFF[1]);
  band(13, 1, GRASS[1]);
}

const outdoor: Record<string, (p: Paint) => void> = {
  "#": (p) => wall(p, CLIFF),
  p: path,
  X: path,
  "~": water,
  r: (p) => {
    water(p);
    rock(p.b, p.x, p.y, [CLIFF[0], CLIFF[2]], WATER[1]);
  },
  "@": (p) => {
    water(p);
    ball(p.b, p.x + 8, p.y + 8, 8, 7, flat(WATER[0]));
    ball(p.b, p.x + 8, p.y + 8, 6, 5, flat(WATER[3]));
    ball(p.b, p.x + 8.5, p.y + 8.5, 4.5, 3.5, flat(WATER[1]));
    ball(p.b, p.x + 9, p.y + 8, 2, 1.5, flat(INK));
  },
  Y: ({ b, x, y, near }) => {
    rect(b, x, y, 16, 16, WATER[3]);
    for (let i = 1; i < 16; i += 5) rect(b, x + i, y, 2, 16, WATER[2]);
    if (near(0, 1) !== "Y") rect(b, x, y + 12, 16, 4, WHITE);
  },
  "=": ({ b, x, y }) => {
    rect(b, x, y, 16, 16, WOOD[3]);
    for (let i = 0; i < 16; i += 4) rect(b, x + i, y, 1, 16, WOOD[2]);
    for (const j of [0, 13]) {
      rect(b, x, y + j, 16, 3, WOOD[1]);
      rect(b, x + 6, y + j, 3, 3, WOOD[0]);
    }
  },
  w: ({ b, x, y }) => {
    for (const [i, j] of [
      [0, 0],
      [8, 0],
      [0, 8],
      [8, 8],
    ]) {
      const u = x + i;
      const v = y + j;
      poly(
        b,
        [
          [u, v + 8],
          [u + 2, v],
          [u + 4, v + 8],
        ],
        GRASS[1],
      );
      poly(
        b,
        [
          [u + 3, v + 8],
          [u + 6, v + 2],
          [u + 8, v + 8],
        ],
        GRASS[0],
      );
    }
  },
  f: ({ b, x, y }) => {
    for (const [i, j] of [
      [4, 5],
      [11, 4],
      [8, 11],
    ]) {
      rect(b, x + i - 2, y + j, 6, 2, WHITE);
      rect(b, x + i, y + j - 2, 2, 6, WHITE);
      rect(b, x + i, y + j, 2, 2, "#f0b430");
    }
  },
  v: ({ b, x, y }) => {
    rect(b, x, y + 7, 16, 3, GRASS[3]);
    rect(b, x, y + 10, 16, 5, CLIFF[2]);
    rect(b, x, y + 13, 16, 2, CLIFF[1]);
    rect(b, x, y + 15, 16, 1, GRASS[1]);
  },
  "<": (p) => sideLedge(p, false),
  ">": (p) => sideLedge(p, true),
  E: ({ b, x, y }) => {
    rect(b, x, y, 16, 16, CLIFF[2]);
    for (let j = 0; j < 16; j += 4) {
      rect(b, x, y + j, 16, 2, CLIFF[3]);
      rect(b, x, y + j + 3, 16, 1, CLIFF[0]);
    }
  },
  s: ({ b, x, y }) => {
    rect(b, x, y, 16, 16, PATH[1]);
    for (const j of [4, 11])
      poly(
        b,
        [
          [x + 3, y + j],
          [x + 13, y + j],
          [x + 8, y + j + 5],
        ],
        PATH[2],
      );
  },
  B: ({ b, x, y }) => {
    rect(b, x, y + 13, 16, 2, GRASS[1]);
    rect(b, x, y + 5, 16, 3, WOOD[3]);
    rect(b, x, y + 10, 16, 2, WOOD[2]);
    rect(b, x + 2, y + 3, 3, 11, WOOD[1]);
    rect(b, x + 10, y + 3, 3, 11, WOOD[1]);
  },
  C: ({ b, x, y }) => {
    rect(b, x + 3, y + 13, 12, 2, GRASS[1]);
    rect(b, x + 7, y + 10, 3, 4, WOOD[1]);
    ball(b, x + 8, y + 7, 6, 5.5, [TREE[2], TREE[3]]);
    rect(b, x + 5, y + 5, 2, 2, WHITE);
    rect(b, x + 9, y + 8, 2, 2, WHITE);
  },
  M: ({ b, x, y }) => {
    rect(b, x, y, 16, 16, CLIFF[1]);
    rect(b, x, y, 16, 3, CLIFF[3]);
    ball(b, x + 8, y + 10, 6, 7, flat(INK));
    rect(b, x + 2, y + 10, 12, 6, INK);
  },
  S: ({ b, x, y }) => {
    rect(b, x + 8, y + 10, 2, 5, WOOD[1]);
    rect(b, x + 3, y + 2, 12, 8, WOOD[2]);
    rect(b, x + 5, y + 4, 8, 1, WOOD[0]);
    rect(b, x + 5, y + 7, 6, 1, WOOD[0]);
  },
};

const indoor: Record<string, (p: Paint) => void> = {
  "#": ({ b, x, y, near }) => {
    const back = y === 0 && near(0, 1) !== "#";
    rect(b, x, y, 16, 16, back ? WALL[2] : WOOD[0]);
    if (!back) return;
    rect(b, x, y, 16, 2, WOOD[0]);
    rect(b, x, y + 12, 16, 4, WALL[0]);
  },
  m: ({ b, x, y }) => {
    rect(b, x, y, 16, 14, ROOF[2]);
    rect(b, x, y + 11, 16, 3, ROOF[1]);
  },
  c: ({ b, x, y }) => {
    rect(b, x, y, 16, 10, WOOD[3]);
    rect(b, x, y + 10, 16, 1, WOOD[1]);
    rect(b, x, y + 11, 16, 5, WOOD[2]);
  },
  t: ({ b, x, y, near }) => {
    rect(b, x, y, 16, 16, WALL[1]);
    if (near(0, 1) !== "t") rect(b, x, y + 12, 16, 4, WOOD[2]);
  },
  b: ({ b, x, y }) => {
    rect(b, x, y, 16, 16, WOOD[1]);
    const books = [ROOF[2], WATER[2], TREE[2], "#f0b430", WALL[2]];
    for (const j of [2, 9]) books.forEach((c, i) => rect(b, x + 1 + i * 3, y + j, 2, 5, c));
  },
  V: ({ b, x, y }) => {
    rect(b, x + 1, y + 2, 14, 11, INK);
    rect(b, x + 3, y + 4, 10, 7, WATER[3]);
    rect(b, x + 4, y + 13, 8, 2, WOOD[1]);
  },
};

const underground: Record<string, (p: Paint) => void> = {
  "#": (p) => wall(p, CAVE_WALL),
  r: ({ b, x, y, ground }) => rock(b, x, y, ["#7ca8c8", ICE[1]], ground),
  m: ({ b, x, y }) => rect(b, x, y, 16, 16, PATH[3]),
  _: ({ b, x, y }) => {
    rect(b, x, y, 16, 16, ICE[1]);
    poly(
      b,
      [
        [x + 2, y + 9],
        [x + 9, y + 2],
        [x + 11, y + 2],
        [x + 2, y + 11],
      ],
      ICE[2],
    );
    poly(
      b,
      [
        [x + 9, y + 14],
        [x + 14, y + 9],
        [x + 14, y + 10],
        [x + 10, y + 14],
      ],
      ICE[0],
    );
  },
  q: ({ b, x, y }) => {
    rect(b, x + 2, y, 12, 16, INK);
    rect(b, x + 3, y, 2, 16, WOOD[3]);
    rect(b, x + 11, y, 2, 16, WOOD[3]);
    for (let j = 2; j < 16; j += 4) rect(b, x + 5, y + j, 6, 2, WOOD[2]);
  },
  "%": ({ b, x, y }) => ball(b, x + 8, y + 9, 7, 5.5, flat(INK)),
  g: ({ b, x, y }) => {
    rect(b, x + 1, y + 1, 14, 14, CAVE_FLOOR[0]);
    ball(b, x + 8, y + 8, 6, 6, flat(INK));
  },
  "0": ({ b, x, y }) => {
    ["#7a4c94", "#c8a0e0", "#7a4c94", WHITE].forEach((c, i) =>
      rect(b, x + 1 + i * 2, y + 1 + i * 2, 14 - i * 4, 14 - i * 4, c),
    );
  },
};

const anywhere: Record<string, (p: Paint) => void> = {
  R: ({ b, x, y, ground }) => rock(b, x, y, [CLIFF[1], CLIFF[3]], ground, true),
  O: ({ b, x, y, ground }) => rock(b, x, y, [WOOD[1], WOOD[2]], ground),
  u: ({ b, x, y }) =>
    [3, 2, 1, 0].forEach((c, i) => rect(b, x + i * 4, y + i * 2, 4, 16 - i * 2, WOOD[c])),
  i: ({ b, x, y, ground }) => {
    rect(b, x + 5, y + 7, 10, 8, mix(ground, INK, 0.2));
    rect(b, x + 3, y + 5, 10, 9, WALL[2]);
    rect(b, x + 11, y + 5, 2, 9, WALL[0]);
    rect(b, x + 7, y + 5, 2, 9, WATER[2]);
    rect(b, x + 3, y + 9, 10, 1, WATER[2]);
    rect(b, x + 5, y + 3, 2, 2, WATER[2]);
    rect(b, x + 9, y + 3, 2, 2, WATER[2]);
  },
};

const LOOK = {
  valley: { ground: GRASS[1], tiles: { ...anywhere, ...outdoor } },
  room: { ground: PATH[1], tiles: { ...anywhere, ...indoor } },
  cave: { ground: CAVE_FLOOR[0], tiles: { ...anywhere, ...underground } },
};

function treeSprite() {
  const s = sprite(20, 28);
  rect(s, 8, 20, 4, 7, WOOD[1]);
  ball(s, 10, 14, 8.5, 9, [TREE[1], TREE[2]]);
  return s;
}
function tree(b: Sprite, x: number, y: number) {
  rect(b, x + 2, y + 13, 15, 3, GRASS[1]);
  stamp(b, treeSprite(), x - 2, y - 11);
}

/** Four tiles wide, three tall, with the door in the second. The roof hangs over the top. */
function house(b: Sprite, x: number, y: number, when: When) {
  const s = sprite(72, 60);
  rect(s, 8, 30, 56, 26, WALL[2]);
  rect(s, 8, 30, 56, 3, WALL[1]);
  rect(s, 48, 30, 16, 26, WALL[1]);
  poly(
    s,
    [
      [3, 32],
      [9, 10],
      [63, 10],
      [69, 32],
    ],
    ROOF[2],
  );
  for (let v = 10; v < 32; v++)
    for (let u = 0; u < 72; u++) {
      if (s.p[v * 72 + u] !== ROOF[2]) continue;
      if (v > 29 || (v % 6 === 5 && (u + Math.floor(v / 6) * 4) % 8 < 6)) set(s, u, v, ROOF[1]);
      else if (v < 12) set(s, u, v, ROOF[3]);
    }
  rect(s, 22, 38, 12, 18, WOOD[1]);
  rect(s, 23, 39, 10, 17, WOOD[2]);
  rect(s, 31, 47, 1, 2, WALL[3]);
  for (const u of [39, 52]) {
    rect(s, u - 1, 38, 11, 11, ROOF[1]);
    rect(s, u, 39, 9, 9, when === "night" ? LIT : INK);
    rect(s, u, 39, 9, 2, PATH[2]);
  }
  stamp(b, s, x - 2, y - 7, mix(GRASS[1], INK, 0.15));
  stamp(b, s, x - 4, y - 8);
}

const HEAD = ".hHssssssHh. .HsessssesH. ..sesssses.. ..ssssssss..";
const BODY = "...yyyyyy... ..jjyyyyjj.. .sjjjyyjjjs. ..jjjjjjjj.. ..JJJJJJJJ..";
const LEGS = "...pp..pp... ...bb..bb...";
const PEOPLE: Record<string, { rows: string; colours: Record<string, string> }> = {
  N: {
    rows: `...hhhhhh... ..hhhhhhhh.. .hhhhshhhhh. .hhhsshhhhH. ${HEAD} ${BODY} ${LEGS}`,
    colours: {
      h: "#341c28",
      H: "#22182c",
      s: "#a86850",
      j: "#3470c4",
      J: "#2858a8",
      y: "#a8d4f4",
      p: "#7c5044",
      b: INK,
    },
  },
  W: {
    rows: `...hhhhhh... ..hhhhhhhh.. .hhhhhhhhhh. .hhhhhhhhhh. ${HEAD} ${BODY} ${LEGS}`,
    colours: {
      h: "#e8e4ec",
      H: "#b8b4c8",
      s: "#f4bc90",
      j: "#7a4c94",
      J: "#5c3878",
      y: "#fff0d4",
      p: "#5c3c3c",
      b: "#5c3c3c",
    },
  },
  K: {
    rows: `....ssss.... ..ssssssss.. .ssssssssss. .hssssssssh. .hHssssssHh. .HsessssesH. ..shhhhhhs.. ..hhssssHh.. ...yyyyyy... ..jjwjjwjj.. .sjjwwwwjjs. ..jjwwwwjj.. ..JJwwwwJJ.. ${LEGS}`,
    colours: {
      h: "#683428",
      H: "#4c2c34",
      s: "#f4bc90",
      j: "#4c90dc",
      J: "#3470c4",
      y: "#4c90dc",
      w: "#fff0d4",
      p: INK,
      b: "#5c3c3c",
    },
  },
  // Faces right, the way the trainer watches.
  L: {
    rows: "...cccccc... ...Cccccc... cyyyyyyyyyyc .CCCCCCCCCC. .HhhhhHssses ..HhHsssss.. ...sssssss.. ...yyyyyy... ...jjJjjj... ...jjsjjj... ...JJJJJJ... ....ssss.... ....bbbb....",
    colours: {
      h: "#8a4a34",
      H: "#683428",
      s: "#f4bc90",
      c: "#d09c70",
      C: "#a87050",
      j: "#fffaf0",
      J: "#3c8c50",
      y: "#ee6444",
      b: "#5c3c3c",
    },
  },
};

function person(b: Sprite, who: string, x: number, y: number, when: When, ground: string) {
  const { rows, colours } = PEOPLE[who];
  const grid = rows.split(" ");
  const top = y + 14 - grid.length;
  const each = (paint: (i: number, j: number, c: string) => void) =>
    grid.forEach((row, j) =>
      row.split("").forEach((k, i) => k !== "." && paint(x + 2 + i, top + j, colours[k] ?? INK)),
    );
  const shade = grade(mix(ground, INK, 0.3), when);
  each((i, j) => set(b, i + 2, j + 1, shade));
  each((i, j, c) => set(b, i, j, partGrade(c, when)));
}

function toImage(b: Sprite): ImageData {
  const image = new ImageData(b.w, b.h);
  const pixels = new Map<string, number[]>();
  b.p.forEach((c, i) => {
    if (!c) return;
    if (!pixels.has(c)) pixels.set(c, [...rgb(c), 255]);
    image.data.set(pixels.get(c)!, i * 4);
  });
  return image;
}

/** One tree on its own, to draw over someone standing behind it. Goes at the tile's -2, -11. */
export function drawTree(when: When): ImageData {
  const s = treeSprite();
  s.p = s.p.map((c) => c && grade(c, when));
  return toImage(s);
}

/** A boulder on its own, for while it is moving. */
export function drawBoulder(zone: ZoneId, time: When): ImageData {
  const when = zone === "valley" ? time : "day";
  const s = sprite(TILE, TILE);
  rock(s, 0, 0, [WOOD[1], WOOD[2]], LOOK[zone].ground);
  s.p = s.p.map((c) => c && grade(c, when));
  return toImage(s);
}

/** A picture of a whole zone. Rooms and caves have their own light, so time only shows outside. */
export function drawZone(world: World, zone: ZoneId, time: When): ImageData {
  const when = zone === "valley" ? time : "day";
  const [w, h] = [ZONES[zone][0].length, ZONES[zone].length];
  const b = sprite(w * TILE, h * TILE);
  const { ground, tiles } = LOOK[zone];
  const tile = (x: number, y: number) =>
    x < 0 || y < 0 || x >= w || y >= h ? "" : tileAt(world, { zone, x, y });
  const each = (visit: (c: string, x: number, y: number) => void) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) visit(tile(x, y), x, y);
  };

  each((c, x, y) => {
    floor(b, zone, x, y);
    const near = (dx: number, dy: number) => tile(x + dx, y + dy);
    tiles[c]?.({ b, x: x * TILE, y: y * TILE, near, ground });
  });
  each((c, x, y) => {
    if (c === "T") tree(b, x * TILE, y * TILE);
    const corner = c === "H" && !"HD".includes(tile(x - 1, y) || ".") && tile(x, y - 1) !== "H";
    if (corner) house(b, x * TILE, y * TILE, when);
  });

  const shifted = new Map<string, string>();
  b.p = b.p.map((c) => {
    if (!c) return INK;
    if (!shifted.has(c)) shifted.set(c, grade(c, when));
    return shifted.get(c)!;
  });
  each((c, x, y) => {
    if (c in PEOPLE) person(b, c, x * TILE, y * TILE, when, ground);
  });

  return toImage(b);
}

/** What each tile does, for the test view. */
export const KINDS = {
  walk: ["#e8e4d8", "Walk"],
  solid: ["#4a4f5c", "Solid"],
  grass: ["#8cd07c", "Tall grass"],
  water: ["#6caae8", "Water: needs surf"],
  ledge: ["#f0b430", "Ledge, one way"],
  gate: ["#e8704c", "Needs an ability"],
  way: ["#b48ce8", "Takes you somewhere"],
  answer: ["#f0a0c0", "Solid, answers the action key"],
  moves: ["#6cd0d0", "Moves you"],
  watched: ["#f8d8e4", "Trainer’s view"],
  dark: ["#a8a498", "Dark until lit"],
} as const;

function kindAt(world: World, at: Place): keyof typeof KINDS {
  const c = tileAt(world, at);
  if (isTallGrass(world, at)) return "grass";
  if (isSlope(world, at) || c === "_") return "moves";
  if (c === "~") return "water";
  if ("v<>".includes(c)) return "ledge";
  if ("CROg@Y".includes(c)) return "gate";
  if ("DMXmuq%0".includes(c)) return "way";
  if ("SiNWKLbVtc".includes(c)) return "answer";
  if (".fpE=".includes(c)) return isDark(at) ? "dark" : "walk";
  return "solid";
}

const MARKS: Record<string, string> = {
  v: "↓",
  "<": "←",
  ">": "→",
  C: "cut",
  R: "smash",
  O: "push",
  g: "fill",
  "@": "whirl",
  Y: "climb",
};

/** Colours a zone by what each tile does. `size` is canvas pixels per tile. */
export function drawKinds(x: CanvasRenderingContext2D, world: World, zone: ZoneId, size: number) {
  const seen = new Set<string>();
  ZONES[zone].forEach((row, y) => {
    const at = row.indexOf("L");
    if (at >= 0) for (const p of watched(world, { zone, x: at, y })) seen.add(keyOf(p));
  });
  x.textAlign = "center";
  x.textBaseline = "middle";
  ZONES[zone].forEach((row, y) =>
    row.split("").forEach((_, tx) => {
      const at = { zone, x: tx, y };
      const c = tileAt(world, at);
      x.fillStyle = KINDS[seen.has(keyOf(at)) ? "watched" : kindAt(world, at)][0];
      x.fillRect(tx * size, y * size, size - 1, size - 1);
      x.fillStyle = INK;
      // Rails, on the sides you cannot cross.
      if (c === "=")
        for (const dir of ["up", "down"] as const)
          if (tileAt(world, ahead(at, dir)) !== "=")
            x.fillRect(tx * size, y * size + (dir === "up" ? 0 : size - 4), size, 4);
      const mark = MARKS[c];
      if (!mark) return;
      x.font = `600 ${mark.length > 1 ? size * 0.32 : size * 0.6}px system-ui, sans-serif`;
      x.fillText(mark, (tx + 0.5) * size, (y + 0.5) * size);
    }),
  );
}
