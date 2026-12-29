import { drawFrame, loadSheet, type Sheet } from "../sheets";
import { TILE, type When } from "./draw";
import { SHADE } from "./outdoors";
import {
  emblemStamp,
  placeRoom,
  type Emblem,
  type RoomKind,
  type RoomSheet,
  type RoomStamp,
} from "./rooms";

/* Draws rooms, and the emblems outside, from the finished tile sheets. */
export type RoomTiles = Record<RoomSheet, Sheet>;

const NAMES: RoomSheet[] = [
  "floor",
  "room-wall",
  "wall-piece",
  "rug",
  "mat",
  "stairs",
  "counter",
  "table",
  "bed",
  "furniture",
  "emblem",
  "lever",
  "beehive",
  "paper-roll",
  "hushboard",
  "press",
  "bike-rack",
  "case",
];

export async function loadRooms(): Promise<RoomTiles> {
  const sheets = await Promise.all(
    NAMES.map(async (name) => [name, await loadSheet("tiles", name)] as const),
  );
  return Object.fromEntries(sheets) as RoomTiles;
}

function draw(
  ctx: CanvasRenderingContext2D,
  tiles: RoomTiles,
  { sheet: name, col, row, x, y }: RoomStamp,
  when: When,
  shadow = false,
) {
  const sheet = tiles[name];
  if (col >= sheet.cols || row >= sheet.rows)
    throw new Error(`${name} has no cell at column ${col}, row ${row}`);
  drawFrame(ctx, sheet, col, row, x + (shadow ? 2 : 0), y + (shadow ? 1 : 0), when, shadow);
}

/** Draws a whole room from 0,0, one unit per game pixel. Rooms take no time-of-day shift. */
export function drawRoom(
  ctx: CanvasRenderingContext2D,
  tiles: RoomTiles,
  rows: string[],
  kind: RoomKind,
): void {
  const { ground, standing } = placeRoom(rows, kind);
  for (const stamp of ground) draw(ctx, tiles, stamp, "day");

  // Shadows share one layer, so they don't get darker where they overlap.
  const layer = document.createElement("canvas");
  layer.width = rows[0].length * TILE;
  layer.height = rows.length * TILE;
  const shadows = layer.getContext("2d")!;
  for (const stamp of standing) draw(shadows, tiles, stamp, "day", true);
  ctx.save();
  ctx.globalAlpha = SHADE;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  for (const stamp of standing) draw(ctx, tiles, stamp, "day");
}

/** Draws the emblem over a door, given the tile of its D. Call it after `drawWild`. */
export function drawEmblem(
  ctx: CanvasRenderingContext2D,
  tiles: RoomTiles,
  kind: Emblem,
  doorX: number,
  doorY: number,
  when: When,
): void {
  const stamp = emblemStamp(kind, doorX, doorY, when);
  ctx.save();
  ctx.globalAlpha = SHADE;
  draw(ctx, tiles, stamp, when, true);
  ctx.restore();
  draw(ctx, tiles, stamp, when);
}
