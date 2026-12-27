import { expect, test } from "vite-plus/test";
import {
  act,
  clear,
  DIRS,
  keyOf,
  move,
  newWorld,
  reset,
  tileAt,
  type Can,
  type Dir,
  type World,
} from "./rules";
import { SPOTS } from "./staging";
import { around, build, look, START, wayFrom, ZONES, type Place, type ZoneFile } from "./zones";

const all: Can = () => true;
const none: Can = () => false;
const valley = (x: number, y: number): Place => ({ zone: "valley", x, y });
const cave = (x: number, y: number): Place => ({ zone: "cave", x, y });
const dirs = Object.keys(DIRS) as Dir[];
const everyTile = Object.entries(ZONES).flatMap(([zone, { rows }]) =>
  rows.flatMap((row, y) =>
    row.split("").map((_, x) => {
      const at = { zone, x, y };
      return { tile: tileAt(newWorld(), at), at };
    }),
  ),
);

/** Every state the player can get into, and those with no route back to the start. */
function explore(can: Can) {
  type State = { at: Place; world: World };
  const copy = (w: World): World => ({
    cleared: new Set(w.cleared),
    taken: new Set(w.taken),
    boulders: [...w.boulders],
  });
  // Clearing and taking only open things up, so only boulders make a state different.
  const name = ({ at, world }: State) =>
    `${keyOf(at)}|${world.boulders.map(keyOf).sort().join(" ")}`;
  const open = newWorld();
  for (const { tile, at } of everyTile) {
    if (tile === "i") open.taken.add(keyOf(at));
    if (
      (tile === "C" && can("cut")) ||
      (tile === "R" && can("smash")) ||
      (tile === "@" && can("whirl"))
    )
      open.cleared.add(keyOf(at));
  }
  const start: State = { at: START, world: open };
  const states = new Map([[name(start), start]]);
  const cameFrom = new Map<string, string[]>();
  const queue = [start];
  for (const state of queue) {
    for (const dir of dirs) {
      const world = copy(state.world);
      const step = move(world, state.at, dir, can);
      const offer = act(world, state.at, dir, can);
      const to =
        step.how === "push"
          ? step.from
          : "to" in step
            ? step.to
            : offer && "to" in offer
              ? offer.to
              : null;
      if (!to) continue;
      if (to.zone !== state.at.zone || step.how === "edge") {
        const cleared = new Set(open.cleared);
        reset(world, state.at.zone);
        world.cleared = cleared;
      }
      const next = { at: to, world };
      const key = name(next);
      cameFrom.set(key, [...(cameFrom.get(key) ?? []), name(state)]);
      if (!states.has(key)) {
        states.set(key, next);
        queue.push(next);
      }
    }
  }
  const home = new Set([name(start)]);
  for (const key of home) for (const from of cameFrom.get(key) ?? []) home.add(from);
  return {
    places: new Set([...states.values()].map((s) => keyOf(s.at))),
    stuck: [...states.keys()].filter((key) => !home.has(key)),
  };
}

test("rows are even, ways join real floor, and spots are on the map", () => {
  for (const { rows } of Object.values(ZONES))
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
  for (const { tile, at } of everyTile) {
    const to = wayFrom(at);
    expect("DMXmudq%0".includes(tile), keyOf(at)).toBe(to !== undefined);
    if (to) expect(".p=m0").toContain(tileAt(newWorld(), to));
  }
  for (const [name, zone, x, y] of SPOTS) expect(ZONES[zone].rows[y]?.[x], name).toBeDefined();
});

test("with every ability you can reach everything and never get stuck", () => {
  const { places, stuck } = explore(all);
  expect(stuck).toEqual([]);
  const missed = everyTile
    .filter(({ tile, at }) => ".fpwE=s~iCR@".includes(tile) && !places.has(keyOf(at)))
    .map(({ at }) => keyOf(at));
  // Behind the shop counter.
  expect(missed).toEqual(["room,8,1", "room,7,2", "room,8,2"]);
}, 60_000);

test("with no abilities you can still never get stuck, and stay off gated ground", () => {
  const { places, stuck } = explore(none);
  expect(stuck).toEqual([]);
  for (const gated of [valley(2, 17), valley(20, 16), valley(25, 6), valley(20, 1), cave(9, 11)])
    expect(places).not.toContain(keyOf(gated));
});

test("ledges are hopped down one way, two tiles at a time", () => {
  const w = newWorld();
  expect(move(w, valley(6, 3), "down", none)).toEqual({ how: "hop", to: valley(6, 5) });
  expect(move(w, valley(8, 1), "right", none)).toEqual({ how: "hop", to: valley(10, 1) });
  expect(move(w, valley(12, 1), "left", none)).toEqual({ how: "hop", to: valley(10, 1) });
  expect(move(w, valley(6, 5), "up", none).how).toBe("bump");
  expect(move(w, valley(10, 1), "left", none).how).toBe("bump");
});

