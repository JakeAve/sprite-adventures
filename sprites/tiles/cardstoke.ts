import { buf, INK, mix, rect, rgb, set, WHITE as PAPER, type Sprite } from "../lib.ts";
import { SHEETS as OUTDOOR, ROOF as REDS, TREE, WATER, WOOD } from "./outdoor.ts";

/*
 * Cardstoke, and the top of its city wall: each a whole map in one sheet, a cell a tile. A cell's
 * column and row are the tile's x and y in the zone. What is solid is in the zone's grid, so when you
 * move something here, move it there too.
 *
 * People and the town's lamps are the game's, but the lamplight is painted in. The wall's picture has
 * the town below in it, so the lamps there are painted in too. The night sheets are in night
 * colors already, so the game does not darken them.
 *
 * The `-later` sheets have every change of chapter 5 made: both old wheels taken, the lock mended and the
 * barges moved on.
 *
 * `cardstoke-ground` is the mask for walking behind roofs, and `city-wall` is the same wall seen from Fold 4.
 */
const TILE = 16;
const W = 48;
const H = 48;

const grid = Array.from({ length: H }, () => Array<string>(W).fill("."));
/** Ground, laid over whatever is there. */
const lay = (c: string, x: number, y: number, w: number, h: number) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = c;
};

/* ---- the map ---- */
lay(",", 3, 6, 42, 39);
lay(",", 23, 4, 2, 2);
lay(";", 15, 29, 18, 10);
lay("~", 3, 23, 42, 4);
lay("~", 35, 3, 4, 20);
lay("~", 8, 27, 3, 18);
/* The walls: the north one shows two rows of face, the south one its top only from in here. */
lay("#", 0, 0, W, 4);
lay("#", 0, 45, W, 3);
lay("#", 0, 4, 3, 41);
lay("#", 45, 4, 3, 41);
/** Steps up, two wide: by the north gate and by the south gate. */
const STEPS: [x: number, y: number, h: number][] = [
  [19, 2, 4],
  [27, 43, 3],
];
for (const [x, y, h] of STEPS) lay("E", x, y, 2, h);
const TOWERS: [x: number, y: number, w: number, h: number][] = [
  [21, 0, 2, 4],
  [25, 0, 2, 4],
  [21, 44, 2, 4],
  [25, 44, 2, 4],
];
/** One in each outer corner, narrower than the wall, so the walk goes round it. */
const CORNERS: typeof TOWERS = [
  [0, 0, 2, 4],
  [46, 0, 2, 4],
  [0, 44, 2, 4],
  [46, 44, 2, 4],
];

const BRIDGES: [x: number, y: number, w: number, h: number, across: boolean][] = [
  [5, 23, 3, 4, false],
  [22, 23, 4, 4, false],
  [41, 23, 3, 4, false],
  [8, 34, 3, 2, true],
  [35, 10, 4, 2, true],
];
for (const [x, y, w, h] of BRIDGES) lay("=", x, y, w, h);

/** Shade, base, light. */
const ROOF: Record<string, string[]> = {
  red: REDS,
  teal: TREE,
  blue: WATER,
  brown: WOOD,
};
type Wall = [shade: string, base: string];
const WALL: Record<string, Wall> = {
  cream: ["#ecd4ac", "#fff0d4"],
  rose: ["#d89488", "#ecb4a4"],
  sage: ["#98b490", "#b8d0a8"],
  sky: ["#94acc8", "#b4cce4"],
  sun: ["#e0b860", "#f4d488"],
  mauve: ["#b498b8", "#d0b4d0"],
  clay: ["#c87860", "#e09478"],
};
type Kind = "museum" | "gym" | "bikes";
type House = {
  x: number;
  door: number;
  w: number;
  h: number;
  wall: string;
  roof: string;
  gable?: boolean;
  awning?: string;
  kind?: Kind;
  sign?: "cross" | "bag" | "loaf" | "capsule" | "tube";
};
const house = (
  x: number,
  door: number,
  w: number,
  h: number,
  wall: string,
  roof: string,
  more: Partial<House> = {},
): House => ({ x, door, w, h, wall, roof, ...more });

const HOUSES: House[] = [
  // North bank.
  house(5, 13, 9, 7, "cream", "blue", { kind: "museum" }),
  house(17, 14, 13, 8, "clay", "red", { kind: "gym" }),
  house(40, 12, 5, 5, "sky", "brown", { sign: "tube" }),
  house(4, 20, 3, 4, "sage", "teal"),
  house(8, 20, 3, 5, "rose", "brown", { gable: true }),
  house(12, 21, 5, 4, "sun", "blue"),
  house(18, 20, 3, 5, "mauve", "teal", { gable: true }),
  house(29, 21, 3, 4, "sky", "red"),
  // South bank.
  house(12, 33, 3, 4, "mauve", "blue", { gable: true, sign: "capsule" }),
  house(33, 33, 5, 5, "rose", "brown", { awning: "#cc4030", sign: "loaf" }),
  house(39, 33, 5, 4, "sage", "teal"),
  // The bicycle shop, square in front of the south gate.
  house(20, 39, 7, 6, "sun", "red", { kind: "bikes" }),
  house(39, 38, 5, 4, "cream", "blue", { gable: true }),
  house(4, 33, 3, 4, "sage", "red", { gable: true }),
  house(4, 42, 3, 5, "rose", "blue"),
  house(13, 43, 7, 5, "cream", "teal", { sign: "cross" }),
  house(29, 43, 7, 6, "sun", "blue", { awning: "#3470c4", sign: "bag" }),
  house(37, 43, 3, 4, "sky", "red", { gable: true }),
  house(42, 43, 3, 5, "sun", "brown"),
];
for (const b of HOUSES) lay("H", b.x, b.door - b.h + 1, b.w, b.h);
lay("n", 44, 4, 1, 4);

