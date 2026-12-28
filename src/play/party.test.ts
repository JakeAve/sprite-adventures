import { expect, test } from "vite-plus/test";
import { EGG_STEPS, eggChance, layEgg } from "../creatures/breeding";
import {
  create,
  healed,
  movesAt,
  nameOf,
  statsOf,
  type Ailment,
  type Creature,
} from "../creatures/creature";
import { evolutionOf, evolved, grow } from "../creatures/growth";
import { MOVES } from "../creatures/moves";
import { expAt } from "../creatures/rules";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { STATS, STATUSES } from "../creatures/types";
import { newWorld } from "../map/rules";
import { readParty, starter, starterName } from "./party";
import { BadSave } from "./save";

const all = (value: unknown) => Object.fromEntries(STATS.map((stat) => [stat, value]));
const oakub = (level = 10) => create("oakub", level, () => 0.5);
const EXP = [10, 11].map((level) => expAt(SPECIES.oakub.curve, level));
/** One creature read from a file, and what was put right. */
const one = (change: object, base: Creature = oakub()) => {
  const { party, repairs } = readParty([{ ...base, ...change }]);
  expect(party).toHaveLength(1);
  return { ...party[0], repairs };
};

test("every creature comes back as it was, new or worn", () => {
  for (const species of Object.keys(SPECIES) as SpeciesId[])
    for (const level of [1, 16, 100]) {
      const made = create(species, level, () => 0.7);
      const worn = structuredClone(made);
      worn.hp = 1;
      worn.moves[0].uses = 0;
      worn.training = { ...worn.training, speed: 252, hp: 252, attack: 6 };
      if (level < 100) worn.exp = expAt(SPECIES[species].curve, level + 1) - 1;
      const raw: unknown[] = JSON.parse(JSON.stringify([made, worn]));
      expect(readParty(raw)).toStrictEqual({ party: [made, worn], kept: [], repairs: [] });
    }
});

test("a creature that has grown or evolved needs no repair", () => {
  // One of each curve.
  for (const species of ["pomlet", "dewmite", "oakub", "minnet"] as const) {
    const { curve } = SPECIES[species];
    const at = (level: number) => create(species, level, () => 0.5);
    for (const [from, exp, level] of [
      [1, 0, 1],
      [1, expAt(curve, 2), 2],
      [99, 1e9, 100],
      [100, 1e9, 100],
      [5, expAt(curve, 40) - expAt(curve, 5), 40],
    ]) {
      const grown = grow(at(from), exp, { speed: 3 });
      expect(grown.level).toBe(level);
      expect(grown.exp).toBeGreaterThanOrEqual(expAt(curve, level));
      if (level < 100) expect(grown.exp).toBeLessThan(expAt(curve, level + 1));
      else expect(grown.exp).toBe(expAt(curve, 100));
      expect(readParty([grown]).repairs).toEqual([]);
      const to = evolutionOf(grown, 8);
      if (to) expect(readParty([evolved(grown, to)]).repairs).toEqual([]);
    }
  }
});

test("the order of a creature’s fields means nothing", () => {
  const turned = (v: object) => Object.fromEntries(Object.entries(v).reverse());
  const made = oakub();
  const raw = turned({ ...made, hidden: turned(made.hidden), moves: made.moves.map(turned) });
  expect(readParty([raw])).toEqual({ party: [made], kept: [], repairs: [] });
});

