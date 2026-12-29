/**
 * Indoor sheets, and the emblems that hang outside. Columns and rows count from 0.
 *
 * - floor 5x2: house planks, healing, shop, gym, lab. Rows: two versions, for x + y even and odd.
 * - room-wall 5x3: the same columns. Rows: cut top, upper face, lower face with skirting.
 * - wall-piece 5x1: window, picture, photo, panel, bicycle wheel. All go over an upper face.
 * - rug 3x9: left, middle, right. Rows: top, middle, bottom for house, then healing, then gym.
 * - mat 1x1: exit mat. Two go side by side.
 * - stairs 2x1: up, down.
 * - counter, table 4x2: left end, middle, right end, single. Rows: more of it below, front showing.
 * - bed 1x2: pillow end, foot end.
 * - furniture 9x2: books, goods, herb jars, trophies, screen, plant, stove, pennant, machine.
 *   Rows: top half, which goes over the back wall, and bottom half.
 * - emblem 3x2: healing, shop, gym. Rows: day, lit.
 */
import {
  buf,
  fromRows,
  get,
  INK,
  line,
  path,
  poly,
  rect,
  set,
  sheet,
  WHITE,
  type Sprite,
} from "../lib.ts";
import { PATH, ROOF, TREE, WALL, WATER, WOOD } from "./outdoor.ts";

const LIT = "#ffdc78";
const GOLD = ["#c88828", "#f0b430"];
const NAVY = [INK, "#30447c"];
const IRON = ["#3c4458", "#5c667c", "#8c98ac"];

type Style = { floor: string[]; top: string; lip: string; face: string[]; skirting: string[] };

/** House, healing, shop, gym, lab. Pairs are shade, base. */
const STYLES: Style[] = [
  {
    floor: ["#cca880", "#d8b48e"],
    top: WOOD[1],
    lip: WOOD[3],
    face: [WALL[1], WALL[2]],
    skirting: [WOOD[1], WOOD[2]],
  },
  {
    floor: ["#a8c0a8", "#b4cab2"],
    top: "#587868",
    lip: "#8cb094",
    face: ["#d0dcc0", "#e0e8d0"],
    skirting: ["#587868", "#789c80"],
  },
  {
    floor: ["#dab26c", "#e2be7c"],
    top: "#84502c",
    lip: "#e0a850",
    face: ["#b87c4c", "#c88c58"],
    skirting: ["#84502c", "#a0683c"],
  },
  {
    floor: ["#a8aabc", "#b4b6c6"],
    top: "#48547c",
    lip: "#94a0c0",
    face: ["#c0c8d8", "#d0d8e4"],
    skirting: ["#48547c", "#6474a0"],
  },
  {
    floor: ["#b0c8cc", "#c4d8d8"],
    top: "#305c64",
    lip: "#78b0b0",
    face: ["#d4e0dc", "#e8f0e8"],
    skirting: ["#3c7478", "#589898"],
  },
];

function tile(ground?: string) {
  const b = buf(16, 16);
  if (ground) rect(b, 0, 0, 16, 16, ground);
  return b;
}

function floor([shade, base]: string[], kind: number, odd: number) {
  const b = tile(base);
  if (kind === 0) {
    for (const y of [7, 15]) rect(b, 0, y, 16, 1, shade);
    rect(b, odd ? 11 : 3, odd ? 8 : 0, 1, 7, shade);
  }
  // Woven matting: the strips turn from one tile to the next.
  if (kind === 1)
    for (const i of [3, 7, 11, 15])
      rect(b, odd ? i : 0, odd ? 0 : i, odd ? 1 : 16, odd ? 16 : 1, shade);
  if (kind === 2 && odd) rect(b, 0, 0, 16, 16, shade);
  if (kind === 3) {
    rect(b, 0, 15, 16, 1, shade);
    rect(b, odd ? 15 : 7, 0, 1, 16, shade);
  }
  // Big tiles, with a small dark one where four corners meet.
  if (kind === 4) {
    rect(b, 0, 15, 16, 1, shade);
    rect(b, 15, 0, 1, 16, shade);
    if (odd) rect(b, 6, 6, 3, 3, shade);
  }
  return b;
}

