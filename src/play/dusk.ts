import type { When } from "../map/draw";

/** Milliseconds of the game's clock for one light to turn into the next. */
export const DUSK = 4000;

type Now = {
  want: When;
  /** Goes up on an arrival or a load. The screen is new then, so its light is too. */
  entries: number;
  clock: number;
  calm: boolean;
  /** The light that could be shown now with nothing left to paint. */
  ready?: When;
};

/**
 * Works out the light to draw. `next` is the light coming up: to get ready while `part` is 0, then to
 * draw over the old one, `part` strong.
 */
export function makeDusk(): (now: Now) => { light: When; next?: When; part: number } {
  let light: When;
  let next: When | undefined;
  let entered = -1;
  let began = 0;

  return ({ want, entries, clock, calm, ready }) => {
    if (entries !== entered) {
      entered = entries;
      light = want;
      next = undefined;
    }
    if (next && clock - began >= DUSK) {
      light = next;
      next = undefined;
    }
    if (next) return { light, next, part: (clock - began) / DUSK };
    if (want === light) return { light, part: 0 };
    if (ready !== want) return { light, next: want, part: 0 };
    if (calm) return { light: (light = want), part: 0 };
    next = want;
    began = clock;
    return { light, next, part: 0 };
  };
}
