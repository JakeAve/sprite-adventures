import { drawFrame, loadSheet, type Sheet } from "../sheets";
import { TILE, type When } from "./draw";
import { SHADE } from "./outdoors";
import { loadTiles } from "./scene";
import { flowing, placeWild, type Land, type WildSheet, type WildStamp } from "./wild";

/* Draws caves, forests and open country from the finished tile sheets. */
export type WildTiles = Record<WildStamp["sheet"], Sheet>;

const NAMES: WildSheet[] = [
  "forest-floor",
  "cave-floor",
  "sand",
  "surf",
  "pale-tree",
  "cliff",
  "cave-wall",
  "ice",
  "ledge",
  "bridge",
  "passage",
  "rock",
  "boulder",
  "cracked-rock",
  "bush",
  "pit",
  "item",
  "waterfall",
  "whirlpool",
  "ripple",
];

export async function loadWild(): Promise<WildTiles> {
  const [tiles, ...sheets] = await Promise.all([
    loadTiles(),
    ...NAMES.map(async (name) => [name, await loadSheet("tiles", name)] as const),
  ]);
  return { ...tiles, ...Object.fromEntries(sheets) } as WildTiles;
}

/** Caves have their own light, so the time of day never shows in one. */
const light = (land: Land, when: When) => (land === "cave" ? "day" : when);

function draw(
  ctx: CanvasRenderingContext2D,
  tiles: WildTiles,
  { sheet: name, col, row, x, y }: WildStamp,
  when: When,
  shadow = false,
) {
  const sheet = tiles[name];
  if (col >= sheet.cols || row >= sheet.rows)
    throw new Error(`${name} has no cell at column ${col}, row ${row}`);
  drawFrame(ctx, sheet, col, row, x + (shadow ? 2 : 0), y + (shadow ? 1 : 0), when, shadow);
}

/** Draws everything that keeps still, from 0,0, one unit per game pixel. */
export function drawWild(
  ctx: CanvasRenderingContext2D,
  tiles: WildTiles,
  rows: string[],
  when: When,
  land: Land,
): void {
  const lit = light(land, when);
  const { ground, standing } = placeWild(rows, lit, land);
  for (const stamp of ground) draw(ctx, tiles, stamp, lit);

  // Shadows share one layer, so they don't get darker where they overlap.
  // ponytail: the same lines as drawOutdoors in scene.ts. Join them when one function draws every map.
  const layer = document.createElement("canvas");
  layer.width = rows[0].length * TILE;
  layer.height = rows.length * TILE;
  const shadows = layer.getContext("2d")!;
  for (const stamp of standing) draw(shadows, tiles, stamp, lit, true);
  ctx.save();
  ctx.globalAlpha = SHADE;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  for (const stamp of standing) draw(ctx, tiles, stamp, lit);
}

/**
 * Draws waterfalls and whirlpools at this many milliseconds. Draw it over a fresh copy of the still
 * picture each time, because the frames are clear in places.
 */
export function drawFlowing(
  ctx: CanvasRenderingContext2D,
  tiles: WildTiles,
  rows: string[],
  when: When,
  land: Land,
  clock: number,
): void {
  for (const stamp of flowing(rows, clock)) draw(ctx, tiles, stamp, light(land, when));
}