test.each<[string, object, Partial<Creature>]>([
  ["no level, from exp", { level: undefined }, { level: 10 }],
  ["a level in words", { level: "50" }, { level: 10 }],
  ["a level that is NaN", { level: NaN, exp: EXP[1] }, { level: 11 }],
  ["no level or exp", { level: null, exp: null }, { level: 1, exp: 0 }],
  ["a level with a fraction", { level: 10.4 }, { level: 10 }],
  ["a level too low", { level: -3 }, { level: 1, exp: 8 }],
  ["a level too high", { level: 1e300 }, { level: 100, exp: 1_059_860 }],
  ["an endless level", { level: Infinity }, { level: 100 }],
  ["too little exp", { exp: 0 }, { level: 10, exp: EXP[0] }],
  ["too much exp", { exp: 1e300 }, { level: 10, exp: EXP[1] - 1 }],
  ["no exp", { exp: undefined }, { exp: EXP[0] }],
  ["no gender", { gender: undefined }, { gender: "male" }],
  ["hidden values missing", { hidden: undefined }, { hidden: all(0) as Creature["hidden"] }],
  [
    "hidden values out of range",
    { hidden: { ...all(99), hp: -1, speed: "9" } },
    { hidden: { ...all(31), hp: 0, speed: 0 } as Creature["hidden"] },
  ],
  [
    "too much training",
    { training: { ...all(0), hp: 9999, attack: -5 } },
    { training: { ...all(0), hp: 252 } as Creature["training"] },
  ],
  [
    "too much training in all",
    { training: all(252) },
    { training: { ...all(0), hp: 252, attack: 252, defense: 6 } as Creature["training"] },
  ],
  ["no moves", { moves: [] }, { moves: oakub().moves }],
  ["moves missing", { moves: undefined }, { moves: oakub().moves }],
  [
    "the same move twice",
    {
      moves: [
        { id: "button-bop", uses: 3 },
        { id: "button-bop", uses: 9 },
      ],
    },
    { moves: [{ id: "button-bop", uses: 3 }] },
  ],
  [
    "more than four moves",
    { moves: [...oakub().moves, { id: "chamomile", uses: 1 }] },
    { moves: oakub().moves },
  ],
  [
    "uses missing and out of range",
    {
      moves: [{ id: "button-bop" }, { id: "sleeves-up", uses: 1e9 }, { id: "burr-toss", uses: -1 }],
    },
    {
      moves: [
        { id: "button-bop", uses: MOVES["button-bop"].uses },
        { id: "sleeves-up", uses: MOVES["sleeves-up"].uses },
        { id: "burr-toss", uses: 0 },
      ],
    },
  ],
  ["no health", { hp: undefined }, { hp: statsOf(oakub()).hp }],
  ["health that is NaN", { hp: NaN }, { hp: statsOf(oakub()).hp }],
  ["too much health", { hp: 5000 }, { hp: statsOf(oakub()).hp }],
])("%s", (_, change, fixed) => {
  const { repairs, ...creature } = one(change);
  expect(creature).toMatchObject(fixed);
  expect(repairs.length).toBeGreaterThan(0);
});

test("moves are worked out for the level that was put right", () => {
  const { moves } = one({ level: 1e9, moves: [] });
  expect(moves.map(({ id }) => id)).toEqual(movesAt("oakub", 100));
});

test.each<[SpeciesId, unknown, Creature["gender"]]>([
  ["boltoro", "female", "male"],
  ["bellowmoo", "male", "female"],
  ["leviafold", "male", "none"],
  ["oakub", "none", "male"],
  ["oakub", "__proto__", "male"],
])("%s can’t be %s, so it is %s", (species, gender, fixed) => {
  expect(
    one(
      { gender },
      create(species, 10, () => 0.5),
    ).gender,
  ).toBe(fixed);
});

test("nobody, or nobody standing", () => {
  expect(readParty([]).party).toEqual([starter()]);
  const down = { ...oakub(), hp: 0, moves: [{ id: "button-bop" as const, uses: 0 }] };
  const { party, repairs } = readParty([down, down]);
  expect(party).toEqual([healed(down), healed(down)]);
  expect(repairs).toHaveLength(1);
  // One still standing is enough.
  expect(readParty([down, oakub()])).toEqual({ party: [down, oakub()], kept: [], repairs: [] });
});

test("a party may be empty only when told so, with nobody kept", () => {
  expect(readParty([], [], true)).toStrictEqual({ party: [], kept: [], repairs: [] });
  expect(readParty([], [oakub()], true)).toStrictEqual({
    party: [oakub()],
    kept: [],
    repairs: ["a kept creature for an empty party"],
  });
  const fainted = { ...oakub(), hp: 0 };
  expect(readParty([fainted], [], true).repairs).toEqual(["healed the party"]);
});

