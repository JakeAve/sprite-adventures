import { expect, test } from "vite-plus/test";
import type { When } from "../map/draw";
import { ZONES } from "../map/zones";
import { drawStrings } from "./strings";

test("Gusset’s strings are seen from Fold 2 too, and glow at night only", () => {
  const drawn = (zone: string, light: When) => {
    let count = 0;
    let glows = 0;
    const ctx = {
      globalAlpha: 1,
      fillRect: () => {
        count++;
        if (ctx.globalAlpha < 1) glows++;
      },
    };
    const game = { at: { zone, x: 0, y: 0 } };
    drawStrings(ctx as unknown as CanvasRenderingContext2D, game, light);
    return { count, glows };
  };
  for (const zone of ["gusset", "fold2"]) {
    for (const light of ["morning", "day"] as const) {
      expect(drawn(zone, light).count).toBeGreaterThan(0);
      expect(drawn(zone, light).glows).toBe(0);
    }
    expect(drawn(zone, "night").glows).toBeGreaterThan(0);
  }
  expect(drawn("flyleaf", "night").count).toBe(0);
});

test("every string hangs between two lanterns", () => {
  expect(ZONES.gusset.strings).toHaveLength(3);
  for (const { rows, strings } of Object.values(ZONES))
    for (const [x, y] of strings.flat()) expect(rows[y]?.[x]).toBe("A");
});
