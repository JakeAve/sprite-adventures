import { expect, test } from "vite-plus/test";
import { arrange, FRAME } from "./battle";
import { capsuleAt } from "./capsule-view";

const LAYOUT = arrange(FRAME);
const RESULTS = [0, 1, 2, 3].map((shakes) => ({ shakes, caught: false }));
const ALL = [...RESULTS, { shakes: 3, caught: true }].flatMap((result) =>
  [false, true].map((calm) => ({ ...result, calm })),
);
/** Every moment up to the one that is done. */
function played(result: (typeof ALL)[number]) {
  const all = [];
  for (let spent = 0; spent < 6000; spent += 10) {
    all.push(capsuleAt({ ...result, spent }, LAYOUT));
    if (all.at(-1)!.done) return all;
  }
  throw new Error("It never ends");
}
const changes = (all: unknown[]) => all.filter((it, i) => i > 0 && it !== all[i - 1]).length;

test.each(ALL)("$shakes shakes, caught $caught, calm $calm", (result) => {
  const all = played(result);
  const { shakes, caught, calm } = result;
  // The throw leans too, but only in the first half second.
  const leans = all.slice(60).filter(({ frame }, i, now) => frame === 2 && now[i - 1]?.frame !== 2);
  expect(calm ? all.at(-1)!.marks : leans.length).toBe(shakes);
  // The foe goes and comes back at most once, so nothing blinks.
  expect(changes([false, ...all.map(({ inside }) => inside)])).toBe(caught ? 1 : 2);
  expect(all.at(-1)!.inside).toBe(caught);
  if (!calm) return;
  expect(new Set(all.map(({ x, y }) => `${x} ${y}`)).size).toBe(1);
  expect(changes(all.map(({ frame }) => frame))).toBe(caught ? 0 : 1);
});