test("no status, or any status, is no repair", () => {
  const ailments = STATUSES.map((kind): Ailment =>
    kind === "sleep" ? { kind, turns: 2 } : { kind },
  );
  for (const status of [null, ...ailments])
    expect(one({ status })).toMatchObject({ status, repairs: [] });
  const old: unknown[] = JSON.parse(JSON.stringify([{ ...oakub(), status: undefined }]));
  expect(readParty(old)).toStrictEqual({ party: [oakub()], kept: [], repairs: [] });
});

test.each<[string, unknown, Creature["status"]]>([
  ["a status in words", "burn", null],
  ["a status with no kind", {}, null],
  ["a kind that isn’t text", { kind: 5 }, null],
  ["sleep with no turns", { kind: "sleep" }, { kind: "sleep", turns: 0 }],
  ["sleep turns in words", { kind: "sleep", turns: "2" }, { kind: "sleep", turns: 0 }],
  ["too many sleep turns", { kind: "sleep", turns: 9 }, { kind: "sleep", turns: 3 }],
  ["sleep turns below 0", { kind: "sleep", turns: -1 }, { kind: "sleep", turns: 0 }],
  ["sleep turns with a fraction", { kind: "sleep", turns: 1.4 }, { kind: "sleep", turns: 1 }],
  ["turns on a burn", { kind: "burn", turns: 2 }, { kind: "burn" }],
])("%s", (_, status, fixed) => {
  const read = one({ status });
  expect(read.status).toEqual(fixed);
  expect(read.repairs).toEqual(["status of oakub"]);
});

test("a fainted creature keeps no status", () => {
  const down = { ...oakub(), hp: 0, status: { kind: "poison" } };
  const { party, repairs } = readParty([down, oakub()]);
  expect(party[0]).toMatchObject({ hp: 0, status: null });
  expect(repairs).toEqual(["status of oakub"]);
});

test("more than six are kept", () => {
  const many = Array.from({ length: 9 }, (_, i) => oakub(i + 1));
  const first = oakub(50);
  const read = readParty(many, [first]);
  const rest = [first, ...many.slice(6)];
  expect(read).toStrictEqual({
    party: many.slice(0, 6),
    kept: rest,
    repairs: ["kept those past the sixth in the party"],
  });
  again(read);
  expect(readParty(many.slice(0, 6), rest).repairs).toEqual([]);
});

const down = (level: number) => ({ ...oakub(level), hp: 0 });
/** Reading what was put right changes nothing more. */
const again = ({ party, kept }: ReturnType<typeof readParty>) =>
  expect(readParty(party, kept)).toStrictEqual({ party, kept, repairs: [] });

test("kept creatures come back as they were, with no limit", () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ ...oakub(i + 1), name: `No. ${i}` }));
  const read = readParty([oakub()], JSON.parse(JSON.stringify(many)));
  expect(read).toStrictEqual({ party: [oakub()], kept: many, repairs: [] });
});

test("nobody kept, or nobody kept standing, is left as it is", () => {
  expect(readParty([oakub()], [])).toStrictEqual({ party: [oakub()], kept: [], repairs: [] });
  const kept = [down(3), down(4)];
  expect(readParty([oakub()], kept)).toStrictEqual({ party: [oakub()], kept, repairs: [] });
});

test("a damaged kept creature is put right like one in the party", () => {
  const read = readParty([oakub()], [{ ...oakub(), hp: 5000, name: "" }]);
  expect(read).toStrictEqual({
    party: [oakub()],
    kept: [oakub()],
    repairs: ["hp of oakub", "name of oakub"],
  });
  again(read);
});

test("an empty party takes the first kept creature, not a starter", () => {
  const read = readParty([], [oakub(20), oakub(30)]);
  expect(read).toStrictEqual({
    party: [oakub(20)],
    kept: [oakub(30)],
    repairs: ["a kept creature for an empty party"],
  });
  again(read);

  const fainted = readParty([], [down(20), down(30)]);
  expect([fainted.party, fainted.kept]).toStrictEqual([[healed(down(20))], [down(30)]]);
  again(fainted);
});

