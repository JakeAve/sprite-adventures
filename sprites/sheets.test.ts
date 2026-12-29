import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vite-plus/test";
import { readPng } from "./contract.ts";
import { drawings, faults } from "./drawings.ts";
import { buf, fromRows, rect, rgb, sheet } from "./lib.ts";

const all = await drawings();

test.each(all)("$kind/$name keeps the contract and matches its PNG", async (drawing) => {
  const { kind, name, sprite } = drawing;
  expect(faults(kind, sprite, name)).toEqual([]);
  const png = await readPng(readFileSync(new URL(`${kind}/${name}.png`, import.meta.url)));
  expect([png.w, png.h]).toEqual([sprite.w, sprite.h]);
  const drawn = sprite.p.flatMap((c) => (c ? [...rgb(c), 255] : [0, 0, 0, 0]));
  expect(Array.from(png.data), "run `node sprites/build.ts`").toEqual(drawn);
});

test("every PNG has one drawing", () => {
  const files = readdirSync(new URL(".", import.meta.url), { recursive: true, encoding: "utf8" });
  expect(files.filter((file) => /\.png$/i.test(file)).sort()).toEqual(
    all.map(({ kind, name }) => `${kind}/${name}.png`).sort(),
  );
});

test("faults names what is wrong", () => {
  const filled = (w: number, h: number, c = "#a4dc7c") => {
    const b = buf(w, h);
    rect(b, 0, 0, w, h, c);
    return b;
  };
  expect(faults("tiles", filled(32, 16))).toEqual([]);
  expect(faults("tiles", filled(20, 16))).toEqual(["20x16 is not a whole number of 16x16 cells"]);
  expect(faults("people", filled(48, 51))).toEqual([
    "has 3 rows, not 4",
    "has 4 columns, not 3 or 5",
  ]);
  expect(faults("creatures", filled(58, 56))).toEqual(["has 1 columns, not 2"]);
  expect(faults("tiles", filled(16, 16, "#A4DC7C"))).toEqual([
    '"#A4DC7C" is not a lowercase #rrggbb color',
  ]);
  const tile = filled(16, 16);
  expect(faults("tiles", sheet("tiles", [[tile, tile], [tile]]))).toEqual([
    "column 1, row 1 is empty",
  ]);
});

test("sheet and fromRows refuse bad input", () => {
  expect(() => sheet("tiles", [[buf(17, 16)]])).toThrow("too big");
  expect(() => fromRows(["a?"], { a: "#a4dc7c" })).toThrow('No color for "?"');
  expect(() => fromRows(["aa", "a"], { a: "#a4dc7c" })).toThrow("Row 1");
});
