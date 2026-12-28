import { expect, test } from "vite-plus/test";
import { ZONES, type Zone } from "../map/zones";
import { bugsAround, drawBugs } from "./bugs";

const TILE: Zone["bugs"][number] = [4, 6, 3];

test("bugs to count stay lit, apart and close to their tile", () => {
  for (let clock = 0; clock < 20_000; clock += 130)
    for (const count of [1, 2, 3]) {
      const bugs = bugsAround([4, 6, count], { clock, calm: false }, true);
      expect(bugs.every(({ lit }) => lit)).toBe(true);
      for (const [i, a] of bugs.entries()) {
        expect(Math.hypot(a.x - 72, a.y - 104)).toBeLessThanOrEqual(8);
        // Each is 4 wide and 4 tall.
        for (const b of bugs.slice(i + 1))
          expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThan(5);
      }
    }
});

test("bugs outside go out and light up again, and keep still and lit when calm", () => {
  const lit = (calm: boolean) =>
    [0, 500, 1000, 1500, 2000, 2500].map((clock) => bugsAround(TILE, { clock, calm }, false));
  expect(new Set(lit(false).map((bugs) => bugs[0].lit)).size).toBe(2);
  expect(new Set(lit(true).map((bugs) => JSON.stringify(bugs))).size).toBe(1);
  expect(lit(true)[0].every((bug) => bug.lit)).toBe(true);
});

test("Gusset’s bugs are out at night only, and seen from Fold 2, and the gym’s are always out", () => {
  const drawn = (zone: string, light: "morning" | "day" | "night") => {
    let count = 0;
    const ctx = {
      fillRect: () => {
        count++;
      },
    };
    const game = { at: { zone, x: 0, y: 0 }, clock: 0, calm: true };
    drawBugs(ctx as unknown as CanvasRenderingContext2D, game, light);
    return count;
  };
  for (const zone of ["gusset", "fold2"]) {
    expect([drawn(zone, "morning"), drawn(zone, "day")]).toEqual([0, 0]);
    expect(drawn(zone, "night")).toBeGreaterThan(0);
  }
  expect(drawn("gusset-gym", "day")).toBeGreaterThan(0);
  for (const { rows, bugs } of Object.values(ZONES))
    for (const [x, y] of bugs) expect(rows[y]?.[x]).toBeDefined();
});
