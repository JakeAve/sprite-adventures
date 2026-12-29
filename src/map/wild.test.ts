import { afterEach, expect, test } from "vite-plus/test";
import type { When } from "./draw";
import { place, STACKS, type Pool } from "./outdoors";
import { act, clear, DIRS, move, newWorld, type Dir } from "./rules";
import { flowing, placePicture, placeWild, type Land, type WildStamp } from "./wild";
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
  expect(cells(["W"], "grass")).toEqual(["0,0: 6,0"]);
  expect(cells(["W"], "forest-floor", "forest")).toEqual(["0,0: 6,0"]);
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

/** By tile from the top left. Only the layers of one tile overlap, so their order is what shows. */
const byTile = <T extends { x: number; y: number }>(stamps: T[]) =>
  [...stamps].sort((a, b) => a.y - b.y || a.x - b.x);

test.each(["morning", "day", "night"] as When[])(
  "a town comes out as in outdoors.ts, %s",
  (when) => {
    const { rows } = ZONES.flyleaf;
    const [town, wild] = [place(rows, when, [64, -6]), placeWild(rows, when, "grass", [64, -6])];
    expect(byTile(wild.ground)).toEqual(byTile(town.ground));
    expect(wild.pools).toEqual(town.pools);
    expect(wild.standing).toEqual(town.standing);
    if (when === "night") expect(wild.pools.length).toBeGreaterThan(0);
  },
);

/** What reaches the tiles of a part that starts at `left`, `top`, from the rows with a margin of 3. */
function inside(rows: string[], left: number, top: number, size: number) {
  const part = Array.from({ length: size + 6 }, (_, j) =>
    Array.from({ length: size + 6 }, (__, i) => rows[top + j - 3]?.[left + i - 3] ?? "").join(""),
  );
  const { ground, pools, standing } = placeWild(part, "night", "grass", [left - 3, top - 3]);
  const move = <T extends { x: number; y: number }>(one: T): T => ({
    ...one,
    x: one.x + (left - 3) * 16,
    y: one.y + (top - 3) * 16,
  });
  return cut({ ground: ground.map(move), pools: pools.map(move), standing: standing.map(move) });
  function cut(all: { ground: WildStamp[]; pools: Pool[]; standing: WildStamp[] }) {
    // A shadow falls up to 2 pixels to the right and 1 down.
    const shows = ({ x, y }: WildStamp) =>
      x + 18 > left * 16 && x < (left + size) * 16 && y + 17 > top * 16 && y < (top + size) * 16;
    const lit = ({ x, y, outer }: Pool) =>
      x + outer > left * 16 &&
      x - outer < (left + size) * 16 &&
      y + outer > top * 16 &&
      y - outer < (top + size) * 16;
    return {
      ground: all.ground.filter(shows).filter(({ x, y }) => x >= left * 16 && y >= top * 16),
      pools: all.pools.filter(lit),
      standing: all.standing.filter(shows),
      cut,
    };
  }
}

