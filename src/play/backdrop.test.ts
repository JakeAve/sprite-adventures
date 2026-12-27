import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { SIGHT } from "../map/check";
import { newWorld, type Dir } from "../map/rules";
import { drawOutdoors } from "../map/scene";
import { ZONES } from "../map/zones";
import { makeBackdrop, squareRows } from "./backdrop";
import { Game } from "./game";
import { camera } from "./view";

vi.mock("../map/scene", () => ({ loadTiles: async () => ({}), drawOutdoors: vi.fn() }));

let made: { width: number; height: number }[];
beforeEach(() => {
  made = [];
  vi.mocked(drawOutdoors).mockClear();
  vi.stubGlobal("document", {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({ canvas, translate() {} }),
      };
      made.push(canvas);
      return canvas;
    },
  });
});
afterEach(() => void vi.unstubAllGlobals());

test("both sides of the edge see the same letters, as far as the player can see", () => {
  const world = newWorld();
  // Flyleaf's corner is at 64,-6 in Fold 1. A square's letters start 2 tiles before it.
  const letters = (zone: "flyleaf" | "fold1") => {
    const [x, y] = zone === "flyleaf" ? [-SIGHT, 0] : [64 - SIGHT, -6];
    return [0, 16].flatMap((dy) => {
      const [left, right] = [0, 16].map((dx) => squareRows(world, zone, x + dx, y + dy));
      return left.map((row, i) => (row.slice(2, 18) + right[i].slice(2, 18)).slice(0, 2 * SIGHT));
    });
  };
  expect(letters("flyleaf")).toEqual(letters("fold1"));
  expect(letters("flyleaf").join("")).toContain("p");
});

/** Draws like `view.ts`, and gives where on the screen each picture went. */
async function screen(game: Game, [w, h]: [number, number]) {
  const backdrop = makeBackdrop();
  await Promise.resolve();
  await Promise.resolve();
  return () => {
    const { rows } = ZONES[game.at.zone];
    const left = camera(Math.round(game.spot.x * 16), rows[0].length * 16, w, true);
    const top = camera(Math.round(game.spot.y * 16), rows.length * 16, h, true);
    const at = new Map<unknown, [number, number]>();
    let filled = 0;
    const drawImage = (from: unknown, ...n: number[]) => {
      at.set(from, [n[4] - left - n[0], n[5] - top - n[1]]);
      filled += n[6] * n[7];
    };
    backdrop({ drawImage } as unknown as CanvasRenderingContext2D, game, [left, top, w, h]);
    expect(filled).toBe(w * h);
    return at;
  };
}

test.each([
  [160, 144],
  [360, 800],
  [800, 360],
] as [number, number][])("crossing the edge at %i by %i moves nothing", async (...size) => {
  const game = new Game();
  Object.assign(game, { at: { zone: "fold1", x: 58, y: 8 }, dir: "right", biking: true });
  const draw = await screen(game, size);
  const cross = (dir: Dir, to: string) => {
    let last = draw();
    game.hold(dir);
    for (let t = 0; t < 1500; t += 16) {
      game.tick(16);
      const now = draw();
      for (const [square, [x, y]] of last) {
        const [nx, ny] = now.get(square) ?? [];
        // A bike goes 4 pixels a frame.
        if (nx !== undefined) expect(Math.hypot(nx - x, ny! - y)).toBeLessThan(6);
        else expect(x < -250 || y < -250 || x > size[0] - 6 || y > size[1] - 6).toBe(true);
      }
      last = now;
    }
    expect(game.at.zone).toBe(to);
  };
  cross("right", "flyleaf");
  cross("left", "fold1");
  cross("right", "flyleaf");
  expect(made.length).toBeLessThanOrEqual(36);

  // Paint the rest of the ring. The grass is placed by the land's tiles, so each square has its own.
  for (let i = 0; i < 40; i++) draw();
  vi.mocked(drawOutdoors).mockClear();
  draw();
  expect(drawOutdoors).not.toHaveBeenCalled();
  // Getting here some other way starts again.
  game.jump(30);
  draw();
  expect(vi.mocked(drawOutdoors).mock.calls.map((call) => call[4])).toContainEqual([-2, -2]);
});
