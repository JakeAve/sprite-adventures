import { expect, test } from "vite-plus/test";
import { act, clear, keyOf, move, newWorld, reset, tileAt, watched, type Can } from "./rules";
import { roam } from "./roam";
import { SPOTS } from "./staging";
import { around, build, look, START, wayFrom, ZONES, type Place, type ZoneFile } from "./zones";

const all: Can = () => true;
const none: Can = () => false;
const valley = (x: number, y: number): Place => ({ zone: "valley", x, y });
const cave = (x: number, y: number): Place => ({ zone: "cave", x, y });
/** Flyleaf and the staging map are not joined. */
const STARTS = [START, valley(8, 9)];
const everyTile = Object.entries(ZONES).flatMap(([zone, { rows }]) =>
  rows.flatMap((row, y) =>
    row.split("").map((_, x) => {
      const at = { zone, x, y };
      return { tile: tileAt(newWorld(), at), at };
    }),
  ),
);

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
  const found = STARTS.map((at) => roam(at, all));
  expect(found.flatMap(({ stuck }) => stuck)).toEqual([]);
  const places = new Set(found.flatMap((from) => [...from.places]));
  const missed = everyTile
    .filter(({ tile, at }) => ".fpwE=s~iCR@".includes(tile) && !places.has(keyOf(at)))
    .map(({ at }) => keyOf(at))
    // Only old saves start there.
    .filter((key) => !/^kitestring[23]/.test(key));
  // Behind the shop counter, and the bakery's corner behind Bill.
  expect(missed).toEqual(["cardstoke-bakery,3,2", "room,8,1", "room,7,2", "room,8,2"]);
});