function roomWall({ top, lip, face, skirting }: Style, kind: number, row: number) {
  if (row === 0) return tile(top);
  const b = tile(face[1]);
  if (kind === 0) for (const x of [2, 10]) rect(b, x, 0, 4, 16, face[0]);
  if (kind === 2) for (const x of [7, 15]) rect(b, x, 0, 1, 16, face[0]);
  if (kind === 4) rect(b, 15, 0, 1, 16, face[0]);
  if (row === 1) {
    rect(b, 0, 0, 16, 2, lip);
    rect(b, 0, 2, 16, 1, face[0]);
  } else {
    if (kind === 1) rect(b, 0, 3, 16, 10, face[0]);
    if (kind === 1 || kind === 3) rect(b, 0, 2, 16, 1, lip);
    if (kind === 4) rect(b, 0, 7, 16, 2, lip);
    rect(b, 0, 12, 16, 4, skirting[0]);
    rect(b, 0, 12, 16, 1, skirting[1]);
  }
  return b;
}

function window() {
  const b = tile();
  rect(b, 2, 3, 12, 11, WOOD[1]);
  rect(b, 3, 4, 10, 9, WATER[3]);
  line(b, 4, 10, 6, 8, WHITE);
  line(b, 9, 7, 11, 5, WHITE);
  rect(b, 7, 4, 2, 9, WOOD[1]);
  rect(b, 1, 13, 14, 2, WOOD[2]);
  return b;
}

function picture() {
  const b = tile();
  rect(b, 2, 4, 12, 10, WOOD[1]);
  rect(b, 2, 4, 12, 1, WOOD[2]);
  rect(b, 3, 5, 10, 8, WATER[3]);
  poly(
    b,
    [
      [3, 13],
      [3, 10],
      [7, 7],
      [13, 12],
      [13, 13],
    ],
    TREE[2],
  );
  poly(
    b,
    [
      [7, 13],
      [13, 9],
      [13, 13],
    ],
    TREE[1],
  );
  rect(b, 10, 6, 2, 2, WHITE);
  return b;
}

/** The lock on opening day: two spoked wheels, and the crowd in front. */
function photo() {
  const b = tile();
  rect(b, 0, 2, 16, 13, WOOD[0]);
  rect(b, 1, 3, 14, 11, WALL[3]);
  const scene = fromRows(
    [
      "ssssssssssss",
      "sdddsssdddss",
      "dsmsdsdsmsds",
      "dmmmdsdmmmds",
      "dsmsdsdsmsds",
      "sdddsssdddss",
      "msmmsmmsmmsm",
      "dmddmddmddmd",
      "dddddddddddd",
    ],
    { s: "#ecd8b0", m: "#a07c54", d: "#6c4c34" },
  );
  scene.p.forEach((c, i) => set(b, 2 + (i % 12), 4 + Math.floor(i / 12), c));
  return b;
}

/** A page of history: a heading, and a lot of small print. */
function panel() {
  const b = tile();
  rect(b, 2, 2, 12, 13, IRON[1]);
  rect(b, 3, 3, 10, 11, WALL[3]);
  rect(b, 4, 4, 8, 2, ROOF[0]);
  for (const [y, w] of [
    [7, 8],
    [9, 7],
    [11, 8],
  ])
    rect(b, 4, y, w, 1, IRON[2]);
  return b;
}

const bicycleWheel = () =>
  fromRows(
    [
      "................",
      ".....kkkkkk.....",
      "...kkk.ss.kkk...",
      "..kks..ss..skk..",
      "..k.s..ss..s.k..",
      ".kk..s.ss.s..kk.",
      ".k....ssss....k.",
      ".kssssshhsssssk.",
      ".kssssshhsssssk.",
      ".k....ssss....k.",
      ".kk..s.ss.s..kk.",
      "..k.s..ss..s.k..",
      "..kks..ss..skk..",
      "...kkk.ss.kkk...",
      ".....kkkkkk.....",
      "................",
    ],
    { k: INK, s: IRON[2], h: GOLD[1] },
  );