test("bridge rails stop walkers and surfers", () => {
  const w = newWorld();
  expect(move(w, valley(20, 9), "down", all).how).toBe("bump");
  expect(act(w, valley(20, 9), "down", all)).toBeNull();
  expect(move(w, valley(20, 10), "up", all).how).toBe("bump");
});

test("water needs surf to enter, and land ends it", () => {
  const w = newWorld();
  expect(move(w, valley(18, 11), "right", all).how).toBe("bump");
  expect(act(w, valley(18, 11), "right", none)).toBeNull();
  expect(act(w, valley(18, 11), "right", all)).toEqual({ does: "surf", to: valley(19, 11) });
  expect(move(w, valley(19, 11), "left", all)).toEqual({ how: "walk", to: valley(18, 11) });
});

test("a waterfall carries you down, and up only with climb", () => {
  const w = newWorld();
  expect(move(w, valley(21, 2), "down", none)).toEqual({ how: "slide", to: valley(21, 5) });
  expect(act(w, valley(21, 5), "up", none)).toBeNull();
  expect(act(w, valley(21, 5), "up", all)).toEqual({ does: "climb", to: valley(21, 2) });
});

test("ice slides until something stops you", () => {
  expect(move(newWorld(), cave(4, 3), "right", none)).toEqual({ how: "slide", to: cave(7, 3) });
});

test("boulders move alone, fill the hole, and go back when you leave", () => {
  const w = newWorld();
  expect(move(w, cave(6, 8), "right", none).how).toBe("bump");
  expect(move(w, cave(6, 8), "right", all).how).toBe("push");
  expect(move(w, cave(7, 8), "right", all).how).toBe("push");
  expect(move(w, cave(9, 7), "down", all).how).toBe("push");
  expect(tileAt(w, cave(9, 9))).toBe(".");
  reset(w, "cave");
  expect(tileAt(w, cave(9, 9))).toBe("g");
  expect(tileAt(w, cave(7, 8))).toBe("O");
});

test("bushes grow back, items stay taken", () => {
  const w = newWorld();
  clear(w, act(w, valley(3, 14), "down", all)!);
  clear(w, act(w, valley(12, 14), "right", all)!);
  expect(tileAt(w, valley(3, 15))).toBe(".");
  reset(w, "valley");
  expect(tileAt(w, valley(3, 15))).toBe("C");
  expect(tileAt(w, valley(13, 14))).toBe(".");
});

test("the exit mat works only when you press down on it, and the counter lets you talk across", () => {
  const w = newWorld();
  const mat: Place = { zone: "room", x: 4, y: 7 };
  expect(move(w, { ...mat, y: 6 }, "down", none)).toEqual({ how: "walk", to: mat });
  expect(move(w, mat, "down", none)).toEqual({ how: "way", to: valley(12, 9) });
  expect(act(w, { zone: "room", x: 5, y: 1 }, "right", none)?.does).toBe("talk");
});

test("sand and rugs can be walked on, and sand stays when what is on it goes", () => {
  const at = (x: number, y: number): Place => ({ zone: "beach", x, y });
  const grid = `
######
#x,C.#
#.,O,#
######`;
  Object.assign(
    ZONES,
    build({ beach: { name: "", kind: "outside", grid, items: { shell: [2, 1] } } }),
  );
  try {
    const w = newWorld();
    expect(act(w, at(1, 1), "right", none)).toEqual({ does: "take", at: at(2, 1) });
    clear(w, { does: "take", at: at(2, 1) });
    expect(move(w, at(1, 1), "right", none)).toEqual({ how: "walk", to: at(2, 1) });
    expect(move(w, at(2, 1), "left", none)).toEqual({ how: "walk", to: at(1, 1) });
    clear(w, { does: "cut", at: at(3, 1) });
    expect(tileAt(w, at(3, 1))).toBe(",");
    expect(move(w, at(2, 2), "right", all).how).toBe("push");
    expect([tileAt(w, at(3, 2)), tileAt(w, at(4, 2))]).toEqual([",", "O"]);
  } finally {
    delete ZONES.beach;
  }
});

/** Run with some zones added. */
function withZones(files: Record<string, ZoneFile>, run: () => void) {
  Object.assign(ZONES, build(files));
  try {
    run();
  } finally {
    for (const id of Object.keys(files)) delete ZONES[id];
  }
}
const spot = (zone: string, x: number, y: number): Place => ({ zone, x, y });
const outside = (grid: string, more: Partial<ZoneFile> = {}): ZoneFile => ({
  name: "",
  kind: "outside",
  grid,
  ...more,
});

