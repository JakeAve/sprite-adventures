import { expect, test } from "vite-plus/test";
import { place, STACKS } from "./outdoors";
import { KEEPER, ROOMS, STREET } from "./room-plans";
import { emblemStamp, placeRoom, type Emblem, type RoomKind } from "./rooms";

/** The cells of one sheet, as "tile x,tile y: column,row". */
function cells(rows: string[], sheet: string, kind: RoomKind = "house") {
  const { ground, standing } = placeRoom(rows, kind);
  return [...ground, ...standing]
    .filter((stamp) => stamp.sheet === sheet)
    .map(({ col, row, x, y }) => `${x / 16},${y / 16}: ${col},${row}`);
}

const KINDS = Object.keys(ROOMS) as RoomKind[];
const EMBLEMS = Object.keys(KEEPER) as Emblem[];

test("a wall is cut top, upper face and lower face, and a cut top at the foot of the map", () => {
  expect(cells(["#", "#", "#", ".", "#"], "room-wall", "gym")).toEqual([
    "0,0: 3,0",
    "0,1: 3,1",
    "0,2: 3,2",
    "0,4: 3,0",
  ]);
  expect(cells(["oPa", "###", "..."], "room-wall", "shop").slice(0, 3)).toEqual([
    "0,0: 2,1",
    "1,0: 2,1",
    "2,0: 2,1",
  ]);
  expect(cells(["oPa", "###", "..."], "wall-piece", "shop")).toEqual(["0,0: 0,0", "1,0: 1,0"]);
  expect(cells(["F+*", "###", "..."], "wall-piece", "lab")).toEqual([
    "0,0: 2,0",
    "1,0: 3,0",
    "2,0: 4,0",
  ]);
  expect(cells(["F+*", "###", "..."], "room-wall", "lab").slice(0, 3)).toEqual([
    "0,0: 4,1",
    "1,0: 4,1",
    "2,0: 4,1",
  ]);
  expect(cells(["oPa", "###", "..."], "emblem", "shop")).toEqual(["2,0: 1,0"]);
});

test("floor goes under everything but wall, in two versions", () => {
  expect(cells(["##", "b.", "mu", "cd"], "floor", "healing")).toEqual([
    "0,1: 1,1",
    "1,1: 1,0",
    "0,2: 1,0",
    "1,2: 1,1",
    "0,3: 1,1",
    "1,3: 1,0",
  ]);
  expect(cells(["mud"], "mat")).toEqual(["0,0: 0,0"]);
  expect(cells(["mud"], "stairs")).toEqual(["1,0: 0,0", "2,0: 1,0"]);
});

test("counters and tables have ends, a single and a corner", () => {
  expect(cells(["ccc.c"], "counter")).toEqual(["0,0: 0,1", "1,0: 1,1", "2,0: 2,1", "4,0: 3,1"]);
  expect(cells(["c.", "cc"], "counter")).toEqual(["0,0: 3,0", "0,1: 0,1", "1,1: 2,1"]);
  expect(cells(["tt", "tt", "cc"], "table")).toEqual([
    "0,0: 0,0",
    "1,0: 2,0",
    "0,1: 0,1",
    "1,1: 2,1",
  ]);
});

test("a rug has edges and each kind's own rows", () => {
  const rug = ["xxx", "xxx", "xxx"];
  const from = (top: number) =>
    [0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => `${x},${y}: ${x},${top + y}`));
  expect(cells(rug, "rug", "house")).toEqual(from(0));
  expect(cells(rug, "rug", "healing")).toEqual(from(3));
  expect(cells(rug, "rug", "gym")).toEqual(from(6));
});

test("beds side by side each have a pillow end and a foot end", () => {
  expect(cells(["ee", "ee"], "bed")).toEqual(["0,0: 0,0", "1,0: 0,0", "0,1: 0,1", "1,1: 0,1"]);
});

test("a tall piece is drawn over the wall behind it", () => {
  const { standing } = placeRoom(["##", "##", "V."], "house");
  const top = standing.findIndex((s) => s.sheet === "furniture" && s.row === 0);
  const wall = standing.findIndex((s) => s.sheet === "room-wall" && s.x === 0 && s.y === 16);
  expect(standing[top]).toEqual({ sheet: "furniture", col: 4, row: 0, x: 0, y: 16 });
  expect(standing[top + 1]).toEqual({ sheet: "furniture", col: 4, row: 1, x: 0, y: 32 });
  expect(wall).toBeGreaterThanOrEqual(0);
  expect(top).toBeGreaterThan(wall);

  expect(cells(["####", "Vlzy"], "furniture").filter((c) => c.endsWith("1"))).toEqual([
    "0,1: 4,1",
    "1,1: 5,1",
    "2,1: 6,1",
    "3,1: 7,1",
  ]);
  const shelf = (kind: RoomKind) => cells(["#", "b"], "furniture", kind)[1];
  expect(KINDS.map(shelf)).toEqual(["0,1: 0,1", "0,1: 2,1", "0,1: 1,1", "0,1: 3,1", "0,1: 0,1"]);
  expect(cells(["#", "y"], "furniture", "lab")).toEqual(["0,0: 8,0", "0,1: 8,1"]);
});