/** Shade, base for house, healing, gym. */
const RUGS = [
  ["#a890b0", "#b8a2be"],
  ["#c8b07c", "#d6c292"],
  ["#8c9cc4", "#9cacd0"],
];

function rugs() {
  const b = buf(48, 144);
  RUGS.forEach(([shade, base], kind) => {
    const top = kind * 48;
    rect(b, 1, top + 1, 46, 46, base);
    rect(b, 1, top + 46, 46, 1, shade);
    const ring = (inset: number, dash: number) => {
      for (let i = inset; i < 48 - inset; i++)
        if (i % 4 < dash)
          for (const [x, y] of [
            [i, inset],
            [i, 47 - inset],
            [inset, i],
            [47 - inset, i],
          ])
            set(b, x, top + y, shade);
    };
    if (kind === 0) {
      for (let y = 2; y < 46; y += 2) for (const x of [0, 47]) set(b, x, top + y, base);
      ring(4, 4);
    }
    if (kind === 1) ring(4, 2);
    if (kind === 2) for (const inset of [3, 4, 6]) ring(inset, 4);
  });
  return b;
}

function mat() {
  const b = tile("#8c9464");
  for (const y of [1, 14]) rect(b, 0, y, 16, 1, "#747c50");
  poly(
    b,
    [
      [4, 6],
      [12, 6],
      [8, 10],
    ],
    "#b4bc84",
  );
  return b;
}

function stairs(down: boolean) {
  const b = tile(down ? WOOD[3] : WOOD[1]);
  if (down) [INK, ...WOOD.slice(0, 3)].forEach((c, i) => rect(b, 2, 2 + i * 3, 12, 3, c));
  else
    [PATH[2], PATH[1], WOOD[3], WOOD[3]].forEach((c, i) => {
      rect(b, 2, i * 4, 12, 2, c);
      rect(b, 2, i * 4 + 2, 12, 2, WOOD[2]);
    });
  return b;
}

/** Where a piece in this column starts and ends. */
const span = (col: number) => [col % 3 === 0 ? 1 : 0, col > 1 ? 15 : 16];

function counter(col: number, front: number) {
  const b = tile();
  const [from, to] = span(col);
  rect(b, from, 0, to - from, 16, WALL[1]);
  if (to === 15) rect(b, 13, 0, 2, 16, WALL[0]);
  if (front) {
    rect(b, from, 8, to - from, 1, WALL[0]);
    rect(b, from, 9, to - from, 7, WOOD[2]);
    rect(b, from, 14, to - from, 2, WOOD[1]);
    rect(b, 7, 9, 1, 5, WOOD[1]);
    if (to === 15) rect(b, 13, 9, 2, 7, WOOD[1]);
  }
  return b;
}

function table(col: number, front: number) {
  const b = tile();
  const [from, to] = span(col);
  rect(b, from, 0, to - from, front ? 10 : 16, WOOD[2]);
  if (from) rect(b, 1, 0, 1, front ? 10 : 16, WOOD[3]);
  if (front) {
    rect(b, from, 9, to - from, 1, WOOD[3]);
    rect(b, from, 10, to - from, 2, WOOD[1]);
    if (from) rect(b, 2, 12, 2, 4, WOOD[1]);
    if (to === 15) rect(b, 12, 12, 2, 4, WOOD[1]);
  }
  return b;
}

function bed() {
  const b = buf(16, 32);
  rect(b, 1, 1, 14, 30, WOOD[1]);
  rect(b, 1, 0, 14, 4, WOOD[2]);
  rect(b, 1, 0, 14, 1, WOOD[3]);
  rect(b, 2, 4, 12, 7, WALL[1]);
  rect(b, 4, 5, 8, 4, WHITE);
  const patches = [WATER[2], GOLD[1], TREE[3], WALL[2], "#9c84b8"];
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 3; x++) rect(b, 2 + x * 4, 11 + y * 4, 4, 4, patches[(x + y * 2) % 5]);
  rect(b, 1, 27, 14, 4, WOOD[2]);
  rect(b, 1, 27, 14, 1, WOOD[3]);
  return b;
}