test("a fainted party is healed, and the kept are not touched", () => {
  const hurt = { ...oakub(30), hp: 1 };
  const read = readParty([down(10)], [hurt, down(20)]);
  expect(read).toStrictEqual({
    party: [healed(down(10))],
    kept: [hurt, down(20)],
    repairs: ["healed the party"],
  });
  again(read);

  // The healthy seventh goes to the kept, so the six left still need healing.
  const six = Array.from({ length: 6 }, (_, i) => down(i + 1));
  const seven = readParty([...six, oakub()]);
  expect([seven.party, seven.kept]).toStrictEqual([six.map(healed), [oakub()]]);
  again(seven);
});

const egg = (steps = 9): Creature => ({ ...oakub(1), hp: 0, egg: steps });

test.each<[string, object, number, string[]]>([
  ["is whole", {}, 9, []],
  ["is due", { egg: 0 }, 0, []],
  ["has health", { hp: 5 }, 9, ["hp of oakub"]],
  ["has no health field", { hp: undefined }, 9, ["hp of oakub"]],
  ["has a status", { status: { kind: "burn" } }, 9, ["status of oakub"]],
  ["has steps in words", { egg: "9" }, EGG_STEPS, ["egg of oakub"]],
  ["has null steps", { egg: null }, EGG_STEPS, ["egg of oakub"]],
  ["has too many steps", { egg: 1e9 }, EGG_STEPS, ["egg of oakub"]],
  ["has steps below 0", { egg: -4 }, 0, ["egg of oakub"]],
  ["has a fraction of a step", { egg: 8.6 }, 9, ["egg of oakub"]],
])("an egg that %s", (_, change, steps, repairs) => {
  const read = readParty([oakub(), { ...egg(), ...change }]);
  expect(read).toStrictEqual({ party: [oakub(), egg(steps)], kept: [], repairs });
  again(read);
});

test("every pair that can breed lays an egg that needs no repair", () => {
  const all = (Object.keys(SPECIES) as SpeciesId[]).flatMap((id) => {
    const { femaleIn8 } = SPECIES[id];
    const genders =
      femaleIn8 === null
        ? (["none"] as const)
        : (["female", "male"] as const).filter((g) => femaleIn8 !== (g === "female" ? 0 : 8));
    return genders.map((gender) => ({ ...create(id, 50, () => 0.5), gender }));
  });
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const eggs = all.flatMap((a, i) =>
    all.slice(i).flatMap((b) => (eggChance(a, b) ? [layEgg(a, b, random)] : [])),
  );
  expect(eggs.length).toBeGreaterThan(all.length);
  const read = readParty([oakub()], JSON.parse(JSON.stringify(eggs)));
  expect(read.repairs).toEqual([]);
  expect(read.kept).toEqual(eggs);
});

test("a fainted creature beside an egg is healed, and the egg stays at 0", () => {
  const read = readParty([down(10), egg()]);
  expect(read).toStrictEqual({
    party: [healed(down(10)), egg()],
    kept: [],
    repairs: ["healed the party"],
  });
  again(read);
});

const eggs = (count: number) => Array.from({ length: count }, (_, i) => egg(i + 1));
const [LENT, GIVEN] = ["kept creature", "starter"].map(
  (who) => `a ${who} for a party of only eggs`,
);

