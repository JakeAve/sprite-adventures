import { expect, test } from "vite-plus/test";
import { EGG_STEPS, eggChance, firstStage, hatched, layEgg, raised } from "./breeding";
import { create, healed, statsOf, type Creature } from "./creature";
import { canLearn, evolved, grow } from "./growth";
import { MOVES, type MoveId } from "./moves";
import { expAt } from "./rules";
import { SPECIES, type SpeciesId } from "./species";
import { STATS, type Gender, type Stats } from "./types";

const ids = Object.keys(SPECIES) as SpeciesId[];
const COPY: MoveId = "borrowed-shape";

const make = (species: SpeciesId, gender: Gender, moves: MoveId[] = [], value = 0): Creature => ({
  ...create(species, 50, () => 0.5),
  gender,
  moves: moves.map((id) => ({ id, uses: 1 })),
  hidden: Object.fromEntries(STATS.map((stat) => [stat, value])) as Stats,
});
const prismite = (moves: MoveId[] = [COPY]) => make("prismite", "none", moves);
const gendersOf = (id: SpeciesId): Gender[] => {
  const { femaleIn8 } = SPECIES[id];
  if (femaleIn8 === null) return ["none"];
  return [
    ...(femaleIn8 > 0 ? ["female" as const] : []),
    ...(femaleIn8 < 8 ? ["male" as const] : []),
  ];
};
const movesOf = ({ moves }: Creature) => moves.map(({ id }) => id);

/** Always the same numbers for the same seed. */
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const oakub = SPECIES.oakub;
const shares = (id: SpeciesId) =>
  (SPECIES[id].eggs as readonly string[]).some((group) =>
    (oakub.eggs as readonly string[]).includes(group),
  );
const both = (id: SpeciesId) => gendersOf(id).length === 2;
const kin = ids.find((id) => id !== "oakub" && both(id) && shares(id))!;
const stranger = ids.find((id) => both(id) && SPECIES[id].eggs.length && !shares(id))!;
const noGender = ids.find(
  (id) => id !== "prismite" && SPECIES[id].femaleIn8 === null && SPECIES[id].eggs.length,
);
const byLevel = oakub.learns.map(([, move]) => move);
const taught = (Object.keys(MOVES) as MoveId[]).filter(
  (id) => id !== COPY && canLearn("oakub", id) && !byLevel.includes(id),
);

test("who can breed, and how likely", () => {
  const she = make("oakub", "female");
  const he = make("oakub", "male");
  const chances: [Creature, Creature, number][] = [
    [she, he, 50],
    [she, make(kin, "male"), 20],
    [she, make(stranger, "male"), 0],
    [she, she, 0],
    [he, he, 0],
    [he, make(kin, "male"), 0],
    [make("leviafold", "none"), make("leviafold", "none"), 0],
    [prismite(), make("leviafold", "none"), 0],
    [prismite(), prismite(), 0],
    [prismite(), he, 20],
    [prismite(), she, 20],
  ];
  for (const [a, b, chance] of chances) {
    expect(eggChance(a, b)).toBe(chance);
    expect(eggChance(b, a)).toBe(chance);
    if (!chance) expect(() => layEgg(a, b, () => 0)).toThrow(RangeError);
  }
});

test("without a gender, only Prismite will do", () => {
  expect(noGender).toBeDefined();
  const one = make(noGender!, "none");
  expect([eggChance(one, one), eggChance(one, prismite())]).toEqual([0, 20]);
});

test("an evolved one is another species than its first stage", () => {
  const grown = oakub.evolves!.to as SpeciesId;
  expect(eggChance(make("oakub", "female"), make(grown, "male"))).toBe(20);
});

test("first stages", () => {
  for (const id of ids) {
    expect(ids.some((one) => SPECIES[one].evolves?.to === firstStage(id))).toBe(false);
    const to = SPECIES[id].evolves?.to as SpeciesId | undefined;
    if (to) expect(firstStage(to)).toBe(firstStage(id));
  }
});

test("the egg is of the mother’s line, or of Prismite’s partner’s", () => {
  const last = ids.find((id) => firstStage(id) === "oakub" && !SPECIES[id].evolves)!;
  const pairs: [Creature, Creature, SpeciesId][] = [
    [make(last, "female"), make(kin, "male"), "oakub"],
    [make(kin, "female"), make(last, "male"), firstStage(kin)],
    [prismite(), make(last, "male"), "oakub"],
    [prismite(), make(last, "female"), "oakub"],
  ];
  for (const [a, b, species] of pairs) {
    expect(layEgg(a, b, () => 0.5).species).toBe(species);
    expect(layEgg(b, a, () => 0.5).species).toBe(species);
  }
});

test("three different hidden values come from the parents, each from either", () => {
  // No roll gives these two values, so each value shows where it came from.
  const [a, b] = [make("oakub", "female", [], 100), make("oakub", "male", [], 200)];
  const seen = new Set<string>();
  for (let seed = 1; seed <= 200; seed++) {
    const own = create("oakub", 1, seeded(seed)).hidden;
    const { hidden } = layEgg(a, b, seeded(seed));
    const passed = STATS.filter((stat) => hidden[stat] >= 100);
    expect(passed).toHaveLength(3);
    for (const stat of STATS)
      if (passed.includes(stat)) seen.add(`${stat} ${hidden[stat]}`);
      else expect(hidden[stat]).toBe(own[stat]);
  }
  expect(seen.size).toBe(STATS.length * 2);
});

