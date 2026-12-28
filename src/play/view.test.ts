import { expect, test } from "vite-plus/test";
import { ZONES } from "../map/zones";
import { darken, unlitBoxes } from "./view";

test("two lights that overlap leave no dark between them", () => {
  const dark = new Set<string>();
  const ctx = {
    canvas: { width: 100, height: 100 },
    fillRect(x: number, y: number, w: number) {
      for (let i = x; i < x + w; i++) dark.add(`${i},${y}`);
    },
  } as unknown as CanvasRenderingContext2D;
  const lights = [
    [50, 40],
    [50, 56],
    [60, 50],
  ];
  darken(ctx, lights);
  for (let y = 0; y < 100; y++)
    for (let x = 0; x < 100; x++) {
      const far = Math.min(...lights.map(([i, j]) => Math.hypot(x + 0.5 - i, y + 0.5 - j)));
      if (far < 25) expect(dark.has(`${x},${y}`), `${x},${y}`).toBe(false);
      if (far > 27) expect(dark.has(`${x},${y}`), `${x},${y}`).toBe(true);
    }
});

test("only the dark tiles of a cave are covered, on the map and past it", () => {
  const boxes = unlitBoxes(ZONES.pinhole, 0, 0);
  const covered = (x: number, y: number) =>
    boxes.some(([l, t, w, h]) => x >= l && x < l + w && y >= t && y < t + h);
  const [left, top] = ZONES.pinhole.dark[0];
  expect(covered(left * 16, top * 16)).toBe(true);
  expect(covered(left * 16 - 1, top * 16)).toBe(false);
  expect(covered(ZONES.pinhole.rows[0].length * 16 + 5, top * 16)).toBe(true);
});