const GATES = [16, 20];
for (const [i, y] of GATES.entries()) {
  lay("G", 35, y, 4, 1);
  lay("H", i ? 34 : 39, y, 1, 1);
}

const STALLS: [x: number, y: number, stripe: string, goods?: string][] = [
  [16, 30, "#cc4030", "#f0b430"],
  [16, 33, "#3470c4"],
  [27, 30, "#2c7c54", "#e07838"],
  [16, 36, "#e07838"],
];

const BARGES: [x: number, y: number, long: number, up: boolean, load: string][] = [
  [36, 4, 5, true, "#ecc090"],
  [37, 5, 5, true, "#cc4030"],
  [36, 12, 4, true, "#48a460"],
  [12, 24, 5, false, "#ecc090"],
  [30, 25, 5, false, "#4c90dc"],
  [9, 38, 4, true, "#d09c70"],
];
/** Where they lie once the lock works. */
const BARGES_LATER: typeof BARGES = [
  [37, 5, 5, true, "#ecc090"],
  [12, 26, 5, false, "#ecc090"],
  [28, 26, 5, false, "#4c90dc"],
  [29, 23, 5, false, "#cc4030"],
  [10, 38, 4, true, "#d09c70"],
  [10, 29, 4, true, "#48a460"],
];

const PLANTERS: [number, number][] = [
  [15, 17],
  [31, 16],
  [14, 29],
  [31, 29],
];

/** The lock's two drain wheels, both broken until later, two tiles by two. */
const WHEELS: [number, number][] = [
  [32, 16],
  [39, 17],
];

/** Lamps, by the tile they stand on. They are two tall. */
const LAMPS: [number, number][] = [
  [3, 22],
  [10, 22],
  [17, 22],
  [27, 22],
  [33, 22],
  [39, 22],
  [4, 29],
  [20, 28],
  [27, 28],
  [37, 28],
  [44, 29],
  [11, 40],
  [36, 40],
  [20, 40],
  [26, 40],
  [15, 7],
  [33, 9],
  [40, 16],
  [31, 14],
  [15, 13],
];

/* ---- the art ---- */
const LIT = "#ffdc78";
/** The glass of a lamp. This and `LIT` stay bright at night, so nothing here may tint them. */
const GLOW = "#fff0b0";
const STONE = ["#5c5c70", "#8c8c9c", "#bcbcc8"];

let pen: Sprite;
let night = false;
let later = false;