test.each<[string, Creature[], Creature[], Creature[], Creature[], string[]]>([
  ["two", eggs(2), [], [...eggs(2), starter()], [], [GIVEN]],
  [
    "two, one kept",
    eggs(2),
    [egg(), oakub(), oakub(3)],
    [...eggs(2), oakub()],
    [egg(), oakub(3)],
    [LENT],
  ],
  ["six", eggs(6), [], [...eggs(5), starter()], [egg(6)], [GIVEN]],
  ["six, only eggs kept", eggs(6), [egg()], [...eggs(5), starter()], [egg(), egg(6)], [GIVEN]],
  ["six, one kept", eggs(6), [oakub()], [...eggs(5), oakub()], [egg(6)], [LENT]],
  [
    "six, a fainted one kept",
    eggs(6),
    [down(10)],
    [...eggs(5), healed(down(10))],
    [egg(6)],
    [LENT, "healed the party"],
  ],
  [
    "six and a seventh that isn’t",
    [...eggs(6), oakub()],
    [],
    [...eggs(5), oakub()],
    [egg(6)],
    ["kept those past the sixth in the party", LENT],
  ],
  [
    "none, an egg kept first",
    [],
    [egg(), oakub()],
    [oakub()],
    [egg()],
    ["a kept creature for an empty party"],
  ],
  ["none, only eggs kept", [], eggs(2), [starter()], eggs(2), ["a starter for an empty party"]],
])("a party of only eggs: %s", (_, rawParty, rawKept, party, kept, repairs) => {
  for (const mayBeEmpty of [false, true]) {
    const read = readParty(rawParty, rawKept, mayBeEmpty);
    expect(read).toStrictEqual({ party, kept, repairs });
    again(read);
  }
});

test("extras go to the end of the kept, before the other repairs", () => {
  expect(readParty([oakub()], [oakub(2)], false, [egg()]).kept).toStrictEqual([oakub(2), egg()]);
  expect(readParty(eggs(1), [], false, [oakub(2)])).toStrictEqual({
    party: [...eggs(1), oakub(2)],
    kept: [],
    repairs: [LENT],
  });
});

test("a name is kept, and none is no repair", () => {
  const moss = { ...oakub(), name: "Moss" };
  for (const creature of [moss, oakub()])
    expect(readParty([creature])).toStrictEqual({ party: [creature], kept: [], repairs: [] });
  expect([moss, oakub(), healed(moss)].map(nameOf)).toEqual(["Moss", "Oakub", "Moss"]);
});

test.each<[string, unknown]>([
  ["null", null],
  ["a number", 5],
  ["blank", " "],
  ["a letter the font lacks", "Zoé"],
  ["too long", "Orchardrake"],
  ["too wide", "MMMMMMMMMM"],
])("a name that is %s is removed", (_, name) => {
  const read = readParty([{ ...oakub(), name }]);
  expect(read).toStrictEqual({ party: [oakub()], kept: [], repairs: ["name of oakub"] });
  again(read);
});

test("what it holds is kept, known or not, and none is no repair", () => {
  const holds = (held?: string) => readParty([{ ...oakub(), name: "Moss", held }]);
  const moss = { ...oakub(), name: "Moss" };
  expect(holds()).toStrictEqual({ party: [moss], kept: [], repairs: [] });
  const plum = { ...moss, held: "dried-plum" };
  expect(holds("dried-plum")).toStrictEqual({ party: [plum], kept: [], repairs: [] });
  for (const held of ["new-thing", "__proto__", "toString", ""])
    expect(holds(held)).toStrictEqual({
      party: [{ ...moss, held }],
      kept: [],
      repairs: [`no item called ${held}`],
    });
});

test.each([[null], [5], [true], [["whetstone"]], [{ id: "whetstone" }]])(
  "holding %j is dropped, once",
  (held) => {
    const read = readParty([{ ...oakub(), held }]);
    expect(read).toStrictEqual({ party: [oakub()], kept: [], repairs: ["held of oakub"] });
    again(read);
  },
);

/** As JSON, where `__proto__` can be a field like any other. */
const withField = (key: string, base: object) =>
  JSON.parse(JSON.stringify({ ...base, extra: 1 }).replace('"extra"', `"${key}"`)) as unknown;
const move = oakub().moves[0];
const NAMES = ["moonling", "__proto__", "constructor", "toString", ""];

