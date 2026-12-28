import { expect, test } from "vite-plus/test";
import { create, healed, statsOf, type Creature } from "./creature";
import {
  becomes,
  canLearn,
  evolutionOf,
  evolved,
  expFrom,
  grow,
  movesAtLevel,
  movesFromEvolving,
  pointsFrom,
} from "./growth";
import { SPECIES, type SpeciesId } from "./species";
import { STATS } from "./types";

const ids = Object.keys(SPECIES) as SpeciesId[];
const total = (id: SpeciesId) => STATS.reduce((sum, stat) => sum + SPECIES[id].base[stat], 0);
const make = (species: SpeciesId, level: number) => create(species, level, () => 0.5);

test("what a beaten creature is worth", () => {
  // At equal levels the ratio is 1, so this is worth × level ÷ 5, plus 1.
  for (const [sum, worth] of [
    [195, 30],
    [310, 77],
    [405, 131],
    [530, 225],
    [600, 288],
  ]) {
    const species = ids.find((id) => total(id) === sum)!;
    expect(expFrom({ species, level: 5 }, 5, 1)).toBe(worth + 1);
    expect(expFrom({ species, level: 5 }, 5, 0.5)).toBe(Math.floor(worth / 2) + 1);
  }
  // 310: worth 77, a = 154, r = 30 ÷ 25.
  expect(expFrom({ species: ids.find((id) => total(id) === 310)!, level: 10 }, 5, 1)).toBe(243);
});

test("training points go to the best stat", () => {
  for (const id of ids) {
    const [[stat, points]] = Object.entries(pointsFrom(id));
    const best = Math.max(...Object.values(SPECIES[id].base));
    expect(stat).toBe(STATS.find((s) => SPECIES[id].base[s] === best));
    expect(points).toBe(Math.min(3, Math.floor(total(id) / 170)));
  }
});

test("training stops when full, and still rises at 100", () => {
  const top = make("oakub", 100);
  const once = grow(top, 50, { hp: 8 });
  expect(once).toMatchObject({ level: 100, exp: top.exp, training: { hp: 8 } });
  expect(once.hp).toBe(statsOf(once).hp);
  expect(once.hp).toBeGreaterThan(top.hp);
  const full = grow(top, 0, { hp: 999, attack: 999, defense: 999 });
  expect(full.training).toMatchObject({ hp: 252, attack: 252, defense: 6 });
});

test("growing moves health with full health, and leaves the fainted and the moves", () => {
  const worn = { ...make("oakub", 5), hp: 3 };
  const up = grow(worn, 1000, {});
  expect(up.level).toBeGreaterThan(5);
  expect(statsOf(up).hp - up.hp).toBe(statsOf(worn).hp - 3);
  expect(up.moves).toBe(worn.moves);
  expect(worn.level).toBe(5);
  expect(grow({ ...worn, hp: 0 }, 1000, {}).hp).toBe(0);
});

test("moves at exactly a level, and from evolving", () => {
  for (const id of ids)
    for (const [level, move] of SPECIES[id].learns) {
      expect(movesAtLevel(id, level)).toContain(move);
      expect(movesAtLevel(id, level + 1)).toEqual(
        SPECIES[id].learns.filter(([at]) => at === level + 1).map(([, m]) => m),
      );
    }
  for (const id of ids) {
    const to = SPECIES[id].evolves?.to as SpeciesId | undefined;
    if (!to) continue;
    const old = SPECIES[id].learns.filter(([at]) => at <= 40).map(([, m]) => m);
    const now = SPECIES[to].learns.filter(([at]) => at <= 40).map(([, m]) => m);
    expect(movesFromEvolving(id, to, 40)).toEqual(now.filter((m) => !old.includes(m)));
  }
  expect(movesFromEvolving("linenshade", "galleghast", 38)).toEqual(["tack-and-veer"]);
});

test("Zapkin and Cobblet wait for the second gym", () => {
  for (const species of ["zapkin", "cobblet"] as const)
    for (const level of [22, 25, 100]) {
      const creature = make(species, level);
      expect(evolutionOf(creature, 0)).toBe(null);
      expect(evolutionOf(creature, 1)).toBe(null);
      // Cobblet's own level is 25.
      const ready = species === "zapkin" || level >= 25;
      expect(evolutionOf(creature, 2) !== null).toBe(ready);
    }
});

test("every level evolution keeps what is the creature's own", () => {
  for (const id of ids) {
    const evolves = SPECIES[id].evolves;
    if (!evolves) continue;
    if (!("level" in evolves)) {
      expect(evolutionOf(make(id, 100), 8)).toBe(null);
      continue;
    }
    const creature: Creature = {
      ...make(id, evolves.level),
      status: { kind: "burn" },
      name: "Moss",
      held: "whetstone",
      training: { hp: 10, attack: 20, defense: 0, spAttack: 0, spDefense: 0, speed: 0 },
    };
    expect(evolutionOf({ ...creature, level: evolves.level - 1 }, 8)).toBe(null);
    const to = evolutionOf(creature, 8)!;
    expect(to).toBe(evolves.to);
    const next = evolved(creature, to);
    const { species, hp, ...kept } = next;
    expect(species).toBe(to);
    expect(creature).toMatchObject(kept);
    expect(statsOf(next).hp - hp).toBe(statsOf(creature).hp - creature.hp);
    expect(evolved({ ...creature, hp: 1 }, to).hp).toBeGreaterThan(0);
    expect(evolved({ ...creature, hp: 0 }, to).hp).toBe(0);
  }
});

test("an item changes only its own species", () => {
  const changes = (item: string) => ids.flatMap((id) => becomes(id, item) ?? []);
  expect([changes("moss-lump"), changes("storm-glass")]).toEqual([["morelisk"], ["zapthorn"]]);
  expect([becomes("ringcap", "moss-lump"), changes("bandage")]).toEqual(["morelisk", []]);
});

test("a disc's move needs its type, in the species or in its own moves", () => {
  expect(ids.filter((id) => canLearn(id, "broom-swat"))).toHaveLength(77);
  expect(ids.filter((id) => canLearn(id, "geode-gleam"))).toHaveLength(19);
  // Oakub is grass, with a normal move. Prismite is rock, and its one move is no rock move.
  expect(canLearn("oakub", "broom-swat")).toBe(true);
  expect(canLearn("oakub", "geode-gleam")).toBe(false);
  expect(canLearn("prismite", "geode-gleam")).toBe(true);
});

test("what it holds stays as it grows and heals", () => {
  const held = "new-thing";
  const creature: Creature = { ...make("oakub", 5), hp: 1, held };
  expect([grow(creature, 5000, {}).held, healed(creature).held]).toEqual([held, held]);
});
