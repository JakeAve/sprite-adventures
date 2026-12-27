import { afterEach, expect, test } from "vite-plus/test";
import { act, clear, DIRS, move, newWorld, type Dir } from "./rules";
import { flowing, placeWild, type Land, type WildStamp } from "./wild";
import { WILDS } from "./wild-maps";
import { build, ZONES, type Place, type Spot } from "./zones";

const show = ({ col, row, x, y }: WildStamp) => `${x / 16},${y / 16}: ${col},${row}`;

/** The cells of one sheet, as "tile x,tile y: column,row". */
function cells(rows: string[], sheet: string, land: Land = "grass") {
  const { ground, standing } = placeWild(rows, "day", land);
  return [...ground, ...standing].filter((stamp) => stamp.sheet === sheet).map(show);
}

test("the land is the floor under everything", () => {
  expect(cells(["fw"], "grass")).toEqual(["0,0: 4,0", "1,0: 5,0"]);
  expect(cells(["fw"], "forest-floor", "forest")).toEqual(["0,0: 4,0", "1,0: 5,0"]);
  expect(cells(["#_"], "cave-floor", "cave")).toHaveLength(2);
  expect(cells([".", "T"], "pale-tree", "forest")).toHaveLength(4);
  expect(cells([".", "T"], "tree", "forest")).toEqual([]);
});

test("cliff, cave wall, ice and sand show an edge where they stop", () => {
  expect(cells(["...", ".#.", "..."], "cliff")).toEqual(["1,1: 3,3"]);
  expect(cells(["...", ".#.", "..."], "cave-wall", "cave")).toEqual(["1,1: 3,3"]);
  expect(cells(["....", ".__.", "...."], "ice", "cave")).toEqual(["1,1: 1,3", "2,1: 2,3"]);
  expect(cells(["...", ".,.", ".,."], "sand")).toEqual(["1,1: 3,1", "1,2: 3,0"]);
  // A cliff joins its cave mouth, steps and waterfall, and the edge of the map.
  expect(cells(["M#E", ".Y."], "cliff")).toEqual(["1,0: 0,0"]);
});

test("water against sand is surf over sand, with no water cell under it", () => {
  expect(placeWild([",~~"], "day", "grass").ground.slice(3)).toEqual([
    { sheet: "sand", col: 0, row: 0, x: 0, y: 0 },
    { sheet: "sand", col: 2, row: 0, x: 16, y: 0 },
    { sheet: "surf", col: 1, row: 0, x: 16, y: 0 },
    { sheet: "water", col: 0, row: 0, x: 32, y: 0 },
  ]);
  // Grass and trees stay on grass; other things beside sand stand on it.
  expect(cells([".,T"], "sand")).toEqual(["1,0: 3,0"]);
  expect(cells(["i,p"], "sand")).toHaveLength(3);
  expect(cells([",i~"], "surf")).toEqual(["2,0: 1,0"]);
});

test("a path runs into a bridge, which has rails on its open sides", () => {
  const crossing = ["...", "p==", "p==", "..."];
  expect(cells(crossing, "path")).toEqual(["0,1: 0,1", "0,2: 0,2"]);
  expect(cells(crossing, "bridge")).toEqual(["1,1: 0,1", "2,1: 0,1", "1,2: 0,2", "2,2: 0,2"]);
  expect(cells([".", "=", "."], "bridge")).toEqual(["0,1: 0,3"]);
  // The stream has no bank against the bridge.
  expect(cells(["~", "=", "~"], "water")).toEqual(["0,0: 0,0", "0,2: 0,0"]);
  // Nor foam, where the bridge starts on a beach.
  expect(cells([",~", ",=", ",~"], "surf")).toEqual(["1,0: 1,0", "1,2: 1,0"]);
});

test("a ledge has an end each way", () => {
  expect(cells([".vvv."], "ledge")).toEqual(["1,0: 0,0", "2,0: 1,0", "3,0: 2,0"]);
  expect(cells([".", "<", "<", "<", "."], "ledge")).toEqual(["0,1: 0,1", "0,2: 1,1", "0,3: 2,1"]);
  expect(cells([".", ">", ">", ">", "."], "ledge")).toEqual(["0,1: 0,2", "0,2: 1,2", "0,3: 2,2"]);
});

test("a rock stands in water outdoors, and is ice beside ice", () => {
  expect(cells([".r."], "water")).toEqual(["1,0: 3,0"]);
  expect(cells([".r."], "rock")).toEqual(["1,0: 0,0"]);
  expect(cells([".r.r_"], "water", "cave")).toEqual([]);
  expect(cells(["r~"], "water", "cave")).toEqual(["1,0: 1,0"]);
  expect(cells([".r.r_"], "rock", "cave")).toEqual(["1,0: 0,0", "3,0: 1,0"]);
  // The ice runs on under it.
  expect(cells([".r.r_"], "ice", "cave")).toEqual(["3,0: 1,0", "4,0: 0,0"]);
});

test("passages and pits each have their column", () => {
  expect(cells(["EsMmuq0"], "passage", "cave").sort()).toEqual(
    [0, 1, 2, 3, 4, 5, 6].map((n) => `${n},0: ${n},0`),
  );
  expect(cells(["%g"], "pit", "cave")).toEqual(["0,0: 0,0", "1,0: 1,0"]);
});

