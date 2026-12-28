import { expect, test } from "vite-plus/test";
import { MOVES } from "./moves";
import { SPECIES } from "./species";
import { SPECIES_A } from "./species-a";
import { SPECIES_B } from "./species-b";
import { SPECIES_C } from "./species-c";
import { SPECIES_D } from "./species-d";
import { SPECIES_E } from "./species-e";
import { STATS, type Curve, type Species, type Stat, type Stats, type Type } from "./types";

/** From the approved roster. */
const ROSTER: [no: number, name: string, ...types: Type[]][] = [
  [1, "Oakub", "grass"],
  [2, "Bruinut", "grass"],
  [3, "Grizzloak", "grass", "ground"],
  [4, "Wickling", "fire"],
  [5, "Glowhorl", "fire"],
  [6, "Volconch", "fire", "rock"],
  [7, "Stillet", "water"],
  [8, "Wadelle", "water", "flying"],
  [9, "Brollern", "water", "flying"],
  [10, "Leviafold", "psychic", "flying"],
  [11, "Shearial", "fire", "steel"],
  [12, "Harebinger", "electric"],
  [13, "Dialith", "rock", "fire"],
  [14, "Lanternoct", "ghost", "flying"],
  [15, "Snippet", "psychic", "normal"],
  [16, "Pomlet", "normal", "flying"],
  [17, "Pommartin", "normal", "flying"],
  [18, "Orchardrake", "normal", "flying"],
  [19, "Nibbin", "normal"],
  [20, "Hoardle", "normal"],
  [21, "Inchlet", "bug"],
  [22, "Cocoil", "bug"],
  [23, "Quiltwing", "bug", "flying"],
  [24, "Dewmite", "bug", "poison"],
  [25, "Webwick", "bug", "poison"],
  [26, "Puffseed", "grass", "flying"],
  [27, "Galeclock", "grass", "flying"],
  [28, "Flitmouse", "poison", "flying"],
  [29, "Gloambat", "poison", "flying"],
  [30, "Cobblet", "rock", "ground"],
  [31, "Zapkin", "electric"],
  [32, "Minnet", "water"],
  [33, "Minnarch", "water"],
  [34, "Cobblock", "rock", "ground"],
  [35, "Zapquill", "electric"],
  [36, "Woolt", "normal"],
  [37, "Ramskein", "normal"],
  [38, "Dozebell", "normal"],
  [39, "Mewsli", "normal"],
  [40, "Gulpet", "water", "poison"],
  [41, "Carboyle", "water", "poison"],
  [42, "Muddlet", "water", "ground"],
  [43, "Deltoad", "water", "ground"],
  [44, "Toadstub", "grass", "poison"],
  [45, "Ringcap", "grass", "poison"],
  [46, "Morelisk", "grass", "poison"],
  [47, "Boo-let", "ghost"],
  [48, "Linenshade", "ghost"],
  [49, "Galleghast", "ghost"],
  [50, "Mothball", "bug"],
  [51, "Snoutruff", "ground"],
  [52, "Tillusk", "ground"],
  [53, "Kettlit", "fire"],
  [54, "Mulltide", "fire", "water"],
  [55, "Thinklet", "psychic"],
  [56, "Quillmind", "psychic", "flying"],
  [57, "Cragant", "bug", "rock"],
  [58, "Twiggard", "grass"],
  [59, "Cobblossus", "rock", "ground"],
  [60, "Zapthorn", "electric"],
  [61, "Scrappup", "fighting"],
  [62, "Boxhound", "fighting"],
  [63, "Mantiskick", "fighting", "bug"],
  [64, "Sumole", "fighting", "ground"],
  [65, "Tinpan", "steel"],
  [66, "Anvilodon", "steel", "rock"],
  [67, "Magpike", "steel", "flying"],
  [68, "Sootkit", "dark"],
  [69, "Smogre", "dark", "fire"],
  [70, "Pilfer", "dark", "normal"],
  [71, "Brinepod", "water", "rock"],
  [72, "Reefort", "water", "rock"],
  [73, "Kitefin", "water", "flying"],
  [74, "Inkwell", "water", "dark"],
  [75, "Siltlure", "ground", "water"],
  [76, "Cactot", "grass", "fighting"],
  [77, "Dunehopper", "ground", "flying"],
  [78, "Dunewing", "ground", "flying"],
  [79, "Prismite", "psychic", "rock"],
  [80, "Voltide", "electric", "water"],
  [81, "Fumox", "poison"],
  [82, "Loomoth", "bug", "psychic"],
  [83, "Flurrit", "ice"],
  [84, "Rimestag", "ice"],
  [85, "Sorbear", "ice", "water"],
  [86, "Hailstork", "ice", "flying"],
  [87, "Frostwisp", "ice", "ghost"],
  [88, "Ribbling", "dragon"],
  [89, "Ribbonaga", "dragon"],
  [90, "Festivern", "dragon", "flying"],
  [91, "Kilnewt", "dragon", "fire"],
  [92, "Stegleaf", "rock", "grass"],
  [93, "Amberfly", "rock", "bug"],
  [94, "Mimicoffer", "dark", "steel"],
  [95, "Baskwraith", "ghost", "grass"],
  [96, "Gongoose", "steel", "fighting"],
  [97, "Bellowmoo", "normal"],
  [98, "Sludgeon", "poison", "water"],
  [99, "Orrery", "psychic", "steel"],
  [100, "Boltoro", "electric", "ground"],
  [101, "Filamite", "bug", "electric"],
  [102, "Dustkit", "normal"],
  [103, "Lopdust", "normal"],
  [104, "Drifthare", "normal", "fighting"],
  [105, "Thimbuzz", "bug"],
  [106, "Queenpin", "bug"],
];

