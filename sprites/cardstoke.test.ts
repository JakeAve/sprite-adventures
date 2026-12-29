import { expect, test } from "vite-plus/test";
import { SHEETS } from "./tiles/cardstoke.ts";

/** What each `later` in the zone may replace, in tiles. The shop's sign, the hoist, then the lock. */
const AREAS = [
  [21, 34, 5, 5],
  [36, 30, 3, 3],
  [31, 3, 11, 19],
  [3, 22, 42, 6],
  [7, 28, 5, 18],
];

test.each([
  ["cardstoke", "cardstoke-later"],
  ["cardstoke-night", "cardstoke-later-night"],
  ["cardstoke-wall", "cardstoke-wall-later"],
  ["cardstoke-wall-night", "cardstoke-wall-later-night"],
] as const)("%s and %s differ in every area and nowhere else", (before, after) => {
  const [a, b] = [SHEETS[before](), SHEETS[after]()];
  const cells = new Set<string>();
  a.p.forEach((c, i) => {
    if (c !== b.p[i]) cells.add(`${(i % a.w) >> 4},${Math.floor(i / a.w) >> 4}`);
  });
  const changed = [...cells].map((cell) => cell.split(",").map(Number));
  const inside = ([x, y]: number[], [left, top, w, h]: number[]) =>
    x >= left && x < left + w && y >= top && y < top + h;
  expect(changed.filter((cell) => !AREAS.some((area) => inside(cell, area)))).toEqual([]);
  expect(AREAS.filter((area) => !changed.some((cell) => inside(cell, area)))).toEqual([]);
});
