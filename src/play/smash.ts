import { INK, grade, type When } from "../map/draw";
import type { Effect } from "./game";

// The cracked rock's colours and shape, copied from rock() in draw.ts.
const SHADE = "#9c7c78";
const BASE = "#dcc0a4";
// Likewise the small tree, from the C tile.
const LEAF_SHADE = "#48a460";
const LEAF = "#7cc870";
const TRUNK = "#7c5044";
/** How long the blade shows before the top comes off. */
const SLASH = 110;
/** Leaves: start in the tile, sideways and upward speed in pixels a second. */
const LEAVES = [
  [4, 5, -48, -60],
  [11, 4, 44, -75],
  [7, 2, -14, -95],
  [9, 8, 56, -20],
  [5, 9, -34, -10],
];
/** How long the rock flashes and shakes before it comes apart. */
const BREAK = 110;

/** Chunks: start in the tile, size, sideways and upward speed in pixels a second. */
const CHUNKS = [
  [4, 3, 4, -42, -95],
  [9, 3, 4, 36, -105],
  [2, 8, 3, -58, -55],
  [11, 8, 3, 54, -60],
  [6, 6, 4, -8, -125],
  [6, 11, 3, -26, -30],
  [10, 11, 2, 28, -35],
];

/** A tree being cut, a cracked rock breaking apart, or a splash where the hero lands. Drawn in map pixels. */
export function drawSmash(ctx: CanvasRenderingContext2D, effect: Effect, when: When) {
  const [x, y] = [effect.at.x * 16, effect.at.y * 16];
  const dot = (c: string, i: number, j: number, w = 1, h = 1) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + Math.round(i), y + Math.round(j), w, h);
  };
  const s = effect.spent / 1000;

  if (effect.kind === "splash") {
    ctx.globalAlpha = Math.max(0, 1 - s / 0.4);
    const foam = grade("#ffffff", when);
    for (const side of [-1, 1])
      for (const [out, up] of [
        [22, 60],
        [40, 40],
        [12, 75],
      ]) {
        const j = 13 - up * s + 200 * s * s;
        if (j < 15) dot(foam, 7 + side * (6 + out * s), j, 2, 2);
      }
    ctx.globalAlpha = 1;
    return;
  }

  if (effect.kind === "cut") {
    const t = Math.max(0, effect.spent - SLASH) / 1000;
    const fade = Math.max(0, Math.min(1, (0.39 - t) / 0.15));
    const [shade, base] = [grade(LEAF_SHADE, when), grade(LEAF, when)];
    ctx.globalAlpha = fade;
    for (let j = 10; j < 14; j++) dot(grade(TRUNK, when), 7, j, 3, 1);
    // The canopy, parted on a slant: the top slides off and drops, the foot stays.
    for (let j = 1; j < 13; j++)
      for (let i = 2; i < 14; i++) {
        const u = (i + 0.5 - 8) / 6;
        const v = (j + 0.5 - 7) / 5.5;
        const q = u * u + v * v;
        if (q > 1) continue;
        const dark = -0.45 * u - 0.6 * v + 0.66 * Math.sqrt(1 - q) < 0.1;
        const top = j < 11 - i / 2;
        const bloom = (j === 5 || j === 6) && (i === 5 || i === 6);
        const bloom2 = (j === 8 || j === 9) && (i === 9 || i === 10);
        const colour = bloom || bloom2 ? grade("#ffffff", when) : dark ? shade : base;
        dot(colour, i + (top ? 30 * t : 0), j + (top ? 90 * t * t : 0));
      }
    if (effect.spent < SLASH) {
      // The blade sweeps down the slant, from the upper right.
      const reach = Math.min(16, Math.ceil(effect.spent / 4));
      for (let i = 15; i >= 16 - reach; i--) dot("#ffffff", i, 11 - i / 2, 1, 2);
    } else
      for (const [lx, ly, vx, vy] of LEAVES)
        dot(base, lx + vx * t, Math.min(14, ly + vy * t + 320 * t * t), 2, 2);
    ctx.globalAlpha = 1;
    return;
  }

  if (effect.spent < BREAK) {
    const flash = effect.spent < 40;
    const shake = flash ? 0 : Math.floor(effect.spent / 25) % 2 ? 1 : -1;
    const [shade, base] = [grade(SHADE, when), grade(BASE, when)];
    for (let j = 2; j < 15; j++)
      for (let i = 1; i < 15; i++) {
        const u = (i + 0.5 - 8) / 7;
        const v = (j + 0.5 - 8.5) / 6.5;
        const q = u * u + v * v;
        if (q > 1) continue;
        const dark = -0.45 * u - 0.6 * v + 0.66 * Math.sqrt(1 - q) < 0.1;
        dot(flash ? "#ffffff" : dark ? shade : base, i + shake, j);
      }
    if (!flash) for (let j = 3; j < 12; j++) dot(INK, (j % 2 ? 7 : 8) + shake, j);
    return;
  }

  const t = (effect.spent - BREAK) / 1000;
  const fade = Math.min(1, (0.39 - t) / 0.15);
  if (fade <= 0) return;
  // Dust spreads along the ground, behind the chunks.
  ctx.globalAlpha = fade * 0.8;
  const dust = grade("#fff2d8", when);
  const size = t < 0.15 ? 3 : 2;
  for (const [dx, dy] of [
    [-1, 0.1],
    [1, 0.1],
    [-0.6, -0.35],
    [0.6, -0.35],
    [-0.45, 0.3],
    [0.45, 0.3],
  ]) {
    const reach = 4 + 9 * Math.sqrt(t / 0.39);
    dot(dust, 7 + dx * reach, 11 + dy * reach, size, size);
  }
  ctx.globalAlpha = fade;
  for (const [cx, cy, n, vx, vy] of CHUNKS) {
    // Fall as far as the foot of the rock, and stop there.
    const j = Math.min(15 - n, cy + vy * t + 420 * t * t);
    const i = cx + vx * t;
    dot(grade(SHADE, when), i, j, n, n);
    dot(grade(BASE, when), i, j, n - 1, n - 1);
  }
  ctx.globalAlpha = 1;
}
