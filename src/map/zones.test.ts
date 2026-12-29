import { expect, test } from "vite-plus/test";
import type { SpeciesId } from "../creatures/species";
import { GOODS } from "../items/items";
import { NAMES } from "../sheets";
import { problems } from "./check";
import { explore, roam, steps, wayOut } from "./roam";
import { keyOf, newWorld, type Ability, type Can, type World } from "./rules";
import type { Scene, Step } from "./story";
import { isTrainerId, prizeOf, titleOf, TRAINER_KINDS, type Trainer } from "./trainers";
import {
  build,
  START,
  ZONES,
  type Later,
  type Person,
  type Place,
  type ZoneFile,
  landAt,
} from "./zones";

const all: Can = () => true;
const none: Can = () => false;

test("every zone keeps the map's rules", () => {
  expect(problems(Object.keys(ZONES))).toEqual([]);
}, 180_000);

/** What the player has after each badge. Badges 5, 6 and 7 come in any order, and 5 gives nothing here. */
const FOUR: Ability[] = ["light", "cut", "push", "surf"];
const SETS: Ability[][] = [
  ...[0, 1, 2, 3, 4].map((badges) => FOUR.slice(0, badges)),
  [...FOUR, "smash"],
  [...FOUR, "whirl"],
  [...FOUR, "smash", "whirl"],
  [...FOUR, "smash", "whirl", "climb"],
];
const STARTS = new Map(
  [START, { zone: "valley", x: 8, y: 9 }].map((at): [string, Place] => [keyOf(at), at]),
);

// The time grows with the zones times these sets, and fastest with the boulders in one zone.
test.each(SETS.map((set) => ({ set, name: set.join(", ") || "nothing" })))(
  "nobody gets stuck, and every zone can be reached, with $name",
  ({ set }) => {
    const reached = new Set<string>();
    for (const start of STARTS.values()) {
      const { places, stuck } = roam(start, (ability) => set.includes(ability));
      expect(stuck).toEqual([]);
      for (const place of places) reached.add(place.split(",")[0]);
    }
    // Past the dark in Pinhole Cave, and past the bushes on Fold 4.
    const behind = [
      /^kitestring[23]/,
      ...(set.includes("light") ? [] : [/^waxham/]),
      ...(set.includes("cut") ? [] : [/^cardstoke/]),
    ];
    const open = Object.keys(ZONES).filter((id) => !behind.some((one) => one.test(id)));
    expect([...reached].sort()).toEqual(open.sort());
  },
  300_000,
);

// `explore` skips working out the steps where no boulder is in line.
test("exploring takes the same steps as asking for each one", () => {
  const states = explore([{ zone: "cave", x: 3, y: 11 }], all, "cave");
  const taken = new Set(states.flatMap((to) => to.from.map((from) => `${id(from)} ${id(to)}`)));
  const asked = states.flatMap((from) =>
    steps(from.world, from.at, all)
      .filter((to) => to.at.zone === "cave")
      .map((to) => `${id(from)} ${id(to)}`),
  );
  expect(taken).toEqual(new Set(asked));

  function id({ at, world }: { at: Place; world: World }) {
    const boulders = world.boulders.filter((b) => b.zone === "cave").map(keyOf);
    return [keyOf(at), boulders, world.cleared.has("cave,9,9")].join(" ");
  }
});

const outside = (grid: string, more: Partial<ZoneFile> = {}): ZoneFile => ({
  name: "",
  kind: "outside",
  grid,
  ...more,
});
/** Run with some zones added. */
function withZones<T>(files: Record<string, ZoneFile>, run: () => T): T {
  const before = { ...ZONES };
  Object.assign(ZONES, build(files));
  try {
    return run();
  } finally {
    for (const id of Object.keys(files)) delete ZONES[id];
    Object.assign(ZONES, before);
  }
}
const check = (files: Record<string, ZoneFile>) =>
  withZones(files, () => problems(Object.keys(files)));

const toEast = { joins: [{ side: "right", to: "east", by: 0 }] } satisfies Partial<ZoneFile>;
const toWest = { joins: [{ side: "left", to: "west", by: 0 }] } satisfies Partial<ZoneFile>;
const WEST = "TTTTTT\nT.....\nTTTTTT";
const EAST = "TTTTTT\n.....T\nTTTTTT";
/** Joined, with more of each row's outer letter, so nobody sees past the far side. */
const pair = (west: string, east = EAST) => ({
  west: outside(
    west.replace(/^./gm, (c) => c.repeat(13)),
    toEast,
  ),
  east: outside(
    east.replace(/.$/gm, (c) => c.repeat(13)),
    toWest,
  ),
});