test("joined zones line up, two joins away, and notice a zone being replaced", () => {
  const files = {
    one: outside("...\n...", { joins: [{ side: "right", to: "two", by: 1 }] }),
    two: outside("....\n....", {
      joins: [
        { side: "left", to: "one", by: -1 },
        { side: "up", to: "three", by: 2 },
        { side: "down", to: "nowhere", by: 0 },
      ],
    }),
    three: outside("..\n..\n..", {
      joins: [
        { side: "down", to: "two", by: -2 },
        { side: "up", to: "four", by: 0 },
      ],
    }),
    four: outside(".", { joins: [{ side: "down", to: "three", by: 0 }] }),
  };
  withZones(files, () => {
    expect(around("one")).toEqual([spot("one", 0, 0), spot("two", 3, 1), spot("three", 5, -2)]);
    expect(around("one")).toBe(around("one"));
    expect(look("one", 4, 2)).toEqual(spot("two", 1, 1));
    expect(look("one", 6, 0)).toEqual(spot("three", 1, 2));
    expect(look("one", -9, 9)).toEqual(spot("one", 0, 1));

    const w = newWorld();
    expect(move(w, spot("one", 2, 1), "right", none)).toEqual({
      how: "walk",
      to: spot("two", 0, 0),
    });
    expect(move(w, spot("two", 0, 0), "left", none)).toEqual({
      how: "walk",
      to: spot("one", 2, 1),
    });
    expect(move(w, spot("two", 3, 0), "up", none)).toEqual({
      how: "walk",
      to: spot("three", 1, 2),
    });
    // Beside the join, past a zone that does not exist, and with no join at all.
    expect(move(w, spot("one", 2, 0), "right", none).how).toBe("bump");
    expect(move(w, spot("two", 0, 1), "down", none).how).toBe("bump");
    expect(move(w, spot("one", 0, 0), "left", none).how).toBe("bump");

    Object.assign(ZONES, build({ two: { ...files.two, grid: ".\n." } }));
    expect(around("three")[1]).toEqual(spot("two", -2, 3));
    delete ZONES.two;
    expect(around("one")).toEqual([spot("one", 0, 0)]);
  });
});

test("boulders do not cross an edge, and a push into the dark leaves them alone", () => {
  const files = {
    left: outside("..O\n.O.", { joins: [{ side: "right", to: "right", by: 0 }] }),
    right: outside("...\nO..", { joins: [{ side: "left", to: "left", by: 0 }] }),
    gloom: outside("..O.", { dark: [[2, 0, 2, 1]] }),
  };
  withZones(files, () => {
    const w = newWorld();
    const before = w.boulders.map(keyOf);
    expect(move(w, spot("left", 1, 0), "right", all).how).toBe("bump");
    expect(move(w, spot("left", 2, 1), "right", all).how).toBe("bump");
    const push: Can = (ability) => ability === "push";
    expect(move(w, spot("gloom", 1, 0), "right", push).how).toBe("dark");
    expect(w.boulders.map(keyOf)).toEqual(before);
    expect(move(w, spot("gloom", 1, 0), "right", all).how).toBe("push");
  });
});

test("without light every way into the dark is refused, and every way on or out is not", () => {
  const noLight: Can = (ability) => ability !== "light";
  const w = newWorld();
  w.boulders = w.boulders.filter((b) => keyOf(b) !== "cave,7,8");
  expect(move(w, cave(7, 8), "left", noLight)).toEqual({ how: "dark" });
  expect(move(w, cave(7, 8), "left", all)).toEqual({ how: "walk", to: cave(6, 8) });
  expect(move(w, valley(3, 6), "up", noLight)).toEqual({ how: "dark" });
  expect(move(w, cave(6, 8), "left", noLight).how).toBe("walk");
  expect(move(w, cave(6, 8), "right", noLight).how).toBe("walk");
  expect(move(w, cave(3, 12), "down", noLight).how).toBe("way");

  const tall = (grid: string) => grid.split("").join("\n");
  const files = {
    ledge: outside(".>.", { dark: [[2, 0, 1, 1]] }),
    ice: outside(".__.", { dark: [[3, 0, 1, 1]] }),
    // Dark only in the middle: you do not stop there.
    past: outside(".__.", { dark: [[1, 0, 2, 1]] }),
    shore: outside(".~", { dark: [[1, 0, 1, 1]] }),
    down: outside(tall("~Y~"), { dark: [[0, 2, 1, 1]] }),
    up: outside(tall("~Y~"), { dark: [[0, 0, 1, 1]] }),
    lit: outside(".", { joins: [{ side: "right", to: "shade", by: 0 }] }),
    shade: outside(".", { dark: [[0, 0, 1, 1]] }),
  };
  withZones(files, () => {
    for (const zone of ["ledge", "ice", "lit"])
      expect(move(w, spot(zone, 0, 0), "right", noLight), zone).toEqual({ how: "dark" });
    expect(move(w, spot("past", 0, 0), "right", noLight).how).toBe("slide");
    expect(move(w, spot("down", 0, 0), "down", noLight)).toEqual({ how: "dark" });
    expect(act(w, spot("shore", 0, 0), "right", noLight)).toBeNull();
    expect(act(w, spot("shore", 0, 0), "right", all)?.does).toBe("surf");
    expect(act(w, spot("up", 0, 2), "up", noLight)).toBeNull();
    expect(act(w, spot("up", 0, 2), "up", all)?.does).toBe("climb");
  });
});