test("a part of a map with sand and lamps looks as it does in the whole map", () => {
  const rows = [
    "..............",
    "..,,,,....L...",
    "..,,C,,..T....",
    ".,,~~~,,...#..",
    ".,~~~~~,,L.#..",
    ".,,~~r~~,...i.",
    "..,,~~~,,T....",
    "...,,,,,.p=~~.",
    "..T..,.R..~~~.",
    "....L.....Y...",
    "...,,....~~...",
    "..............",
    "..............",
    "..............",
  ];
  const whole = placeWild(rows, "night", "grass", [0, 0]);
  let pools = 0;
  for (let top = 3; top <= 7; top++)
    for (let left = 3; left <= 7; left++) {
      const { cut, ...part } = inside(rows, left, top, 4);
      const { cut: _, ...same } = cut(whole);
      expect(part).toEqual(same);
      pools += part.pools.length;
    }
  expect(pools).toBeGreaterThan(5);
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
    items: Object.fromEntries(
      find("i").map(([x, y]) => [
        `item-${x}-${y}`,
        [x, y, "bandage"] as [number, number, "bandage"],
      ]),
    ),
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

test("a stall is a counter, and a stack is two tiles tall, sorted by its foot", () => {
  const stall = [".......", ".ccc.c.", "......."];
  expect(cells(stall, "counter")).toEqual(["1,1: 0,1", "2,1: 1,1", "3,1: 2,1", "5,1: 3,1"]);
  for (const [letter, sheet] of Object.entries(STACKS)) {
    expect(cells([".", letter], sheet)).toEqual(["0,0: 0,0", "0,1: 0,1"]);
    expect(cells([letter], "grass")).toHaveLength(1);
    const { standing } = placeWild(["B", letter], "day", "grass");
    expect(standing.map((stamp) => stamp.sheet)).toEqual(["fence", sheet, sheet]);
  }
});

test("a picture is a cell a tile, with only its lamps standing on it", () => {
  // Outdoors, `placeWild` has no tile for the steps.
  const rows = ["Hu~", ".L."];
  for (const when of ["morning", "day", "night"] as When[]) {
    const { ground, pools, standing } = placePicture(rows, when, "cardstoke");
    const sheet = when === "night" ? "cardstoke-night" : "cardstoke";
    expect(ground.map((stamp) => `${stamp.sheet} ${show(stamp)}`)).toEqual(
      ["0,0: 0,0", "1,0: 1,0", "2,0: 2,0", "0,1: 0,1", "1,1: 1,1", "2,1: 2,1"].map(
        (cell) => `${sheet} ${cell}`,
      ),
    );
    // The night sheet has the lamplight in it.
    expect(pools).toEqual([]);
    const col = when === "night" ? 1 : 0;
    expect(standing.map((stamp) => `${stamp.sheet} ${show(stamp)}`)).toEqual([
      `lamp 1,0: ${col},0`,
      `lamp 1,1: ${col},1`,
    ]);
  }
});

test("the changed cells of a picture come from its later sheet", () => {
  const sheets = (when: When) =>
    placePicture(["HH", "HH"], when, "cardstoke", (x, y) => x === 1 && y === 0).ground.map(
      ({ sheet }) => sheet,
    );
  for (const when of ["morning", "day"] as When[])
    expect(sheets(when)).toEqual(["cardstoke", "cardstoke-later", "cardstoke", "cardstoke"]);
  const night = "cardstoke-night";
  expect(sheets("night")).toEqual([night, "cardstoke-later-night", night, night]);
});

test("a waterwheel turns, two tiles wide and three tall", () => {
  const rows = ["QQ", "QQ", "QQ"];
  const still = flowing(rows, 0).map(({ col, row }) => `${col},${row}`);
  expect(still).toEqual(["0,0", "1,0", "0,1", "1,1", "0,2", "1,2"]);
  expect(flowing(rows, 90)[0].col).toBe(2);
});

test("across a join, each tile and its tree take their own land", () => {
  const rows = ["TT"];
  const { ground, standing } = placeWild(rows, "day", "grass", undefined, (x) =>
    x ? "forest" : "grass",
  );
  expect(ground.map((s) => s.sheet).slice(0, 2)).toEqual(["grass", "forest-floor"]);
  const trees = standing.map((s) => `${s.sheet} ${s.x}`).sort();
  const each = ["pale-tree 24", "pale-tree 8", "tree -8", "tree 8"];
  expect(trees).toEqual(each.flatMap((tree) => [tree, tree]));
});

test("a city wall has its towers and gate, by day and at night, also in a part of a map", () => {
  const wall = "TTTIIUUIIUUIIIITTT";
  const rows = [
    ...Array(4).fill("T".repeat(18)),
    ...Array(4).fill(wall),
    "TTTIIUUDDUUIIIITTT",
    ...Array(4).fill(".......pp........."),
  ];
  const cellsAt = (when: When) =>
    placeWild(rows, when, "forest").standing.filter(({ sheet }) => sheet === "city-wall");
  for (const when of ["morning", "day", "night"] as When[]) {
    const [left, right] = when === "night" ? [5, 6] : [1, 2];
    const cols = [0, 0, left, right, 3, 4, left, right, 0, 0, 0, 0];
    expect(cellsAt(when).map(show)).toEqual(
      [0, 1, 2, 3, 4].flatMap((row) => cols.map((col, i) => `${3 + i},${4 + row}: ${col},${row}`)),
    );
  }
  // The road runs on into the gate, and there is no house door.
  const { ground, standing } = placeWild(rows, "day", "forest");
  const road = ground
    .filter(({ sheet }) => sheet === "path")
    .map(({ x, y }) => `${x / 16},${y / 16}`);
  expect(road).toEqual(expect.arrayContaining(["7,8", "8,8"]));
  expect(standing.filter(({ sheet }) => sheet === "wall")).toEqual([]);

  const whole = placeWild(rows, "night", "grass");
  for (let top = 3; top <= 6; top++)
    for (let left = 3; left <= 11; left++) {
      const { cut, ...part } = inside(rows, left, top, 4);
      const { cut: _, ...same } = cut(whole);
      const city = ({ standing }: typeof part) =>
        standing.filter(({ sheet }) => sheet === "city-wall");
      expect(city(part), `${left},${top}`).toEqual(city(same));
    }
});
