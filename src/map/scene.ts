import { drawFrame, loadSheet, type Sheet } from "../sheets";
import { TILE, type Light, type When } from "./draw";
import { place, SHADE, type Pool, type Stamp, type TileSheet } from "./outdoors";
import type { Spot } from "./zones";

/*
 * Draws outdoor maps from the finished tile sheets. It is apart from draw.ts because sheets.ts
 * imports that file.
 */
export type Tiles = Record<TileSheet, Sheet>;

const NAMES: TileSheet[] = [
  "grass",
  "path",
  "water",
  "fence",
  "tree",
  "roof",
  "wall",
  "sign",
  "lamp",
];

export async function loadTiles(): Promise<Tiles> {
  const sheets = await Promise.all(
    NAMES.map(async (name) => [name, await loadSheet("tiles", name)] as const),
  );
  return Object.fromEntries(sheets) as Tiles;
}

/** The ground, the light on it, and what stands on it, in cells of the sheets `S`. */
export type Placed<S extends string> = {
  ground: (Omit<Stamp, "sheet"> & { sheet: S })[];
  pools: Pool[];
  standing: (Omit<Stamp, "sheet"> & { sheet: S })[];
};

/** Draws a whole town. The rest is as in `paint`. */
export function drawOutdoors(
  ctx: CanvasRenderingContext2D,
  tiles: Tiles,
  rows: string[],
  when: When,
  from?: Spot,
): void {
  paint(ctx, tiles, place(rows, when, from), rows, when, from);
}

/**
 * Draws a whole map from 0,0, one unit per game pixel. Scale the context to make it bigger. For part
 * of a bigger map, `from` is the tile it starts at. That is never scaled.
 */
export function paint<S extends string>(
  ctx: CanvasRenderingContext2D,
  tiles: Record<S, Sheet>,
  { ground, pools, standing }: Placed<S>,
  rows: string[],
  when: When,
  from?: Spot,
): void {
  // Part of a map has a margin, a third of all the stamps, that is off the canvas. Skip those.
  const at = from && ctx.getTransform();
  const off = (n: number, start: number, size: number, wide = TILE + 2) =>
    n + wide + start <= 0 || n + start >= size;
  const draw = (
    to: CanvasRenderingContext2D,
    { sheet: name, col, row, x, y }: Placed<S>["ground"][number],
    light: Light = when,
    shadow = false,
  ) => {
    if (at && (off(x, at.e, ctx.canvas.width) || off(y, at.f, ctx.canvas.height))) return;
    const sheet = tiles[name];
    if (col >= sheet.cols || row >= sheet.rows)
      throw new Error(`${name} has no cell at column ${col}, row ${row}`);
    drawFrame(to, sheet, col, row, x + (shadow ? 2 : 0), y + (shadow ? 1 : 0), light, shadow);
  };
  for (const stamp of ground) draw(ctx, stamp);

  const blank = () => {
    const layer = document.createElement("canvas");
    layer.width = rows[0].length * TILE;
    layer.height = rows.length * TILE;
    return layer.getContext("2d")!;
  };
  const lit = pools.filter(
    ({ x, y, outer: r }) =>
      !at ||
      !(off(x - r, at.e, ctx.canvas.width, 2 * r) || off(y - r, at.f, ctx.canvas.height, 2 * r)),
  );
  // Each step of light is the ground again in other colours, inside every circle at once.
  for (const step of lit.length ? (["outer", "inner"] as const) : []) {
    const light = blank();
    for (const { x, y, [step]: r } of lit)
      // Row by row, because `arc` has soft edges.
      for (let dy = -r; dy < r; dy++) {
        const half = Math.round(Math.sqrt(r * r - (dy + 0.5) ** 2));
        light.fillRect(x - half, y + dy, 2 * half, 1);
      }
    light.globalCompositeOperation = "source-atop";
    for (const stamp of ground)
      if (
        lit.some(
          ({ x, y, [step]: r }) => !off(stamp.x, r - x, 2 * r) && !off(stamp.y, r - y, 2 * r),
        )
      )
        draw(light, stamp, step);
    ctx.drawImage(light.canvas, 0, 0);
  }

  // Shadows share one layer, so they don't get darker where they overlap.
  const shadows = blank();
  for (const stamp of standing) draw(shadows, stamp, when, true);
  ctx.save();
  ctx.globalAlpha = SHADE;
  ctx.drawImage(shadows.canvas, 0, 0);
  ctx.restore();

  for (const stamp of standing) draw(ctx, stamp);
}
