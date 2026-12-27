import { expect, test } from "vite-plus/test";
import type { When } from "./draw";
import { place } from "./outdoors";
import { TOWN } from "./town";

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

test("the home town can be drawn and its exits are on the edge", () => {
  expect(() => place(TOWN, "day")).not.toThrow();
  expect(new Set(TOWN.map((row) => row.length)).size).toBe(1);
  const inside = TOWN.slice(1, -1).map((row) => row.slice(1, -1));
  expect(inside.join("")).not.toContain("X");
  expect(TOWN.join("")).toContain("X");
});
