import { grade, INK, TILE, type When } from "../map/draw";
import { around, ZONES, type Spot } from "../map/zones";
import type { Game } from "./game";

/** Pixels a string hangs below its ends. */
const DROP = 5;

/** A string from the hook of one lantern tile to another's, with a small lantern every 16 px. */
function drawString(ctx: CanvasRenderingContext2D, [ax, ay]: Spot, [bx, by]: Spot, light: When) {
  const night = light === "night";
  const long = Math.round(Math.hypot(bx - ax, by - ay) * TILE);
  for (let i = 0; i <= long; i++) {
    const t = i / long;
    const x = Math.round((ax + (bx - ax) * t) * TILE + 14);
    const y = Math.round((ay + (by - ay) * t) * TILE - 6 + Math.sin(Math.PI * t) * DROP);
    ctx.fillStyle = grade(INK, light);
    ctx.fillRect(x, y, 1, 1);
    if (i % 16 !== 8) continue;
    if (night) {
      ctx.fillStyle = "#ffdc78";
      ctx.globalAlpha = 0.25;
      ctx.fillRect(x - 4, y, 9, 9);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = grade(INK, light);
    ctx.fillRect(x - 1, y + 1, 3, 1);
    ctx.fillStyle = night ? "#ffdc78" : grade("#cc4030", light);
    ctx.fillRect(x - 2, y + 2, 5, 4);
    ctx.fillStyle = night ? "#fff0b0" : grade("#ee6444", light);
    ctx.fillRect(x - 1, y + 2, 3, 4);
    ctx.fillStyle = night ? "#f0b430" : grade("#f0b430", light);
    ctx.fillRect(x - 1, y + 6, 3, 1);
  }
}

/** Every string in this zone and those near it, over people. Drawn in map pixels. */
export function drawStrings(ctx: CanvasRenderingContext2D, game: Pick<Game, "at">, light: When) {
  for (const { zone, x, y } of around(game.at.zone))
    for (const [[ax, ay], [bx, by]] of ZONES[zone].strings)
      drawString(ctx, [x + ax, y + ay], [x + bx, y + by], light);
}
