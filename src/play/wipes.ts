/*
 * The ways a battle can begin: a shape that closes over the map until it is all covered. For a new
 * one, add an entry here and pick it where a battle starts, in `game.ts`.
 */

type Wipe_ = {
  /** How long it takes to close. */
  ms: number;
  /** Paints what is covered by now, in the fill already set. `part` goes from 0 to 1, which covers all. */
  draw: (ctx: CanvasRenderingContext2D, part: number, hero: Hero) => void;
};

/** The middle of the hero on the canvas, and in the dark, how far they can see. */
type Hero = { x: number; y: number; reach?: number };

export const WIPES = {
  /** A circle closing on the hero, for the wild. */
  iris: {
    ms: 500,
    draw(ctx, part, { x, y, reach }) {
      const { width, height } = ctx.canvas;
      // In the dark it starts at the light's edge, or it would spend most of its time on black.
      const from = reach ?? Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
      const radius = from * (1 - part * part);
      // A row at a time, so the edge stays in whole pixels.
      for (let row = 0; row < height; row++) {
        const off = row + 0.5 - y;
        const half = Math.round(Math.sqrt(Math.max(0, radius * radius - off * off)));
        ctx.fillRect(0, row, x - half, 1);
        ctx.fillRect(x + half, row, width - x - half, 1);
      }
    },
  },
  /** Bars sliding in from both sides, for a trainer. */
  bars: {
    ms: 500,
    draw(ctx, part) {
      const { width, height } = ctx.canvas;
      const tall = 8;
      const wide = Math.ceil(width * part * part);
      for (let row = 0; row * tall < height; row++)
        ctx.fillRect(row % 2 ? width - wide : 0, row * tall, wide, tall);
    },
  },
} satisfies Record<string, Wipe_>;

export type Wipe = keyof typeof WIPES;
