import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { newWorld } from "../map/rules";
import type { WildTiles } from "../map/wild-scene";
import { drawFrame } from "../sheets";
import type { Game } from "./game";
import { drawCalming, drawWater } from "./water";

vi.mock("../sheets", () => ({ drawFrame: vi.fn() }));
beforeEach(() => void vi.mocked(drawFrame).mockClear());
afterEach(() => void vi.restoreAllMocks());

const NAMES = ["waterfall", "whirlpool", "ripple"];
const tiles = Object.fromEntries(NAMES.map((name) => [name, { name }])) as unknown as WildTiles;

let corner = [0, 0];
const ctx = {
  save() {},
  fillRect() {},
  translate: (x: number, y: number) => (corner = [x, y]),
  restore: () => (corner = [0, 0]),
} as unknown as CanvasRenderingContext2D;

/** What is drawn, as "sheet tile x,tile y: column,row light". */
function drawn(run: () => void) {
  const cells: string[] = [];
  vi.mocked(drawFrame).mockImplementation((_, sheet, col, row, x, y, light) => {
    const [i, j] = [(x + corner[0]) / 16, (y + corner[1]) / 16];
    cells.push(`${(sheet as unknown as { name: string }).name} ${i},${j}: ${col},${row} ${light}`);
  });
  run();
  return cells;
}

const at = { zone: "valley", x: 23, y: 7 };
const newGame = (more = {}) =>
  ({ clock: 12345, calm: false, at, world: newWorld(), ...more }) as unknown as Game;
/** Tiles 22 to 24 across, 6 to 8 down. */
const POOL: [number, number, number, number] = [352, 96, 48, 48];

test("calming a whirlpool starts on the frame it was showing, and shrinks to nothing", () => {
  const game = newGame();
  const turning = drawn(() => drawWater(ctx, tiles, game, "day", POOL));
  expect(turning).toEqual(["whirlpool 23,7: 3,0 day"]);

  game.world.cleared.add("valley,23,7");
  expect(drawn(() => drawWater(ctx, tiles, game, "day", POOL))).toEqual([]);
  const calming = (spent: number) =>
    drawn(() =>
      drawCalming(ctx, tiles, { kind: "whirl", at, spent }, "day", game.clock + spent),
    ).map((cell) => cell.split(" ").slice(0, 3).join(" "));
  expect(calming(0)).toEqual(["whirlpool 23,7: 3,0"]);
  expect(calming(250)).toEqual(["whirlpool 23,7: 5,3", "ripple 23,7: 1,0"]);
  expect(calming(499)).toEqual(["ripple 23,7: 3,0"]);
});

test("both lights in one frame show the water in the same place, and calm water keeps still", () => {
  const cols = (cells: string[]) => cells.map((cell) => cell.replace(/ \w+$/, ""));
  const all: typeof POOL = [0, 0, 448, 384];
  const game = newGame({ clock: 200 });
  const [day, night] = (["day", "night"] as const).map((light) =>
    drawn(() => drawWater(ctx, tiles, game, light, all)),
  );
  expect(day.length).toBeGreaterThan(1);
  expect(cols(day)).toEqual(cols(night));
  expect(day).not.toEqual(night);
  expect(day.every((cell) => !cell.includes(": 0,"))).toBe(true);

  const calm = drawn(() => drawWater(ctx, tiles, newGame({ clock: 200, calm: true }), "day", all));
  expect(calm).toHaveLength(day.length);
  expect(calm.every((cell) => cell.includes(": 0,"))).toBe(true);
});

test("a waterfall that the view cuts still has its lip and foot", () => {
  // It is in rows 3 and 4 of the valley, columns 21 and 22, with open water below.
  const rows = (top: number, h: number) =>
    drawn(() => drawWater(ctx, tiles, newGame({ clock: 0 }), "day", [336, top, 16, h])).filter(
      (cell) => {
        const y = Number(/,(\d+):/.exec(cell)![1]) * 16;
        return y + 16 > top && y < top + h;
      },
    );
  expect(rows(48, 16)).toEqual(["waterfall 21,3: 0,0 day"]);
  expect(rows(64, 16)).toEqual(["waterfall 21,4: 0,2 day"]);
  expect(rows(80, 16)).toEqual(["waterfall 21,5: 0,3 day"]);
});