test("a mistake is named with its place", () => {
  expect(() => placeRoom(["..", ".?"], "house")).toThrow('No tile for "?" at column 1, row 1');
  expect(() => placeRoom(["..", ".b"], "house")).toThrow('No wall above "b" at column 1, row 1');
  expect(() => placeRoom(["z"], "house")).toThrow('No wall above "z" at column 0, row 0');
  expect(() => placeRoom([".x"], "shop")).toThrow("No rug for a shop at column 1, row 0");
  expect(() => placeRoom(["#a"], "house")).toThrow("No emblem for a house at column 1, row 0");
  expect(() => placeRoom([".x"], "lab")).toThrow("No rug for a lab at column 1, row 0");
  expect(() => placeRoom(["#a"], "lab")).toThrow("No emblem for a lab at column 1, row 0");
});

test("an emblem is two tiles above its door and lit only at night", () => {
  const at = { sheet: "emblem", x: 64, y: 64 };
  expect(emblemStamp("healing", 4, 6, "morning")).toEqual({ ...at, col: 0, row: 0 });
  expect(emblemStamp("shop", 4, 6, "day")).toEqual({ ...at, col: 1, row: 0 });
  expect(emblemStamp("gym", 4, 6, "night")).toEqual({ ...at, col: 2, row: 1 });
});

const SIDES = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];
const WALK = ".xm";

/** Every tile that can be walked to from the mat, as "x,y", going around the keeper. */
function reached(rows: string[], keeper?: [number, number]) {
  const y = rows.length - 1;
  const seen = new Set([`${rows[y].indexOf("m")},${y}`]);
  for (const at of seen) {
    const [x, y] = at.split(",").map(Number);
    for (const [dx, dy] of SIDES) {
      const tile = rows[y + dy]?.[x + dx];
      const next = `${x + dx},${y + dy}`;
      if (tile && WALK.includes(tile) && next !== String(keeper)) seen.add(next);
    }
  }
  return seen;
}

test.each(KINDS)("the %s room can be drawn and walked", (kind) => {
  const rows = ROOMS[kind];
  const keeper = kind === "house" || kind === "lab" ? undefined : KEEPER[kind];
  expect(() => placeRoom(rows, kind)).not.toThrow();
  expect(new Set(rows.map((row) => row.length)).size).toBe(1);
  expect(rows.at(-1)).toMatch(/^#+mm#+$/);

  const walkable = rows.flatMap((row, y) =>
    row.split("").flatMap((tile, x) => (WALK.includes(tile) ? [`${x},${y}`] : [])),
  );
  const open = walkable.filter((at) => at !== String(keeper));
  expect([...reached(rows, keeper)].sort()).toEqual(open.sort());
});

test.each(EMBLEMS)("the %s keeper can be reached and talked to", (kind) => {
  const rows = ROOMS[kind];
  const [x, y] = KEEPER[kind];
  const seen = reached(rows, [x, y]);
  expect(rows[y][x]).toBe(".");
  expect(SIDES.some(([dx, dy]) => seen.has(`${x + dx},${y + dy}`))).toBe(true);
  const across = SIDES.filter(
    ([dx, dy]) => rows[y + dy][x + dx] === "c" && seen.has(`${x + 2 * dx},${y + 2 * dy}`),
  );
  if (kind === "gym") expect(seen).toContain(`${x},${y + 1}`);
  else expect(across).not.toEqual([]);
});

test("the street can be drawn, with a plain eave over each door", () => {
  const { rows, doors } = STREET;
  expect(new Set(rows.map((row) => row.length)).size).toBe(1);
  const { standing } = place(rows, "night");
  for (const kind of EMBLEMS) {
    const [x, y] = doors[kind];
    expect(rows[y][x]).toBe("D");
    expect(rows[y - 1][x]).toBe("H");
    const { x: left, y: top } = emblemStamp(kind, x, y, "night");
    const [roof] = standing.filter((s) => s.x === left && s.y === top);
    // The middle column, and the last of the three rows of a roof color.
    expect([roof.sheet, roof.col, roof.row % 3]).toEqual(["roof", 1, 2]);
  }
});

test("a stack in a room is two tiles tall, and needs no wall behind it", () => {
  for (const [letter, sheet] of Object.entries(STACKS))
    expect(cells([".", letter], sheet, "lab")).toEqual(["0,0: 0,0", "0,1: 0,1"]);
});
