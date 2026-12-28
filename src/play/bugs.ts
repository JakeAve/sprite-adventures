import { TILE, type When } from "../map/draw";
import { around, ZONES, type Zone } from "../map/zones";
import type { Game } from "./game";

/** Milliseconds for a bug to go once around its tile. */
const LAP = 7000;

/**
 * Where the bugs around one tile are, in map pixels, and which are lit. They keep evenly apart. With
 * `steady` they fly close and never go out, so that they can be counted.
 */
export function bugsAround(
  [x, y, count]: Zone["bugs"][number],
  { clock, calm }: Pick<Game, "clock" | "calm">,
  steady: boolean,
): { x: number; y: number; lit: boolean }[] {
  const time = calm ? 0 : clock;
  const [wide, tall] = steady ? [7, 5] : [18, 11];
  return Array.from({ length: count }, (_, i) => {
    // Each tile starts somewhere else on the way round.
    const turn = 2 * Math.PI * (time / LAP + i / count) + x * 2 + y;
    return {
      x: Math.round(x * TILE + TILE / 2 + Math.cos(turn) * wide),
      y: Math.round(y * TILE + TILE / 2 + Math.sin(turn) * tall),
      lit: steady || calm || Math.sin(time / 500 + i * 2 + x) > -0.4,
    };
  });
}

/** Every bug in this zone and those near it, above everything. Drawn in map pixels. */
export function drawBugs(
  ctx: CanvasRenderingContext2D,
  game: Pick<Game, "at" | "clock" | "calm">,
  light: When,
) {
  for (const { zone, x, y } of around(game.at.zone)) {
    const { bugs, kind } = ZONES[zone];
    if (kind === "outside" && light !== "night") continue;
    for (const [bx, by, count] of bugs)
      for (const bug of bugsAround([x + bx, y + by, count], game, kind !== "outside")) {
        if (!bug.lit) {
          ctx.fillStyle = "#22304c";
          ctx.fillRect(bug.x, bug.y, 2, 2);
          continue;
        }
        ctx.fillStyle = "#ffdc78";
        ctx.globalAlpha = 0.2;
        ctx.fillRect(bug.x - 3, bug.y - 2, 8, 6);
        ctx.fillRect(bug.x - 2, bug.y - 3, 6, 8);
        ctx.globalAlpha = 1;
        ctx.fillRect(bug.x - 1, bug.y, 4, 2);
        ctx.fillRect(bug.x, bug.y - 1, 2, 4);
        ctx.fillStyle = "#fffcd8";
        ctx.fillRect(bug.x, bug.y, 2, 2);
      }
  }
}