/** An empty bookcase. Things stand on y = 12, 20 and 28, up to 6 tall. */
function shelf(fill: (b: Sprite, y: number, row: number) => void) {
  const b = buf(16, 32);
  rect(b, 0, 3, 16, 29, WOOD[1]);
  rect(b, 0, 3, 16, 2, WOOD[3]);
  [12, 20, 28].forEach((y, row) => {
    rect(b, 1, y - 7, 14, 7, WOOD[0]);
    rect(b, 1, y, 14, 1, WOOD[2]);
    fill(b, y, row);
  });
  return b;
}

const books = () =>
  shelf((b, y, row) => {
    const spines = [WATER[2], TREE[2], GOLD[1], WALL[1], "#9c84b8", ROOF[2], WATER[1]];
    for (let i = 0; i < 7; i++) {
      if (i === 5 - row * 2) continue;
      const h = 4 + ((i * 2 + row) % 3);
      rect(b, 1 + i * 2, y - h, 2, h, spines[(i + row * 3) % 7]);
    }
  });

const goods = () =>
  shelf((b, y, row) => {
    const box = (x: number, w: number, h: number, [shade, base]: string[]) => {
      rect(b, x, y - h, w, h, base);
      rect(b, x + w - 1, y - h, 1, h, shade);
    };
    if (row === 0) {
      box(2, 5, 4, GOLD);
      box(8, 3, 5, TREE.slice(1));
      box(12, 2, 5, TREE.slice(1));
    } else if (row === 1) {
      for (const x of [2, 6, 10]) {
        box(x, 3, 4, PATH);
        rect(b, x, y - 5, 2, 1, WOOD[3]);
      }
    } else {
      box(2, 4, 5, WOOD.slice(2));
      box(7, 7, 4, GOLD);
      rect(b, 10, y - 4, 1, 4, WOOD[2]);
    }
  });

const herbs = () =>
  shelf((b, y, row) => {
    for (const [i, x] of [1, 6, 11].entries()) {
      rect(b, x, y - 5, 4, 5, "#d4e4dc");
      rect(b, x, y - 3, 4, 3, [TREE[2], TREE[3], GOLD[1], "#9c84b8"][(i + row * 2) % 4]);
      rect(b, x + 1, y - 6, 2, 1, WOOD[3]);
    }
  });

const trophies = () =>
  shelf((b, y, row) => {
    for (const x of row === 1 ? [6] : [2, 9]) {
      rect(b, x, y - 6, 5, 2, GOLD[1]);
      rect(b, x + 1, y - 4, 3, 1, GOLD[1]);
      rect(b, x + 3, y - 6, 1, 3, GOLD[0]);
      rect(b, x + 2, y - 3, 1, 2, GOLD[0]);
      rect(b, x + 1, y - 1, 3, 1, IRON[2]);
    }
  });

function screen() {
  const b = buf(16, 32);
  rect(b, 1, 5, 14, 12, IRON[1]);
  rect(b, 1, 5, 14, 1, IRON[2]);
  rect(b, 3, 7, 10, 8, INK);
  rect(b, 4, 9, 6, 1, WATER[3]);
  rect(b, 4, 11, 4, 1, WATER[3]);
  rect(b, 6, 17, 4, 2, IRON[0]);
  rect(b, 0, 19, 16, 5, WOOD[3]);
  rect(b, 3, 20, 10, 2, WALL[2]);
  rect(b, 3, 22, 10, 1, WALL[0]);
  rect(b, 0, 24, 16, 2, WOOD[2]);
  rect(b, 1, 26, 14, 6, WOOD[1]);
  rect(b, 5, 26, 6, 6, WOOD[0]);
  return b;
}

