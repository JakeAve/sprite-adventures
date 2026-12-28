import { drawFrame, loadSheet, type Sheet } from "../sheets";
import type { When } from "./draw";
import { loadTiles, paint } from "./scene";
import { flowing, placeWild, type Land, type WildSheet, type WildStamp } from "./wild";
import type { Spot } from "./zones";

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
  "counter",
  "beehive",
  "paper-roll",
  "hushboard",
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

/** Draws everything that keeps still. The rest is as in `paint`. */
export function drawWild(
  ctx: CanvasRenderingContext2D,
  tiles: WildTiles,
  rows: string[],
  when: When,
  land: Land,
  from?: Spot,
  landAt?: (x: number, y: number) => Land,
): void {
  const lit = light(land, when);
  paint(ctx, tiles, placeWild(rows, lit, land, from, landAt), rows, lit, from);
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
  for (const { sheet, col, row, x, y } of flowing(rows, clock))
    drawFrame(ctx, tiles[sheet], col, row, x, y, light(land, when));
}