test("standing things go from the top row down, a tree with the row of its trunk", () => {
  const names = (rows: string[]) =>
    placeWild(rows, "day", "grass").standing.map(({ sheet }) => sheet);
  expect(names(["O..", "..i", "T..", "..C"])).toEqual([
    "boulder",
    "item",
    ...Array(4).fill("tree"),
    "bush",
  ]);
  // Steps and a cave mouth are drawn with their cliff, over its shadow. A slope is ground.
  expect(names(["#M#", "sE#"])).toEqual(["cliff", "passage", "cliff", "passage", "cliff"]);
});

test("a waterfall has a lip, a body and a foot, with flecks only on open water", () => {
  expect(flowing(["Y"], 0).map(show)).toEqual(["0,0: 0,2"]);
  expect(flowing(["Y", "Y", "Y", "~"], 0).map(show)).toEqual([
    "0,0: 0,0",
    "0,1: 0,1",
    "0,2: 0,2",
    "0,3: 0,3",
  ]);
  for (const below of [".", "@", "r"])
    expect(flowing(["Y", below], 0).filter(({ row }) => row === 3)).toEqual([]);
});

test("a waterfall repeats after 480 ms and a whirlpool after 800", () => {
  const cols = (letter: string, times: number[]) =>
    times.map((clock) => flowing([letter], clock)[0].col);
  expect(cols("Y", [0, 59, 60, 479, 480])).toEqual([0, 0, 1, 7, 0]);
  expect(cols("@", [0, 99, 100, 799, 800])).toEqual([0, 0, 1, 7, 0]);
});

test("a letter with no tile is named with its place", () => {
  const named = (letters: string, land: Land) => {
    for (const letter of letters.split(""))
      expect(() => placeWild(["==", `=${letter}`], "day", land)).toThrow(
        `No tile for "${letter}" at column 1, row 1`,
      );
  };
  named("?mu", "grass");
  named("?mu", "forest");
  named("?fw", "cave");
});

test("the three places use every letter, with nothing hidden under a tree", () => {
  const all = Object.values(WILDS);
  for (const { land, rows } of all) {
    expect(new Set(rows.map((row) => row.length)).size).toBe(1);
    expect(() => placeWild(rows, "day", land)).not.toThrow();
    const hidden = rows.flatMap((row, y) =>
      row.split("").filter((letter, x) => {
        const tree = [-1, 0, 1].some((i) => rows[y][x + i] === "T" || rows[y + 1]?.[x + i] === "T");
        return tree && !".,fwpX~#T".includes(letter);
      }),
    );
    expect(hidden).toEqual([]);
  }
  const used = all.flatMap(({ rows }) => rows).join("");
  expect(",.fwTpX~=EsM@Yr#v<>CROg%i_q0mu".split("").filter((c) => !used.includes(c))).toEqual([]);
});

afterEach(() => {
  delete ZONES.wild;
});

test.each(Object.entries(WILDS))("every part of the %s can be reached", (_, { rows }) => {
  // Walks this map by the game's own rules. Every way leads to itself.
  const find = (letters: string) =>
    rows.flatMap((row, y) =>
      row.split("").flatMap((c, x): Spot[] => (letters.includes(c) ? [[x, y]] : [])),
    );
  const file = {
    name: "Wild",
    kind: "cave" as const,
    grid: rows.join("\n").replaceAll("i", "."),
    items: Object.fromEntries(find("i").map((at) => [`item-${at.join("-")}`, at])),
    ways: Object.fromEntries(
      find("DMXmudq%0").map((at) => {
        const id = `way-${at.join("-")}`;
        return [id, { at, front: at, to: `wild/${id}` }];
      }),
    ),
  };
  Object.assign(ZONES, build({ wild: file }));
  const world = newWorld();
  const y = rows.findIndex((row) => /[Xm]/.test(row));
  const start: Place = { zone: "wild", x: rows[y].search(/[Xm]/), y };
  const reached = new Set([`${start.x},${start.y}`]);
  const stops = new Map([[`${start.x},${start.y}`, start]]);
  for (const from of stops.values())
    for (const dir of Object.keys(DIRS) as Dir[]) {
      const [dx, dy] = DIRS[dir];
      const deed = act(world, from, dir, () => true);
      if (deed) clear(world, deed);
      const step = move(world, from, dir, () => true);
      let to = from;
      if (deed && "to" in deed) to = deed.to;
      else if (step.how === "push") to = step.from;
      else if (step.how === "way" || step.how === "edge")
        reached.add(`${from.x + dx},${from.y + dy}`);
      else if ("to" in step) to = step.to;
      for (let { x, y } = from; x !== to.x || y !== to.y;) {
        x += dx;
        y += dy;
        reached.add(`${x},${y}`);
      }
      if (!stops.has(`${to.x},${to.y}`)) stops.set(`${to.x},${to.y}`, to);
    }
  const missed = rows.flatMap((row, y) =>
    row
      .split("")
      .map((letter, x) => `${letter} at ${x},${y}`)
      .filter((name, x) => !"T#r".includes(name[0]) && !reached.has(`${x},${y}`)),
  );
  expect(missed).toEqual([]);
});
