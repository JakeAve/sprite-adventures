import { expect, test } from "vite-plus/test";
import type { SpeciesId } from "../creatures/species";
import { problems } from "./check";
import { chanceOf, groundAt, homesOf, meet, type Ground, type Wild } from "./encounters";
import { newWorld } from "./rules";
import { build, ZONES, type Place, type ZoneFile } from "./zones";

/** Steps enough for the best chance there is. */
const LONG = 14;
/** Gives these numbers in turn, and throws if asked for more. */
const from = (...left: number[]) => {
  const random = () => {
    if (!left.length) throw new Error("Out of numbers");
    return left.shift()!;
  };
  return { random, left };
};

const inValley = (x: number, y: number): Place => ({ zone: "valley", x, y });
const inCave = (x: number, y: number): Place => ({ zone: "cave", x, y });
const GRASS = inValley(1, 11);
const LAKE = inValley(20, 11);

test.each<[string, Place, Ground | null]>([
  ["tall grass", GRASS, "grass"],
  ["plain ground outside", inValley(8, 9), null],
  ["a lake", LAKE, "water"],
  ["a cave floor", inCave(2, 2), "cave"],
  ["ice in a cave", inCave(6, 2), "cave"],
  ["a cave’s mat", inCave(3, 12), null],
  ["a warp panel", inCave(14, 1), null],
  ["a cave wall", inCave(0, 0), null],
  ["a floor indoors", { zone: "room", x: 4, y: 6 }, null],
])("%s", (_, at, ground) => {
  expect(groundAt(newWorld(), at)).toBe(ground);
});

const wild = (more: Partial<Wild> = {}): Wild => ({
  who: "nibbin",
  levels: [2, 4],
  chance: 100,
  ...more,
});
function withZone<T>(file: Partial<ZoneFile>, run: () => T): T {
  Object.assign(
    ZONES,
    build({ field: { name: "", kind: "outside", grid: "TTT\nTwT\nTTT", ...file } }),
  );
  try {
    return run();
  } finally {
    delete ZONES.field;
  }
}

test("draws whether, who and the level, in that order", () => {
  const grass = [
    wild({ chance: 30 }),
    wild({ who: "pomlet", chance: 70, levels: [5, 7], when: ["morning"] }),
    wild({ who: "dewmite", chance: 70, when: ["day", "night"] }),
  ];
  withZone({ wild: { grass } }, () => {
    const at = { zone: "field", x: 1, y: 1 };
    const met = (when: "morning" | "night", ...draws: number[]) => {
      const { random, left } = from(...draws);
      const found = meet(newWorld(), at, when, random, LONG);
      expect(left).toEqual([]);
      return found && [found.who, found.level];
    };
    expect(met("morning", 0.2)).toBeNull();
    expect(met("morning", 0.199, 0.299, 0)).toEqual(["nibbin", 2]);
    expect(met("morning", 0, 0.3, 0)).toEqual(["pomlet", 5]);
    expect(met("morning", 0, 0.999, 0.999)).toEqual(["pomlet", 7]);
    expect(met("night", 0, 0.3, 0.5)).toEqual(["dewmite", 3]);
  });
});

test("each ground has its own rate, and ground with no table draws nothing", () => {
  const meets = (at: Place, rate: number) =>
    meet(newWorld(), at, "day", from(rate, 0, 0).random, LONG) !== null;
  expect([meets(inCave(2, 2), 0.119), meets(inCave(2, 2), 0.12)]).toEqual([true, false]);
  expect([meets(LAKE, 0.079), meets(LAKE, 0.08)]).toEqual([true, false]);
  expect(meet(newWorld(), inValley(8, 9), "day", from().random, LONG)).toBeNull();
  const { wild: tables } = ZONES.fold1;
  const cast = (rate: number) =>
    meet(newWorld(), { zone: "fold1", x: 5, y: 16 }, "day", from(rate, 0, 0.99).random, 0, "rod");
  expect(tables.water).toBeUndefined();
  expect([cast(0.49), cast(0.5)]).toEqual([{ who: "minnet", level: 5 }, null]);
  withZone({}, () =>
    expect(meet(newWorld(), { zone: "field", x: 1, y: 1 }, "day", from().random, LONG)).toBeNull(),
  );
});