test("a sound pair of zones has no problems", () => {
  expect(check(pair(WEST))).toEqual([]);
  // With a way round the ledge.
  const files = pair("TTTTTT\nT.v...\nT.....\nT.....\nTTTTTT", `${EAST}\nTTTTTT\nTTTTTT`);
  expect(check(files)).toEqual([]);
});

const person = (x: number, y: number, more: Partial<Person> = {}): Person => ({
  at: [x, y],
  who: "elder",
  dir: "down",
  says: [],
  ...more,
});
/** A field with a door at 2,0, so 2,1 is a landing. */
const field = (more: Partial<ZoneFile>) => ({
  a: outside("TTDTTT\nT....T\nT....T\nTTTTTT", {
    ways: { door: { at: [2, 0], to: "b/door" } },
    ...more,
  }),
  b: outside("TTDT\nT..T\nTTTT", { ways: { door: { at: [2, 0], to: "a/door" } } }),
});
const withScene = (step: Step, more: Partial<Scene> = {}) =>
  field({
    people: { al: person(1, 2) },
    scenes: {
      meet: {
        if: { not: ["neighbour-met"] },
        do: [step, { do: "set", flag: "neighbour-met" }],
        ...more,
      },
    },
  });
/** A room that you fall into at 1,1 and leave by the door at 5,0. */
const pit = (people: Record<string, Person>) => ({
  hill: outside("TT%TT\nT...T\nTTTTT", {
    ways: { hole: { at: [2, 0], to: "pit/fall", front: [2, 1] } },
  }),
  pit: outside("TTTTTDT\nT.....T\nTTTTTTT", {
    ways: { fall: { at: [1, 1], front: [1, 1] }, door: { at: [5, 0], to: "hill/hole" } },
    people,
  }),
});

test("sound zones with people, talks and scenes have no problems", () => {
  const files = pair("TTTTTTTT\nT.......\nT.......\nT.......\nTTTTTTTT", `${EAST}\nTTTTTT\nTTTTTT`);
  files.west.people = {
    owl: person(15, 2, { if: { time: ["night"] } }),
    // Leaves once the parcel is given.
    guard: person(16, 3, { if: { not: ["gentleman-parcel"] }, moves: { turn: ["up", "left"] } }),
    wanderer: person(14, 3, { moves: { wander: 2 } }),
    walker: person(13, 1, {
      moves: {
        path: [
          [16, 1],
          [16, 2],
        ],
      },
      talks: [
        { if: { has: ["neighbour-met"] }, says: [["Hello again."]] },
        {
          do: [
            { do: "turn", who: "walker", to: "hero" },
            { do: "walk", who: "walker", to: "hero" },
            { do: "give", item: "bandage", flag: "gentleman-parcel" },
          ],
        },
      ],
    }),
  };
  files.west.scenes = {
    meet: {
      if: { not: ["neighbour-met"] },
      do: [
        { do: "come", who: "owl", at: [14, 2] },
        { do: "turn", who: "owl", to: "up" },
        { do: "walk", who: "owl", to: [15, 3] },
        { do: "walk", who: "hero", to: [16, 2] },
        { do: "leave", who: "owl" },
        { do: "set", flag: "neighbour-met" },
      ],
    },
    // Turns you back every time.
    roadblock: {
      if: { not: ["gentleman-parcel"] },
      at: [[17, 1]],
      do: [{ do: "walk", who: "hero", to: [16, 1] }],
    },
  };
  expect(check(files)).toEqual([]);
  // Nobody can leave this one, whoever is there.
  const { hill, pit: hole } = pit({ owl: person(3, 1, { if: { time: ["night"] } }) });
  expect(
    check({
      hill,
      pit: { ...hole, grid: hole.grid.replace("D", "T"), ways: { fall: hole.ways!.fall } },
    }).filter((one) => one.includes("no way out")),
  ).toEqual([]);
});

/** A house with an emblem over its door, which is at 2,3. */
const emblem = (kind: "healing" | "shop", grid: string) => ({
  a: outside(grid, { ways: { door: { at: [2, 3], to: "b/door", emblem: kind } } }),
});
const inside = (grid: string, more: Partial<ZoneFile> = {}): ZoneFile => ({
  name: "",
  kind: "inside",
  room: "house",
  grid,
  ...more,
});

