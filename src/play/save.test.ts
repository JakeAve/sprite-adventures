import { expect, test } from "vite-plus/test";
import { create, healed, type Creature } from "../creatures/creature";
import { link } from "../link";
import type { When } from "../map/draw";
import { wayOut } from "../map/roam";
import { canStand, keyOf, nearest, newWorld, tileAt } from "../map/rules";
import {
  build,
  ITEMS,
  personAt,
  START,
  wayFrom,
  ZONES,
  type Person,
  type ZoneFile,
} from "../map/zones";
import { ABILITIES, Game, NAME } from "./game";
import { starter } from "./party";
import { BadSave, read, SAVES, toSave, upgrade } from "./save";

const fresh = () => ({ ...toSave(new Game()) });
/** The same, but beside a boulder and bushes. */
const staging = () => {
  const game = new Game();
  game.at = { zone: "valley", x: 8, y: 9 };
  return toSave(game);
};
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

test("saves without a party get the stand-in, and only the new game has nobody", () => {
  const without = [...SAVES].filter(([, raw]) => !(raw as { party?: unknown }).party);
  expect(without).toHaveLength(5);
  for (const [name, raw] of without) expect(read(raw).state.party, name).toEqual([starter()]);
  const { state, repairs } = read(SAVES.get("new-game-no-creature"));
  expect([state.party, state.kept, repairs]).toEqual([[], [], []]);
  expect([[...state.seen], [...state.world.flags]]).toEqual([[], ["new-game"]]);
  expect([...state.abilities]).toEqual(ABILITIES);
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

test("flags last through a save, and a damaged list loses only what isn't text", () => {
  const game = new Game();
  game.world.flags.add("neighbour-met");
  const { state, repairs } = read(file(game));
  expect([[...state.world.flags], repairs]).toEqual([["neighbour-met"], []]);
  expect(toSave(state)).toEqual({ ...fresh(), flags: ["neighbour-met"] });

  // An unknown flag may be from a newer version, so saving again keeps it.
  const odd = read({ ...fresh(), flags: [1, "x", null, "neighbour-met", ["y"], "toString", "x"] });
  expect(odd.repairs.filter((why) => why.includes("text"))).toHaveLength(3);
  expect(odd.repairs).toContain("no flag called x");
  expect(toSave(odd.state)).toEqual({ ...fresh(), flags: ["x", "neighbour-met", "toString"] });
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
  ["no place", { version: 1, at: null }],
  ["a place that isn't an object", { version: 1, at: "valley,8,9" }],
  ["a zone that isn't a name", { version: 1, at: { zone: ["valley"], x: 8, y: 9 } }],
  ["half a tile in an unknown zone", { version: 1, at: { zone: "moon", x: 1.5, y: 1 } }],
  ["half a tile", { version: 1, at: { zone: "valley", x: 1.5, y: 1 } }],
  ["flags that aren't a list", { version: 1, flags: "x" }],
  ["a boulder that isn't a place", { version: 1, boulders: ["18,17"] }],
  ["a party that isn't a list", { version: 1, party: { 0: starter() } }],
  ["nobody in a party", { version: 1, party: [null] }],
  ["kept creatures that aren't a list", { version: 1, kept: { 0: starter() } }],
  ["null for the kept creatures", { version: 1, kept: null }],
  ["nobody among the kept", { version: 1, kept: [null] }],
  ["null for the day care", { version: 1, dayCare: null }],
  ["a day care that isn't an object", { version: 1, dayCare: [] }],
  ["a day care with no list", { version: 1, dayCare: { egg: null } }],
  ["nobody at the day care", { version: 1, dayCare: { left: [null], egg: null } }],
  ["a safe place that isn't one", { version: 1, safe: { zone: "valley", x: 1 } }],
])("refuses %s", (_, raw) => {
  expect(() => read(raw)).toThrow(BadSave);
});

test("a damaged place is not taken for a newer version", () => {
  for (const at of [
    null,
    "valley,8,9",
    { zone: ["valley"], x: 8, y: 9 },
    { zone: "moon", x: 0.5, y: 1 },
  ])
    expect(() => read({ version: 1, at })).toThrow(expect.objectContaining({ newer: false }));
});

test("says when a save is from a newer version", () => {
  const lost = ["moon", "toString"].map((zone) => ({ version: 1, at: { zone, x: 1, y: 1 } }));
  const safe = { version: 1, safe: { zone: "moon", x: 1, y: 1 } };
  const party = { version: 1, party: [{ ...starter(), species: "moonling" }] };
  const kept = [
    { species: "moonling" },
    { moves: [{ id: "moon-bop", uses: 1 }] },
    { ribbon: true },
  ].map((change) => ({ version: 1, kept: [{ ...starter(), ...change }] }));
  for (const raw of [
    { version: 999 },
    { version: 1, ribbons: [] },
    ...lost,
    safe,
    party,
    ...kept,
    { version: 1, dayCare: { left: [], egg: null, price: 1 } },
  ]) {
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
  const wall = read({ ...staging(), at: { zone: "valley", x: 0, y: 9 } });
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
    const { state, repairs } = read({ ...staging(), ...change });
    expect(repairs).toHaveLength(1);
    expect(toSave(state)).toEqual(staging());
  }

  const odd = read({ ...staging(), taken: ["gone"], lamp: true });
  expect(odd.repairs).toHaveLength(2);
  // An unknown item may be from a newer version, so saving again keeps it.
  expect(toSave(odd.state)).toEqual({ ...staging(), taken: ["gone"] });
});

test("the party and the safe place come back as they were", () => {
  const game = new Game();
  const hurt = { ...create("minnet", 12, () => 0.2), hp: 3 };
  game.party = [create("cobblet", 7, () => 0.9), hurt];
  game.safe = { zone: "room", x: 4, y: 6 };
  const saved = file(game);
  // A copy, so what happens next in the game can't reach it.
  const copy = toSave(game);
  hurt.moves[0].uses = 0;
  expect(copy).toEqual(saved);

  const { state, repairs } = read(saved);
  expect(repairs).toEqual([]);
  const next = new Game();
  next.load(state);
  expect(toSave(next)).toEqual(saved);
  next.restart();
  expect([next.party, next.safe]).toEqual([[starter()], START]);
});

test("kept creatures and names are saved, and a save from before them needs no repair", () => {
  const game = new Game();
  const moss = { ...create("minnet", 12, () => 0.2), name: "Moss" };
  game.party = [{ ...starter(), name: "Tess 2" }];
  game.kept = [moss, { ...starter(), hp: 0 }];
  const saved = file(game);
  const copy = toSave(game);
  moss.moves[0].uses = 0;
  expect(copy).toEqual(saved);

  const { state, repairs } = read(saved);
  expect(repairs).toEqual([]);
  const next = new Game();
  next.load(state);
  expect(toSave(next)).toStrictEqual(saved);
  next.restart();
  expect(next.kept).toEqual([]);

  const { kept: _, ...old } = fresh();
  const before = read(old);
  expect(before.repairs).toEqual([]);
  expect(before.state.party).toStrictEqual([starter()]);
  expect(before.state.kept).toEqual([]);
});

test("a save from before boxes and the index fills them in without a repair", () => {
  const raw = SAVES.get("seven-creatures") as { party: Creature[]; kept: Creature[] };
  const { state, repairs } = read(raw);
  expect(repairs).toEqual([]);
  expect([state.party, state.kept]).toEqual([raw.party, raw.kept]);
  const species = [...raw.party, ...raw.kept].map((creature) => creature.species);
  expect(species).toHaveLength(7);
  expect([...state.seen].sort()).toEqual([...new Set(species)].sort());
  expect(state.caught).toEqual(state.seen);
  expect(state.boxes).toEqual([]);

  // Not the starter of the fresh game that fills in what is missing.
  const other = read({ version: 1, party: [create("minnet", 5, () => 0.5)] });
  expect(other.repairs).toEqual([]);
  expect([[...other.state.seen], [...other.state.caught]]).toEqual([["minnet"], ["minnet"]]);
});

test("box names and what was found are saved, and starting again clears them", () => {
  const game = new Game();
  game.boxes = ["", "Pals"];
  game.seen.add("minnet");
  game.caught.add("cobblet");
  const saved = file(game);
  const { state, repairs } = read(saved);
  expect(repairs).toEqual([]);
  const next = new Game();
  next.load(state);
  expect(toSave(next)).toEqual(saved);
  expect(next.boxes).toEqual(["", "Pals"]);
  expect([...next.seen].sort()).toEqual(["cobblet", "minnet", "oakub"]);
  expect([...next.caught].sort()).toEqual(["cobblet", "oakub"]);
  next.restart();
  expect([next.boxes, next.seen, next.caught]).toEqual([[], new Set(), new Set()]);
});

test.each(
  (["boxes", "seen", "caught"] as const).flatMap((field) =>
    [null, 5, "x", {}, [1, null]].map((value) => [field, value] as const),
  ),
)("damaged %s, %j, are put right once, and every creature stays", (field, value) => {
  const kept = [create("minnet", 5, () => 0.5)];
  const { state, repairs } = read({ ...fresh(), kept, [field]: value });
  expect(repairs.length).toBeGreaterThan(0);
  expect([state.party, state.kept]).toEqual([[starter()], kept]);
  const saved: unknown = JSON.parse(JSON.stringify(toSave(state)));
  const again = read(saved);
  expect(again.repairs).toEqual([]);
  expect(toSave(again.state)).toEqual(saved);
});

const egg = (steps: number): Creature => ({
  ...create("cobblet", 1, () => 0.5),
  hp: 0,
  egg: steps,
});
const pair = () => ({
  left: [
    { creature: { ...create("minnet", 12, () => 0.2), name: "Moss" }, steps: 300 },
    { creature: { ...create("minnet", 9, () => 0.7), hp: 0 }, steps: 256 },
  ],
  egg: egg(5120),
});

test("the day care is saved, and old saves, a new game and starting again have an empty one", () => {
  const none = { left: [], egg: null };
  const game = new Game();
  game.dayCare = pair();
  game.caught.add("minnet");
  const saved = file(game);
  const copy = toSave(game);
  game.dayCare.left[0].creature.moves[0].uses = 0;
  expect(copy).toEqual(saved);

  const { state, repairs } = read(saved);
  expect([state.dayCare, repairs]).toStrictEqual([pair(), []]);
  // Those left stay in the index, and the egg isn't in it.
  expect([...state.caught].sort()).toEqual(["minnet", "oakub"]);

  const { dayCare: _, ...old } = fresh();
  const before = read(old);
  expect([before.state.dayCare, before.repairs]).toEqual([none, []]);

  const next = new Game();
  const full = () => next.load(read(saved).state);
  full();
  expect(toSave(next)).toEqual(saved);
  next.restart();
  expect(next.dayCare).toEqual(none);
  full();
  next.newGame();
  expect(next.dayCare).toEqual(none);
  full();
  next.load(before.state);
  expect(next.dayCare).toEqual(none);
});

/** Everyone in a save, each with a name or steps of its own. */
const everyone = ({ party, kept, dayCare }: Pick<Game, "party" | "kept" | "dayCare">) =>
  [...party, ...kept, ...dayCare.left.map(({ creature }) => creature), dayCare.egg]
    .filter((creature) => creature !== null)
    .map(({ species, level, name, egg }) => JSON.stringify([species, level, name, egg]))
    .sort();
const named = (name: string): Creature => ({ ...starter(), name });
const left = (...creatures: Creature[]) => creatures.map((creature) => ({ creature, steps: 5 }));
const six = [1, 2, 3, 4, 5, 6].map(egg);

test.each<[string, Pick<Game, "party" | "kept" | "dayCare">, given: boolean]>([
  [
    "three at the day care",
    {
      party: [named("A")],
      kept: [named("B")],
      dayCare: { left: left(named("C"), named("D"), named("E")), egg: egg(7) },
    },
    false,
  ],
  [
    "eggs in the wrong places",
    {
      party: [named("A"), egg(8)],
      kept: [egg(9)],
      dayCare: { left: left(egg(7), named("C")), egg: named("D") },
    },
    false,
  ],
  [
    "six eggs and help from the day care",
    { party: six, kept: [egg(7)], dayCare: { left: [], egg: named("A") } },
    false,
  ],
  [
    "six eggs and no help",
    { party: six, kept: [], dayCare: { left: left(egg(7)), egg: null } },
    true,
  ],
  ["two eggs and no help", { party: [egg(1), egg(2)], kept: [], dayCare: pair() }, true],
  ["seven, the last one real", { party: [...six, named("A")], kept: [], dayCare: pair() }, false],
  ["nobody, and an egg kept", { party: [], kept: [egg(1)], dayCare: pair() }, true],
])("no repair loses or doubles a creature: %s", (_, places, given) => {
  for (const flags of [[], ["new-game"]]) {
    const { state, repairs } = read({ ...fresh(), ...places, flags });
    expect(repairs.length).toBeGreaterThan(0);
    const more = given ? [JSON.stringify(["oakub", 5, undefined, undefined])] : [];
    expect(everyone(state)).toEqual([...everyone(places), ...more].sort());
    const saved: unknown = JSON.parse(JSON.stringify(toSave(state)));
    const again = read(saved);
    expect([toSave(again.state), again.repairs]).toEqual([saved, []]);
  }
});

test("money is saved, and a save from before it has the starting amount and no repair", () => {
  const game = new Game();
  game.money = 123;
  const { state, repairs } = read(file(game));
  expect([state.money, repairs]).toEqual([123, []]);
  game.restart();
  expect(game.money).toBe(3000);

  const { money: _, ...old } = fresh();
  const before = read(old);
  expect([before.state.money, before.repairs]).toEqual([3000, []]);
});

test.each<[unknown, number]>([
  [-5, 0],
  [1.5, 2],
  [1e9, 999_999],
  [Infinity, 999_999],
  ["x", 3000],
  ["500", 3000],
  [null, 3000],
  [[], 3000],
  [{}, 3000],
  [true, 3000],
])("money of %j is put right once, to %d", (money, right) => {
  const { state, repairs } = read({ ...fresh(), money });
  expect([state.money, repairs]).toEqual([right, [`money set to ${right}`]]);
  const saved = toSave(state);
  const again = read(saved);
  expect([toSave(again.state), again.repairs]).toEqual([saved, []]);
});

test.each([0, 1, 999_999])("money of %d needs no repair", (money) => {
  const { state, repairs } = read({ ...fresh(), money });
  expect([state.money, repairs]).toEqual([money, []]);
});

const kept = create("minnet", 5, () => 0.5);
const [LENT, GIVEN] = ["a kept creature for an empty party", "a starter for an empty party"];
test.each<[string, string[], Creature[], Creature[], string[]]>([
  ["before the choice", ["new-game"], [], [], []],
  ["before the choice, with one kept", ["new-game"], [kept], [kept], [LENT]],
  ["in an old save", [], [], [starter()], [GIVEN]],
  ["in an old save, with one kept", [], [kept], [kept], [LENT]],
  ...["oakub", "wickling", "stillet"].map(
    (id): [string, string[], Creature[], Creature[], string[]] => [
      `after choosing ${id}`,
      ["new-game", `chose-${id}`],
      [],
      [starter()],
      [GIVEN],
    ],
  ),
])("an empty party %s", (_, flags, kept, party, right) => {
  const { state, repairs } = read({ ...fresh(), party: [], seen: [], caught: [], flags, kept });
  expect([state.party, state.kept, repairs]).toEqual([party, [], right]);
  const saved = toSave(state);
  const again = read(saved);
  expect([toSave(again.state), again.repairs]).toEqual([saved, []]);
});

test("the player's name is saved, and a save from before it has the usual one and no repair", () => {
  const game = new Game();
  game.name = "Moss";
  const { state, repairs } = read(file(game));
  expect([state.name, repairs]).toEqual(["Moss", []]);
  game.restart();
  expect(game.name).toBe(NAME);

  const { name: _, ...old } = fresh();
  const before = read(old);
  expect([before.state.name, before.repairs]).toEqual(["Robin", []]);
});

test.each([5, null, "", "Orchardrake", "a\nb"])("a name of %j is put right once", (name) => {
  const { state, repairs } = read({ ...fresh(), name });
  expect([state.name, repairs]).toEqual(["Robin", ["name set to Robin"]]);
  const saved = toSave(state);
  const again = read(saved);
  expect([toSave(again.state), again.repairs]).toEqual([saved, []]);
});

test("the bag is saved, and a save from before it has five capsules and no repair", () => {
  const game = new Game();
  game.bag = new Map([["tea-bag", 2]]);
  const { state, repairs } = read(file(game));
  expect([state.bag, repairs]).toEqual([game.bag, []]);
  game.restart();
  expect(toSave(game).bag).toEqual({ capsule: 5 });

  const { bag: _, ...old } = fresh();
  const before = read(old);
  expect([toSave(before.state).bag, before.repairs]).toEqual([{ capsule: 5 }, []]);
  for (const raw of SAVES.values())
    expect(toSave(read(raw).state).bag).toEqual(upgrade(raw).bag ?? { capsule: 5 });
});

test.each([{}, { bandage: 1 }, { bandage: 999 }])("a bag of %j needs no repair", (bag) => {
  const { state, repairs } = read({ ...fresh(), bag });
  expect([toSave(state).bag, repairs]).toEqual([bag, []]);
});

test.each<[unknown, Record<string, number>]>([
  [{ bandage: -1 }, {}],
  [{ bandage: 0 }, {}],
  [{ bandage: 0.9 }, {}],
  [{ bandage: 1.5 }, { bandage: 2 }],
  [{ bandage: 1e9 }, { bandage: 999 }],
  [{ bandage: "x", capsule: 3 }, { capsule: 3 }],
  [{ bandage: null }, {}],
  [{ bandage: [] }, {}],
  [null, { capsule: 5 }],
  [[], { capsule: 5 }],
  ["bandage", { capsule: 5 }],
])("a bag of %j is put right once", (bag, right) => {
  const { state, repairs } = read({ ...fresh(), bag });
  const saved = toSave(state);
  expect(saved.bag).toEqual(right);
  expect(repairs).toHaveLength(1);
  const again = read(saved);
  expect([toSave(again.state), again.repairs]).toEqual([saved, []]);
});

test("items nobody knows are kept, whatever they are called", () => {
  const text = '{"__proto__":1,"constructor":2,"toString":3,"new-thing":4}';
  const next = new Game();
  const { state, repairs } = read({ ...fresh(), bag: JSON.parse(text) as unknown });
  expect(repairs).toEqual(
    ["__proto__", "constructor", "toString", "new-thing"].map((id) => `no item called ${id}`),
  );
  next.load(state);
  expect(JSON.stringify(toSave(next).bag)).toBe(text);
  expect(toSave(read(file(next)).state)).toEqual(toSave(next));
});

test("a beaten trainer is no repair, and an unknown one is kept", () => {
  const flags = ["valley-juno", "moon-juno"];
  const { state, repairs } = read({ ...fresh(), flags });
  expect(repairs).toEqual(["no flag called moon-juno"]);
  expect(toSave(state).flags).toEqual(flags);
});

test("a damaged creature and a safe place in a wall are put right", () => {
  const fainted = { ...starter(), hp: 0 };
  const { state, repairs } = read({
    ...fresh(),
    party: [fainted],
    safe: { zone: "valley", x: 0, y: 0 },
  });
  expect(state.party).toEqual([healed(fainted)]);
  expect(state.safe).toEqual(START);
  expect(repairs).toEqual(["healed the party", `safe place moved to ${keyOf(START)}`]);
});

test("a status is saved, and a save from before it needs no repair", () => {
  const game = new Game();
  game.party = [{ ...starter(), status: { kind: "sleep", turns: 2 } }];
  const { state, repairs } = read(file(game));
  expect([state.party, repairs]).toEqual([game.party, []]);

  const old: unknown = JSON.parse(
    JSON.stringify({ ...fresh(), party: [{ ...starter(), status: undefined }] }),
  );
  expect(read(old)).toMatchObject({ state: { party: [starter()] }, repairs: [] });
});

test("every zone that has shipped is still there", () => {
  // Saves name these. Add each new zone, and never remove one.
  expect(Object.keys(ZONES).sort()).toEqual([
    "cardstoke",
    "cardstoke-angler",
    "cardstoke-aunt",
    "cardstoke-bakery",
    "cardstoke-bargeman",
    "cardstoke-bikes",
    "cardstoke-gym",
    "cardstoke-healing",
    "cardstoke-knockers",
    "cardstoke-lamplighter",
    "cardstoke-lemons",
    "cardstoke-lock-watcher",
    "cardstoke-museum",
    "cardstoke-museum-upstairs",
    "cardstoke-narrow",
    "cardstoke-shop",
    "cardstoke-wall",
    "cave",
    "flyleaf",
    "flyleaf-bedroom",
    "flyleaf-healing",
    "flyleaf-home",
    "flyleaf-lab",
    "flyleaf-rival",
    "fold1",
    "fold2",
    "fold2-papermaker",
    "fold3",
    "fold4",
    "fold4-daycare",
    "gusset",
    "gusset-gym",
    "gusset-healing",
    "gusset-lantern-maker",
    "gusset-loft",
    "gusset-minder",
    "gusset-shop",
    "gusset-sleeper",
    "jotterby",
    "jotterby-angler",
    "jotterby-healing",
    "jotterby-shop",
    "kitestring",
    "kitestring2",
    "kitestring3",
    "lake",
    "pinhole",
    "pinholedark",
    "pulpwood",
    "room",
    "valley",
    "waxham",
    "waxham-gym",
    "waxham-healing",
    "waxham-inventor",
    "waxham-mill",
    "waxham-shop",
  ]);
});

/** Open a save made in `edited`, a zone that is only there for the moment. */
function open(
  zone: Partial<ZoneFile> & { grid: string },
  x: number,
  y: number,
  more: object = {},
  now?: When,
) {
  const exit = {
    exit: { at: [0, 1], to: "valley/east", front: [1, 1] },
  } satisfies ZoneFile["ways"];
  Object.assign(ZONES, build({ edited: { name: "Edited", kind: "outside", ways: exit, ...zone } }));
  try {
    const raw = { ...fresh(), boulders: [], at: { zone: "edited", x, y }, ...more };
    const { state, repairs } = read(raw, now);
    const out = wayOut(state.world, state.at, (ability) => state.abilities.has(ability));
    return { at: keyOf(state.at), out, repairs, state, saved: toSave(state) };
  } finally {
    delete ZONES.edited;
  }
}

/** A way out at the left, and a room at the right that nobody can leave. */
const SHUT = "TTTTTTTT\nX...T..T\nTTTTTTTT";
test.each<[string, Parameters<typeof open>, string]>([
  ["a spot that became a wall", [{ grid: SHUT }, 4, 1], "3,1"],
  ["a spot walled in", [{ grid: SHUT }, 5, 1], "3,1"],
  [
    "a row added above",
    [
      {
        grid: `TTTTTTTT\n${SHUT}`,
        ways: { exit: { at: [0, 2], to: "valley/east", front: [1, 2] } },
      },
      2,
      1,
    ],
    "2,2",
  ],
  ["a zone that shrank", [{ grid: SHUT }, 60, 40], "3,1"],
  ["a spot before the first tile", [{ grid: SHUT }, -5, -1], "1,1"],
  ["an item not taken", [{ grid: SHUT, items: { shell: [3, 1, "bandage"] } }, 3, 1], "2,1"],
  ["a ledge", [{ grid: "TTTTT\nX.>.T\nTTTTT" }, 2, 1], "1,1"],
  ["a pit behind a ledge", [{ grid: "TTTTT\nX.>.T\nTTTTT" }, 3, 1], "1,1"],
  ["a bush without cut", [{ grid: "TTTTT\nX.C.T\nTTTTT" }, 3, 1, { abilities: [] }], "1,1"],
  ["a bush that is back", [{ grid: "TTTTT\nX.C.T\nTTTTT" }, 2, 1], "1,1"],
])("%s moves the player to where they can leave", (_, args, spot) => {
  const { at, out, repairs } = open(...args);
  expect(at).toBe(`edited,${spot}`);
  expect(out).toBe(true);
  expect(repairs).toEqual([`moved to edited,${spot}`]);
});

test("a spot with a way out is kept, whatever is in the way", () => {
  expect(open({ grid: "TTTTT\nX.C.T\nTTTTT" }, 3, 1).repairs).toEqual([]);
  const pushed = open({ grid: "TTTTTT\nX.O..T\nT....T\nTTTTTT" }, 4, 1, { boulders: [[3, 1]] });
  expect(pushed).toMatchObject({ at: "edited,4,1", repairs: [] });
});

const someone = (at: Person["at"], more: Partial<Person> = {}) => ({
  one: { at, who: "elder", dir: "down", says: [], ...more } satisfies Person,
});

test.each<[string, Partial<Person>]>([
  ["stands still", {}],
  ["looks about", { moves: { turn: ["left"] } }],
  ["wanders", { moves: { wander: 2 } }],
  ["walks a path", { moves: { path: [[3, 1]] } }],
])("the hero stays on the home of someone who %s, who steps aside", (_, more) => {
  const { at, out, repairs, state } = open({ grid: SHUT, people: someone([2, 1], more) }, 2, 1);
  expect([at, out, repairs]).toEqual(["edited,2,1", true, []]);
  expect(state.world.people.edited).toHaveLength(1);
  expect(state.world.people.edited[0].at).not.toEqual([2, 1]);
});

test("someone who lives on the safe place doesn't move it", () => {
  const safe = { zone: "edited", x: 2, y: 1 };
  const { state, repairs } = open({ grid: SHUT, people: someone([2, 1]) }, 1, 1, { safe });
  expect([state.safe, repairs]).toEqual([safe, []]);
});

test("the hero stays put when a save brings people the map didn't have yet", () => {
  // By day nobody is here. The time changes while the hero is on their spot, and then they save.
  const owl = { grid: SHUT, people: someone([2, 1], { if: { time: ["night"] } }) };
  const day = open(owl, 2, 1, { when: "day" });
  expect(day.state.world.people.edited).toEqual([]);
  const night = open(owl, 2, 1, { ...day.saved, when: "night" });
  expect([night.at, night.out, night.repairs]).toEqual(["edited,2,1", true, []]);
  expect(night.state.world.people.edited).toHaveLength(1);
  // Gone again by morning, and the hero is still there.
  const morning = open(owl, 2, 1, { ...night.saved, when: "morning" });
  expect([morning.at, morning.repairs]).toEqual(["edited,2,1", []]);
  expect(morning.state.world.people.edited).toEqual([]);

  const friend = { grid: SHUT, people: someone([2, 1], { if: { has: ["neighbour-met"] } }) };
  expect(open(friend, 1, 1).state.world.people.edited).toEqual([]);
  const met = open(friend, 1, 1, { flags: ["neighbour-met"] });
  expect(met.repairs).toEqual([]);
  expect(met.state.world.people.edited.map((who) => who.at)).toEqual([[2, 1]]);
});

test("only people who are there at the save's time and flags can be in the way", () => {
  // The person stands between the hero and the way out.
  const by = (cond: Person["if"], more: object) =>
    open({ grid: SHUT, people: someone([2, 1], { if: cond }) }, 3, 1, more);
  const time: Person["if"] = { time: ["morning", "day"] };
  const flag: Person["if"] = { not: ["neighbour-met"] };
  for (const gone of [by(time, { when: "night" }), by(flag, { flags: ["neighbour-met"] })])
    expect([gone.at, gone.repairs]).toEqual(["edited,3,1", []]);
  for (const here of [by(time, { when: "day" }), by(flag, {})])
    expect([here.at, here.out]).toEqual(["edited,1,1", true]);
});

test("a save made at night and continued by day has the daytime people", () => {
  const night = { ...staging(), when: "night" };
  const here = ({ state }: ReturnType<typeof read>) =>
    state.world.people.valley.map(({ id }) => id);
  const { people } = ZONES.valley;
  const owls = Object.keys(people).filter((id) => people[id].if?.time?.join() === "night");
  expect(owls.length).toBeGreaterThan(0);
  expect(here(read(night))).toEqual(expect.arrayContaining(owls));
  const byDay = read(night, "day");
  expect(byDay.state.when).toBe("day");
  expect(here(byDay)).toEqual(Object.keys(people).filter((id) => !owls.includes(id)));
});

test("the hero and the safe place are checked at the time given, not the save's", () => {
  // By day someone stands between the way out and both of them.
  const people = someone([2, 1], { if: { time: ["day"] } });
  const night = { when: "night", safe: { zone: "edited", x: 3, y: 1 } };
  const asSaved = open({ grid: SHUT, people }, 3, 1, night);
  expect([asSaved.at, asSaved.state.safe, asSaved.repairs]).toEqual(["edited,3,1", night.safe, []]);
  const byDay = open({ grid: SHUT, people }, 3, 1, night, "day");
  expect([byDay.at, byDay.state.safe]).toEqual(["edited,1,1", START]);
});

test("an unknown time is refused even when another is given", () => {
  expect(() => read({ version: 1, when: "noon" }, "day")).toThrow(BadSave);
});

test("a boulder pushed onto someone's home stays there", () => {
  const people = someone([3, 1]);
  const { at, repairs, state } = open({ grid: "TTTTTT\nX.O..T\nT....T\nTTTTTT", people }, 4, 1, {
    boulders: [[3, 1]],
  });
  expect([at, repairs]).toEqual(["edited,4,1", []]);
  expect(state.world.people.edited).toHaveLength(1);
  expect(state.world.people.edited[0].at).not.toEqual([3, 1]);
});

test("when the hero has to move, nobody is under them and everyone else is home", () => {
  // The pocket at the right is shut, and it is someone's home.
  const { at, repairs, state } = open({ grid: SHUT, people: someone([5, 1]) }, 5, 1);
  expect([at, repairs]).toEqual(["edited,3,1", ["moved to edited,3,1"]]);
  expect(state.world.people.edited.map((who) => who.at)).toEqual([[5, 1]]);

  // Sent to the start, where someone may live: put them there for the moment.
  const { people } = ZONES[START.zone];
  Object.assign(people, someone([START.x, START.y]));
  try {
    const lost = open({ grid: "TT\nTT", ways: {} }, 0, 0);
    expect(lost.at).toBe(keyOf(START));
    expect(personAt(lost.state.world, START)).toBeUndefined();
    expect(lost.state.world.people[START.zone].map(({ id }) => id)).toContain("one");
  } finally {
    delete people.one;
  }
});

test("an obstacle that is back under the player moves them off it", () => {
  // The second place cleared is no bush, so the zone is put back.
  const cleared = [
    [2, 1],
    [1, 1],
  ];
  const { at, repairs } = open({ grid: "TTTTT\nX.C.T\nTTTTT" }, 2, 1, { cleared });
  expect(at).toBe("edited,1,1");
  expect(repairs).toEqual(["edited put back as it started", "moved to edited,1,1"]);
});

test("with no way out at all, the player goes to the start and the zone is put back", () => {
  const grid = "TTTTTT\nT.O..T\nT.C..T\nTTTTTT";
  const moved = { boulders: [[3, 1]], cleared: [[2, 2]], taken: ["gone", "valley-lake"] };
  const home = `moved to ${keyOf(START)}`;
  const cave = open({ grid, kind: "cave", ways: {} }, 1, 1, { ...moved, lamp: true });
  expect(cave).toMatchObject({ at: keyOf(START), out: true });
  expect(cave.repairs).toEqual(["no item called gone", home, "lamp off"]);
  expect(cave.state.world.boulders).toContainEqual({ zone: "edited", x: 2, y: 1 });
  expect([...cave.state.world.cleared]).toEqual([]);
  expect(cave.saved).toEqual({ ...fresh(), taken: ["valley-lake", "gone"] });

  // Biking is fine where the player ends up, though not where they were.
  const inside = open({ grid, kind: "inside", ways: {} }, 1, 1, {
    biking: true,
    flags: ["bike"],
    boulders: [[2, 1]],
  });
  expect(inside.repairs).toEqual([home]);
  expect(inside.state.biking).toBe(true);

  // A way to a missing zone is no way out, and there may be nowhere to stand at all.
  const nowhere = {
    exit: { at: [0, 1], to: "gone/exit", front: [1, 1] },
  } satisfies ZoneFile["ways"];
  expect(open({ grid: SHUT, ways: nowhere }, 1, 1).repairs).toEqual([home]);
  expect(open({ grid: "TT\nTT", ways: {} }, 0, 0).repairs).toEqual([home]);
});

test("a save on a bike stays on it only with a bike to ride", () => {
  const load = (flags: string[]) => {
    const { state, repairs } = open({ grid: SHUT }, 2, 1, { biking: true, flags });
    return [state.biking, repairs];
  };
  expect(load([])).toEqual([false, ["off the bike"]]);
  expect(load(["bike"])).toEqual([true, []]);
  // The loan is for Cardstoke only.
  expect(load(["bike-lent"])).toEqual([false, ["off the bike"]]);
});

test("a big shut puzzle is searched once, and never picked", () => {
  // Far too many layouts to try, and a wall where the player was.
  const room = `T.O......T\n${"T..O.....T\n".repeat(6)}T........T\n${"T".repeat(10)}`;
  const { at, repairs } = open({ grid: `${"T".repeat(10)}\n${room}`, ways: {} }, 0, 1);
  expect(at).toBe(keyOf(START));
  expect(repairs).toHaveLength(2);
});

test("walled in with a puzzle too big to search, the player is moved out", () => {
  const wall = "T".repeat(43);
  const row = `T..T${".".repeat(38)}T`;
  const middle = `T..T${".".repeat(10)}O${".".repeat(27)}T`;
  const grid = [
    wall,
    `X${row.slice(1)}`,
    ...Array(8).fill(row),
    middle,
    ...Array(9).fill(row),
    wall,
  ];
  const boulders = [[14, 10]];
  const { at, out, repairs } = open({ grid: grid.join("\n") }, 20, 5, { boulders });
  expect(at).toBe("edited,2,5");
  expect(out).toBe(true);
  expect(repairs).toEqual(["moved to edited,2,5"]);
});

test("nearest asks the closest first and stops at the first yes", () => {
  const asked: string[] = [];
  const at = { zone: "valley", x: 0, y: 9 };
  const pick = nearest(newWorld(), at, (spot) => asked.push(keyOf(spot)) === 2);
  expect(asked).toHaveLength(2);
  expect(asked[0]).toBe(keyOf(nearest(newWorld(), at)!));
  expect(keyOf(pick!)).toBe(asked[1]);
  expect(nearest(newWorld(), at, () => false)).toBeUndefined();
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

test("a save by Cardstoke's gatehouse opens where it was, now that it has a door", () => {
  let tried = 0;
  for (let y = 6; y <= 11; y++)
    for (let x = 49; x <= 62; x++) {
      const at = { zone: "fold4", x, y };
      // Not the guard's tile or the item's.
      if (!canStand(newWorld(), at)) continue;
      const flags = ["badge-1", "badge-2"];
      const { state, repairs } = read({ ...fresh(), at, flags, abilities: ["light", "cut"] });
      expect([keyOf(state.at), repairs]).toEqual([keyOf(at), ["fold4 put back as it started"]]);
      tried++;
    }
  expect(tried).toBeGreaterThan(40);
});

test.each([54, 55, 56])(
  "a save in Fold 4's cut bushes, from before its boulder, moves up from %i,12",
  (x) => {
    const { state, repairs } = read({
      ...fresh(),
      at: { zone: "fold4", x, y: 12 },
      flags: ["badge-1", "badge-2"],
      abilities: ["light", "cut"],
      cleared: [54, 55, 56].map((bush) => [bush, 12]),
      boulders: [],
    });
    const up = `fold4,${x},11`;
    expect([keyOf(state.at), repairs]).toEqual([
      up,
      ["fold4 put back as it started", `moved to ${up}`],
    ]);
  },
);

/** Zones as they were before they were redrawn. A save can be on any tile of these. */
const REDRAWN: Record<string, string> = {
  valley: `
TTTTTTTTTTTTTTTTTT##########
T........>.<...#TT##.~~.####
T........>.<...#TT##.~~.####
T........#.##E##TT###YY#####
T#####vvE.......TT###YY#####
T##M##....f........~~~~r~~~T
T..p.......HHHH....~~~~r~.~T
T..p.......HHHH....~~~~@~~~T
T..p......SHDHH....~~~~rrrrT
Tpppppppppppppppppp========X
T.f.............p..~~~~~~~~T
Twwwww..........p..~~~~~~~~T
Twwwww..........p..~~~~~~~~T
Twwwwww.........p...~~~~~~.T
Twwwwww.........p..........T
TTTCTTTBBBBBBBBBp.#####sss#T
T.....TBppppppppp.#...#sss#T
T.....TBpBBBBBBBp.O...#sss#T
T.....TBpppppppBp.#...#sss#T
TTRTTTTBBBBBBBpBp.#####sss#T
T.....TBpppppppBp......sss.T
T.....TBpBBBBBBBp..........T
T.....TBppppppppp..........T
TTTTTTTTTTTTTTTTXTTTTTTTTTTT`,
  "flyleaf-home": `
########
#bV..tt#
#....tt#
#......#
#t.....#
#......#
###m####`,
  "flyleaf-lab": `
########
#Vbb.bV#
#......#
#.tttt.#
#......#
#t....t#
####m###`,
  "flyleaf-rival": `
########
#tt..bb#
#......#
#..tt..#
#..tt..#
#......#
##m#####`,
  "flyleaf-healing": `
########
#cccc.V#
#......#
#t....t#
#......#
#t....t#
####m###`,
  gusset: `
TTTTTTTTTTTTTTTTTppTTTTTTTTTTT
TTTTTTTTTTTTTTTTTppTTTTTTTTTTT
TTT..T..TT.T..T.Spp......TTTTT
TTTT.......T..f..pp.2222222.TT
TT#####...T...T..pp.2222222.TT
TT#####.T...T....pp.2222222.TT
TT#####...T...f..pp.HoHHHoH.TT
TT#####.T....T...pp.HoHDHoH.TT
TT#####....T.....pppppppp.S.TT
TT###M#S.T...T.L.pppppppp...TT
TT..ppppppppppppppp..f.T.L..TT
TT...pppppppppppppp.T....f..TT
TT##########EE####vvvv######TT
TT##########EE####....######TT
TTT........Tpp..T...T......TTT
TT..33333.f.ppT..L...11111..TT
TT..33333...pp....T..11111..TT
TT..33333...ppp......11111f.TT
TTf.HoHoH.T.ppp..f.T.HoHoH..TT
TT..HoDoHS..ppp.....SHoDoH..TT
TT.L..pppppppppppppppppp..L.TT
TT...ppppppppppppppppppp....TT
TT.T..T.T..pppppp..T..T..T..TT
TT..T..f.T..Spppp.T..f..T.T.TT
TT.T..T..T...ppp...T..T.f.T.TT
TT..T...T.....pp..T..T..T...TT
TTTTTTTTTTTTTTppTTTTTTTTTTTTTT
TTTTTTTTTTTTTTppTTTTTTTTTTTTTT`,
};
// Slow, since it reads a save on every tile.
test.each(Object.entries(REDRAWN))(
  "nobody saved in the old %s is stuck",
  (zone, grid) => {
    const tiles = grid
      .trim()
      .split("\n")
      .flatMap((row, y) => row.split("").map((tile, x) => ({ tile, at: { zone, x, y } })));
    const boulders = tiles.flatMap(({ tile, at: { x, y } }) => (tile === "O" ? [[x, y]] : []));
    for (const abilities of [[], ABILITIES]) {
      let moved = 0;
      for (const { tile, at } of tiles) {
        const { state, repairs } = read({ ...fresh(), abilities, boulders, at });
        const here = keyOf(state.at);
        expect(state.at.zone).toBe(zone);
        expect(canStand(state.world, state.at), here).toBe(true);
        expect(
          wayOut(state.world, state.at, (ability) => state.abilities.has(ability)),
          here,
        ).toBe(true);
        expect(repairs).toEqual(here === keyOf(at) ? [] : [`moved to ${here}`]);
        if (".m".includes(tile) && repairs.length) moved++;
        // Only columns were added to Gusset, so nobody who could stand there goes far.
        if (zone === "gusset" && ".fpE".includes(tile))
          expect(Math.hypot(state.at.x - at.x, state.at.y - at.y), here).toBeLessThanOrEqual(1);
      }
      // Some of the old floor is furniture or wall now.
      expect(moved).toBeGreaterThan(0);
    }
  },
  300_000,
);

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
    "calm openTests sound settings openSaves jingle random can entries motion fade screens stage room clock tapsFrom effects foot changes crowd cutscene ran leaned held stale quietUntil repeatAt still menuAt bumpedAt warned wildSteps";
  const { state } = read(fresh());
  expect(Object.keys(new Game()).sort()).toEqual(
    [...passing.split(" "), ...Object.keys(state)].sort(),
  );
});
