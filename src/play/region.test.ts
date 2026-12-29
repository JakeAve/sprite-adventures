import { expect, test } from "vite-plus/test";
import { corner, ZONES } from "../map/zones";
import { Game } from "./game";
import {
  BOUNDS,
  CLOSEST,
  held,
  landscape,
  PLACED,
  placeOn,
  routes,
  spokenMap,
  wholeMap,
} from "./region";

const STAGING = ["valley", "room", "cave"];
/** Outdoors, but reached only by steps, so its pin is its town’s. */
const ABOVE = ["cardstoke-wall"];
const OFF = { caption: "This place isn’t on the map." };

test("every zone but the staging ones is on the map, outdoors and caves by themselves", () => {
  for (const { id, kind } of Object.values(ZONES)) {
    const { place, spot } = placeOn(id);
    if (STAGING.includes(id)) expect(spot, id).toBeUndefined();
    else if (kind === "inside" || ABOVE.includes(id))
      expect(ZONES[place ?? ""]?.kind, id).toBe("outside");
    else expect(place, id).toBe(id);
  }
});

test("the pin is on a town or route, a building is in its town and a cave at its mouth", () => {
  const [x, y] = PLACED.get("gusset")!;
  expect(placeOn("gusset").spot).toEqual([x + 19, y + 14]);
  expect(placeOn("gusset-healing").spot).toEqual(placeOn("gusset").spot);
  expect(placeOn("pinhole").spot).not.toEqual(placeOn("fold3").spot);
});

test("every outdoor zone is on the drawing, and every join agrees with where they are put", () => {
  for (const zone of Object.values(ZONES)) {
    const { id, kind, joins } = zone;
    if (kind !== "outside" || [...STAGING, ...ABOVE].includes(id)) continue;
    expect(PLACED.has(id), `${id}: join it to the map`).toBe(true);
    const [x, y] = PLACED.get(id)!;
    for (const join of joins) {
      const c = corner(zone, join);
      if (c) expect(PLACED.get(join.to), `${id} to ${join.to}`).toEqual([x + c[0], y + c[1]]);
    }
  }
});

test("Cardstoke is straight north of Fold 4, over no other zone, and their roads meet", () => {
  const [x, y] = PLACED.get("fold4")!;
  const [left, top] = PLACED.get("cardstoke")!;
  expect([left, top]).toEqual([x + 31, y - 48]);
  for (const [id, [l, t]] of PLACED) {
    if (id === "cardstoke") continue;
    const { rows } = ZONES[id];
    expect(
      l + rows[0].length <= left || l >= left + 48 || t + rows.length <= top || t >= top + 48,
      id,
    ).toBe(true);
  }
  const ends = routes().map(({ points }) => points.at(-1)!);
  expect(ends.filter(([a, b]) => a === left + 24 && b === top + 45.5)).toHaveLength(2);
});

test("an edge that is mostly water, with nothing beyond, is marked as sea", () => {
  // Water that ends at its own shore, so the land goes on past it.
  const LAKES = ["lake"];
  for (const { id, kind, rows, joins, sea } of Object.values(ZONES)) {
    if (kind !== "outside" || STAGING.includes(id) || LAKES.includes(id)) continue;
    const edges = {
      up: rows[0],
      down: rows.at(-1)!,
      left: rows.map((row) => row[0]).join(""),
      right: rows.map((row) => row.at(-1)).join(""),
    };
    for (const [side, edge] of Object.entries(edges)) {
      const joined = joins.some((join) => join.side === side);
      if (!joined && edge!.split("~").length - 1 > edge!.length / 2)
        expect(sea, `${id} needs sea: ["${side}"]`).toContain(side);
    }
  }
});

test("the only water on the map is the zones' own and open sea", () => {
  const { left, top, wide, tall } = BOUNDS;
  const land = landscape();
  const inZone = (x: number, y: number) =>
    [...PLACED].some(([id, [l, t]]) => ZONES[id].rows[y - t]?.[x - l] !== undefined);
  const seen = new Set<number>();
  for (let n = 0; n < wide; n++) seen.add(n);
  for (const n of seen)
    for (const m of [n - 1, n + 1, n - wide, n + wide]) if (land[m] === "sea") seen.add(m);
  land.forEach((terrain, n) => {
    const [x, y] = [left + (n % wide), top + Math.floor(n / wide)];
    if (terrain === "sea" && !inZone(x, y)) expect(seen.has(n), `${x},${y}`).toBe(true);
  });
  expect(land).toHaveLength(wide * tall);
});

test("the view can't be zoomed or dragged off the map", () => {
  const middle = wholeMap();
  expect(held({ zoom: 0.2, x: 999, y: -999 })).toEqual(middle);
  const far = held({ zoom: 99, x: 999, y: middle.y });
  expect(far.zoom).toBe(CLOSEST);
  expect(far.x).toBeLessThan(BOUNDS.left + BOUNDS.wide);
});

test("the caption names the place, and the town around a building", () => {
  expect(placeOn("fold1").caption).toBe("Fold 1");
  expect(placeOn("gusset-loft").caption).toBe("Jar house, Gusset");
  expect(placeOn("flyleaf-bedroom").caption).toBe("Your room, Flyleaf");
  expect(placeOn("waxham-gym").caption).toBe("Hive hall, Waxham");
  expect(placeOn("cardstoke-wall").caption).toBe("City wall, Cardstoke");
  expect(placeOn("cardstoke-wall").spot).toEqual(placeOn("cardstoke").spot);
  expect(spokenMap("gusset-healing")).toBe("Map. You are at Healing house, Gusset.");
});

test("off the map there is no pin", () => {
  for (const zone of [...STAGING, "nowhere"]) expect(placeOn(zone), zone).toEqual(OFF);
  expect(spokenMap("valley")).toBe("Map. This place isn’t on the map.");
});

function openMap(game: Game) {
  game.pressMenu();
  if (game.top?.kind !== "menu") throw new Error("no menu");
  const row = game.top.rows.find(({ label }) => label === "Map")!;
  expect(row.help).toBe("The region and where you are.");
  row.go();
}

test("without the map, the menu says so", () => {
  const game = new Game(true);
  openMap(game);
  expect(game.top?.kind === "say" && game.top.lines()).toEqual(["You have no map yet."]);
});

test("the map opens from the menu, A zooms, arrows move, and only B closes it", () => {
  const game = new Game(true);
  game.world.flags.add("home-map");
  openMap(game);
  const map = game.top;
  if (map?.kind !== "map") throw new Error("no map");
  game.pressA();
  expect(map.eye.zoom).toBe(2);
  const { x } = map.eye;
  game.hold("left");
  game.hold(null);
  expect(map.eye.x).toBeLessThan(x);
  game.pressA();
  game.pressA();
  expect(map.eye).toEqual(wholeMap());
  game.pressMenu();
  game.pressQuick(0);
  game.tap(80, 72);
  expect(game.top).toBe(map);
  game.pressB();
  expect(game.top?.kind).toBe("menu");
});
