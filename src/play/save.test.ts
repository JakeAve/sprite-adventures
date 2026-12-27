import { expect, test } from "vite-plus/test";
import { link } from "../link";
import { keyOf, newWorld, tileAt } from "../map/rules";
import { ITEMS, wayFrom, ZONES } from "../map/zones";
import { Game } from "./game";
import { BadSave, read, SAVES, toSave, upgrade } from "./save";

const fresh = () => ({ ...toSave(new Game()) });
/** The order of a list in a save means nothing. */
const sorted = (save: object) =>
  Object.fromEntries(
    Object.entries(save).map(([key, value]) => [
      key,
      Array.isArray(value) ? value.map((item) => JSON.stringify(item)).sort() : value,
    ]),
  );
const file = (game: Game): unknown => JSON.parse(JSON.stringify(toSave(game)));

test.each([...SAVES])("saves/%s.json loads exactly as written", (_, raw) => {
  const { state, repairs } = read(raw);
  expect(repairs).toEqual([]);
  // A field added since the file was made is fine; it takes its default.
  expect(sorted(toSave(state))).toMatchObject(sorted(upgrade(raw)));
});

test("a game carries on from its save, boulders and all", () => {
  const game = new Game();
  game.at = { zone: "valley", x: 17, y: 17 };
  game.dir = "right";
  game.when = "night";
  game.hero = "girl";
  game.abilities.delete("surf");
  game.world.taken.add(ITEMS["valley-lake"]);
  game.hold("right");
  for (let i = 0; i < 40; i++) game.tick(10);
  game.hold(null);
  const saved = file(game);

  const next = new Game();
  next.pressMenu();
  next.load(read(saved).state);
  expect(toSave(next)).toEqual(saved);
  expect(next.hero).toBe("girl");
  expect(next.top).toBeUndefined();
  expect(keyOf(next.at)).toBe("valley,18,17");
  expect(tileAt(next.world, { zone: "valley", x: 19, y: 17 })).toBe("O");
  expect(tileAt(next.world, { zone: "valley", x: 25, y: 6 })).toBe(".");
  expect(tileAt(next.world, { zone: "cave", x: 7, y: 8 })).toBe("O");
});

test("every item on the map has one id, and every id has an item", () => {
  const world = newWorld();
  const items = Object.entries(ZONES).flatMap(([zone, { rows }]) =>
    rows.flatMap((row, y) =>
      row.split("").flatMap((_, x) => {
        const at = { zone, x, y };
        return tileAt(world, at) === "i" ? [keyOf(at)] : [];
      }),
    ),
  );
  expect(Object.values(ITEMS).sort()).toEqual(items.sort());
});

test("a missing field takes its default", () => {
  const { state, repairs } = read({ version: 1, when: "night" });
  expect(repairs).toEqual([]);
  expect(toSave(state)).toEqual({ ...fresh(), when: "night" });
  expect(state.hero).toBe("boy");
});

test.each<[string, unknown]>([
  ["nothing", null],
  ["a list", []],
  ["no version", {}],
  ["version 0", { version: 0 }],
  ["a typo", { version: 1, wehn: "night" }],
  ["an unknown time", { version: 1, when: "noon" }],
  ["an unknown hero", { version: 1, hero: "duck" }],
  ["an unknown ability", { version: 1, abilities: ["fly"] }],
  ["an unknown zone", { version: 1, at: { zone: "moon", x: 1, y: 1 } }],
  ["no place", { version: 1, at: null }],
  ["half a tile", { version: 1, at: { zone: "valley", x: 1.5, y: 1 } }],
  ["a boulder that isn't a place", { version: 1, boulders: ["18,17"] }],
])("refuses %s", (_, raw) => {
  expect(() => read(raw)).toThrow(BadSave);
});

test("says when a save is from a newer version", () => {
  for (const raw of [{ version: 999 }, { version: 1, bag: [] }]) {
    let error: unknown;
    try {
      read(raw);
    } catch (e) {
      error = e;
    }
    expect(error).toMatchObject({ newer: true });
  }
});

test("old saves go through each step in order", () => {
  const steps = [
    ({ badges, ...rest }: Record<string, unknown>) => ({ ...rest, medals: badges }),
    (save: Record<string, unknown>) => ({ ...save, medals: [save.medals] }),
  ];
  expect(upgrade({ version: 1, badges: 2 }, steps)).toEqual({ version: 3, medals: [2] });
  expect(upgrade({ version: 2, medals: 2 }, steps)).toEqual({ version: 3, medals: [2] });
});

test("puts right what the map no longer allows", () => {
  const wall = read({ ...fresh(), at: { zone: "valley", x: 0, y: 9 } });
  expect(keyOf(wall.state.at)).toBe("valley,1,9");
  expect(wall.repairs).toHaveLength(1);

  // A boulder in a tree, one too many, two in one place, and a bush that was never there.
  for (const change of [
    { boulders: [[0, 0]] },
    {
      boulders: [
        [18, 17],
        [8, 10],
      ],
    },
    {
      boulders: [
        [18, 17],
        [18, 17],
      ],
    },
    { cleared: [[8, 9]] },
  ]) {
    const { state, repairs } = read({ ...fresh(), ...change });
    expect(repairs).toHaveLength(1);
    expect(toSave(state)).toEqual(fresh());
  }

  const odd = read({ ...fresh(), taken: ["gone"], lamp: true });
  expect(odd.repairs).toHaveLength(2);
  // An unknown item may be from a newer version, so saving again keeps it.
  expect(toSave(odd.state)).toEqual({ ...fresh(), taken: ["gone"] });
});

test("you can save anywhere a door, stair, hole or panel puts you", () => {
  const landings = Object.entries(ZONES).flatMap(([zone, { ways }]) =>
    Object.values(ways).flatMap(({ at: [x, y] }) => wayFrom({ zone, x, y }) ?? []),
  );
  expect(landings.length).toBeGreaterThan(0);
  for (const at of landings) {
    const { state, repairs } = read({ version: 1, at });
    expect([keyOf(state.at), repairs]).toEqual([keyOf(at), []]);
  }
});

test("reads links", () => {
  expect(link("#save=night-lake")).toEqual({ kind: "save", name: "night-lake" });
  expect(link("#map")).toEqual({ kind: "map", name: "" });
  expect(link("")).toEqual({ kind: "", name: "" });
});

test("save names work in a link", () => {
  for (const name of SAVES.keys()) expect(name).toMatch(/^[\w-]+$/);
});

test("everything the game holds is either saved or on this list", () => {
  // Gone once the moment passes, or kept elsewhere. Anything else belongs in `Save`.
  const passing =
    "calm openTests sound settings openSaves can motion fade screens clock effects foot changes held repeatAt still menuAt bumpedAt warned";
  const { state } = read(fresh());
  expect(Object.keys(new Game()).sort()).toEqual(
    [...passing.split(" "), ...Object.keys(state)].sort(),
  );
});