test("a sound room, and an emblem on a roof or a high wall, have no problems", () => {
  const signs = [
    { at: [1, 2], says: [["Books."]] },
    { at: [2, 2], says: [["A screen."]] },
  ] satisfies ZoneFile["signs"];
  const room = inside("#oP#\n####\n#bV#\n#..#\n####", { signs });
  expect(check({ a: room })).toEqual([]);
  const healing = inside("#oa#\n####\n#..#\n####", { room: "healing" });
  expect(check({ a: healing })).toEqual([]);
  const found = [
    check(emblem("healing", "T222T\nT222T\nTHHHT\nTHDHT\nT...T\nTTTTT")),
    check(emblem("shop", "T111T\nTHHHT\nTHHHT\nTHDHT\nT...T\nTTTTT")),
  ].flat();
  expect(found.filter((one) => one.includes("emblem"))).toEqual([]);
});

/** Someone at 1,2 in `field`, who looks along the row below the landing. */
const trainer = (more: Partial<Trainer> = {}, about: Partial<Person> = {}): Person =>
  person(1, 2, {
    who: "netter",
    dir: "right",
    says: [["You win."]],
    trainer: {
      id: "field-al",
      name: "Al",
      skill: "new",
      says: [["Stop."]],
      team: [{ who: "nibbin", level: 5 }],
      ...more,
    },
    ...about,
  });
const withTrainer = (...about: Parameters<typeof trainer>) =>
  field({ people: { al: trainer(...about) } });
const AL = "The trainer al at a,1,2";
const LANDING = "where the game, a way, a ledge or a waterfall puts you.";

test("a shop can only sell what has a price", () => {
  const { price } = GOODS.bandage;
  const files = withScene({ do: "shop", sells: ["capsule", "bandage"] });
  const inShop = () => check(files).filter((one) => one.includes("shop"));
  expect(inShop()).toEqual([]);
  try {
    GOODS.bandage.price = 0;
    expect(inShop()).toEqual([
      "The scene a/meet has a shop that sells bandage, which has no price.",
    ]);
  } finally {
    GOODS.bandage.price = price;
  }
});

test("sound trainers have no problems, and are known by title, prize and id", () => {
  const six = Array.from({ length: 6 }, () => ({ who: "nibbin" as const, level: 100 }));
  // The door is on an edge, which has a problem of its own.
  const wrong = (files: Record<string, ZoneFile>) =>
    check(files).filter((one) => one.includes("trainer"));
  expect(wrong(withTrainer())).toEqual([]);
  expect(wrong(withTrainer({ team: six }, { moves: { turn: ["left", "right"] } }))).toEqual([]);

  const juno = ZONES.valley.people.trainer;
  expect([titleOf(juno), prizeOf(juno)]).toEqual(["Netter Juno", 72]);
  expect([isTrainerId("valley-juno"), isTrainerId("field-al")]).toEqual([true, false]);
  expect(withZones(withTrainer(), () => isTrainerId("field-al"))).toBe(true);
  expect(Object.keys(TRAINER_KINDS).filter((who) => !NAMES.people.includes(who))).toEqual([]);
});

const door = (to: string): Partial<ZoneFile> => ({
  ways: { door: { at: [2, 0], to } },
});
/** A picture that changes after a flag. */
const changed = (more: Partial<Later>) =>
  outside("TTT\nT.T\nTTT", {
    picture: "cardstoke",
    later: [{ after: "bike", areas: [], ...more }],
  });