function plant() {
  const b = buf(16, 32);
  const leaf = (tip: [number, number], a: [number, number], c: [number, number], colour: string) =>
    poly(b, [[8, 25], a, tip, c], colour);
  leaf([1, 9], [2, 16], [7, 15], TREE[2]);
  leaf([15, 10], [9, 15], [14, 17], TREE[1]);
  leaf([0, 18], [3, 22], [6, 18], TREE[1]);
  leaf([16, 19], [10, 18], [13, 23], TREE[1]);
  leaf([8, 4], [4, 13], [11, 13], TREE[2]);
  poly(
    b,
    [
      [8, 25],
      [8, 4],
      [11, 13],
    ],
    TREE[1],
  );
  rect(b, 3, 23, 10, 3, PATH[1]);
  rect(b, 4, 26, 8, 6, PATH[0]);
  rect(b, 10, 23, 3, 3, PATH[0]);
  rect(b, 10, 26, 2, 6, WOOD[2]);
  return b;
}

function stove() {
  const b = buf(16, 32);
  rect(b, 11, 0, 3, 16, IRON[1]);
  rect(b, 13, 0, 1, 16, IRON[0]);
  rect(b, 10, 0, 5, 2, IRON[2]);
  // Kettle.
  rect(b, 3, 10, 6, 5, WATER[2]);
  rect(b, 4, 9, 4, 1, WATER[2]);
  rect(b, 7, 10, 2, 5, WATER[1]);
  rect(b, 5, 8, 2, 1, WOOD[1]);
  line(b, 2, 12, 1, 11, WATER[2]);
  line(b, 3, 8, 3, 6, WOOD[1]);
  line(b, 8, 8, 8, 6, WOOD[1]);
  rect(b, 3, 6, 6, 1, WOOD[1]);
  rect(b, 0, 15, 16, 3, IRON[2]);
  rect(b, 1, 18, 14, 11, IRON[1]);
  rect(b, 13, 18, 2, 11, IRON[0]);
  rect(b, 3, 20, 9, 7, IRON[0]);
  rect(b, 4, 21, 7, 5, ROOF[2]);
  poly(
    b,
    [
      [5, 26],
      [7, 21],
      [10, 26],
    ],
    GOLD[1],
  );
  for (const x of [2, 11]) rect(b, x, 29, 3, 3, IRON[0]);
  return b;
}

function pennant() {
  const b = buf(16, 32);
  rect(b, 7, 2, 2, 28, WOOD[2]);
  rect(b, 1, 4, 14, 2, WOOD[3]);
  poly(
    b,
    [
      [2, 6],
      [14, 6],
      [14, 27],
      [8, 22],
      [2, 27],
    ],
    NAVY[1],
  );
  poly(
    b,
    [
      [11, 6],
      [14, 6],
      [14, 27],
      [11, 24.5],
    ],
    NAVY[0],
  );
  rect(b, 2, 10, 12, 3, WALL[1]);
  rect(b, 4, 30, 8, 2, WOOD[1]);
  return b;
}

/** Dials over a roll of paper, with a trace on it. */
function machine() {
  const b = buf(16, 32);
  rect(b, 1, 2, 14, 28, IRON[2]);
  rect(b, 13, 2, 2, 28, IRON[1]);
  rect(b, 1, 2, 14, 1, "#b4c0cc");
  for (const [x, colour] of [
    [3, GOLD[1]],
    [8, TREE[3]],
  ] as const) {
    rect(b, x, 5, 4, 4, WHITE);
    for (const [i, j] of [
      [0, 0],
      [3, 0],
      [0, 3],
      [3, 3],
    ])
      set(b, x + i, 5 + j, IRON[1]);
    line(b, x + 1, 7, x + 2, 6, ROOF[2]);
    rect(b, x + 1, 10, 2, 1, colour);
  }
  rect(b, 2, 12, 11, 8, IRON[0]);
  rect(b, 3, 13, 9, 7, WHITE);
  path(
    b,
    [
      [3, 17],
      [5, 17],
      [6, 14],
      [8, 18],
      [9, 16],
      [11, 16],
    ],
    WATER[1],
  );
  // The paper runs out over the front.
  rect(b, 3, 20, 9, 5, WALL[2]);
  rect(b, 3, 20, 9, 1, WALL[0]);
  rect(b, 3, 24, 9, 1, WALL[0]);
  for (const x of [3, 6, 9]) rect(b, x, 27, 2, 1, IRON[0]);
  rect(b, 1, 30, 14, 2, IRON[0]);
  return b;
}

