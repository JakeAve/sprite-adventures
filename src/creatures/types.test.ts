import { expect, test } from "vite-plus/test";
import { effectiveness, TYPES } from "./types";

// Rows attack, columns defend, both in the order of TYPES. 2 double, h half, 0 none, . normal.
const GRID = [
  // nor fir wat ele gra ice fig poi gro fly psy bug roc gho dra dar ste
  "............h0..h", // normal
  ".hh.22.....2h.h.2", // fire
  ".2h.h...2...2.h..", // water
  "..2hh...02....h..", // electric
  ".h2.h..h2h.h2.h.h", // grass
  ".hh.2h..22....2.h", // ice
  "2....2.h.hhh20.22", // fighting
  "....2..hh...hh..0", // poison
  ".2.2h..2.0.h2...2", // ground
  "...h2.2....2h...h", // flying
  "......22..h....0h", // psychic
  ".h..2.hh.h2..h.2h", // bug
  ".2...2h.h2.2....h", // rock
  "0.........2..2.hh", // ghost
  "..............2.h", // dragon
  "......h...2..2.hh", // dark
  ".hhh.2......2...h", // steel
];
const TIMES: Record<string, number> = { "2": 2, h: 0.5, "0": 0, ".": 1 };

test("every pairing matches the chart", () => {
  expect(TYPES).toHaveLength(17);
  expect(GRID.map((row) => row.length)).toEqual(TYPES.map(() => 17));
  const got = TYPES.map((attack) => TYPES.map((defend) => effectiveness(attack, [defend])));
  expect(got).toEqual(GRID.map((row) => row.split("").map((mark) => TIMES[mark])));
});

test("two types multiply", () => {
  expect(effectiveness("ice", ["dragon", "flying"])).toBe(4);
  expect(effectiveness("fire", ["water", "dragon"])).toBe(0.25);
  expect(effectiveness("ground", ["steel", "flying"])).toBe(0);
});