const BROKEN: Record<string, [files: Record<string, ZoneFile>, problem: string]> = {
  "a ragged grid": [{ a: outside("TTTT\nT.T\nTTTT") }, "a,0,1 starts a row of 3 tiles, not 4."],
  "an unknown letter": [{ a: outside("TTT\nT?T\nTTT") }, 'a,1,1 has an unknown letter, "?".'],
  "a finished zone with a tile that has no picture": [
    { a: outside("TTT\nTtT\nTTT") },
    'a cannot be drawn: No tile for "t" at column 1, row 1.',
  ],
  "a finished inside zone with no room": [
    { a: inside("###\n#.#\n###", { room: undefined }) },
    "a is inside and finished, so it needs a `room`.",
  ],
  "a room with a tile that has no picture": [
    { a: inside("###\n#.#\n#b#\n###") },
    'a cannot be drawn: No wall above "b" at column 1, row 2.',
  ],
  "a window on the edge outside": [
    { a: outside("ToT\nT.T\nTTT") },
    'a,1,0 is "o" on an edge with no join (up).',
  ],
  "a shelf with no words": [
    { a: inside("###\n#b#\n#.#\n###") },
    "The shelf at a,1,1 has no words.",
  ],
  "a sign’s talk with someone from elsewhere": [
    {
      a: inside("###\n#b#\n#.#\n###", {
        signs: [{ at: [1, 1], says: [["Hi."]], talks: [{ do: [{ do: "leave", who: "bo" }] }] }],
      }),
    },
    "A talk with the sign at a,1,1 names bo, who is not in a.",
  ],
  "a screen with no words": [
    { a: inside("###\n#V#\n#.#\n###", { signs: [{ at: [1, 1], says: [[" "]] }] }) },
    "The screen at a,1,1 has no words.",
  ],
  "an emblem that is not on a door": [
    emblem("healing", "T222T\nT222T\nTHHHT\nTHXHT\nT...T\nTTTTT"),
    'The healing emblem of a/door is on "X", not on a door.',
  ],
  "an emblem with no roof or wall behind it": [
    emblem("healing", "TTTTT\nTT.TT\nTHHHT\nTHDHT\nT...T\nTTTTT"),
    'The healing emblem of a/door is over ".", not on a wall or the last row of a roof.',
  ],
  "an emblem in the middle of a roof": [
    emblem("healing", "T222T\nT222T\nT222T\nTHDHT\nT...T\nTTTTT"),
    'The healing emblem of a/door is over "2", not on a wall or the last row of a roof.',
  ],
  "a healing house with a red roof": [
    emblem("healing", "T111T\nT111T\nTHHHT\nTHDHT\nT...T\nTTTTT"),
    "The healing emblem of a/door is under roof 1, which it never has.",
  ],
  "a tall shop with a blue roof": [
    emblem("shop", "T222T\nTHHHT\nTHHHT\nTHDHT\nT...T\nTTTTT"),
    "The shop emblem of a/door is under roof 2, which it never has.",
  ],
  "a one-way join": [
    { west: outside(WEST, toEast), east: outside(EAST) },
    "west joins east (right, by 0), but east does not join back (left, by 0).",
  ],
  "a join from a cave floor to grass": [
    (() => {
      const { west, east } = pair(WEST);
      return { west: { ...west, land: "cave" as const }, east };
    })(),
    "west joins east (right, by 0), but west is cave and east is grass.",
  ],
  "a finished cave with a tile that has no picture": [
    { a: outside("###\n#f#\n###", { kind: "cave" }) },
    'a cannot be drawn: No tile for "f" at column 1, row 1.',
  ],
  "an item on a path": [
    { a: outside("TTT\nTpT\nTTT", { items: { pebble: [1, 1, "bandage"] } }) },
    'The item pebble at a,1,1 is on "p", but it can only lie on "." or ",".',
  ],
  "an item in a room": [
    { a: inside("###\n###\n#.#\n###", { items: { pebble: [1, 2, "bandage"] } }) },
    "The item pebble at a,1,2 is in a room, where items are not drawn yet.",
  ],
  "an item in a picture": [
    {
      a: outside("TTT\nT.T\nTTT", {
        picture: "cardstoke",
        items: { pebble: [1, 1, "bandage"] },
      }),
    },
    "The item pebble at a,1,1 is in a picture, where items are not drawn yet.",
  ],
  "a change to a zone with no picture or room": [
    { a: outside("TTT\nT.T\nTTT", { later: [{ after: "bike", areas: [[1, 1, 1, 1]] }] }) },
    "a has a `later`, so it needs a `picture` or a `room`.",
  ],
  "a changed area that is off the grid": [
    { a: changed({ areas: [[1, 1, 3, 1]] }) },
    "a changes 3 by 1 tiles at 1,1 after bike, which are not all on the grid.",
  ],
  "a changed tile that is off the grid": [
    { a: changed({ tiles: [["~", 1, -1, 1, 1]] }) },
    "a changes 1 by 1 tiles at 1,-1 after bike, which are not all on the grid.",
  ],
  "a changed tile with an unknown letter": [
    { a: changed({ tiles: [["?", 1, 1, 1, 1]] }) },
    'a has an unknown letter after bike, "?".',
  ],
  "a join to nowhere": [
    { west: outside(WEST, toEast) },
    "west joins east (right, by 0), which does not exist.",
  ],
  "a join nobody can cross": [
    pair("TTTTTT\nT...TT\nTTTTTT"),
    "west joins east (right, by 0), but nobody can cross from west,17,0 or beside it.",
  ],
  "edges that repeat different tiles": [
    pair(WEST, "~~~~~~\n.....T\nTTTTTT"),
    'west joins east (right, by 0), but west,3,-13 is "T" repeated from here and "~" repeated from there.',
  ],
  "an open unjoined edge": [
    { a: outside("TTTT\nT...\nTTTT") },
    'a,3,1 is "." on an edge with no join (right).',
  ],
  "an open edge beside a join": [
    pair(`${WEST.slice(0, -6)}T.....\nT.....`, "TTTTTT\n.....T\n.....T"),
    'west,13,3 is "." on an edge with no join (down).',
  ],
  "a rock 3 tiles from a join": [
    pair("TTTTTT\nT.R...\nTTTTTT"),
    'west,14,1 has "R" within 14 tiles of the edge with east.',
  ],
  "a door with no way": [
    { a: outside("TTDT\nT..T\nTTTT") },
    'a,2,0 is "D" and needs one way, but has 0.',
  ],
  "a door to nowhere": [
    { a: outside("TTDT\nT..T\nTTTT", door("b/door")) },
    "The way a/door at a,2,0 leads to b/door, which does not exist.",
  ],
  "a way off the grid": [
    { a: outside("TTTT", { ways: { door: { at: [2, 9], to: "a/door" } } }) },
    "The way a/door at a,2,9 is off the grid.",
  ],
  "a front off the grid": [
    {
      a: outside("TTDT\nT..T\nTTTT", door("b/door")),
      b: outside("TTDT\nT..T\nTTTT", {
        ways: { door: { at: [2, 0], to: "a/door", front: [2, -5] } },
      }),
    },
    "The way a/door at a,2,0 lands on b,2,-5, where nobody can stand.",
  ],
  "a door that leads back elsewhere": [
    {
      a: outside("TTDT\nT..T\nTTTT", door("b/door")),
      b: outside("TTDT\nT..T\nTTTT", door("valley/door")),
    },
    "The way a/door at a,2,0 leads to b/door, which leads back to valley.",
  ],
  "a person in a wall with no sheet": [
    { a: outside("TTT", { people: { al: { at: [1, 0], who: "nobody", dir: "down", says: [] } } }) },
    "al at a,1,0 has no people sheet called nobody.",
  ],
  "a person off the grid": [
    { a: outside("TTT", { people: { al: { at: [1, 5], who: "elder", dir: "down", says: [] } } }) },
    "al stands on a,1,5, which nobody can walk on.",
  ],
  "a sign with no words": [{ a: outside("TTT\nTST\nT.T\nTTT") }, "The sign at a,1,1 has no words."],
  "a tree over whoever reads a sign": [
    {
      a: outside("TTTTT\nTTSTT\nT...T\nT.T.T\nT...T\nTTTTT", {
        signs: [{ at: [2, 1], says: [["Hello"]] }],
      }),
    },
    'a,2,3 is "T", which hides you when you use a,2,1.',
  ],
  "a lantern over whoever reads a sign": [
    {
      a: outside("TTTTT\nTTSTT\nT...T\nT.A.T\nT...T\nTTTTT", {
        signs: [{ at: [2, 1], says: [["Hello"]] }],
      }),
    },
    'a,2,3 is "A", which hides you when you use a,2,1.',
  ],
  "a lamp over whoever uses a counter": [
    {
      a: outside("TTTTT\nT...T\nT.c.T\nT...T\nT.L.T\nT...T\nTTTTT", {
        people: { al: { at: [2, 1], who: "elder", dir: "down", says: [["Hello"]] } },
      }),
    },
    'a,2,4 is "L", which hides you when you use a,2,2.',
  ],
  "an item id used twice": [
    { a: outside("TTT\nT.T\nTTT", { items: { "valley-lake": [1, 1, "bandage"] } }) },
    "The item valley-lake at a,1,1 has the same id as one in valley.",
  ],
  "a pit behind a one-way ledge": [
    { a: outside("TTT\nT.T\nTvT\nT.T\nTTT") },
    "a,1,3, below a ledge, has no way to walk back to a,1,1.",
  ],
  "a boulder room with no way out": [
    {
      hill: outside("TT%TT\nT...T\nTTTTT", {
        ways: { hole: { at: [2, 0], to: "pit/fall", front: [2, 1] } },
      }),
      pit: outside("TTTTT\nT.O.T\nTTTTT", { ways: { fall: { at: [1, 1], front: [1, 1] } } }),
    },
    "pit,1,1 has no way out without a push, with boulders at pit,2,1.",
  ],
  // From the right you can push it left twice, onto the only spot by the exit.
  "a boulder that can shut the way out": [
    {
      a: outside("TTTTTT\nX..O.T\nT.T..T\nT....T\nTTTTTT", {
        ways: { west: { at: [0, 1], to: "b/east", front: [1, 1] } },
      }),
      b: outside("TTTT\nT..X\nTTTT", {
        ways: { east: { at: [3, 1], to: "a/west", front: [2, 1] } },
      }),
    },
    "a,2,1 has no way out without a push, with boulders at a,1,1.",
  ],
  "healing that puts you in a wall": [
    withScene({ do: "heal", at: [0, 1] }),
    "The scene a/meet puts hero on a,0,1, which nobody can stop on.",
  ],
  "a shop with nothing to sell": [
    withScene({ do: "shop", sells: [] }),
    "The scene a/meet has a shop that sells nothing.",
  ],
  "a person who shuts a corridor at night": [
    (() => {
      const { west, east } = pair(WEST);
      return {
        west: { ...west, people: { owl: person(15, 1, { if: { time: ["night"] } }) } },
        east,
      };
    })(),
    "west,13,1 can be reached in the morning but not at night, so people can shut you in there.",
  ],
  "a person who shuts a corridor after a flag": [
    pit({ guard: person(3, 1, { if: { has: ["neighbour-met"] } }) }),
    "pit,1,1 has no way out past the people there in the morning after neighbour-met.",
  ],
  "a person who shuts a corridor after any of some flags": [
    pit({ guard: person(3, 1, { if: { any: ["neighbour-met"] } }) }),
    "pit,1,1 has no way out past the people there in the morning after neighbour-met.",
  ],
  "a person over the edge who shuts a corridor at night": [
    (() => {
      const { west, east } = pair(WEST);
      const { hill } = pit({});
      hill.ways!.hole.to = "west/fall";
      return {
        west: { ...west, ways: { fall: { at: [13, 1], front: [13, 1] } } },
        east: { ...east, people: { owl: person(0, 1, { if: { time: ["night"] } }) } },
        hill,
      };
    })(),
    "west,13,1 has no way out past the people there at night.",
  ],
  "a person below a door": [
    field({ people: { al: person(2, 1) } }),
    "al stands on a,2,1, where a way, a ledge or a waterfall puts you.",
  ],
  "boxes that open from a table": [
    { a: outside("###\n#t#\n###", { signs: [{ at: [1, 1], says: [["Hi."]], opens: "boxes" }] }) },
    "The boxes at a,1,1 open from “t”, not a screen.",
  ],
  "a person where the game starts": [
    {
      [START.zone]: outside(`${"T........T\n".repeat(9)}T........T`, {
        people: { al: person(START.x, START.y) },
      }),
    },
    `al stands on ${keyOf(START)}, where the game starts.`,
  ],
  "a path with a stop below a door": [
    field({ people: { al: person(1, 2, { moves: { path: [[2, 1]] } }) } }),
    "al walks to a,2,1, where a way, a ledge or a waterfall puts you.",
  ],
  "a path through a wall": [
    {
      a: outside("TTTTT\nT.T.T\nTTTTT", {
        people: { al: person(1, 1, { moves: { path: [[3, 1]] } }) },
      }),
    },
    "al has no way to walk from a,1,1 to a,3,1.",
  ],
  "a wanderer with no room": [
    { a: outside("TTT\nT.T\nTTT", { people: { al: person(1, 1, { moves: { wander: 2 } }) } }) },
    "al at a,1,1 has nowhere to wander.",
  ],
  "someone who comes in below a door": [
    withScene({ do: "come", who: "al", at: [2, 1] }),
    "The scene a/meet puts al on a,2,1, where a way, a ledge or a waterfall puts you.",
  ],
  "a scene walk that ends below a door": [
    withScene({ do: "walk", who: "al", to: [2, 1] }),
    "The scene a/meet puts al on a,2,1, where a way, a ledge or a waterfall puts you.",
  ],
  "a scene walk into a wall": [
    withScene({ do: "walk", who: "hero", to: [0, 0] }),
    "The scene a/meet puts hero on a,0,0, which nobody can stop on.",
  ],
  "a scene with someone from elsewhere": [
    withScene({ do: "leave", who: "bo" }),
    "The scene a/meet names bo, who is not in a.",
  ],
  "a scene walk with someone from elsewhere behind": [
    withScene({ do: "walk", who: "al", to: [3, 2], behind: ["bo"] }),
    "The scene a/meet names bo, who is not in a.",
  ],
  "a scene with a battle against someone who isn't a trainer": [
    withScene({ do: "battle", who: "al" }),
    "The scene a/meet has a battle with al, who is not a trainer.",
  ],
  "a talk that turns to nobody": [
    field({
      people: { al: person(1, 2, { talks: [{ do: [{ do: "turn", who: "al", to: "north" }] }] }) },
    }),
    "A talk with a/al names north, who is not in a.",
  ],
  "a scene that starts in a wall": [
    withScene({ do: "wait", ms: 1 }, { at: [[0, 0]] }),
    "The scene a/meet starts on a,0,0, where nobody can stand.",
  ],
  "a scene that never stops starting": [
    withScene({ do: "wait", ms: 1 }, { if: { has: ["neighbour-met"] } }),
    "The scene a/meet never sets a flag in its own `if.not`, so it would start again and again.",
  ],
  "a trainer with nobody": [withTrainer({ team: [] }), `${AL} has a team of 0, not 1 to 6.`],
  "a trainer with seven": [
    withTrainer({ team: Array.from({ length: 7 }, () => ({ who: "nibbin", level: 5 })) }),
    `${AL} has a team of 7, not 1 to 6.`,
  ],
  "a trainer’s creature with no sheet": [
    withTrainer({ team: [{ who: "nobody" as SpeciesId, level: 5 }] }),
    `${AL} has nobody, which has no sheet.`,
  ],
  ...Object.fromEntries(
    [0, 101, 2.5].map((level) => [
      `a trainer’s creature at level ${level}`,
      [withTrainer({ team: [{ who: "nibbin", level }] }), `${AL} has nibbin at level ${level}.`],
    ]),
  ),
  "an unknown kind of trainer": [
    withTrainer({}, { who: "elder" }),
    `${AL} has the sheet elder, which is not a kind of trainer.`,
  ],
  "a trainer with no words": [
    withTrainer({ says: [[" "]] }),
    `${AL} has no words for before the battle.`,
  ],
  "a trainer with no words once beaten": [
    withTrainer({}, { says: [] }),
    `${AL} has no words for once they are beaten.`,
  ],
  "a win with someone from elsewhere": [
    withTrainer({ wins: [{ do: "leave", who: "bo" }] }),
    "A win over a/al names bo, who is not in a.",
  ],
  "a win that ends in a wall": [
    withTrainer({ wins: [{ do: "walk", who: "al", to: [0, 0] }] }),
    "A win over a/al puts al on a,0,0, which nobody can stop on.",
  ],
  "a loss with someone from elsewhere": [
    withTrainer({ loses: [{ do: "leave", who: "bo" }] }),
    "A loss to a/al names bo, who is not in a.",
  ],
  "a loss that ends in a wall": [
    withTrainer({ loses: [{ do: "walk", who: "al", to: [0, 0] }] }),
    "A loss to a/al puts al on a,0,0, which nobody can stop on.",
  ],
  "a trainer id used in another zone": [
    withTrainer({ id: "valley-juno" }),
    `${AL} has the id valley-juno, which another trainer has.`,
  ],
  "a trainer id used twice in a zone": [
    field({ people: { al: trainer(), bo: trainer({}, { at: [4, 2], dir: "left" }) } }),
    `${AL} has the id field-al, which another trainer has.`,
  ],
  "a trainer id that is a flag": [
    withTrainer({ id: "neighbour-met" }),
    `${AL} has the id neighbour-met, which is a flag.`,
  ],
  "a trainer facing a wall": [
    withTrainer({}, { dir: "left" }),
    `${AL} sees nowhere that you can go.`,
  ],
  "a trainer walled in where nobody can go": [
    (() => {
      const { a, b } = withTrainer({}, { at: [1, 3] });
      return { a: { ...a, grid: "TTDTTT\nT....T\nTTTTTT\nT....T\nTTTTTT" }, b };
    })(),
    "The trainer al at a,1,3 sees nowhere that you can go.",
  ],
  "a trainer who sees below a door": [
    withTrainer({}, { at: [4, 1], dir: "left" }),
    `The trainer al at a,4,1 sees a,2,1, ${LANDING}`,
  ],
  "a trainer who turns to see below a door": [
    withTrainer({}, { at: [2, 2], moves: { turn: ["up"] } }),
    `The trainer al at a,2,2 sees a,2,1, ${LANDING}`,
  ],
  "a trainer who wanders and sees below a door": [
    withTrainer({}, { at: [2, 2], moves: { wander: 1 } }),
    `The trainer al at a,2,2 sees a,2,1, ${LANDING}`,
  ],
  "a trainer who sees below a door past a bush": [
    (() => {
      const { a, b } = withTrainer({}, { at: [4, 1], dir: "left" });
      return { a: { ...a, grid: a.grid.replace("T....T", "T..C.T") }, b };
    })(),
    `The trainer al at a,4,1 sees a,2,1, ${LANDING}`,
  ],
  "a trainer who sees where the game starts": [
    {
      [START.zone]: outside(`${"T........T\n".repeat(9)}T........T`, {
        people: { al: trainer({}, { at: [START.x - 2, START.y] }) },
      }),
    },
    `The trainer al at flyleaf,${START.x - 2},${START.y} sees ${keyOf(START)}, ${LANDING}`,
  ],
};
test.each(Object.entries(BROKEN))("%s is reported", (_, [files, problem]) => {
  expect(check(files)).toContain(problem);
});