test("with no abilities you can still never get stuck, and stay off gated ground", () => {
  const found = STARTS.map((at) => roam(at, none));
  expect(found.flatMap(({ stuck }) => stuck)).toEqual([]);
  const places = new Set(found.flatMap((from) => [...from.places]));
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
    build({ beach: { name: "", kind: "outside", grid, items: { shell: [2, 1, "bandage"] } } }),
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

test("a flag changes the ground, and the last change to a tile wins", () => {
  const later: ZoneFile["later"] = [
    {
      after: "home-map",
      areas: [],
      tiles: [
        ["~", 1, 0, 2, 1],
        ["H", 2, 0, 1, 1],
      ],
    },
    { after: "bike", areas: [], tiles: [[".", 0, 0, 1, 1]] },
  ];
  withZones({ canal: outside("HHH.", { picture: "cardstoke", later }) }, () => {
    const w = newWorld();
    const ground = () => [0, 1, 2, 3].map((x) => tileAt(w, spot("canal", x, 0))).join("");
    expect(ground()).toBe("HHH.");
    w.flags.add("home-map");
    expect(ground()).toBe("H~H.");
    w.flags.add("bike");
    expect(ground()).toBe(".~H.");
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

test("a trainer sees four tiles, and only as far as they could walk", () => {
  const files = {
    open: outside(".,xfpwEs"),
    water: outside("..~.."),
    ledge: outside("..>.."),
    ice: outside(".._.."),
    bush: outside("..C.."),
    mat: outside("..m.."),
    boulder: outside("..O.."),
    item: outside(".....", { items: { shell: [2, 0, "bandage"] } }),
    person: outside(".....", {
      people: { al: { at: [2, 0], who: "elder", dir: "down", says: [] } },
    }),
    dark: outside(".....", { dark: [[2, 0, 3, 1]] }),
    edge: outside("..", { joins: [{ side: "right", to: "open", by: 0 }] }),
    bridge: outside(".\n.\n=\n.\n."),
    along: outside("~~~~~\n..===\n~~~~~"),
  };
  withZones(files, () => {
    const w = newWorld();
    const far = (zone: string, y = 0) => watched(w, spot(zone, 0, y), "right").length;
    expect(watched(w, spot("open", 0, 0), "right")).toEqual(
      [1, 2, 3, 4].map((x) => spot("open", x, 0)),
    );
    for (const zone of [
      "water",
      "ledge",
      "ice",
      "bush",
      "mat",
      "boulder",
      "item",
      "person",
      "edge",
    ])
      expect(far(zone), zone).toBe(1);
    expect([far("dark"), far("along", 1)]).toEqual([4, 4]);
    expect(watched(w, spot("bridge", 0, 0), "down")).toEqual([spot("bridge", 0, 1)]);
    expect(watched(w, spot("bridge", 0, 4), "up")).toEqual([spot("bridge", 0, 3)]);
    // It is asked at every frame. The boulder has room to be pushed.
    expect(watched(w, spot("boulder", 1, 0), "right")).toEqual([]);
    expect(w).toEqual(newWorld());
    expect(move(w, spot("boulder", 1, 0), "right", all).how).toBe("push");
  });
});

test("the rod works from land and bridges, into open water with something to catch", () => {
  const rod: ZoneFile["wild"] = { rod: [{ who: "minnet", levels: [3, 5], chance: 100 }] };
  const files = {
    pond: outside("~.~\n~=~\n.@.", {
      wild: rod,
      people: { al: { at: [1, 0], who: "netter", dir: "left", says: [["a"]] } },
    }),
    empty: outside(".~"),
    shore: outside(".~", { wild: rod, dark: [[1, 0, 1, 1]] }),
    bank: outside(".", { joins: [{ side: "right", to: "lake", by: 0 }] }),
    lake: outside("~", { wild: rod, joins: [{ side: "left", to: "bank", by: 0 }] }),
  };
  withZones(files, () => {
    const w = newWorld();
    w.people.pond = [];
    const pond = (x: number, y: number) => spot("pond", x, y);
    const at = pond(0, 0);
    expect(act(w, pond(1, 0), "left", none)).toBeNull();
    expect(act(w, pond(1, 0), "left", all)).toEqual({ does: "surf", to: at });
    expect(act(w, pond(1, 1), "left", all)).toBeNull();
    w.flags.add("rod");
    expect(act(w, pond(1, 0), "left", none)).toEqual({ does: "fish", at });
    expect(act(w, pond(1, 0), "left", all)).toEqual({ does: "surf", to: at, fish: true });

    // Off a bridge there is no surfing, so nothing to ask.
    expect(act(w, pond(1, 1), "left", all)).toEqual({ does: "fish", at: pond(0, 1) });

    // A person, the water itself, a whirlpool, and water with nothing in it.
    w.people.pond = [{ id: "al", at: [2, 0], dir: "left" }];
    expect(act(w, pond(1, 0), "right", none)).toEqual({ does: "talk", at: pond(2, 0) });
    expect(act(w, pond(0, 1), "up", all)).toBeNull();
    expect(act(w, pond(0, 2), "right", all)).toBeNull();
    expect(act(w, spot("empty", 0, 0), "right", none)).toBeNull();
    expect(act(w, spot("empty", 0, 0), "right", all)).toEqual({
      does: "surf",
      to: spot("empty", 1, 0),
    });
    expect(act(w, spot("shore", 0, 0), "right", none)).toBeNull();
    // The table is the one where the water is.
    expect(act(w, spot("bank", 0, 0), "right", none)).toEqual({
      does: "fish",
      at: spot("lake", 0, 0),
    });
  });
});

test("a wall, a rack and a case are read only where they have a sign, and a press never is", () => {
  const grid = "##PP&&ZZK\n.........";
  const signs = [0, 2, 4, 6, 8].map((x) => ({
    at: [x, 0] as [number, number],
    says: [["Words."]],
  }));
  withZones({ hall: { name: "", kind: "inside", room: "lab", grid, signs } }, () => {
    const read = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(
      (x) => act(newWorld(), spot("hall", x, 1), "up", all)?.does === "read",
    );
    expect(read).toEqual([0, 2, 4, 6]);
  });
});
