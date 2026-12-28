import { TILE, type When } from "../map/draw";
import { SHADE } from "../map/outdoors";
import { around, ZONES } from "../map/zones";
import { picture, type Sheet } from "../sheets";
import type { Game } from "./game";

const SIZE = 2 * TILE;
/** How far a kite's shadow falls from it, in pixels. */
const HIGH = [8, 26] as const;
/** Milliseconds between its two frames. */
const SWAP = 900;

/** Which frame a kite shows. Those next to each other in the list take turns. */
export const kiteFrame = (i: number, { clock, calm }: Pick<Game, "clock" | "calm">) =>
  calm ? 0 : (Math.floor(clock / SWAP) + i) % 2;

/** Kites over this zone and those near it, above everyone. Drawn in map pixels. */
export function drawKites(
  ctx: CanvasRenderingContext2D,
  sheet: Sheet | undefined,
  game: Pick<Game, "at" | "clock" | "calm">,
  light: When,
) {
  if (!sheet) return;
  const kites = around(game.at.zone).flatMap(({ zone, x, y }) =>
    ZONES[zone].kites.map(([kx, ky], i) => ({
      from: kiteFrame(i, game) * SIZE,
      left: (x + kx) * TILE,
      top: (y + ky) * TILE,
    })),
  );
  const draw = (shadow: boolean, dx = 0, dy = 0) => {
    const from = picture(sheet, light, shadow);
    for (const kite of kites)
      ctx.drawImage(from, kite.from, 0, SIZE, SIZE, kite.left + dx, kite.top + dy, SIZE, SIZE);
  };
  ctx.globalAlpha = SHADE;
  draw(true, ...HIGH);
  ctx.globalAlpha = 1;
  draw(false);
}
