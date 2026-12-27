import type { Dir } from "../map/rules";

/** How far a thumb moves, in CSS pixels, before it counts as a slide. Tune by feel. */
export const SLIDE = 12;
/** How clearly the other axis has to win, so a diagonal never flickers. Tune by feel. */
const CLEARLY = 1.25;

/** The direction of a movement, given the direction already held. */
export function dirOf(x: number, y: number, was: Dir | null): Dir {
  const [ax, ay] = [Math.abs(x), Math.abs(y)];
  const across: Dir = x < 0 ? "left" : "right";
  const along: Dir = y < 0 ? "up" : "down";
  if (was === "left" || was === "right") return ay > ax * CLEARLY ? along : across;
  if (was) return ax > ay * CLEARLY ? across : along;
  return ax > ay ? across : along;
}

/** One thumb sliding anywhere. Only the latest movement counts, not where it started. */
export class Slide {
  dir: Dir | null = null;
  constructor(
    private x: number,
    private y: number,
  ) {}
  /** True when the thumb has moved far enough to set the direction again. */
  to(x: number, y: number) {
    const [dx, dy] = [x - this.x, y - this.y];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SLIDE) return false;
    this.dir = dirOf(dx, dy, this.dir);
    this.x = x;
    this.y = y;
    return true;
  }
}