const blends = new Map<string, string>();
/** `mix`, remembered, as it runs for every pixel in a shadow. */
function blend(a: string, b: string, t: number) {
  const key = a + b + t;
  let c = blends.get(key);
  if (!c) blends.set(key, (c = mix(a, b, t)));
  return c;
}
const bright = (c: string) => night && (c === LIT || c === GLOW);
/** Night colors, as `grade` in `src/map/draw.ts` makes them. */
const dusk = (c: string) =>
  `#${rgb(c)
    .map((v, i) => Math.round(v * [0.34, 0.4, 0.66][i] + [14, 16, 42][i]))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
const tone = (c: string) => (night && !bright(c) ? dusk(c) : c);
const box = (x: number, y: number, w: number, h: number, c: string) =>
  rect(pen, x, y, w, h, tone(c));
/** Changes the pixels that are there. */
function tint(x: number, y: number, w: number, h: number, change: (c: string) => string) {
  for (let j = Math.max(0, y); j < Math.min(pen.h, y + h); j++)
    for (let i = Math.max(0, x); i < Math.min(pen.w, x + w); i++) {
      const c = pen.p[j * pen.w + i];
      if (c && !bright(c)) pen.p[j * pen.w + i] = change(c);
    }
}
const glass = (x: number, y: number, w: number, h: number, c: string) =>
  box(x, y, w, h, night ? LIT : c);
const shade = (x: number, y: number, w: number, h: number) =>
  tint(x, y, w, h, (c) => blend(c, tone(INK), 0.25));
/** The rows of a hard-edged disc. */
function disc(cx: number, cy: number, r: number, row: (x: number, y: number, w: number) => void) {
  for (let y = -r; y < r; y++) {
    const half = Math.round(Math.sqrt(r * r - (y + 0.5) ** 2));
    row(cx - half, cy + y, half * 2);
  }
}
const at = (x: number, y: number) => grid[y]?.[x];
const wet = (x: number, y: number) => "~=Gb".includes(at(x, y) ?? "~");
/** A steady 0 to 1 for each tile, as in `src/map/draw.ts`, so the grass matches the game's. */
const noise = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5;
  return n - Math.floor(n);
};
/** One cell of another sheet. */
function stamp(from: Sprite, col: number, row: number, x: number, y: number, change = tone) {
  for (let j = 0; j < TILE; j++)
    for (let i = 0; i < TILE; i++) {
      const c = from.p[(row * TILE + j) * from.w + col * TILE + i];
      if (c) set(pen, x + i, y + j, change(c));
    }
}

function cobble(tx: number, ty: number, market: boolean) {
  const [x, y] = [tx * TILE, ty * TILE];
  const [base, seam] = market ? ["#fae2b8", "#ecc090"] : ["#ecd4ac", "#d8b890"];
  box(x, y, 16, 16, base);
  for (const row of [0, 8]) {
    box(x, y + row + 7, 16, 1, seam);
    box(x + (row ? 3 : 11), y + row, 1, 7, seam);
  }
}

/** Water is the game's; this is the stone round it. */
function quay(tx: number, ty: number) {
  const [x, y] = [tx * TILE, ty * TILE];
  if (!wet(tx, ty - 1)) {
    box(x, y - 3, 16, 3, PAPER);
    box(x, y, 16, 6, STONE[1]);
    box(x, y + 6, 16, 1, STONE[0]);
    box(x + 7, y, 1, 6, STONE[0]);
  }
  if (!wet(tx, ty + 1)) box(x, y + 13, 16, 3, PAPER);
  if (!wet(tx - 1, ty)) {
    box(x - 3, y, 3, 16, PAPER);
    box(x, y, 3, 16, STONE[1]);
  }
  if (!wet(tx + 1, ty)) {
    box(x + 16, y, 3, 16, PAPER);
    box(x + 13, y, 3, 16, STONE[0]);
  }
}

function bridge([tx, ty, tw, th, across]: (typeof BRIDGES)[number]) {
  const [x, y, w, h] = [tx * TILE, ty * TILE, tw * TILE, th * TILE];
  if (across) {
    shade(x, y + h, w, 5);
    box(x - 4, y, w + 8, h, WOOD[3]);
    for (let i = 0; i < w + 8; i += 4) box(x - 4 + i, y, 1, h, WOOD[2]);
    for (const ry of [y - 4, y + h - 3]) {
      box(x - 4, ry, w + 8, 4, WOOD[1]);
      box(x - 4, ry, w + 8, 1, WOOD[2]);
      for (let i = 0; i <= w; i += 16) box(x - 4 + i, ry - 2, 4, 7, WOOD[0]);
    }
    return;
  }
  shade(x + w, y, 5, h);
  box(x, y - 6, w, h + 12, WOOD[3]);
  // The hump: treads close up towards the top of each side.
  for (let i = -6; i < h + 6; i += 4) box(x, y + i, w, 1, WOOD[2]);
  box(x, y + h / 2 - 12, w, 24, "#e8c090");
  box(x, y + h / 2 + 12, w, 2, WOOD[2]);
  for (const rx of [x - 2, x + w - 2]) {
    box(rx, y - 6, 4, h + 12, WOOD[1]);
    box(rx, y - 6, 1, h + 12, WOOD[2]);
    for (let i = -6; i <= h; i += 16) box(rx - 1, y + i, 6, 5, WOOD[0]);
  }
}

function roofRows(x: number, y: number, w: number, h: number, [dark, base, light]: string[]) {
  box(x, y, w, h, base);
  box(x, y, w, 2, light);
  for (let row = 8; row <= h; row += 8)
    for (let i = (row / 8) % 2 ? 0 : 4; i < w; i += 8)
      box(x + i, y + row - 1, Math.min(6, w - i), 1, dark);
  box(x + w - 4, y, 4, h, dark);
  box(x, y + h - 3, w, 3, dark);
}

function windowTile(x: number, y: number) {
  box(x + 3, y + 2, 10, 11, WOOD[1]);
  glass(x + 4, y + 3, 8, 8, INK);
  if (!night) for (let i = 0; i < 4; i++) box(x + 5 + i, y + 8 - i, 1, 1, "#4c90dc");
  box(x + 7, y + 3, 2, 8, WOOD[1]);
  box(x + 2, y + 12, 12, 2, WOOD[2]);
}

function emblem(sign: NonNullable<House["sign"]>, x: number, y: number) {
  box(x, y, 16, 12, PAPER);
  box(x, y + 12, 16, 1, WOOD[1]);
  if (sign === "cross") {
    box(x + 7, y + 2, 2, 8, "#2c7c54");
    box(x + 4, y + 5, 8, 2, "#2c7c54");
  } else if (sign === "bag") {
    box(x + 4, y + 5, 8, 6, "#3470c4");
    box(x + 6, y + 2, 4, 3, "#2858a8");
  } else if (sign === "loaf") {
    box(x + 3, y + 5, 10, 5, "#a87050");
    box(x + 5, y + 3, 6, 2, "#d09c70");
  } else if (sign === "capsule") {
    box(x + 4, y + 2, 8, 4, "#cc4030");
    box(x + 4, y + 6, 8, 4, "#d8b890");
  } else {
    box(x + 2, y + 3, 12, 7, "#d07840");
    box(x + 4, y + 3, 2, 7, "#f0b430");
    box(x + 10, y + 3, 2, 7, "#f0b430");
  }
}

/** How far down the roof ends, from the top of the house's first tile. */
const roofTall = (b: House) => (b.h > 4 && !b.gable ? 32 : 24);

/** The roof starts low in the top row, so that the heads of people behind it show there. */
function building(b: House) {
  const [x, w] = [b.x * TILE, b.w * TILE];
  const base = (b.door + 1) * TILE;
  const top = base - b.h * TILE;
  const wall = WALL[b.wall];
  const roof = ROOF[b.roof];
  const eave = top + roofTall(b);

  shade(x + 4, eave + 4, w, base - eave - 1);
  box(x + 1, eave, w - 2, base - eave, wall[1]);
  box(x + w - 6, eave, 5, base - eave, wall[0]);
  box(x + 1, base - 3, w - 2, 3, wall[0]);

  if (b.gable) {
    const peak = top + 4;
    const rise = eave - peak;
    for (let i = 0; i < rise; i++) {
      const half = Math.round(((i + 1) / rise) * (w / 2));
      box(x + w / 2 - half, peak + i, half * 2, 1, i % 8 === 7 ? roof[0] : roof[1]);
      box(x + w / 2 - half, peak + i, 3, 1, roof[2]);
      box(x + w / 2 + half - 4, peak + i, 4, 1, roof[0]);
    }
    box(x - 1, eave - 2, w + 2, 3, roof[0]);
  } else roofRows(x - 1, top + 8, w + 2, eave - top - 8, roof);
  shade(x + 1, eave + (b.gable ? 1 : 0), w - 2, 3);

  const door = x + Math.floor(b.w / 2) * TILE;
  if (b.kind === "museum") {
    // A stepped front and six columns.
    for (let i = 0; i < 12; i++) box(x + w / 2 - i * 4 - 4, eave - 12 + i, i * 8 + 8, 1, PAPER);
    box(x - 1, eave, w + 2, 6, PAPER);
    for (const c of [8, 30, 52, 82, 104, 126]) {
      shade(x + c + 3, eave + 9, 10, base - eave - 12);
      box(x + c, eave + 6, 10, base - eave - 9, PAPER);
      box(x + c + 6, eave + 6, 4, base - eave - 9, "#d8b890");
      box(x + c - 2, eave + 6, 14, 3, "#d8b890");
    }
    box(x - 1, base - 4, w + 2, 4, STONE[2]);
  } else if (b.kind === "gym") {
    for (const c of [1, 3, 9, 11]) {
      const px = x + c * TILE + 3;
      box(px - 2, eave + 6, 14, 2, WOOD[0]);
      box(px, eave + 8, 10, 40, "#cc4030");
      box(px + 6, eave + 8, 4, 40, "#a83030");
      box(px, eave + 48, 4, 4, "#cc4030");
      box(px + 6, eave + 48, 4, 4, "#a83030");
      box(px + 3, eave + 16, 4, 4, "#f0b430");
    }
    // The sign: a barge porter's hand weight.
    box(x + 4 * TILE, eave + 6, 5 * TILE, 30, PAPER);
    box(x + 4 * TILE, eave + 36, 5 * TILE, 2, WOOD[1]);
    box(x + 5 * TILE - 2, eave + 19, 52, 5, INK);
    for (const c of [-8, 48]) box(x + 5 * TILE + c, eave + 11, 8, 21, INK);
    box(door - 16, base - 44, 48, 44, WOOD[0]);
    for (const c of [-13, 9]) box(door + c, base - 41, 20, 41, WOOD[1]);
    box(door + 3, base - 20, 3, 4, "#f0b430");
    box(door + 10, base - 20, 3, 4, "#f0b430");
    return;
  } else if (b.kind === "bikes") {
    // A display window each side, with a bicycle in it.
    for (const c of [8, w - 40]) {
      box(x + c - 2, base - 32, 36, 26, WOOD[1]);
      glass(x + c, base - 30, 32, 22, "#a8d4f4");
      bike(x + c + 8, base - 18);
    }
    for (let i = 0; i < w; i += 8) {
      const c = i % 16 ? PAPER : "#2c7c54";
      box(x + i, base - 40, 8, 5, c);
      box(x + i + 1, base - 35, 6, 2, c);
    }
    if (!later) signWheel(door + 8, base - 58);
  } else {
    // Windows on the tile grid, every other column, clear of the door and the sign.
    for (let ty = Math.ceil((eave + 6) / TILE); ty <= b.door - (b.awning ? 2 : 1); ty++)
      for (let c = b.w > 3 ? 1 : 0; c < b.w - (b.w > 3 ? 1 : 0); c += b.w === 3 ? 2 : 1)
        if ((b.w === 3 || c % 2 === 1 || b.w === 5) && !(b.w === 5 && c === 2))
          windowTile(x + c * TILE, ty * TILE);
  }

  box(door + 1, base - 18, 14, 18, PAPER);
  box(door + 2, base - 16, 12, 16, WOOD[1]);
  box(door + 3, base - 15, 10, 15, WOOD[2]);
  box(door + 11, base - 8, 2, 2, PAPER);
  if (b.awning) {
    shade(x + 3, base - 19, w - 4, 3);
    for (let i = 0; i < w; i += 8) {
      const c = i % 16 ? PAPER : b.awning;
      box(x + i, base - 26, 8, 6, c);
      box(x + i + 1, base - 20, 6, 2, c);
    }
  }
  if (b.sign) emblem(b.sign, door, base - (b.awning ? 40 : 32));
}

/** The bicycle shop’s sign: an old lock wheel, whole, with ivy on it. */
function signWheel(cx: number, cy: number) {
  if (night) disc(cx, cy, 30, lamplight(0.45));
  ironWheel(cx, cy, 24, false);
  for (const [i, j] of [
    [-24, -6],
    [-22, 2],
    [-19, 10],
    [-15, -18],
    [-20, -12],
    [-12, 18],
    [-6, 22],
    [16, -18],
    [-24, 12],
  ]) {
    box(cx + i - 2, cy + j - 2, 6, 5, "#48a460");
    box(cx + i + 1, cy + j + 1, 3, 3, "#2c7c54");
    box(cx + i - 1, cy + j - 2, 2, 2, "#7cc870");
  }
}

/** The bakery's sack hoist: a beam, a rope with a flour sack, and an old lock wheel. */
function hoistWheel() {
  box(596, 484, 20, 4, WOOD[0]);
  box(612, 488, 2, 22, INK);
  box(607, 508, 12, 12, PAPER);
  if (!later) ironWheel(596, 496, 9, false);
}

function stall([tx, ty, stripe, goods]: (typeof STALLS)[number]) {
  const [x, y] = [tx * TILE, ty * TILE];
  shade(x + 6, y + 22, 44, 11);
  box(x + 3, y + 8, 3, 23, WOOD[0]);
  box(x + 42, y + 8, 3, 23, WOOD[0]);
  box(x + 2, y + 20, 44, 10, WOOD[2]);
  box(x + 2, y + 20, 44, 2, WOOD[3]);
  if (goods)
    for (let i = 0; i < 6; i++) {
      box(x + 6 + i * 6, y + 16 + (i % 2), 5, 5, goods);
      box(x + 7 + i * 6, y + 16 + (i % 2), 2, 1, PAPER);
    }
  // Sold out: an empty crate.
  else {
    box(x + 16, y + 14, 14, 7, WOOD[1]);
    box(x + 18, y + 16, 10, 1, WOOD[0]);
  }
  for (let i = 0; i < 48; i += 8) {
    const c = i % 16 ? PAPER : stripe;
    box(x + i, y + 1, 8, 9, c);
    box(x + i + 1, y + 10, 6, 2, c);
  }
  box(x, y + 1, 48, 1, PAPER);
}

function fountain() {
  const [x, y] = [22 * TILE, 29 * TILE];
  shade(x + 4, y + 20, 64, 30);
  box(x, y + 16, 64, 30, "#fff0d4");
  box(x + 4, y + 20, 56, 20, "#4c90dc");
  box(x + 4, y + 20, 56, 3, "#2858a8");
  box(x, y + 40, 64, 6, "#d8b890");
  for (const i of [10, 44]) box(x + i, y + 30, 8, 2, "#a8d4f4");
  box(x + 27, y + 8, 10, 26, "#d8b890");
  box(x + 27, y + 8, 5, 26, "#ecd4ac");
  box(x + 18, y + 8, 28, 4, "#fff0d4");
  box(x + 18, y + 12, 28, 2, "#d8b890");
  box(x + 30, y, 4, 8, "#a8d4f4");
  for (const i of [20, 42]) box(x + i, y + 15, 2, 12, "#a8d4f4");
}

function barge([tx, ty, long, up, load]: (typeof BARGES)[number]) {
  const [x, y] = [tx * TILE, ty * TILE];
  const len = long * TILE - 4;
  /** A box in the boat's own terms: along it, and across its 14 pixels. */
  const part = (a: number, c: number, l: number, t: number, colour: string) =>
    up ? box(x + 1 + c, y + 2 + a, t, l, colour) : box(x + 2 + a, y + 1 + c, l, t, colour);
  shade(x + 4, y + 5, up ? 13 : len, up ? len : 13);
  part(0, 3, len, 8, WOOD[0]);
  part(3, 0, len - 6, 14, WOOD[1]);
  part(3, 0, len - 6, 2, WOOD[2]);
  for (let a = 8; a + 14 < len; a += 14) {
    part(a, 3, 11, 9, load);
    part(a, 3, 11, 2, PAPER);
    part(a + 5, 3, 2, 9, WOOD[0]);
  }
}

function gates() {
  for (const [i, ty] of GATES.entries()) {
    const [x, y] = [35 * TILE, ty * TILE];
    shade(x, y + 14, 64, 5);
    box(x - 3, y, 70, 13, WOOD[1]);
    box(x - 3, y, 70, 3, WOOD[2]);
    box(x + 31, y, 2, 13, WOOD[0]);
    for (const c of [6, 22, 40, 56]) box(x + c, y + 5, 3, 6, STONE[0]);
    // The long beam you push to swing a gate.
    const [bx, len] = i ? [33 * TILE + 12, 38] : [39 * TILE - 2, 20];
    shade(bx + 2, y + 12, len, 3);
    box(bx, y + 6, len, 6, WOOD[2]);
    box(bx, y + 6, len, 2, WOOD[3]);
  }
  // Held high on the upper side, drained low below: water squirts where the gate leaks.
  const [x, y] = [35 * TILE, 16 * TILE];
  box(x, y + 13, 64, 3 * TILE + 3, "#2858a8");
  if (later) return;
  for (const c of [30, 33, 27]) box(x + c, y + 13 + (c % 5), 2, 12, "#a8d4f4");
  box(x + 24, y + 28, 16, 2, PAPER);
}

/* Warm stone: lit edge, walkway, face, shade. */
const WALLSTONE = ["#fff0d4", "#d8ccbc", "#b8a498", "#8c7880"];
const [CAP, WALK, FACE, DEEP] = WALLSTONE;

/** Flags underfoot, between two parapets. */
function walkway(x: number, y: number, w: number, h: number, step = 12, across = w > h) {
  box(x, y, w, h, WALK);
  for (let i = 0; i < (across ? w : h); i += step)
    if (across) box(x + i, y, 1, h, FACE);
    else box(x, y + i, w, 1, FACE);
}
/** A parapet's teeth, running across or down. */
function merlons(x: number, y: number, len: number, across: boolean, step = 10, tooth = 6) {
  if (across) box(x, y + 3, len, 3, FACE);
  else box(x + 2, y, 3, len, FACE);
  for (let i = 0; i < len; i += step)
    if (across) {
      box(x + i, y, tooth, 5, CAP);
      box(x + i, y + 5, tooth, 3, DEEP);
    } else {
      box(x, y + i, 7, tooth, CAP);
      box(x, y + i + tooth, 7, 2, DEEP);
    }
}
function masonry(x: number, y: number, w: number, h: number) {
  box(x, y, w, h, FACE);
  for (let row = 0; row < h; row += 8) {
    const tall = Math.min(7, h - row);
    if (tall === 7) box(x, y + row + 7, w, 1, DEEP);
    for (let i = (row / 8) % 2 ? 4 : 12; i < w; i += 16) box(x + i, y + row, 1, tall, DEEP);
  }
  box(x, y, w, 3, DEEP);
}
/** A round-headed opening in a face, with its ring of stones. */
function arch(x: number, y: number, w: number, h: number, inside: string) {
  const r = w / 2;
  const half = (j: number) => (j < r ? Math.round(Math.sqrt(r * r - (r - j - 0.5) ** 2)) : r);
  // All the stones first, or they would cover the rows of the opening above them.
  for (let j = 0; j < h; j++) box(x + r - half(j) - 3, y + j - 3, half(j) * 2 + 6, 1, CAP);
  for (let j = 0; j < h; j++) box(x + r - half(j), y + j, half(j) * 2, 1, inside);
}

function walls() {
  const [right, bottom] = [W * TILE, H * TILE];
  const inner = [3 * TILE, right - 3 * TILE];
  // The shade they throw into town.
  shade(inner[0], 4 * TILE, right - 6 * TILE, 6);
  shade(inner[0], 4 * TILE, 6, 41 * TILE);

  // North: walk on top, face below.
  walkway(0, 0, right, 32);
  merlons(0, 0, right, true);
  masonry(0, 32, right, 32);
  box(0, 30, right, 3, CAP);
  // South: the walk, then its face to the country outside.
  walkway(0, 45 * TILE, right, 32);
  merlons(0, 45 * TILE - 3, right, true);
  merlons(0, 47 * TILE - 8, right, true);
  masonry(0, 47 * TILE, right, 16);
  // West and east.
  for (const x of [0, right - 3 * TILE]) {
    walkway(x, 2 * TILE, 48, bottom - 5 * TILE);
    merlons(x, 2 * TILE, bottom - 5 * TILE, false);
    merlons(x + 41, 2 * TILE, bottom - 5 * TILE, false);
  }

  // The side canal comes in under the north wall, through its face.
  arch(35 * TILE + 4, 36, 56, 28, "#22304c");
  box(35 * TILE + 4, 54, 56, 10, "#2858a8");
  for (let i = 8; i < 56; i += 10) box(35 * TILE + 4 + i, 40, 2, 22, STONE[0]);
  // The great canal leaves under the side walls, the basin under the south one.
  const mouth = (x: number, y: number, w: number, h: number) => {
    box(x, y, w, h, "#2858a8");
    box(x, y - 4, w, 4, CAP);
    box(x, y + h, w, 4, CAP);
  };
  for (const [x, edge] of [
    [2 * TILE, 3 * TILE - 6],
    [45 * TILE, 45 * TILE],
  ]) {
    mouth(x, 23 * TILE + 8, 16, 3 * TILE - 2);
    box(edge, 23 * TILE + 8, 6, 3 * TILE - 2, "#22304c");
    for (let j = 6; j < 3 * TILE - 2; j += 10) box(edge, 23 * TILE + 8 + j, 6, 2, STONE[0]);
  }
  arch(8 * TILE + 6, 45 * TILE - 2, 36, 12, "#22304c");

  // The gates: the roads run under the walk.
  arch(23 * TILE + 2, 34, 28, 30, "#22304c");
  box(23 * TILE + 6, 52, 20, 12, "#5c5c70");
  // The north one is shut, with bars like the canal's.
  for (let i = 4; i < 28; i += 6) box(23 * TILE + 2 + i, 38, 2, 26, STONE[1]);
  arch(23 * TILE + 2, 45 * TILE - 4, 28, 14, "#22304c");
  arch(23 * TILE + 2, 47 * TILE + 2, 28, 14, "#22304c");
}

/** Steps up to the walk, climbing away from the street. */
function steps([tx, ty, th]: (typeof STEPS)[number]) {
  const [x, y, h] = [tx * TILE, ty * TILE, th * TILE];
  const north = ty < 24;
  shade(x + 32, y + 4, 5, h - 4);
  for (let j = 0; j < h; j += 6) {
    // Lighter the higher they go.
    const high = north ? j < h / 2 : j >= h / 2;
    box(x, y + j, 32, 4, high ? CAP : WALK);
    box(x, y + j + 4, 32, 2, DEEP);
  }
  for (const side of [x - 2, x + 30]) {
    box(side, y, 4, h, FACE);
    box(side, y, 1, h, CAP);
  }
}

/** `face` is how much of it is stone, and the rest is roof. `door` is the x of a doorway, from its left. */
function tower(
  [tx, ty, tw, th]: (typeof TOWERS)[number],
  { face = 34, door, lit = false }: { face?: number; door?: number; lit?: boolean } = {},
) {
  const [x, y, w, h] = [tx * TILE, ty * TILE, tw * TILE, th * TILE];
  const cap = h - face;
  shade(x + 4, y + cap + 6, w, face - 6);
  masonry(x, y + cap, w, face);
  if (door !== undefined) arch(x + door, y + cap + 7, 12, face - 7, "#22304c");
  // The window is in the middle, or in the middle of what the doorway leaves.
  const mid = door === undefined ? w / 2 : door < w / 2 ? w - 7 : 7;
  glass(x + mid - 3, y + cap + 9, 6, 10, lit ? LIT : INK);
  box(x + mid - 4, y + cap + 19, 8, 2, CAP);
  roofRows(x - 2, y + 2, w + 4, cap - 2, ROOF.red);
  box(x - 2, y + cap, w + 4, 3, ROOF.red[0]);
}

/** A ring of grey iron on eight spokes. Broken, a third of it is gone and lies beside it. */
function ironWheel(cx: number, cy: number, r: number, broken: boolean) {
  const gone = (a: number) => broken && a > -1.5 && a < 0.55;
  const dot = (i: number, j: number, size: number, c: string) =>
    box(Math.round(cx + i) - (size >> 1), Math.round(cy + j) - (size >> 1), size, size, c);
  for (const [size, at, c] of [
    [7, r, INK],
    [5, r, "#6c7488"],
    [2, r + 1, "#b8c0cc"],
  ] as const)
    for (let a = -Math.PI; a < Math.PI; a += 0.06)
      if (!gone(a)) dot(Math.cos(a) * at, Math.sin(a) * at, size, c);
  for (let n = 0; n < 8; n++) {
    const a = -Math.PI + (n * Math.PI) / 4;
    const long = gone(a) ? r * 0.45 : r;
    for (let d = 3; d < long; d++) dot(Math.cos(a) * d, Math.sin(a) * d, 3, "#4c5468");
  }
  dot(0, 0, 9, INK);
  dot(0, 0, 5, "#b8c0cc");
}

function lockWheel([tx, ty]: [number, number]) {
  const [x, y] = [tx * TILE, ty * TILE];
  shade(x + 6, y + 26, 26, 6);
  box(x + 13, y + 16, 6, 14, STONE[0]);
  box(x + 8, y + 28, 16, 4, STONE[0]);
  ironWheel(x + 16, y + 13, 15, !later);
  if (later) return;
  // The piece that came off.
  for (const [i, j, w, h] of [
    [24, 27, 9, 5],
    [30, 22, 5, 7],
    [-2, 30, 7, 4],
  ]) {
    box(x + i - 1, y + j - 1, w + 2, h + 2, INK);
    box(x + i, y + j, w, h, "#6c7488");
  }
  // A crack flash, so the eye finds it from far off.
  for (const [i, j] of [
    [28, -2],
    [32, 3],
    [23, -5],
  ]) {
    box(x + i, y + j, 3, 3, "#fff0d4");
    box(x + i + 1, y + j - 2, 1, 7, "#f0b430");
  }
}

/** A parked bicycle from the side, the size of the ridden ones: 16 wide, its wheels' tops at y. */
function bike(x: number, y: number) {
  for (const w of [0, 10]) {
    box(x + w + 1, y, 4, 1, INK);
    box(x + w + 1, y + 5, 4, 1, INK);
    box(x + w, y + 1, 1, 4, INK);
    box(x + w + 5, y + 1, 1, 4, INK);
  }
  box(x + 3, y + 2, 10, 1, "#cc4030");
  box(x + 5, y - 1, 1, 3, "#cc4030");
  box(x + 3, y - 2, 5, 1, INK);
  box(x + 13, y - 3, 1, 6, "#cc4030");
  box(x + 12, y - 3, 3, 1, INK);
}

function tube() {
  const [x, y] = [44 * TILE, 4 * TILE];
  shade(x + 7, y + 6, 10, 64);
  // Down to the post office's roof, which starts 8 into the next tile.
  box(x + 3, y + 2, 10, 70, "#d07840");
  box(x + 3, y + 2, 4, 70, "#f0a060");
  for (let i = 0; i < 64; i += 20) box(x + 1, y + i, 14, 4, "#f0b430");
}

function planter([tx, ty]: [number, number]) {
  const [x, y] = [tx * TILE, ty * TILE];
  shade(x + 4, y + 10, 12, 8);
  box(x + 2, y + 8, 12, 8, WOOD[2]);
  box(x + 2, y + 8, 12, 2, WOOD[3]);
  for (const [j, inset, h] of [
    [-12, 4, 2],
    [-10, 2, 3],
    [-7, 0, 9],
    [2, 2, 3],
    [5, 4, 3],
  ]) {
    box(x + inset, y + j, 16 - 2 * inset, h, "#48a460");
    box(x + 8, y + j, 8 - inset, h, "#2c7c54");
  }
  box(x + 4, y - 8, 4, 3, "#7cc870");
}

/** A lamp and its shadow, for the wall. In the town the game draws them. */
function lamp(tx: number, ty: number) {
  const art = OUTDOOR.lamp();
  const [x, y] = [tx * TILE, ty * TILE];
  for (const row of [0, 1]) {
    const top = y - TILE + row * TILE;
    for (let j = 0; j < TILE; j++)
      for (let i = 0; i < TILE; i++)
        if (art.p[(row * TILE + j) * art.w + i])
          tint(x + i + 2, top + j + 1, 1, 1, (c) => blend(c, tone(INK), 0.3));
  }
  for (const row of [0, 1]) stamp(art, night ? 1 : 0, row, x, y - TILE + row * TILE);
}

/** Lamplight at `alpha`, laid over the night. */
const lamplight = (alpha: number) => (x: number, y: number, w: number) =>
  tint(x, y, w, 1, (c) => blend(c, LIT, alpha));

/** Something that stands in town: its last row of tiles, and what of it people walk behind. */
type Thing = {
  base: number;
  behind: [x: number, y: number, w: number, h: number];
  draw: () => void;
};
/** From the back, so what is nearer covers what is behind. */
const THINGS = [
  ...HOUSES.map((b): Thing => {
    // Every row that is all roof, at most two. The first may start with some street showing.
    const rows = Math.min(2, Math.floor(roofTall(b) / TILE));
    return { base: b.door, behind: [b.x, b.door - b.h + 1, b.w, rows], draw: () => building(b) };
  }),
  ...STALLS.map((s): Thing => ({
    base: s[1] + 1,
    behind: [s[0], s[1], 3, 1],
    draw: () => stall(s),
  })),
  ...PLANTERS.map((p): Thing => ({
    base: p[1],
    behind: [p[0], p[1] - 1, 1, 1],
    draw: () => planter(p),
  })),
  { base: 31, behind: [22, 29, 4, 1], draw: fountain } satisfies Thing,
].sort((a, b) => a.base - b.base);

/**
 * Lamplight is in the picture, so it stays off the roofs. `far` is the town as the wall's top sees it:
 * with its lamps painted in, and paler by day, darker by night.
 */
function town(far: boolean) {
  pen = buf(W * TILE, H * TILE);
  const [grass, water] = [OUTDOOR.grass(), OUTDOOR.water()];
  grid.forEach((row, ty) =>
    row.forEach((c, tx) => {
      if ("~b=".includes(c) || (c === "G" && tx >= 35 && tx <= 38)) {
        stamp(water, 0, 0, tx * TILE, ty * TILE);
      } else if (c === "." || c === "#") {
        const tufts = (noise(tx + 2, ty) > 0.6 ? 1 : 0) + (noise(tx + 10, ty) > 0.6 ? 2 : 0);
        stamp(grass, tufts, 0, tx * TILE, ty * TILE);
      } else cobble(tx, ty, tx >= 15 && tx < 33 && ty >= 29 && ty < 39);
    }),
  );
  grid.forEach((row, ty) => row.forEach((_, tx) => wet(tx, ty) && quay(tx, ty)));
  if (night)
    for (let x = 3 * TILE; x < 45 * TILE; x += 29)
      for (let i = 0; i < 4; i++) box(x + ((i * 3) % 7), 23 * TILE + 14 + i * 11, 6 - i, 1, LIT);

  // Red brick from the south gate to the bicycle shop's door.
  for (let y = 40 * TILE; y < 45 * TILE; y += 8)
    for (let x = 23 * TILE - ((y / 8) % 2 ? 4 : 0); x < 25 * TILE; x += 8) {
      const from = Math.max(x, 23 * TILE);
      box(from, y, Math.min(x + 7, 25 * TILE) - from, 7, "#d8785c");
    }
  // Light lies on the ground, so it goes down before anything that stands.
  if (night) {
    for (const r of [30, 17])
      for (const [x, y] of LAMPS) disc(x * TILE + 8, y * TILE + 10, r, lamplight(0.14));
    for (const b of HOUSES)
      disc((b.x + Math.floor(b.w / 2)) * TILE + 8, (b.door + 1) * TILE, 12, lamplight(0.14));
  }

  walls();
  STEPS.forEach(steps);
  for (const t of TOWERS) tower(t);
  // The wall's own picture draws these itself, nearer.
  if (!far) for (const t of CORNERS) tower(t);
  BRIDGES.forEach(bridge);
  gates();
  (later ? BARGES_LATER : BARGES).forEach(barge);
  tube();
  WHEELS.forEach(lockWheel);
  THINGS.forEach(({ draw }) => draw());
  hoistWheel();
  if (!far) return;
  for (const [x, y] of LAMPS) lamp(x, y);
  pen.p = pen.p.map((c) => c && blend(c, night ? "#101430" : "#dce8ff", 0.3));
}

/** Up the steps, on the wall, with the town below. */
function wallTop() {
  town(true);
  const [right, bottom] = [W * TILE, H * TILE];
  // The drop: the north wall's face, and the shadow under every side.
  masonry(48, 48, right - 96, 20);
  shade(48, 68, right - 96, 14);
  shade(48, 68, 14, bottom - 116);
  shade(48, bottom - 56, right - 96, 8);
  walkway(0, 0, right, 48);
  walkway(0, bottom - 48, right, 48);
  walkway(0, 48, 48, bottom - 96);
  walkway(right - 48, 48, 48, bottom - 96);
  merlons(0, 0, right, true);
  merlons(48, 43, right - 96, true);
  merlons(48, bottom - 48, right - 96, true);
  merlons(0, bottom - 8, right, true);
  for (const x of [0, right - 7]) merlons(x, 0, bottom, false);
  for (const x of [41, right - 48]) merlons(x, 48, bottom - 96, false);
  // Where the steps come up.
  for (const [x, y] of [
    [19 * TILE, 30],
    [27 * TILE, bottom - 46],
  ]) {
    box(x - 2, y - 2, 36, 22, DEEP);
    for (let j = 0; j < 20; j += 5) box(x, y + j, 32, 3, j < 10 === y < 99 ? FACE : CAP);
  }
  // The roofs of the gatehouses you ride past, clear of where you walk.
  for (const x of [21, 25])
    for (const y of [0, bottom - TILE]) roofRows(x * TILE - 2, y, 36, TILE, ROOF.red);
  // A guard stands in each corner tower's doorway, his bicycle parked beside it.
  for (const [x, y] of CORNERS) {
    const west = x === 0;
    tower([x, y, 2, 3], { face: 26, door: west ? 18 : 2 });
    bike(west ? 11 : right - 28, (y ? 43 : 3) * TILE + 10);
  }
}

/**
 * What the game cuts out of the finished picture to get what goes in front of people: clear where a thing
 * covers the tiles it says people walk behind, and solid everywhere else. Those are the `^` of the grid.
 */
function ground() {
  // `shade` skips clear pixels, so on an empty picture these leave only their own shapes.
  pen = buf(W * TILE, H * TILE);
  THINGS.forEach(({ draw }) => draw());
  const isBehind = (x: number, y: number) =>
    THINGS.some(({ behind: [l, t, w, h] }) => x >= l && x < l + w && y >= t && y < t + h);
  pen.p = pen.p.map((c, i) =>
    c && isBehind((i % pen.w) >> 4, Math.floor(i / pen.w) >> 4) ? null : INK,
  );
}

/**
 * The wall from outside, for Fold 4, in cells it can repeat: teeth, walk, then three rows of face. Its columns
 * are the wall, a tower's two halves, the gate's two halves, and the tower again with its window lit.
 */
function cityWall() {
  pen = buf(7 * TILE, 5 * TILE);
  // Towers first: the wall then covers their eaves, which would spill into the cells beside them.
  tower([1, 0, 2, 5], { face: 46 });
  tower([5, 0, 2, 5], { face: 46, lit: true });
  for (const [x, w] of [
    [0, TILE],
    [3 * TILE, 2 * TILE],
  ]) {
    walkway(x, 0, w, 32, TILE, true);
    merlons(x, 0, w, true, 8, 5);
    masonry(x, 32, w, 48);
    box(x, 30, w, 3, CAP);
  }
  // Two narrower than the town’s, so its stones stay in the gate’s own cells.
  arch(3 * TILE + 3, 46, 26, 34, "#22304c");
}

const light =
  (dark: boolean, draw: () => void, after = false) =>
  () => {
    night = dark;
    later = after;
    draw();
    return pen;
  };

export const SHEETS = {
  cardstoke: light(false, () => town(false)),
  "cardstoke-night": light(true, () => town(false)),
  "cardstoke-wall": light(false, wallTop),
  "cardstoke-wall-night": light(true, wallTop),
  "cardstoke-later": light(false, () => town(false), true),
  "cardstoke-later-night": light(true, () => town(false), true),
  "cardstoke-wall-later": light(false, wallTop, true),
  "cardstoke-wall-later-night": light(true, wallTop, true),
  "cardstoke-ground": light(false, ground),
  "city-wall": light(false, cityWall),
};