test("four safe steps, then more likely with each, up to twice the old rate", () => {
  const over = (ground: Ground) =>
    [0, 1, 4, 5, 9, 14, 99].map((n) => +chanceOf(ground, n).toFixed(1));
  expect(over("grass")).toEqual([0, 0, 0, 2, 10, 20, 20]);
  expect(over("cave")).toEqual([0, 0, 0, 1.2, 6, 12, 12]);
  expect(over("water")).toEqual([0, 0, 0, 0.8, 4, 8, 8]);
  expect(over("rod")).toEqual([50, 50, 50, 50, 50, 50, 50]);
});

test("a room with a cave table has cave ground on its floor, and a plain house doesn’t", () => {
  const tower: Partial<ZoneFile> = {
    kind: "inside",
    room: "house",
    grid: "####\n####\n#xu#\n#.m#",
    wild: { cave: [wild()] },
  };
  withZone(tower, () => {
    const on = (x: number, y: number) => groundAt(newWorld(), { zone: "field", x, y });
    expect([on(1, 2), on(1, 3), on(2, 2), on(2, 3)]).toEqual(["cave", "cave", null, null]);
  });
  const house = { zone: "fold2-papermaker", x: 5, y: 5 };
  expect(meet(newWorld(), house, "night", from().random, LONG)).toBeNull();
});

test("filamites are out on Fold 2 at night only", () => {
  expect(homesOf("filamite")).toEqual([{ zone: "fold2", ground: "grass", when: ["night"] }]);
});

test.each(["dustkit", "lopdust", "drifthare"] as const)("%s lives nowhere in the wild", (id) => {
  expect(homesOf(id)).toEqual([]);
});

test("thimbuzzes are out on Fold 3 and in Pulpwood by day only", () => {
  expect(homesOf("thimbuzz")).toEqual([
    { zone: "fold3", ground: "grass", when: ["day"] },
    { zone: "pulpwood", ground: "grass", when: ["day"] },
  ]);
});

test("prismites live on Fold 4 at any time, and nowhere else", () => {
  expect(homesOf("prismite")).toEqual([
    { zone: "fold4", ground: "grass", when: ["morning", "day", "night"] },
  ]);
});

test("a species lives where the tables have it, with its times joined", () => {
  expect(homesOf("cobblet")).toEqual(
    ["cave", "kitestring", "pinhole", "pinholedark"].map((zone) => ({
      zone,
      ground: "cave",
      when: ["morning", "day", "night"],
    })),
  );
  const pomlet = homesOf("pomlet");
  expect(pomlet.map(({ zone }) => zone).sort()).toEqual(["fold1", "fold2", "valley"]);
  for (const { ground, when } of pomlet) expect([ground, when]).toEqual(["grass", ["morning"]]);
  expect(homesOf("oakub")).toEqual([]);
  withZone({ wild: { grass: [wild({ who: "oakub" })], water: [wild({ who: "oakub" })] } }, () =>
    expect(homesOf("oakub")).toEqual(
      ["grass", "water"].map((ground) => ({
        zone: "field",
        ground,
        when: ["morning", "day", "night"],
      })),
    ),
  );
});

test.each<[string, Partial<Record<Ground, Wild[]>>, string]>([
  [
    "no sheet",
    { grass: [wild({ who: "nobody" as SpeciesId })] },
    "The grass table of field has nobody, which has no sheet.",
  ],
  ...(
    [
      [0, 4],
      [2, 101],
      [4, 2],
      [2.5, 4],
    ] as const
  ).map(([low, high]): [string, { grass: Wild[] }, string] => [
    `levels ${low} to ${high}`,
    { grass: [wild({ levels: [low, high] })] },
    `The grass table of field has nibbin at levels ${low} to ${high}.`,
  ]),
  ...[0, -5, 33.5].map((chance): [string, { grass: Wild[] }, string] => [
    `a chance of ${chance}`,
    { grass: [wild({ chance: 100 - chance }), wild({ chance })] },
    `The grass table of field gives nibbin a chance of ${chance}, not a whole number above 0.`,
  ]),
  [
    "a time that doesn’t reach 100",
    { grass: [wild({ chance: 50 }), wild({ chance: 50, when: ["morning", "day"] })] },
    "The grass table of field adds up to 50 in the night, not 100.",
  ],
  [
    "ground the zone lacks",
    { water: [wild()] },
    "The water table of field is for ground the zone doesn’t have.",
  ],
  [
    "a cave table outside",
    { cave: [wild()] },
    "The cave table of field is for ground the zone doesn’t have.",
  ],
  [
    "a rod table with no water",
    { rod: [wild()] },
    "The rod table of field is for ground the zone doesn’t have.",
  ],
])("%s is reported", (_, tables, problem) => {
  withZone({ wild: tables }, () => expect(problems(["field"])).toContain(problem));
});