test.each<[string, unknown, newer: boolean]>([
  ["null", null, false],
  ["a list", [], false],
  ["a string", "oakub", false],
  ["no species", { level: 5 }, false],
  ["a species that isn’t a name", { ...oakub(), species: ["oakub"] }, false],
  ["moves that aren’t a list", { ...oakub(), moves: "button-bop" }, false],
  ["a move that is null", { ...oakub(), moves: [null] }, false],
  ["a move with no name", { ...oakub(), moves: [{ uses: 3 }] }, false],
  ...NAMES.flatMap((name): [string, unknown, boolean][] => [
    [`species "${name}"`, { ...oakub(), species: name }, true],
    [`move "${name}"`, { ...oakub(), moves: [{ id: name, uses: 1 }] }, true],
    [`field "${name}"`, withField(name, oakub()), true],
    [`stat "${name}"`, { ...oakub(), hidden: withField(name, oakub().hidden) }, true],
    [`field of a move "${name}"`, { ...oakub(), moves: [withField(name, move)] }, true],
    [`status "${name}"`, { ...oakub(), status: { kind: name } }, true],
    [
      `field of a status "${name}"`,
      { ...oakub(), status: withField(name, { kind: "burn" }) },
      true,
    ],
  ]),
  // Past the four that are kept.
  ["a fifth move nobody knows", { ...oakub(), moves: [...oakub().moves, { id: "new" }] }, true],
])("refuses %s", (_, raw, newer) => {
  for (const [party, kept] of [
    [[oakub(), raw], []],
    [[oakub()], [oakub(), raw]],
  ]) {
    let error: unknown;
    try {
      readParty(party, kept);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(BadSave);
    expect(error).toMatchObject({ newer });
  }
});

test("anything in any field is put right for good, or refused", () => {
  let deep: unknown = 0;
  for (let i = 0; i < 100_000; i++) deep = [deep];
  const odd = [null, undefined, NaN, Infinity, -Infinity, -0, 0.5, -1, 1e300, 2 ** 53];
  const values = [...odd, "", "5", "__proto__", true, [], [[]], [null], {}, deep, [deep]];
  let kept = 0;
  const go = (raw: unknown) => {
    let read;
    try {
      read = readParty([raw, oakub()]);
    } catch (error) {
      expect(error).toBeInstanceOf(BadSave);
      return;
    }
    kept++;
    expect(read.party).toHaveLength(2);
    expect(readParty(read.party)).toEqual({ party: read.party, kept: [], repairs: [] });
    expect(JSON.parse(JSON.stringify(read.party))).toEqual(read.party);
  };
  for (const value of values) {
    go(value);
    for (const key of [...Object.keys(oakub()), "name", "egg"]) go({ ...oakub(), [key]: value });
    for (const key of ["hidden", "training"]) go({ ...oakub(), [key]: { ...all(1), hp: value } });
    go({ ...oakub(), moves: [{ ...move, uses: value }] });
    go({ ...oakub(), moves: [{ ...move, id: value }] });
    go({ ...oakub(), status: { kind: value } });
    go({ ...oakub(), status: { kind: "sleep", turns: value } });
  }
  expect(kept).toBeGreaterThan(100);
});

test("the starter is named wherever it is, and someone else when it is gone", () => {
  const made = (species: SpeciesId, change: Partial<Creature> = {}): Creature => ({
    ...create(species, 5, () => 0.5),
    ...change,
  });
  const mine = made("oakub");
  const other = made("wickling");
  const egg = made("oakub", { egg: 1 });
  const name = (
    party: Creature[],
    { kept = [] as Creature[], left = [] as Creature[], flags = ["chose-oakub"] } = {},
  ) =>
    starterName({
      world: { ...newWorld(), flags: new Set(flags) },
      party,
      kept,
      dayCare: { left: left.map((creature) => ({ creature, steps: 0 })), egg: null },
    });
  const [plain, theirs] = [nameOf(mine), nameOf(other)];
  const grown = made(SPECIES.oakub.evolves!.to as SpeciesId);
  expect(name([other, mine])).toBe(plain);
  expect(name([other, made("oakub", { name: "Pip" })])).toBe("Pip");
  expect(name([other, grown])).toBe(nameOf(grown));
  expect(name([other], { kept: [mine] })).toBe(plain);
  expect(name([other], { left: [mine] })).toBe(plain);
  expect(name([egg, other, mine])).toBe(plain);
  expect(name([egg, other])).toBe(theirs);
  expect(name([other, mine], { flags: [] })).toBe(theirs);
  expect(name([egg])).toBe("team");
});