test("moves pass in order, and each pushes out the first of four", () => {
  const first = ["button-bop", "sleeves-up"];
  const lay = (mother: MoveId[], father: MoveId[]) =>
    movesOf(layEgg(make("oakub", "female", mother), make("oakub", "male", father), () => 0.5));
  const [x, y, z] = taught;
  const [, , later, last] = byLevel;

  expect(lay([], [])).toEqual(first);
  // The father's own pass, the mother's don't.
  expect(lay([x], [y])).toEqual([...first, y]);
  // What it learns by level passes only if both know it.
  expect(lay([later], [last])).toEqual(first);
  expect(lay([later], [later, x])).toEqual([...first, x, later]);
  // One it knows already isn't added again.
  expect(lay(["button-bop"], ["button-bop"])).toEqual(first);
  expect(lay([later, last], [later, last, x, y])).toEqual([x, y, later, last]);
  expect(lay([later], [x, y, z, later])).toEqual([x, y, z, later]);
  // Never what it couldn't be taught.
  const never = (Object.keys(MOVES) as MoveId[]).find((id) => !canLearn("oakub", id))!;
  expect(lay([never], [never])).toEqual(first);

  const egg = layEgg(make("oakub", "female"), make("oakub", "male", [x]), () => 0.5);
  for (const { id, uses } of egg.moves) expect(uses).toBe(MOVES[id].uses);
});

test("with Prismite, a partner passes its own moves unless it is female", () => {
  const [x] = taught;
  const lay = (gender: Gender) =>
    movesOf(layEgg(prismite(), make("oakub", gender, [x]), () => 0.5));
  expect(lay("male")).toContain(x);
  expect(lay("female")).toEqual(["button-bop", "sleeves-up"]);
});

test("the copying move never passes", () => {
  const partner = ids.find(
    (id) => both(id) && SPECIES[id].eggs.length && canLearn(firstStage(id), COPY),
  )!;
  for (const gender of ["female", "male"] as const)
    expect(movesOf(layEgg(prismite(), make(partner, gender, [COPY]), () => 0.5))).not.toContain(
      COPY,
    );
});

test("every pair that can breed lays a valid egg, which hatches healthy", () => {
  const all = ids.flatMap((id) =>
    gendersOf(id).map((gender) => ({ ...create(id, 50, () => 0.5), gender })),
  );
  let pairs = 0;
  for (const a of all)
    for (const b of all) {
      if (!eggChance(a, b)) continue;
      pairs++;
      const egg = layEgg(a, b, seeded(pairs));
      expect(egg).toMatchObject({ level: 1, exp: 0, hp: 0, status: null, egg: EGG_STEPS });
      expect(gendersOf(egg.species)).toContain(egg.gender);
      expect(egg.moves.length).toBeGreaterThan(0);
      expect(egg.moves.length).toBeLessThanOrEqual(4);
      expect(new Set(movesOf(egg)).size).toBe(egg.moves.length);
      const out = hatched(egg);
      expect(out).not.toHaveProperty("egg");
      expect(out.hp).toBe(statsOf(out).hp);
      expect(egg.egg).toBe(EGG_STEPS);
    }
  expect(pairs).toBeGreaterThan(ids.length);
});

test("nothing gives an egg health", () => {
  const egg = layEgg(make("oakub", "female"), make("oakub", "male"), () => 0.5);
  const to = oakub.evolves!.to as SpeciesId;
  for (const after of [
    healed(egg),
    grow(egg, 5000, { hp: 9 }),
    raised(egg, 5000),
    evolved(egg, to),
  ])
    expect(after).toMatchObject({ hp: 0, status: null, egg: EGG_STEPS });
});

test("raised learns each level’s moves, drops the first of four, and doesn’t evolve", () => {
  const young = create("oakub", 5, () => 0.5);
  const worn: Creature = { ...young, hp: 3, moves: [{ id: "button-bop", uses: 2 }] };
  const before = structuredClone(worn);
  const to = (level: number) => raised(worn, expAt(oakub.curve, level) - worn.exp);

  expect(to(6)).toMatchObject({
    level: 6,
    moves: [
      { id: "button-bop", uses: 2 },
      { id: "burr-toss", uses: MOVES["burr-toss"].uses },
    ],
  });
  const old = to(100);
  expect(old).toMatchObject({ species: "oakub", level: 100 });
  expect(movesOf(old)).toEqual(byLevel.slice(-4));
  expect(statsOf(old).hp - old.hp).toBe(statsOf(worn).hp - 3);
  expect(worn).toEqual(before);

  expect(raised(worn, 1)).toEqual({ ...worn, exp: worn.exp + 1 });
  expect(raised({ ...worn, hp: 0 }, 5000).hp).toBe(0);
  expect(raised(old, 5000)).toEqual(old);
});