const halves = (b: Sprite) =>
  [0, 256].map((from) => ({ w: 16, h: 16, p: b.p.slice(from, from + 256) }));

function healing(lit: boolean) {
  const b = tile();
  rect(b, 1, 1, 14, 14, lit ? GOLD[1] : WALL[0]);
  rect(b, 1, 1, 13, 13, lit ? LIT : WALL[2]);
  const leaf = fromRows(
    [
      "........a",
      ".....aaab",
      "...aaaab.",
      "..aaaabb.",
      ".aaaabbb.",
      ".aaabbb..",
      ".aabbb...",
      ".sbb.....",
      "s........",
    ],
    { a: TREE[2], b: TREE[1], s: TREE[1] },
  );
  leaf.p.forEach((c, i) => set(b, 3 + (i % 9), 3 + Math.floor(i / 9), c));
  return b;
}

function shop(lit: boolean) {
  const b = tile();
  const [shade, base] = lit ? [GOLD[1], LIT] : ["#dca030", "#fcc848"];
  poly(
    b,
    [
      [3, 5],
      [5, 3],
      [9, 3],
      [15, 9],
      [15, 10],
      [10, 15],
      [9, 15],
      [3, 9],
    ],
    base,
  );
  poly(
    b,
    [
      [13, 7],
      [15, 9],
      [15, 10],
      [10, 15],
      [9, 15],
      [7, 13],
    ],
    shade,
  );
  for (const i of [5, 6, 21, 22]) b.p[5 * 16 + i] = null;
  line(b, 4, 4, 1, 1, WHITE);
  line(b, 2, 0, 5, 0, WHITE);
  line(b, 6, 1, 6, 4, WHITE);
  return b;
}

function gym(lit: boolean) {
  const b = tile();
  const navy = (x: number, y: number) => (x > 3 && x < 6 ? WALL[2] : NAVY[y > 9 ? 0 : 1]);
  poly(
    b,
    [
      [1, 1],
      [15, 4],
      [11, 8],
      [15, 12],
      [1, 15],
    ],
    navy,
  );
  // A pale rim keeps the shape clear of a blue roof. At night it glows.
  const day = { ...b, p: b.p.slice() };
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++)
      if (
        get(day, x, y) &&
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([i, j]) => !get(day, x + i, y + j))
      )
        set(b, x, y, lit ? LIT : WALL[2]);
  return b;
}

const COLS = [0, 1, 2, 3];
const ends = (draw: (col: number, front: number) => Sprite) => () =>
  sheet(
    "tiles",
    [0, 1].map((front) => COLS.map((col) => draw(col, front))),
  );

export const SHEETS = {
  floor: () =>
    sheet(
      "tiles",
      [0, 1].map((odd) => STYLES.map((style, kind) => floor(style.floor, kind, odd))),
    ),
  "room-wall": () =>
    sheet(
      "tiles",
      [0, 1, 2].map((row) => STYLES.map((style, kind) => roomWall(style, kind, row))),
    ),
  "wall-piece": () => sheet("tiles", [[window(), picture(), photo(), panel(), bicycleWheel()]]),
  rug: rugs,
  mat,
  stairs: () => sheet("tiles", [[stairs(false), stairs(true)]]),
  counter: ends(counter),
  table: ends(table),
  bed,
  furniture: () => {
    const pieces = [books, goods, herbs, trophies, screen, plant, stove, pennant, machine];
    const cut = pieces.map((draw) => halves(draw()));
    return sheet(
      "tiles",
      [0, 1].map((half) => cut.map((piece) => piece[half])),
    );
  },
  emblem: () =>
    sheet(
      "tiles",
      [false, true].map((lit) => [healing(lit), shop(lit), gym(lit)]),
    ),
};
