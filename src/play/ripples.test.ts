import { expect, test } from "vite-plus/test";
import { fountain, glints } from "./ripples";

test("water and the fountain move with the clock, keep their place, and keep still at 0", () => {
  const rows = ["~~~~~~~~", "........"];
  expect(glints(rows, 0, [0, 0])).toEqual([]);
  expect(fountain(0)).toEqual([]);
  expect(glints(rows, 1000, [0, 0])).not.toEqual(glints(rows, 1350, [0, 0]));
  expect(fountain(1000)).not.toEqual(fountain(1130));

  // A view one tile further along shows the same tile the same way.
  const shifted = glints([rows[0].slice(1)], 1000, [1, 0]).map(([x, ...rest]) => [x + 16, ...rest]);
  expect(shifted).toEqual(glints(rows, 1000, [0, 0]).filter(([x]) => x >= 16));

  // Only on water, and only inside the part of a tile that no edge covers.
  for (let clock = 1; clock < 3000; clock += 100)
    for (const [x, y, w] of glints(rows, clock, [0, 0])) {
      expect(y < 16 && x % 16 >= 5 && (x % 16) + w <= 11).toBe(true);
    }
});
