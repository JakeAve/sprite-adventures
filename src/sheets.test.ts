import { afterEach, expect, test, vi } from "vite-plus/test";
import { readPng } from "../sprites/contract";
import { grade, partGrade } from "./map/draw";
import { WALK } from "./map/rules";
import { ZONES } from "./map/zones";
import { loadSheet, NAMES, recolour } from "./sheets";

afterEach(() => vi.unstubAllGlobals());

test.each(["morning", "day", "night"] as const)("each kind takes its own shift: %s", (when) => {
  for (const colour of ["#a4dc7c", "#ffdc78", "#22304c"]) {
    expect(recolour("tiles", colour, when)).toBe(grade(colour, when));
    expect(recolour("people", colour, when)).toBe(partGrade(colour, when));
    expect(recolour("creatures", colour, when)).toBe(colour);
  }
});

test("lamplight stays bright on tiles, and still shifts on people", () => {
  for (const when of ["morning", "night"] as const) {
    expect(recolour("tiles", "#fff0b0", when)).toBe("#fff0b0");
    expect(recolour("people", "#fff0b0", when)).toBe(partGrade("#fff0b0", when));
    expect(partGrade("#fff0b0", when)).not.toBe("#fff0b0");
  }
});

test("a sheet is asked for once, and again only after a failure", async () => {
  expect(NAMES.people).toContain("boy");
  const request = vi.fn(async () => new Response(null, { status: 404 }));
  vi.stubGlobal("fetch", request);
  const first = loadSheet("people", "boy");
  expect(loadSheet("people", "boy")).toBe(first);
  await expect(first).rejects.toThrow("404");
  expect(request).toHaveBeenCalledTimes(1);
  await expect(loadSheet("people", "boy")).rejects.toThrow("404");
  expect(request).toHaveBeenCalledTimes(2);
  await expect(loadSheet("people", "nobody")).rejects.toThrow("people/nobody");
  expect(request).toHaveBeenCalledTimes(2);
});

const TOWN = import.meta.glob<string>("../sprites/tiles/cardstoke{,-night,-ground}.png", {
  eager: true,
  query: "?inline",
  import: "default",
});
const pixels = async (name: string) => {
  const file = atob(TOWN[`../sprites/tiles/${name}.png`].split(",")[1]);
  return readPng(Uint8Array.from(file, (c) => c.charCodeAt(0)));
};
test("a picture’s night sheet is in the game’s night colors", async () => {
  // Along the top left tower, away from every lamp.
  const strip = async (name: string) => {
    const { data } = await pixels(name);
    return Array.from({ length: 60 }, (_, x) => {
      const hex = [...data.subarray(x * 4, x * 4 + 3)].map((n) => n.toString(16).padStart(2, "0"));
      return `#${hex.join("")}`;
    });
  };
  const day = await strip("cardstoke");
  expect(await strip("cardstoke-night")).toEqual(day.map((colour) => grade(colour, "night")));
});

test("people walk behind every roof in Cardstoke, and enough of them shows", async () => {
  const { rows } = ZONES.cardstoke;
  const { w, h, data } = await pixels("cardstoke-ground");
  expect([w, h]).toEqual([rows[0].length * 16, rows.length * 16]);
  const isClear = (x: number, y: number) => data[(y * w + x) * 4 + 3] === 0;
  const isOpen = (x: number, y: number) => WALK.includes(rows[y][x]);

  const covered = new Set<string>();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) if (isClear(x, y)) covered.add(`${x >> 4},${y >> 4}`);
  for (const tile of covered) {
    const [x, y] = tile.split(",").map(Number);
    expect(isOpen(x, y), tile).toBe(true);
    // Where a person is drawn: 12 by 17, from 2 right and 3 up.
    let shown = 0;
    for (let i = 0; i < 12 * 17; i++)
      if (!isClear(x * 16 + 2 + (i % 12), y * 16 - 3 + Math.floor(i / 12))) shown++;
    expect(shown / (12 * 17), tile).toBeGreaterThanOrEqual(0.4);
  }

  // Straight up from each door or shop sign, past the front of the house. The north gate is no house.
  const doors = rows.flatMap((row, y) =>
    row.split("").flatMap((tile, x) => (y > 3 && "DS".includes(tile) ? [[x, y]] : [])),
  );
  // One for each of the 19 houses, two wheels on the bike shop and one on the bakery.
  expect(doors).toHaveLength(22);
  for (const [x, door] of doors) {
    let y = door;
    while (!isOpen(x, y)) y--;
    expect(covered, `the house at ${x},${door}`).toContain(`${x},${y}`);
  }
  expect(covered).toContain("23,29");
});
