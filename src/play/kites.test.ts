import { expect, test, vi } from "vite-plus/test";
import { ZONES } from "../map/zones";
import type { Sheet } from "../sheets";
import { drawKites, kiteFrame } from "./kites";

vi.mock("../sheets", () => ({
  picture: (_: unknown, light: string, shadow: boolean) => (shadow ? "shadow" : light),
}));

test("a kite swaps between two frames, and keeps still when calm", () => {
  const frames = (calm: boolean) =>
    [0, 899, 900, 1799, 1800].map((clock) => [0, 1].map((i) => kiteFrame(i, { clock, calm })));
  expect(frames(false)).toEqual([
    [0, 1],
    [0, 1],
    [1, 0],
    [1, 0],
    [0, 1],
  ]);
  expect(frames(true).flat()).toEqual(Array(10).fill(0));
});

test("kites fly only over grass, paths and blue roofs, and never over anyone who stands still", () => {
  expect(ZONES.gusset.kites.length).toBeGreaterThan(0);
  for (const { id, rows, kites, people } of Object.values(ZONES))
    for (const [x, y] of kites)
      for (const [tx, ty] of [
        [x, y],
        [x + 1, y],
        [x, y + 1],
        [x + 1, y + 1],
      ]) {
        expect([".", "f", "p", "2"], `${id},${tx},${ty}`).toContain(rows[ty]?.[tx]);
        for (const [name, { at, moves }] of Object.entries(people))
          if (!moves) expect(at, name).not.toEqual([tx, ty]);
      }
});

test("a kite is in the same place from the next zone, in the light that shows", () => {
  const drawn = (zone: string, light: "morning" | "day" | "night") => {
    const cells: unknown[][] = [];
    const ctx = {
      globalAlpha: 1,
      drawImage: (
        from: string,
        col: number,
        _: number,
        w: number,
        h: number,
        x: number,
        y: number,
      ) => void cells.push([from, ctx.globalAlpha, col, w, h, x, y]),
    };
    const game = { at: { zone, x: 0, y: 0 }, clock: 0, calm: false };
    drawKites(ctx as unknown as CanvasRenderingContext2D, {} as Sheet, game, light);
    return cells;
  };
  const { kites, rows } = ZONES.gusset;
  const [[x, y]] = kites;
  for (const light of ["morning", "day", "night"] as const) {
    const here = drawn("gusset", light);
    // Every shadow first, so none falls on a kite.
    expect(here).toHaveLength(2 * kites.length);
    expect(here[0]).toEqual(["shadow", 0.3, 0, 32, 32, x * 16 + 8, y * 16 + 26]);
    expect(here[kites.length]).toEqual([light, 1, 0, 32, 32, x * 16, y * 16]);
    // Gusset's corner is 3 to the left of Fold 2's, and all of Gusset is above it.
    const below = here.map(([from, alpha, col, w, h, left, top]) => [
      from,
      alpha,
      col,
      w,
      h,
      Number(left) - 3 * 16,
      Number(top) - rows.length * 16,
    ]);
    expect(drawn("fold2", light)).toEqual(below);
  }
});
