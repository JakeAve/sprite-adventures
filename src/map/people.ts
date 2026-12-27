import { CELLS, FACING } from "../../sprites/contract";
import { drawFrame, loadSheet, type Sheet } from "../sheets";
import { TILE, type When } from "./draw";
import { tileAt, type Dir, type World } from "./rules";
import { ZONES, type ZoneId } from "./staging";

/** Who each letter on the map is. */
export const PEOPLE: Record<string, { name: string; dir: Dir }> = {
  N: { name: "grown-up", dir: "down" },
  W: { name: "elder", dir: "down" },
  K: { name: "shopkeeper", dir: "down" },
  // Faces the way the trainer watches.
  L: { name: "netter", dir: "right" },
};

/** Sheets by name. */
export type Cast = Map<string, Sheet>;

/** Loads everyone on the map. A sheet that fails is logged and left out. */
export async function loadPeople(): Promise<Cast> {
  const cast: Cast = new Map();
  await Promise.all(
    Object.values(PEOPLE).map(({ name }) =>
      loadSheet("people", name).then(
        (sheet) => cast.set(name, sheet),
        (error: unknown) => console.error(error),
      ),
    ),
  );
  return cast;
}

/** Draws a zone's people over its finished ground, one pixel per game pixel. */
export function drawPeople(
  ctx: CanvasRenderingContext2D,
  world: World,
  zone: ZoneId,
  when: When,
  cast: Cast,
): void {
  const light = zone === "valley" ? when : "day";
  ZONES[zone].forEach((row, y) =>
    row.split("").forEach((_, x) => {
      const tile = tileAt(world, { zone, x, y });
      if (!Object.hasOwn(PEOPLE, tile)) return;
      const { name, dir } = PEOPLE[tile];
      const sheet = cast.get(name);
      if (!sheet) return;
      const facing = FACING.indexOf(dir);
      const left = x * TILE + 2;
      const top = y * TILE + 14 - CELLS.people.h;
      ctx.globalAlpha = 0.3;
      drawFrame(ctx, sheet, 0, facing, left + 2, top + 1, light, true);
      ctx.globalAlpha = 1;
      drawFrame(ctx, sheet, 0, facing, left, top, light);
    }),
  );
}
