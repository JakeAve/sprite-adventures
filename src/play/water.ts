import { TILE, type When } from "../map/draw";
import { floorAt } from "../map/rules";
import { drawFlowing, type WildTiles } from "../map/wild-scene";
import { around, ZONES } from "../map/zones";
import { drawFrame } from "../sheets";
import type { Area } from "./backdrop";
import { EFFECT, type Effect, type Game } from "./game";

/**
 * Waterfalls, whirlpools and waterwheels over the still map, inside this area. Drawn in map pixels. The still map
 * has plain water there, so this draws them even when nothing moves.
 */
export function drawWater(
  ctx: CanvasRenderingContext2D,
  tiles: WildTiles,
  game: Game,
  light: When,
  [left, top, w, h]: Area,
) {
  for (const { zone, x, y } of around(game.at.zone)) {
    const { rows, land } = ZONES[zone];
    const within = (n: number) => Math.max(0, n);
    // One row more each way, to tell the lip of a waterfall from its foot. A wheel needs more, to
    // tell which part of it a tile is.
    const more = rows.some((row) => row.includes("Q")) ? 1 : 0;
    const [l, r] = [Math.floor(left / TILE) - x - more, Math.ceil((left + w) / TILE) - x].map(
      within,
    );
    const [t, b] = [
      Math.floor(top / TILE) - y - 1 - more,
      Math.ceil((top + h) / TILE) - y + 1 + more,
    ].map(within);
    const seen = rows.slice(t, b).map((row) => row.slice(l, r));
    if (!/[@YQ]/.test(seen.join())) continue;
    const now = seen.map((row, j) =>
      row
        .split("")
        .map((_, i) => floorAt(game.world, { zone, x: l + i, y: t + j }))
        .join(""),
    );
    ctx.save();
    ctx.translate((x + l) * TILE, (y + t) * TILE);
    drawFlowing(ctx, tiles, now, light, land, game.calm ? 0 : game.clock);
    ctx.restore();
  }
}

/** A whirlpool winding down after it is calmed: it slows to a stop as it shrinks away. */
export function drawCalming(
  ctx: CanvasRenderingContext2D,
  tiles: WildTiles,
  { at, spent }: Effect,
  light: When,
  clock: number,
) {
  const [x, y] = [at.x * TILE, at.y * TILE];
  const p = spent / EFFECT;
  // Carries on from the column the water showed, at the same speed, which then eases to nothing.
  const turned = clock - (spent * spent) / (2 * EFFECT);
  const row = 6 - Math.round(6 * (1 - p * p * (3 - 2 * p)));
  if (row < 6) drawFrame(ctx, tiles.whirlpool, Math.floor(turned / 100) % 8, row, x, y, light);
  // The last ring going out as the water settles.
  if (p >= 0.3) drawFrame(ctx, tiles.ripple, Math.floor(((p - 0.3) / 0.7) * 4), 0, x, y, light);
}
