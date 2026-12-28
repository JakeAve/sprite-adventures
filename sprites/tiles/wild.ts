import { buf, ell, INK, line, poly, rect, set, sheet, WHITE, type Sprite } from "../lib.ts";
import { blade, edges, PATH, ROOF, round, tile, TREE, WATER, WOOD, type Open } from "./outdoor.ts";

/*
 * The land and terrain outside the towns: forest, beach, cliffs and caves. Columns by rows.
 *
 * "Edge order" is every mix of open sides, as in path and water. Column: none, left, right, both.
 * Row: none, top, bottom, both.
 *
 * forest-floor 7x1  plain, left leaves, right leaves, both, mushrooms, tall grass, tall grass on a road
 * cave-floor   4x1  plain, left pebbles, right pebbles, both
 * sand         4x4  edge order, rounded over grass
 * surf         4x4  edge order, water open only toward a beach, rounded over sand
 * pale-tree    2x2  one tree, laid out like tree
 * cliff        4x4  edge order, an open bottom shows the face
 * cave-wall    4x4  edge order, the same but never clear
 * ice          4x4  edge order, rounded over cave floor
 * ledge        3x3  row: hop down, left, right. Column: first end, middle, last end
 * bridge       1x4  row: rails none, top, bottom, both
 * passage      7x1  steps, slope, cave mouth, cave exit, cave stairs, ladder, warp panel
 */

// Ramps, dark to light.
export const CLIFF = ["#6c4c54", "#94706c", "#c4a48c", "#ecd4b0"];
export const CAVE_WALL = ["#382c44", "#54425c", "#7c6880", "#a894a4"];
export const CAVE_FLOOR = ["#b8a09c", "#d4c0b4"];
export const SAND = ["#d4a458", "#e4bc70", "#f4d88c", "#fcecb0"];
export const ICE = ["#80b8e4", "#b4e0f8", "#ffffff"];
const FOREST = ["#1c5c48", "#348454", "#8cc86c"];
const LEAF = ["#b8843c", "#dcb45c"];
const BARK = ["#a89c94", "#f0e4d0"];
const DECK = ["#c89468", "#ecc89c"];
const WARP = ["#7a4c94", "#c8a0e0"];
const FOAM = "#ffffff";

/** A fallen leaf, 4 pixels wide. */
function leaf(b: Sprite, x: number, y: number) {
  rect(b, x + 1, y, 3, 2, LEAF[1]);
  rect(b, x, y + 1, 3, 2, LEAF[1]);
  rect(b, x + 1, y + 2, 2, 1, LEAF[0]);
  set(b, x + 3, y + 1, LEAF[0]);
}

function forestFloor(left: boolean, right: boolean) {
  const b = tile(FOREST[2]);
  if (left) leaf(b, 2, 3);
  if (right) leaf(b, 10, 10);
  return b;
}

function mushrooms() {
  const b = tile(FOREST[2]);
  for (const [x, y] of [
    [1, 2],
    [8, 7],
  ]) {
    rect(b, x + 2, y + 4, 2, 3, WHITE);
    rect(b, x + 1, y, 4, 1, ROOF[2]);
    rect(b, x, y + 1, 6, 2, ROOF[2]);
    rect(b, x, y + 3, 6, 1, ROOF[1]);
    rect(b, x + 1, y + 1, 2, 1, WHITE);
  }
  return b;
}

function tallGrass(ground = FOREST[2]) {
  const b = tile(ground);
  for (const y of [0, 8])
    for (const x of [0, 8]) {
      blade(b, x, y, 4, 8, FOREST[1]);
      blade(b, x + 3, y + 2, 5, 6, FOREST[0]);
    }
  return b;
}

function caveFloor(left: boolean, right: boolean) {
  const b = tile(CAVE_FLOOR[1]);
  if (left) {
    rect(b, 3, 4, 3, 2, CAVE_FLOOR[0]);
    rect(b, 6, 7, 2, 1, CAVE_FLOOR[0]);
  }
  if (right) rect(b, 11, 11, 2, 2, CAVE_FLOOR[0]);
  return b;
}

