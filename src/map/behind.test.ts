import { expect, test } from "vite-plus/test";
import { problems } from "./check";
import { place } from "./outdoors";
import { act, move, newWorld, tileAt, watched, WALK } from "./rules";
import { build, openRoofs, ZONES, type Person, type ZoneFile } from "./zones";

const none = () => false;
const town = (grid: string, more: Partial<ZoneFile> = {}) => {
  Object.assign(ZONES, build({ town: { name: "Town", kind: "outside", grid, ...more } }));
  return newWorld();
};
const HOUSE = `
TTTTTTT
T.....T
T.111.T
T.111.T
T.HHH.T
T.HDH.T
T.....T
T.....T
TTTTTTT`;

test("a roof opens all its rows but the last, at most two", () => {
  expect(openRoofs(["1", "H"])).toEqual(["1", "H"]);
  expect(openRoofs(["1", "1", "H"])).toEqual(["4", "1", "H"]);
  expect(openRoofs(["2", "2", "2", "H"])).toEqual(["5", "5", "2", "H"]);
  expect(openRoofs(["3", "3", "3", "3", "H"])).toEqual(["6", "6", "3", "3", "H"]);
});

test("an open roof is drawn as before", () => {
  const rows = ["222.33", "222.33", "222.HH", "HHH.HH"];
  expect(openRoofs(rows)).not.toEqual(rows);
  expect(place(openRoofs(rows), "day")).toEqual(place(rows, "day"));
});

test("the hero walks behind a roof, and no further into the house", () => {
  const world = town(HOUSE);
  const above = { zone: "town", x: 3, y: 1 };
  const under = { ...above, y: 2 };
  expect(move(world, above, "down", none)).toEqual({ how: "walk", to: under });
  expect(move(world, under, "down", none)).toEqual({ how: "bump" });
});

test("a sign stops nobody, and is read from beside it or from its own tile", () => {
  const world = town(HOUSE.replace("T.....T", "T.S...T"));
  const [beside, sign] = [1, 2].map((x) => ({ zone: "town", x, y: 1 }));
  expect(act(world, beside, "right", none)).toEqual({ does: "read", at: sign });
  expect(move(world, beside, "right", none)).toEqual({ how: "walk", to: sign });
  expect(act(world, sign, "right", none)).toEqual({ does: "read", at: sign });
  expect(act(world, { ...sign, x: 3 }, "right", none)).toBeNull();
});

test("trainers do not see behind a roof", () => {
  const world = town(HOUSE);
  expect(watched(world, { zone: "town", x: 3, y: 1 }, "down")).toEqual([]);
});

test("the map checker keeps everything out from behind things", () => {
  const check = (grid: string, more?: Partial<ZoneFile>) => {
    town(grid, more);
    return problems(["town"]).filter((one) => /behind|hides|roofs|"\^"/.test(one));
  };
  expect(check(HOUSE)).toEqual([]);
  const person: Person = { at: [3, 2], who: "mum", dir: "down", says: [["Hi."]] };
  expect(check(HOUSE, { people: { ann: person } })).toEqual([
    "ann stands on town,3,2, which hides them behind something.",
  ]);
  expect(check(HOUSE.replace("111.T\nT.HHH", "444.T\nT.HHH"))).toEqual([
    "town has a 4, 5 or 6 in its grid. Write roofs as 1, 2 or 3.",
  ]);
  expect(check(HOUSE.replace("T.....T", "T.^...T"))).toContainEqual(
    'town has a "^", but no picture with a ground sheet to hide anyone.',
  );
  // A sign on the house behind, read from behind this roof.
  expect(check(HOUSE.replace("T.....T", "T..S..T"))).toEqual([
    "town,3,1 is used from town,3,2, behind something.",
  ]);
  // Trees above and below the roof's ends leave no other way across.
  expect(check(HOUSE.replaceAll("T.....T", "T.TTT.T"))).toContainEqual(
    "Walking behind town,2,2 is the only way between town,1,1 and town,5,1.",
  );
});

test("every town with a roof has somewhere to walk behind", () => {
  const world = newWorld();
  const roofed = Object.values(ZONES).filter(({ rows }) => /[123]/.test(rows.join("")));
  expect(roofed.length).toBeGreaterThan(5);
  for (const { id: zone, rows } of roofed) {
    const x = Math.max(...rows.map((row) => row.search(/[456]/)));
    const y = rows.findIndex((row) => row.search(/[456]/) === x);
    expect(WALK, zone).toContain(tileAt(world, { zone, x, y }));
  }
});
