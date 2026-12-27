import { grade, INK, TILE, WATER, WHITE, type When } from "../map/draw";
import { tileAt } from "../map/rules";
import { ZONES } from "../map/zones";
import type { Area } from "./backdrop";
import { EFFECT, type Effect, type Game } from "./game";

/** Milliseconds for one turn of a whirlpool, and for a waterfall to fall one pixel. */
const TURN = 1600;
const FALL = 30;

// drawCalming is not handed the game; drawWater runs just before it each frame and leaves these.
let clock = 0;
let still = false;

const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * Moving water over the still map: waterfalls and whirlpools, inside this area. Drawn in map pixels.
 * It stays in the hero's zone, because no zone with a join has either.
 */
export function drawWater(
  ctx: CanvasRenderingContext2D,
  game: Game,
  when: When,
  [left, top, w, h]: Area,
) {
  clock = game.clock;
  still = game.calm;
  if (still) return;
  const { zone } = game.at;
  const { rows } = ZONES[zone];
  const right = Math.min(rows[0].length, Math.ceil((left + w) / TILE));
  const bottom = Math.min(rows.length, Math.ceil((top + h) / TILE));
  // One row more at the top, for the foam that falls below its tile.
  for (let y = Math.max(0, Math.floor(top / TILE) - 1); y < bottom; y++)
    for (let x = Math.max(0, Math.floor(left / TILE)); x < right; x++) {
      const tile = tileAt(game.world, { zone, x, y });
      if (tile === "@") whirl(ctx, x * TILE, y * TILE, clock / TURN, 1, when);
      else if (tile === "Y") {
        const below = y + 1 < rows.length ? tileAt(game.world, { zone, x, y: y + 1 }) : "";
        fall(ctx, x * TILE, y * TILE, below, when);
      }
    }
}

/** A whirlpool winding down after it is calmed: it slows to a stop as it shrinks away. */
export function drawCalming(ctx: CanvasRenderingContext2D, { at, spent }: Effect, when: When) {
  if (still) return;
  const p = Math.min(1, spent / EFFECT);
  // Carries on from the ambient angle at the same speed, which then eases to nothing.
  const turned = (clock - (spent * spent) / (2 * EFFECT)) / TURN;
  const size = 1 - p * p * (3 - 2 * p);
  whirl(ctx, at.x * TILE, at.y * TILE, turned, size, when);
  ripple(ctx, at.x * TILE, at.y * TILE, p, when);
}

/** Two spiral arms turning inward, on the footprint of the still picture. */
function whirl(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  turned: number,
  size: number,
  when: When,
) {
  if (size <= 0) return;
  const [deep, mid, , foam] = WATER.map((c) => grade(c, when));
  const eye = grade(INK, when);
  for (let j = 0; j < TILE; j++)
    for (let i = 0; i < TILE; i++) {
      const u = (i + 0.5 - 8) / 8;
      const v = (j + 0.5 - 8) / 7;
      const q = Math.hypot(u, v) / size;
      if (q > 1) continue;
      const arm = mod(Math.atan2(v, u) / Math.PI + q * 1.4 + turned * 2, 1);
      ctx.fillStyle =
        q < 0.24
          ? eye
          : q > 0.74
            ? arm < 0.3
              ? foam
              : deep
            : q > 0.5
              ? arm < 0.45
                ? foam
                : mid
              : arm < 0.45
                ? mid
                : deep;
      ctx.fillRect(left + i, top + j, 1, 1);
    }
}

/** The last ring going out as the water settles, breaking into fewer and fewer glints. */
function ripple(ctx: CanvasRenderingContext2D, left: number, top: number, p: number, when: When) {
  if (p < 0.3) return;
  const out = (p - 0.3) / 0.7;
  const dots = Math.round(12 * (1 - out));
  ctx.fillStyle = grade(WATER[3], when);
  for (let k = 0; k < dots; k++) {
    const a = (k / dots) * Math.PI * 2;
    const r = 3 + 5 * out;
    ctx.fillRect(
      left + Math.floor(8 + Math.cos(a) * r),
      top + Math.floor(8 + Math.sin(a) * r),
      2,
      1,
    );
  }
}

/**
 * One tile of falling water. Everything repeats every 16 pixels down and is placed by map column, so
 * stacked and neighbouring tiles join up.
 */
function fall(ctx: CanvasRenderingContext2D, left: number, top: number, below: string, when: When) {
  const [, , dark, light] = WATER.map((c) => grade(c, when));
  const white = grade(WHITE, when);
  const drop = Math.floor(clock / FALL);
  ctx.fillStyle = light;
  ctx.fillRect(left, top, TILE, TILE);
  for (let i = 0; i < TILE; i++) {
    const x = left + i;
    const stripe = mod(i - 1, 5) < 2;
    // The dark stripes are broken water, sliding down; each has its own head start.
    const lag = Math.floor(x / 5) * 7;
    for (let j = 0; j < TILE; j++) {
      const y = top + j;
      if (stripe && mod(y - drop + lag, 16) < 11) {
        ctx.fillStyle = dark;
        ctx.fillRect(x, y, 1, 1);
      }
      // Quicker white streaks in front, in a few of the columns.
      if (mod(x, 8) === 4 && mod(y - drop * 2 + Math.floor(x / 8) * 9, 16) < 4) {
        ctx.fillStyle = white;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  if (below === "Y") return;
  // Foam: a crest that heaves, and flecks carried off into the water underneath.
  ctx.fillStyle = white;
  for (let i = 0; i < TILE; i += 2) {
    const x = left + i;
    const high = 4 + Math.round(1.4 * Math.sin(clock / 110 + x * 1.9));
    ctx.fillRect(x, top + TILE - high, 2, high);
  }
  if (below !== "~") return;
  for (let i = 1; i < TILE; i += 4) {
    const x = left + i;
    const age = mod(clock / 700 + x * 0.37, 1);
    ctx.fillStyle = age < 0.45 ? white : light;
    ctx.fillRect(x, top + TILE + Math.floor(age * 5), age < 0.7 ? 2 : 1, 1);
  }
}
