import {
  buf,
  ell,
  fromRows,
  INK,
  line,
  poly,
  rect,
  set,
  sheet,
  WHITE,
  type Sprite,
} from "../lib.ts";

// Ramps, dark to light.
export const GRASS = ["#3c8c50", "#6cba5c", "#a4dc7c", "#c8ec9c"];
export const TREE = ["#1c5c48", "#2c7c54", "#48a460", "#7cc870"];
export const PATH = ["#d89c70", "#ecc090", "#fae2b8", "#fff2d8"];
export const WATER = ["#2858a8", "#3470c4", "#4c90dc", "#a8d4f4"];
export const ROOF = ["#a83030", "#cc4030", "#ee6444", "#ff9068"];
export const WALL = ["#d8b890", "#ecd4ac", "#fff0d4", "#fffaf0"];
export const WOOD = ["#5c3c3c", "#7c5044", "#a87050", "#d09c70"];
const LIT = "#ffdc78";

export function tile(ground?: string) {
  const b = buf(16, 16);
  if (ground) rect(b, 0, 0, 16, 16, ground);
  return b;
}

export const blade = (b: Sprite, x: number, y: number, w: number, h: number, c: string) =>
  poly(
    b,
    [
      [x, y + h],
      [x + w / 2, y],
      [x + w, y + h],
    ],
    c,
  );

function grass(left: boolean, right: boolean) {
  const b = tile(GRASS[2]);
  if (left) blade(b, 2, 3, 4, 4, GRASS[3]);
  if (right) blade(b, 10, 11, 4, 4, GRASS[3]);
  return b;
}

function flowers() {
  const b = tile(GRASS[2]);
  for (const [x, y] of [
    [4, 4],
    [11, 6],
    [6, 11],
  ]) {
    rect(b, x - 2, y, 6, 2, WHITE);
    rect(b, x, y - 2, 2, 6, WHITE);
    rect(b, x, y, 2, 2, "#f0b430");
  }
  return b;
}

function tallGrass(ground = GRASS[2]) {
  const b = tile(ground);
  for (const y of [0, 8])
    for (const x of [0, 8]) {
      blade(b, x, y, 4, 8, GRASS[1]);
      blade(b, x + 3, y + 2, 5, 6, GRASS[0]);
    }
  return b;
}

export type Open = { left: boolean; right: boolean; top: boolean; bottom: boolean };

/** Every mix of open sides. Column: none, left, right, both. Row: none, top, bottom, both. */
export const edges = (draw: (open: Open) => Sprite) =>
  [0, 1, 2, 3].map((row) =>
    [0, 1, 2, 3].map((col) =>
      draw({ left: !!(col & 1), right: !!(col & 2), top: !!(row & 1), bottom: !!(row & 2) }),
    ),
  );

/** Clears the outer corners, so the grass below rounds them off. */
export function round(b: Sprite, { left, right, top, bottom }: Open) {
  for (const [x, y, cut] of [
    [0, 0, left && top],
    [15, 0, right && top],
    [0, 15, left && bottom],
    [15, 15, right && bottom],
  ] as const) {
    if (!cut) continue;
    const inX = x ? -1 : 1;
    const inY = y ? -1 : 1;
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [0, 1],
    ])
      b.p[(y + j * inY) * 16 + x + i * inX] = null;
  }
  return b;
}

function path(open: Open) {
  const b = tile(PATH[2]);
  if (open.bottom) {
    rect(b, 0, 15, 16, 1, PATH[1]);
    if (open.left) set(b, 1, 14, PATH[1]);
    if (open.right) set(b, 14, 14, PATH[1]);
  }
  return round(b, open);
}

function water(open: Open) {
  const b = tile(WATER[2]);
  rect(b, 3, 5, 4, 2, WATER[3]);
  rect(b, 10, 11, 4, 2, WATER[3]);
  if (open.left) rect(b, 0, 0, 2, 16, WATER[1]);
  if (open.top) rect(b, 0, 0, 16, 3, WATER[0]);
  return round(b, open);
}

function fence({ left, right, top, bottom }: Open) {
  const b = tile();
  if (!top) rect(b, 7, 0, 2, 6, WOOD[3]);
  if (!bottom) rect(b, 7, 10, 2, 6, WOOD[3]);
  const from = left ? 6 : 0;
  const to = right ? 10 : 16;
  rect(b, from, 5, to - from, 3, WOOD[3]);
  rect(b, from, 10, to - from, 2, WOOD[2]);
  rect(b, 6, 3, 4, 11, WOOD[1]);
  rect(b, 6, 2, 4, 2, WOOD[3]);
  return b;
}

function tree() {
  const b = buf(32, 32);
  const leaves = [TREE[1], TREE[2]];
  rect(b, 14, 22, 4, 10, WOOD[1]);
  rect(b, 14, 22, 2, 10, WOOD[2]);
  ell(b, 10.5, 19.5, 6.5, 6.5, leaves);
  ell(b, 21.5, 19.5, 6.5, 6.5, leaves);
  ell(b, 16, 13.5, 9.5, 10.5, leaves);
  rect(b, 12, 6, 4, 2, TREE[3]);
  rect(b, 10, 9, 2, 3, TREE[3]);
  return b;
}

/** [shade, base, light] of the red, blue and brown roofs. Blue is darker than the water. */
const ROOFS = [ROOF.slice(1), WATER, WOOD.slice(1)];

