import { drawFrame, loadSheet, type Sheet } from "../sheets";
import { TILE, type When } from "./draw";
import { place, SHADE, type Stamp, type TileSheet } from "./outdoors";

/*
 * Draws outdoor maps from the finished tile sheets. It is apart from draw.ts because sheets.ts
 * imports that file.
 */
export type Tiles = Record<TileSheet, Sheet>;

const NAMES: TileSheet[] = ["grass", "path", "water", "fence", "tree", "roof", "wall", "sign"];

export async function loadTiles(): Promise<Tiles> {
  const sheets = await Promise.all(
    NAMES.map(async (name) => [name, await loadSheet("tiles", name)] as const),
  );
  return Object.fromEntries(sheets) as Tiles;
}

/** Draws a whole map from 0,0, one unit per game pixel. Scale the context to make it bigger. */
export function drawOutdoors(
  ctx: CanvasRenderingContext2D,
  tiles: Tiles,
  rows: string[],
  when: When,
): void {
  const draw = (
    to: CanvasRenderingContext2D,
    { sheet: name, col, row, x, y }: Stamp,
    shadow = false,
  ) => {
    const sheet = tiles[name];
    if (col >= sheet.cols || row >= sheet.rows)
      throw new Error(`${name} has no cell at column ${col}, row ${row}`);
    drawFrame(to, sheet, col, row, x + (shadow ? 2 : 0), y + (shadow ? 1 : 0), when, shadow);
  };
  const { ground, standing } = place(rows, when);
  for (const stamp of ground) draw(ctx, stamp);

  // Shadows share one layer, so they don't get darker where they overlap.
  const layer = document.createElement("canvas");
  layer.width = rows[0].length * TILE;
  layer.height = rows.length * TILE;
  const shadows = layer.getContext("2d")!;
  for (const stamp of standing) draw(shadows, stamp, true);
  ctx.save();
  ctx.globalAlpha = SHADE;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  for (const stamp of standing) draw(ctx, stamp);
}
