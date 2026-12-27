import { CELLS, FACING } from "../../sprites/contract";
import { drawFrame, loadSheet, type Sheet } from "../sheets";
import { TILE, type When } from "./draw";
import type { Dir, World } from "./rules";
import { ZONES, type ZoneId } from "./zones";

/** Every sheet the zones name. */
export const everyone = () =>
  new Set(Object.values(ZONES).flatMap(({ people }) => Object.values(people).map((p) => p.who)));

/** Sheets by name. */
export type Cast = Map<string, Sheet>;

/** Loads everyone on the map. A sheet that fails is logged and left out. */
export async function loadPeople(): Promise<Cast> {
  const cast: Cast = new Map();
  await Promise.all(
    Array.from(everyone(), (name) =>
      loadSheet("people", name).then(
        (sheet) => cast.set(name, sheet),
        (error: unknown) => console.error(error),
      ),
    ),
  );
  return cast;
}

/** Draws one person and their shadow on the tile at these pixels. `frame` is a column of the sheet. */
export function drawPerson(
  ctx: CanvasRenderingContext2D,
  sheet: Sheet,
  dir: Dir,
  frame: number,
  x: number,
  y: number,
  when: When,
): void {
  const facing = FACING.indexOf(dir);
  const left = x + 2;
  const top = y + 14 - CELLS.people.h;
  ctx.globalAlpha = 0.3;
  drawFrame(ctx, sheet, frame, facing, left + 2, top + 1, when, true);
  ctx.globalAlpha = 1;
  drawFrame(ctx, sheet, frame, facing, left, top, when);
}

/** Draws a zone's people over its finished ground, one pixel per game pixel. */
export function drawPeople(
  ctx: CanvasRenderingContext2D,
  world: World,
  zone: ZoneId,
  when: When,
  cast: Cast,
): void {
  const { kind, people } = ZONES[zone];
  const light = kind === "outside" ? when : "day";
  // From the top, so whoever is nearer goes in front.
  for (const { id, at, dir } of [...world.people[zone]].sort((a, b) => a.at[1] - b.at[1])) {
    const sheet = cast.get(people[id].who);
    if (sheet) drawPerson(ctx, sheet, dir, 0, at[0] * TILE, at[1] * TILE, light);
  }
}