function sand(open: Open) {
  const b = tile(SAND[2]);
  rect(b, 3, 4, 3, 1, SAND[3]);
  rect(b, 11, 8, 2, 1, SAND[1]);
  rect(b, 5, 12, 2, 1, SAND[1]);
  if (open.bottom) {
    rect(b, 0, 15, 16, 1, SAND[1]);
    if (open.left) set(b, 1, 14, SAND[1]);
    if (open.right) set(b, 14, 14, SAND[1]);
  }
  return round(b, open);
}

function surf(open: Open) {
  const b = tile(WATER[2]);
  rect(b, 3, 5, 4, 2, WATER[3]);
  rect(b, 10, 11, 4, 2, WATER[3]);
  const band = (extra: number, c: string) => {
    for (let i = 0; i < 16; i++) {
      // The foam goes in and out every 8 pixels, so it carries on into the next tile.
      const deep = (i % 8 < 4 ? 2 : 3) + extra;
      if (open.left) rect(b, 0, i, deep, 1, c);
      if (open.right) rect(b, 16 - deep, i, deep, 1, c);
      if (open.top) rect(b, i, 0, 1, deep, c);
      if (open.bottom) rect(b, i, 16 - deep, 1, deep, c);
    }
  };
  band(2, WATER[3]);
  band(0, FOAM);
  return round(b, open);
}

function paleTree() {
  const b = buf(32, 32);
  const leaves = [TREE[1], TREE[2]];
  rect(b, 14, 20, 4, 12, BARK[1]);
  rect(b, 17, 20, 1, 12, BARK[0]);
  rect(b, 14, 26, 2, 1, WOOD[0]);
  rect(b, 16, 29, 2, 1, WOOD[0]);
  ell(b, 16, 17, 10.5, 6.5, leaves);
  ell(b, 16, 11.5, 8.5, 6.5, leaves);
  ell(b, 16, 6.5, 5.5, 5.5, leaves);
  rect(b, 13, 4, 3, 2, TREE[3]);
  rect(b, 10, 9, 3, 2, TREE[3]);
  rect(b, 8, 15, 3, 2, TREE[3]);
  return b;
}

/** A light top edge over a dark face. Seen from above when more of it lies below. */
function rock([seam, face, top, lip]: string[], { left, right, top: back, bottom }: Open) {
  const b = tile(bottom ? face : top);
  if (bottom) {
    // The dark side of each crag. They keep off the sides, so faces join.
    for (const [x, y, w] of [
      [2, 6, 5],
      [9, 9, 4],
    ])
      poly(
        b,
        [
          [x, 14],
          [x + w, y - 2],
          [x + w, 14],
        ],
        seam,
      );
    rect(b, 0, 14, 16, 2, seam);
    rect(b, 0, 0, 16, 4, lip);
    if (right) rect(b, 14, 0, 2, 16, seam);
  } else {
    if (left) rect(b, 0, 0, 2, 16, lip);
    if (back) rect(b, 0, 0, 16, 2, lip);
    // The side away from the light, so a narrow cliff doesn't look like a path.
    if (right) rect(b, 14, 0, 2, 16, seam);
  }
  return b;
}

function ice(open: Open) {
  const b = tile(ICE[1]);
  line(b, 3, 8, 8, 3, ICE[2], 2);
  line(b, 9, 13, 12, 10, ICE[2]);
  if (open.right) rect(b, 15, 0, 1, 16, ICE[0]);
  if (open.bottom) rect(b, 0, 14, 16, 2, ICE[0]);
  if (open.left) rect(b, 0, 0, 1, 16, ICE[2]);
  if (open.top) rect(b, 0, 0, 16, 1, ICE[2]);
  return round(b, open);
}

/** A low step. `end` is -1 for the first end, 1 for the last. The light edge is where you hop from. */
function ledge(way: "down" | "left" | "right", end: number) {
  const b = tile();
  // Paler than sand and cave floor.
  const colours = [PATH[3], PATH[3], CLIFF[2], CLIFF[2], CLIFF[1]];
  colours.forEach((c, i) => {
    // The ends are cut on the slant.
    const cut = Math.max(1, 4 - i);
    const from = end < 0 ? cut : 0;
    const long = 16 - (end ? cut : 0);
    if (way === "down") rect(b, from, 9 + i, long, 1, c);
    else rect(b, way === "right" ? 9 + i : 6 - i, from, 1, long, c);
  });
  // Notches, as in a cliff's face.
  for (let n = 3; n < 16; n += 5)
    if (way === "down") rect(b, n, 12, 1, 1, CLIFF[1]);
    else set(b, way === "right" ? 12 : 3, n, CLIFF[1]);
  return b;
}