/** One row for each line, in the order it evolves. The best stat is given once if it never changes. */
const LINES: [
  numbers: number[],
  totals: number[],
  curve: Curve,
  femaleIn8: number | null,
  eggs: string[],
  evolves: (number | string)[],
  best: (Stat | "even")[],
][] = [
  [[1, 2, 3], [310, 405, 530], "mediumSlow", 1, ["beast", "plant"], [16, 34], ["attack"]],
  [[4, 5, 6], [310, 405, 530], "mediumSlow", 1, ["shell"], [17, 35], ["spAttack"]],
  [[7, 8, 9], [310, 405, 530], "mediumSlow", 1, ["sky", "fish"], [16, 36], ["speed"]],
  [[10], [680], "slow", null, [], [], ["spDefense"]],
  [[11], [680], "slow", null, [], [], ["attack"]],
  [[12], [580], "slow", null, [], [], ["speed"]],
  [[13], [580], "slow", null, [], [], ["attack"]],
  [[14], [580], "slow", null, [], [], ["spAttack"]],
  [[15], [600], "slow", null, [], [], ["even"]],
  [[16, 17, 18], [250, 350, 480], "medium", 4, ["sky"], [17, 34], ["speed"]],
  [[19, 20], [250, 415], "medium", 4, ["beast"], [18], ["speed"]],
  [[21, 22, 23], [195, 210, 395], "medium", 4, ["bug"], [7, 11], ["hp", "hp", "spAttack"]],
  [[24, 25], [250, 395], "fast", 4, ["bug"], [22], ["attack"]],
  [[26, 27], [250, 440], "mediumSlow", 4, ["plant"], [24], ["speed"]],
  [[28, 29], [245, 455], "medium", 4, ["sky"], [22], ["speed"]],
  [[30, 34, 59], [300, 390, 495], "mediumSlow", 4, ["stone"], [25, 40], ["defense"]],
  [[31, 35, 60], [290, 400, 510], "medium", 4, ["beast"], [22, "storm-glass"], ["speed"]],
  [[32, 33], [210, 480], "slow", 4, ["fish"], [20], ["speed", "attack"]],
  [[36, 37], [280, 470], "medium", 6, ["beast"], [26], ["defense"]],
  [[38], [530], "slow", 4, ["beast"], [], ["hp"]],
  [[39], [440], "medium", 6, ["beast"], [], ["speed"]],
  [[40, 41], [335, 505], "slow", 4, ["fish"], [30], ["spDefense"]],
  [[42, 43], [215, 430], "medium", 4, ["fish"], [20], ["hp"]],
  [[44, 45, 46], [300, 395, 490], "mediumSlow", 4, ["plant"], [21, "moss-lump"], ["spAttack"]],
  [[47, 48, 49], [310, 405, 500], "mediumSlow", 4, ["spirit"], [25, 38], ["spAttack"]],
  [[50], [400], "fast", 4, ["bug"], [], ["spDefense"]],
  [[51, 52], [290, 450], "medium", 4, ["beast"], [28], ["attack"]],
  [[53, 54], [310, 490], "medium", 4, ["scaled"], [30], ["spAttack"]],
  [[55, 56], [300, 480], "mediumSlow", 4, ["sky"], [28], ["spAttack"]],
  [[57], [500], "slow", 4, ["bug", "stone"], [], ["defense"]],
  [[58], [410], "medium", 4, ["plant"], [], ["attack"]],
  [[79], [300], "medium", null, ["any"], [], ["even"]],
  [[61, 62], [300, 470], "medium", 2, ["beast"], [32], ["attack"]],
  [[63], [490], "medium", 4, ["bug"], [], ["attack"]],
  [[64], [465], "medium", 2, ["beast", "folk"], [], ["hp"]],
  [[65, 66], [320, 500], "slow", 4, ["shell", "scaled"], [35], ["defense"]],
  [[67], [465], "slow", 4, ["sky"], [], ["speed"]],
  [[68, 69], [320, 490], "slow", 4, ["beast"], [33], ["spAttack"]],
  [[70], [450], "fast", 4, ["beast"], [], ["speed"]],
  [[71, 72], [305, 480], "slow", 4, ["shell"], [34], ["defense"]],
  [[73], [470], "slow", 4, ["fish", "sky"], [], ["spDefense"]],
  [[74], [480], "medium", 4, ["fish", "shell"], [], ["spAttack"]],
  [[75], [455], "medium", 4, ["fish"], [], ["hp"]],
  [[76], [460], "mediumSlow", 4, ["plant", "folk"], [], ["attack"]],
  [[77, 78], [300, 460], "medium", 4, ["beast"], [30], ["speed"]],
  [[80], [480], "medium", 4, ["fish"], [], ["spAttack"]],
  [[81], [465], "medium", 4, ["plant", "spirit"], [], ["hp"]],
  [[82], [460], "medium", 4, ["bug"], [], ["spAttack"]],
  [[83, 84], [310, 490], "mediumSlow", 4, ["beast"], [40], ["speed"]],
  [[85], [490], "slow", 4, ["beast", "fish"], [], ["hp"]],
  [[86], [490], "slow", 4, ["sky"], [], ["attack"]],
  [[87], [480], "medium", 4, ["spirit"], [], ["spAttack"]],
  [[88, 89, 90], [300, 420, 600], "slow", 4, ["scaled"], [30, 55], ["attack"]],
  [[91], [500], "slow", 4, ["scaled"], [], ["spAttack"]],
  [[92], [495], "slow", 1, ["scaled", "plant"], [], ["defense"]],
  [[93], [495], "slow", 1, ["bug", "stone"], [], ["speed"]],
  [[94], [485], "slow", null, ["stone"], [], ["defense"]],
  [[95], [485], "medium", 4, ["spirit", "plant"], [], ["spDefense"]],
  [[96], [490], "medium", 4, ["sky", "folk"], [], ["defense"]],
  [[97], [490], "slow", 8, ["beast"], [], ["hp"]],
  [[98], [475], "medium", 4, ["fish"], [], ["hp"]],
  [[99], [500], "slow", null, ["stone"], [], ["spAttack"]],
  [[100], [540], "slow", 0, ["beast"], [], ["attack"]],
  [[101], [390], "medium", 4, ["bug"], [], ["spAttack"]],
  [[102, 103, 104], [255, 365, 490], "medium", 4, ["beast"], [18, 34], ["attack"]],
  [[105, 106], [230, 400], "medium", 8, ["bug"], [12], ["spAttack"]],
];