test("a zone that does not exist is reported", () => {
  expect(problems(["nowhere"])).toEqual(["nowhere does not exist."]);
});

test("a way out is a real route to another zone", () => {
  const { west, east } = pair("TTTTTT\nT.C...\nTTTTTT");
  const files = {
    west: { ...west, items: { shell: [16, 1, "bandage"] } } satisfies ZoneFile,
    east,
    // The landing is taken up, and only reached by the hop.
    hop: outside(".>..", {
      joins: [{ side: "right", to: "east", by: -1 }],
      items: { pebble: [2, 0, "bandage"] },
    }),
    // Both edges lead back into the zone.
    loop: outside("X.X", {
      ways: {
        a: { at: [0, 0], to: "loop/b", front: [1, 0] },
        b: { at: [2, 0], to: "loop/a", front: [1, 0] },
      },
    }),
    push: outside(".O.", { joins: [{ side: "right", to: "east", by: -1 }] }),
    corner: outside("TTTT\n.O..\nT...", { joins: [{ side: "right", to: "east", by: 1 }] }),
    many: outside(`.O......\n${"..O.....\n".repeat(6)}........`),
  };
  withZones(files, () => {
    const out = (zone: string, x: number, y: number, can: Can) =>
      wayOut(newWorld(), { zone, x, y }, can);
    expect(out("west", 13, 1, none)).toBe(false);
    expect(out("west", 13, 1, all)).toBe(true);
    expect(out("west", 15, 1, none)).toBe(true);
    expect(out("hop", 0, 0, all)).toBe(false);
    expect(out("loop", 1, 0, all)).toBe(false);
    expect(out("push", 0, 0, all)).toBe(false);
    expect(out("corner", 0, 1, none)).toBe(false);
    expect(out("corner", 0, 1, all)).toBe(true);
    // Too many layouts to try them all.
    expect(out("many", 0, 0, all)).toBe(true);
    // A wall, off the grid, and no such zone.
    expect(out("west", 0, 0, all)).toBe(false);
    expect(out("west", 1.5, 99, all)).toBe(false);
    expect(out("toString", 0, 0, all)).toBe(false);

    const world = newWorld();
    wayOut(world, { zone: "west", x: 13, y: 1 }, all);
    wayOut(world, { zone: "corner", x: 0, y: 1 }, all);
    expect(world).toEqual(newWorld());
  });
});

test("the murky woods run into Fold 4, as far as the day care", () => {
  const at = (x: number, y: number) => landAt({ zone: "fold4", x, y });
  expect([at(18, 23), at(-5, 0), at(19, 19), at(16, 32)]).toEqual([
    "murk",
    "murk",
    "forest",
    "forest",
  ]);
});
