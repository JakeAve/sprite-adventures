import { drawFrame, loadSheet, picture as pictureOf, type Sheet } from "../sheets";
import type { When } from "./draw";
import { loadTiles, paint } from "./scene";
import {
  flowing,
  placePicture,
  placeWild,
  type Land,
  type Picture,
  type PictureSheet,
  type WildSheet,
  type WildStamp,
} from "./wild";
import type { Spot } from "./zones";

/* Draws caves, forests and open country from the finished tile sheets. */
/** `loadWild` leaves out the pictures: add those from `loadPictures` before `drawPicture`. */
export type WildTiles = Record<WildStamp["sheet"], Sheet>;

const NAMES: Exclude<WildSheet, "murk-floor" | "murk-path" | "murk-tree" | PictureSheet>[] = [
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
  "city-wall",
  "beehive",
  "paper-roll",
  "hushboard",
  "press",
  "bike-rack",
  "case",
];

/** A sheet with its red, green and blue turned down. */
const shade = (
  sheet: Sheet,
  by: number[],
  where: (rgb: Uint8ClampedArray) => boolean = () => true,
): Sheet => ({
  ...sheet,
  data: sheet.data.map((v, i) => {
    const pixel = sheet.data.subarray(i - (i % 4), i - (i % 4) + 3);
    return where(pixel) ? v * (by[i % 4] ?? 1) : v;
  }),
});

export async function loadWild(): Promise<WildTiles> {
  const [tiles, ...sheets] = await Promise.all([
    loadTiles(),
    ...NAMES.map(async (name) => [name, await loadSheet("tiles", name)] as const),
  ]);
  const all = { ...tiles, ...Object.fromEntries(sheets) } as WildTiles;
  all["murk-floor"] = shade(all["forest-floor"], [0.55, 0.62, 0.72]);
  all["murk-path"] = shade(all.path, [0.72, 0.68, 0.7]);
  // Only the leaves, which are the green pixels, so the trunks stay pale.
  all["murk-tree"] = shade(all["pale-tree"], [0.5, 0.6, 0.72], ([r, g]) => g > r);
  return all;
}

const PICTURES: PictureSheet[] = [
  "cardstoke",
  "cardstoke-night",
  "cardstoke-later",
  "cardstoke-later-night",
  "cardstoke-wall",
  "cardstoke-wall-night",
  "cardstoke-wall-later",
  "cardstoke-wall-later-night",
  "cardstoke-ground",
];

/** These are big, and only their own maps need them, so no other map waits for them. */
export async function loadPictures(): Promise<Pick<WildTiles, PictureSheet>> {
  const sheets = await Promise.all(
    PICTURES.map(async (name) => [name, await loadSheet("tiles", name)] as const),
  );
  return Object.fromEntries(sheets) as Pick<WildTiles, PictureSheet>;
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

/** Draws a map that is a picture, with its lamps standing on it. */
export function drawPicture(
  ctx: CanvasRenderingContext2D,
  tiles: WildTiles,
  rows: string[],
  when: When,
  picture: Picture,
  isLater?: (x: number, y: number) => boolean,
): void {
  const { ground, pools, standing } = placePicture(rows, when, picture, isLater);
  // The night sheet is in night colors already.
  paint(ctx, tiles, { ground, pools, standing: [] }, rows, when === "night" ? "day" : when);
  paint(ctx, tiles, { ground: [], pools: [], standing }, rows, when);
}

/** Leaves of a drawn picture only what goes in front of people: where its ground sheet is clear. */
export function cutGround(ctx: CanvasRenderingContext2D, ground: Sheet): void {
  ctx.globalCompositeOperation = "destination-out";
  // Only its shape counts, so any light will do.
  ctx.drawImage(pictureOf(ground, "day"), 0, 0);
  ctx.globalCompositeOperation = "source-over";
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
