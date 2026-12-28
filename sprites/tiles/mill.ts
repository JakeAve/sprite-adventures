import { buf, rect, type Sprite } from "../lib.ts";
import { WATER, WOOD } from "./outdoor.ts";

const FRAMES = 8;
const PADDLES = 12;

/**
 * A mill's wheel seen side-on, 32 by 48, with its axle running left into the wall. Its paddles roll
 * down the front. Every frame covers the same pixels, so one can be drawn over another.
 */
function frame(b: Sprite, left: number, turn: number) {
  const box = (x: number, y: number, w: number, h: number, c: string) =>
    rect(b, left + x, y, w, h, c);
  box(0, 21, 9, 6, WOOD[1]);
  box(0, 21, 9, 2, WOOD[3]);
  // The dark inside of the wheel, rounded top and bottom.
  box(10, 1, 18, 44, WOOD[0]);
  const paddles = Array.from({ length: PADDLES }, (_, k) => {
    const angle = ((k + turn / FRAMES) / PADDLES) * Math.PI * 2;
    return { y: Math.round(22 + 20 * Math.sin(angle)), near: Math.cos(angle) };
  });
  for (const { y, near } of paddles) {
    if (near < 0) continue;
    const thick = 1 + Math.round(near * 3);
    box(12, y - 1, 14, thick, WOOD[2]);
    box(12, y - 1, 14, 1, WOOD[3]);
  }
  // The two rims.
  for (const x of [8, 26]) {
    box(x, 4, 4, 38, WOOD[1]);
    box(x, 4, 1, 38, WOOD[3]);
    box(x + 1, 2, 2, 42, WOOD[2]);
  }
  // The foam at its foot.
  box(5, 42, 26, 5, WATER[2]);
  for (let i = 0; i < 6; i++) {
    const x = 5 + ((i * 9 + turn * 2) % 22);
    box(x, 42 + ((i + turn) % 3), 4, 2, WATER[3]);
  }
}

/** Two columns a frame, and three rows. */
function waterwheel() {
  const b = buf(32 * FRAMES, 48);
  for (let turn = 0; turn < FRAMES; turn++) frame(b, turn * 32, turn);
  return b;
}

export const SHEETS = { waterwheel };