function bridge(top: boolean, bottom: boolean) {
  const b = tile(DECK[1]);
  for (let x = 3; x < 16; x += 4) rect(b, x, 0, 1, 16, DECK[0]);
  for (const y of [top && 0, bottom && 13]) {
    if (y === false) continue;
    rect(b, 0, y, 16, 3, WOOD[1]);
    rect(b, 6, y, 3, 3, WOOD[0]);
  }
  return b;
}

function steps() {
  const b = tile(CLIFF[2]);
  for (let y = 0; y < 16; y += 4) {
    rect(b, 0, y, 16, 2, CLIFF[3]);
    rect(b, 0, y + 3, 16, 1, CLIFF[1]);
  }
  return b;
}

function slope() {
  const b = tile(PATH[1]);
  for (const y of [2, 10]) {
    line(b, 3, y, 6, y + 3, PATH[0], 2);
    line(b, 11, y, 8, y + 3, PATH[0], 2);
  }
  return b;
}

function mouth() {
  const b = rock(CLIFF, { left: false, right: false, top: false, bottom: true });
  rect(b, 1, 4, 14, 10, CLIFF[1]);
  ell(b, 8, 11, 6, 6, [INK, INK], { seams: false });
  rect(b, 2, 11, 12, 5, INK);
  return b;
}

/** Daylight on the floor. */
function exit() {
  const b = tile(PATH[2]);
  rect(b, 0, 4, 16, 12, PATH[3]);
  return b;
}

function stairs() {
  const b = tile(CAVE_WALL[0]);
  for (let i = 0; i < 4; i++) {
    rect(b, i * 4, 9 - i * 3, 4, 7 + i * 3, CAVE_WALL[2]);
    rect(b, i * 4, 9 - i * 3, 4, 2, CAVE_FLOOR[1]);
    rect(b, i * 4, 11 - i * 3, 1, 5 + i * 3, CAVE_WALL[1]);
  }
  return b;
}

function ladder() {
  const b = tile();
  rect(b, 1, 1, 14, 14, INK);
  rect(b, 2, 0, 12, 16, INK);
  for (const x of [3, 11]) rect(b, x, 0, 2, 16, WOOD[3]);
  for (let y = 2; y < 16; y += 4) rect(b, 5, y, 6, 2, WOOD[2]);
  return b;
}

function warp() {
  const b = tile();
  [WARP[0], WARP[1], WARP[0], FOAM].forEach((c, i) =>
    rect(b, 1 + i * 2, 1 + i * 2, 14 - i * 4, 14 - i * 4, c),
  );
  return b;
}

const ENDS = [-1, 0, 1];

export const SHEETS = {
  "forest-floor": () =>
    sheet("tiles", [
      [
        forestFloor(false, false),
        forestFloor(true, false),
        forestFloor(false, true),
        forestFloor(true, true),
        mushrooms(),
        tallGrass(),
        tallGrass(PATH[2]),
      ],
    ]),
  "cave-floor": () =>
    sheet("tiles", [
      [
        caveFloor(false, false),
        caveFloor(true, false),
        caveFloor(false, true),
        caveFloor(true, true),
      ],
    ]),
  sand: () => sheet("tiles", edges(sand)),
  surf: () => sheet("tiles", edges(surf)),
  "pale-tree": paleTree,
  cliff: () =>
    sheet(
      "tiles",
      edges((open) => round(rock(CLIFF, open), open)),
    ),
  "cave-wall": () =>
    sheet(
      "tiles",
      edges((open) => rock(CAVE_WALL, open)),
    ),
  ice: () => sheet("tiles", edges(ice)),
  ledge: () =>
    sheet(
      "tiles",
      (["down", "left", "right"] as const).map((way) => ENDS.map((end) => ledge(way, end))),
    ),
  bridge: () =>
    sheet("tiles", [
      [bridge(false, false)],
      [bridge(true, false)],
      [bridge(false, true)],
      [bridge(true, true)],
    ]),
  passage: () => sheet("tiles", [[steps(), slope(), mouth(), exit(), stairs(), ladder(), warp()]]),
};