const species = Object.entries(SPECIES);
const byNo = new Map(species.map(([id, one]) => [one.no, { id, ...one }]));
const total = (base: Stats) => STATS.reduce((sum, stat) => sum + base[stat], 0);
const highest = (base: Stats) => Math.max(...STATS.map((stat) => base[stat]));
const bestOf = (base: Stats) => STATS.filter((stat) => base[stat] === highest(base));

test("no creature is lost in the join", () => {
  const files = [SPECIES_A, SPECIES_B, SPECIES_C, SPECIES_D, SPECIES_E].flatMap((file) =>
    Object.keys(file),
  );
  expect(new Set(files).size).toBe(files.length);
  expect(Object.keys(SPECIES)).toEqual(files);
  expect(files).toHaveLength(ROSTER.length);
});

test("numbers, names and types match the roster", () => {
  const found = species.map(([, { no, name, types }]) => [no, name, ...types]);
  expect(found.sort((a, b) => Number(a[0]) - Number(b[0]))).toEqual(ROSTER);
  for (const [id, { name }] of species) expect(id).toBe(name.toLowerCase());
});

test("every creature is in one line", () => {
  const numbers = LINES.flatMap(([numbers]) => numbers).sort((a, b) => a - b);
  expect(numbers).toEqual(ROSTER.map(([no]) => no));
});

