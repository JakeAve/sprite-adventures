import { grade, type When } from "../map/draw";
import type { WildTiles } from "../map/wild-scene";
import { drawFrame } from "../sheets";
import type { Effect } from "./game";

/** How long the blade shows before the top comes off. */
const SLASH = 110;
/** How long each of the three frames of the blade shows. The last one stays. */
const STROKE = 64 / 3;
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

/** A bush being cut, a cracked rock breaking apart, or a splash where the hero lands. Drawn in map pixels. */
export function drawSmash(
  ctx: CanvasRenderingContext2D,
  tiles: WildTiles,
  effect: Effect,
  light: When,
) {
  const [x, y] = [effect.at.x * 16, effect.at.y * 16];
  /** One cell of the bush or the rock, moved by this much. The blade and the flash are always "day". */
  const piece = (col: number, i = 0, j = 0, when = light) =>
    drawFrame(
      ctx,
      tiles[effect.kind === "cut" ? "bush" : "cracked-rock"],
      col,
      0,
      x + Math.round(i),
      y + Math.round(j),
      when,
    );
  const s = effect.spent / 1000;

  if (effect.kind === "splash") {
    ctx.globalAlpha = Math.max(0, 1 - s / 0.4);
    ctx.fillStyle = grade("#ffffff", light);
    for (const side of [-1, 1])
      for (const [out, up] of [
        [22, 60],
        [40, 40],
        [12, 75],
      ]) {
        const j = 13 - up * s + 200 * s * s;
        const i = 7 + side * (6 + out * s);
        if (j < 15) ctx.fillRect(x + Math.round(i), y + Math.round(j), 2, 2);
      }
    ctx.globalAlpha = 1;
    return;
  }

  if (effect.kind === "cut") {
    if (effect.spent < SLASH) {
      piece(0);
      // The blade sweeps down the slant, from the upper right.
      piece(4 + Math.min(2, Math.floor(effect.spent / STROKE)), 0, 0, "day");
      return;
    }
    const t = (effect.spent - SLASH) / 1000;
    ctx.globalAlpha = Math.max(0, Math.min(1, (0.39 - t) / 0.15));
    // The top slides off and drops, the foot stays.
    piece(2);
    piece(1, 30 * t, 90 * t * t);
    for (const [lx, ly, vx, vy] of LEAVES)
      piece(3, lx + vx * t, Math.min(14, ly + vy * t + 320 * t * t));
    ctx.globalAlpha = 1;
    return;
  }

  if (effect.spent < BREAK) {
    if (effect.spent < 40) piece(1, 0, 0, "day");
    else piece(0, Math.floor(effect.spent / 25) % 2 ? 1 : -1);
    return;
  }

  const t = (effect.spent - BREAK) / 1000;
  const fade = Math.min(1, (0.39 - t) / 0.15);
  if (fade <= 0) return;
  // Dust spreads along the ground, behind the chunks.
  ctx.globalAlpha = fade * 0.8;
  for (const [dx, dy] of [
    [-1, 0.1],
    [1, 0.1],
    [-0.6, -0.35],
    [0.6, -0.35],
    [-0.45, 0.3],
    [0.45, 0.3],
  ]) {
    const reach = 4 + 9 * Math.sqrt(t / 0.39);
    piece(t < 0.15 ? 5 : 6, 7 + dx * reach, 11 + dy * reach);
  }
  ctx.globalAlpha = fade;
  // Each falls as far as the foot of the rock, and stops there. Columns 2, 3 and 4 are 4, 3 and 2 wide.
  for (const [cx, cy, n, vx, vy] of CHUNKS)
    piece(6 - n, cx + vx * t, Math.min(15 - n, cy + vy * t + 420 * t * t));
  ctx.globalAlpha = 1;
}
