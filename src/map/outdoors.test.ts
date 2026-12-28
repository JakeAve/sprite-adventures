import { expect, test } from "vite-plus/test";
import type { When } from "./draw";
import { place, REACH } from "./outdoors";

/** The cells of one sheet, as "tile x,tile y: column,row". */
function cells(rows: string[], sheet: string, when: When = "day") {
  const { ground, standing } = place(rows, when);
  return [...ground, ...standing]
    .filter((stamp) => stamp.sheet === sheet)
    .map(({ col, row, x, y }) => `${x / 16},${y / 16}: ${col},${row}`);
}

test("path, water and fence show an edge where they stop", () => {
  expect(cells(["...", ".p.", "..."], "path")).toEqual(["1,1: 3,3"]);
  expect(cells(["....", ".~~.", ".~~.", "...."], "water")).toEqual([
    "1,1: 1,1",
    "2,1: 2,1",
    "1,2: 1,2",
    "2,2: 2,2",
  ]);
  // Path and water run on past the edge of the map. A fence stops there.
  expect(cells(["p"], "path")).toEqual(["0,0: 0,0"]);
  expect(cells(["~"], "water")).toEqual(["0,0: 0,0"]);
  expect(cells(["BB"], "fence")).toEqual(["0,0: 1,3", "1,0: 2,3"]);
  // So does tall grass on the road.
  expect(cells([".W.", ".p.", ".W."], "path")).toEqual(["1,1: 3,0"]);
  // An exit and a door both join the path.
  expect(cells([".D.", ".p.", ".X."], "path")).toEqual(["1,1: 3,0", "1,2: 3,0"]);
});

const HOUSE = ["222", "222", "222", "HHHH", "HDoH"];

test("a building is ridge, body and eave over walls, with a door two tiles tall", () => {
  expect(cells(HOUSE, "roof")).toEqual(
    [3, 4, 5].flatMap((row, y) => [0, 1, 2].map((x) => `${x},${y}: ${x},${row}`)),
  );
  expect(cells(HOUSE, "wall")).toEqual([
    "0,3: 0,0",
    "1,3: 5,0",
    "2,3: 1,0",
    "3,3: 2,0",
    "0,4: 0,1",
    "1,4: 5,1",
    "2,4: 3,1",
    "3,4: 2,1",
  ]);
});

test("windows are lit only at night", () => {
  expect(cells(HOUSE, "wall", "morning")).toContain("2,4: 3,1");
  expect(cells(HOUSE, "wall", "night")).toContain("2,4: 4,1");
});

test("a lamp is two tiles tall, and lit only at night", () => {
  expect(cells([".", "L"], "lamp")).toEqual(["0,0: 0,0", "0,1: 0,1"]);
  expect(cells([".", "L"], "lamp", "morning")).toEqual(["0,0: 0,0", "0,1: 0,1"]);
  expect(cells([".", "L"], "lamp", "night")).toEqual(["0,0: 1,0", "0,1: 1,1"]);
  expect(cells(["L"], "grass")).toEqual(cells(["."], "grass"));
});

test("a lantern is two tiles tall, and lit only at night", () => {
  expect(cells([".", "A"], "lantern")).toEqual(["0,0: 0,0", "0,1: 0,1"]);
  expect(cells([".", "A"], "lantern", "morning")).toEqual(["0,0: 0,0", "0,1: 0,1"]);
  expect(cells([".", "A"], "lantern", "night")).toEqual(["0,0: 1,0", "0,1: 1,1"]);
  expect(place([".", "A"], "day").pools).toEqual([]);
  expect(place([".", "A"], "night").pools).toEqual([{ x: 12, y: 28, outer: 30, inner: 19 }]);
});

test("a bug jar is four tiles with one light, and only at night", () => {
  const jar = ["....", ".GG.", ".GG."];
  const unlit = ["1,1: 0,0", "2,1: 1,0", "1,2: 0,1", "2,2: 1,1"];
  expect(cells(jar, "bug-jar")).toEqual(unlit);
  expect(cells(jar, "bug-jar", "morning")).toEqual(unlit);
  expect(cells(jar, "bug-jar", "night")).toEqual(["1,1: 2,0", "2,1: 3,0", "1,2: 2,1", "2,2: 3,1"]);
  expect(place(jar, "day").pools).toEqual([]);
  expect(place(jar, "night").pools).toEqual([{ x: 32, y: 40, outer: 32, inner: 24 }]);
  // Half a jar, as at the edge of a part of a map.
  for (const half of [["GG"], ["G", "G"]]) expect(place(half, "night").pools).toEqual([]);
});

test("only lamps and the bottom windows light the ground, and only at night", () => {
  const rows = ["HooH", "HoDH", "...L"];
  expect(place(rows, "day").pools).toEqual([]);
  expect(place(rows, "morning").pools).toEqual([]);
  expect(place(rows, "night").pools).toEqual([
    { x: 24, y: 32, outer: 20, inner: 12 },
    { x: 56, y: 46, outer: 28, inner: 18 },
  ]);
});

test.each([
  ["lamp", ["L"]],
  ["lantern", ["A"]],
  ["bug jar", ["GG", "GG"]],
  ["window", ["HoH", "HoH"]],
])("a %s near the line between two squares lights both the same", (_, thing) => {
  const blank = Array.from({ length: 16 }, () => ".".repeat(16));
  let seen = 0;
  // The line is at tile 8. Each square knows 3 tiles beyond it.
  for (let at = 3; at < 13; at++)
    for (const [x, y] of [
      [at, 7],
      [7, at],
    ]) {
      const rows = blank.map((row, j) => {
        const part = thing[j - y] ?? "";
        return row.slice(0, x) + part + row.slice(x + part.length);
      });
      for (const { outer, inner } of place(rows, "night").pools) {
        expect(outer).toBeLessThanOrEqual(REACH);
        expect(inner).toBeLessThan(outer);
      }
      /** The light across the line that one square knows of, from its first column and row. */
      const lit = (axis: "x" | "y", left: number, top: number) =>
        place(
          rows.slice(top, top + 11).map((row) => row.slice(left, left + 11)),
          "night",
        )
          .pools.map((pool) => ({ ...pool, x: pool.x + left * 16, y: pool.y + top * 16 }))
          .filter((pool) => Math.abs(pool[axis] - 128) < pool.outer);
      expect(lit("x", 5, 0)).toEqual(lit("x", 0, 0));
      expect(lit("y", 0, 5)).toEqual(lit("y", 0, 0));
      seen += lit("x", 0, 0).length + lit("y", 0, 0).length;
    }
  expect(seen).toBeGreaterThan(3);
});

test("a tree is centred on its tile and stands on its bottom edge", () => {
  expect(cells([".", "T"], "tree")).toEqual([
    "-0.5,0: 0,0",
    "0.5,0: 1,0",
    "-0.5,1: 0,1",
    "0.5,1: 1,1",
  ]);
});

test("an unknown letter is named with its place", () => {
  expect(() => place(["..", ".?"], "day")).toThrow('No tile for "?" at column 1, row 1');
});