test.each(LINES)(
  "line %j matches the table",
  (numbers, totals, curve, femaleIn8, eggs, by, best) => {
    numbers.forEach((no, i) => {
      const one = byNo.get(no)!;
      expect(one).toMatchObject({ curve, femaleIn8 });
      expect(one.eggs).toEqual(eggs);
      expect(Math.abs(total(one.base) - totals[i])).toBeLessThanOrEqual(10);

      const step = by[i];
      const to = byNo.get(numbers[i + 1])?.id;
      expect(one.evolves).toEqual(
        to && (typeof step === "number" ? { to, level: step } : { to, item: step }),
      );

      const stat = best[i] ?? best[0];
      const values = STATS.map((stat) => one.base[stat]);
      expect(Math.min(...values)).toBeGreaterThanOrEqual(20);
      expect(Math.max(...values)).toBeLessThanOrEqual(160);
      if (stat === "even") {
        expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(15);
        expect(new Set(values).size).toBeGreaterThan(1);
      } else {
        expect(bestOf(one.base)).toEqual([stat]);
        expect(one.base[stat]).toBeGreaterThanOrEqual((1.2 * total(one.base)) / 6);
      }
    });
  },
);

const evolving = species.filter(([, one]) => one.evolves);

test.each(evolving)("%s evolves into something better", (id, one) => {
  const seen = [id];
  for (let at: Species | undefined = one; at?.evolves; at = SPECIES[at.evolves.to as never]) {
    expect(Object.keys(SPECIES)).toContain(at.evolves.to);
    expect(seen).not.toContain(at.evolves.to);
    seen.push(at.evolves.to);
  }

  const next: Species = SPECIES[seen[1] as never];
  const { curve, femaleIn8, eggs } = one;
  expect(next).toMatchObject({ curve, femaleIn8, eggs });
  expect(total(next.base)).toBeGreaterThanOrEqual(total(one.base));
  const [best] = bestOf(one.base);
  if (bestOf(next.base).includes(best)) {
    expect(next.base[best]).toBeGreaterThanOrEqual(one.base[best]);
  }

  const until = one.evolves && "level" in one.evolves ? one.evolves.level : 100;
  const kept = one.learns.filter(([level]) => level <= until);
  expect(next.learns).toEqual(expect.arrayContaining(kept));
});

test.each(species)("%s learns moves in order", (id, { learns }) => {
  const levels = learns.map(([level]) => level);
  expect(levels).toEqual([...levels].sort((a, b) => a - b));
  expect(levels[0]).toBe(1);
  expect(levels.at(-1)).toBeLessThanOrEqual(100);
  expect(levels.every(Number.isInteger)).toBe(true);
  expect(new Set(learns.map(([, move]) => move)).size).toBe(learns.length);

  const hits = learns.some(([level, move]) => level <= 5 && MOVES[move].power !== null);
  expect(hits).toBe(id !== "prismite");
});

test("every move is learned by someone", () => {
  const learned = new Set(species.flatMap(([, { learns }]) => learns.map(([, move]) => move)));
  expect([...learned].sort()).toEqual(Object.keys(MOVES).sort());
});