/** `side` is left, middle, right. `part` is ridge, body, eave. */
function roof([shade, base, light]: string[], side: number, part: number) {
  const b = tile();
  for (let y = part ? 0 : 3; y < (part === 2 ? 13 : 16); y++) {
    const slope = part === 0 ? Math.round(6 - ((y - 3) * 5) / 12) : part === 1 ? 1 : 0;
    const from = side === 0 ? slope : 0;
    const to = side === 2 ? 16 - slope : 16;
    for (let x = from; x < to; x++) {
      const row = Math.floor(y / 8);
      const lap = y % 8 === 7 && (x + row * 4) % 8 < 6;
      const dark = lap || (side === 2 && x >= to - 4) || (part === 2 && y > 10);
      set(b, x, y, part === 0 && y < 5 ? light : dark ? shade : base);
    }
  }
  // The wall in the shade of the eave, so walls of any height can follow.
  if (part === 2) rect(b, side === 0 ? 4 : 0, 13, side === 1 ? 16 : 12, 3, WALL[0]);
  return b;
}

const PANES = { window: INK, lit: LIT };

function wall(piece: "left" | "middle" | "right" | "window" | "lit" | "door", foot: boolean) {
  const b = tile();
  const from = piece === "left" ? 4 : 0;
  const to = piece === "right" ? 12 : 16;
  rect(b, from, 0, to - from, 16, WALL[2]);
  if (piece === "right") rect(b, 8, 0, 4, 16, WALL[1]);
  if (foot) rect(b, from, 13, to - from, 3, WALL[0]);
  if (piece === "window" || piece === "lit") {
    rect(b, 3, 1, 10, 10, WOOD[1]);
    rect(b, 4, 2, 8, 8, PANES[piece]);
    if (piece === "window") line(b, 5, 7, 9, 3, WATER[1]);
    rect(b, 7, 2, 2, 8, WOOD[1]);
    rect(b, 2, 10, 12, 2, WOOD[2]);
  }
  if (piece === "door") {
    const top = foot ? 0 : 9;
    rect(b, 2, top, 12, 16 - top, WOOD[1]);
    rect(b, 3, foot ? 0 : 10, 10, 16, WOOD[2]);
    if (foot) rect(b, 11, 3, 1, 2, WALL[3]);
  }
  return b;
}

function sign() {
  const b = tile();
  rect(b, 7, 10, 3, 6, WOOD[1]);
  rect(b, 1, 2, 14, 9, WOOD[2]);
  rect(b, 1, 2, 14, 1, WOOD[3]);
  rect(b, 3, 5, 10, 1, WOOD[0]);
  rect(b, 3, 8, 7, 1, WOOD[0]);
  return b;
}

// L and l are the glass and P and p the iron, light then shade. G and h are glints.
const LAMP = [
  "................",
  ".......hP.......",
  ".......PP.......",
  ".....hhPPpp.....",
  "....hPPPPPpp....",
  "...PPPPPPPppp...",
  "...pppppppppp...",
  "....GLLLLLll....",
  "....GLLLLLll....",
  "....GLLLLLll....",
  "....LLLLLlll....",
  ".....LLLLll.....",
  ".....LLLlll.....",
  ".....PPPPpp.....",
  "......PPpp......",
  ".......Pp.......",
  ".......Pp.......",
  ".....PPPppp.....",
  ".......Pp.......",
  ".......Pp.......",
  ".......Pp.......",
  ".......Pp.......",
  ".......Pp.......",
  ".......Pp.......",
  ".......Pp.......",
  ".......Pp.......",
  ".......Pp.......",
  "......PPpp......",
  "......PPpp......",
  ".....PPPPpp.....",
  ".....PPPPpp.....",
  "................",
];
const IRON = { h: "#8c8c9c", P: "#5c5c70", p: "#3c3c50" };
const GLASS = { G: "#fffaf0", L: "#a8d4f4", l: "#7cb0e4" };
const LAMPLIGHT = { G: "#fff0b0", L: "#fff0b0", l: LIT };

const SIDES = [0, 1, 2];

export const SHEETS = {
  grass: () =>
    sheet("tiles", [
      [
        grass(false, false),
        grass(true, false),
        grass(false, true),
        grass(true, true),
        flowers(),
        tallGrass(),
        tallGrass(PATH[2]),
      ],
    ]),
  path: () => sheet("tiles", edges(path)),
  water: () => sheet("tiles", edges(water)),
  fence: () => sheet("tiles", edges(fence)),
  tree,
  roof: () =>
    sheet(
      "tiles",
      ROOFS.flatMap((colours) =>
        SIDES.map((part) => SIDES.map((side) => roof(colours, side, part))),
      ),
    ),
  wall: () =>
    sheet(
      "tiles",
      [false, true].map((foot) =>
        (["left", "middle", "right", "window", "lit", "door"] as const).map((piece) =>
          wall(piece, foot),
        ),
      ),
    ),
  sign: () => sheet("tiles", [[sign()]]),
  lamp: () =>
    sheet(
      "tiles",
      [0, 16].map((y) =>
        [GLASS, LAMPLIGHT].map((glass) => fromRows(LAMP.slice(y, y + 16), { ...IRON, ...glass })),
      ),
    ),
};
