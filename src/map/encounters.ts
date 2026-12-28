import type { SpeciesId } from "../creatures/species";
import type { Random } from "../creatures/types";
import { NAMES } from "../sheets";
import type { When } from "./draw";
import { isSurfing, isTallGrass, newWorld, tileAt, WALK, type World } from "./rules";
import { ZONES, type Place, type Zone, type ZoneId } from "./zones";

export type Ground = "grass" | "cave" | "water" | "rod";
export type Wild = {
  who: SpeciesId;
  levels: [low: number, high: number];
  /** A percentage. Everything out at one time of day adds up to 100. */
  chance: number;
  /** Left out, it is always there. */
  when?: When[];
};

/** The most often a step meets something, as a percentage. */
const MOST = { grass: 20, cave: 12, water: 8 };
/** A cast of the rod meets something this often, however long you waited. */
const ROD = 50;
/** Steps that never meet anything, then steps until it is as likely as it gets. */
const SAFE = 4;
const CLIMB = 10;
/** How likely this step is to meet something, the `steps`th on wild ground since the last battle. */
export const chanceOf = (ground: Ground, steps: number): number =>
  ground === "rod" ? ROD : (MOST[ground] * Math.min(CLIMB, Math.max(0, steps - SAFE))) / CLIMB;

const TIMES: When[] = ["morning", "day", "night"];

const out = (table: Wild[], when: When) =>
  table.filter((wild) => wild.when?.includes(when) ?? true);

/** A zone with a `cave` table has cave ground on every floor tile, even if it is a tower. */
export function groundAt(world: World, at: Place): Ground | null {
  if (isSurfing(world, at)) return "water";
  if (isTallGrass(world, at)) return "grass";
  return ZONES[at.zone].wild.cave && WALK.includes(tileAt(world, at)) ? "cave" : null;
}

/**
 * What a step onto this place meets, if anything, or a cast into it with `rod` as the ground. `steps`
 * is as for `chanceOf`. Draws whether, then who, then the level.
 */
export function meet(
  world: World,
  at: Place,
  when: When,
  random: Random,
  steps: number,
  ground: Ground | null = groundAt(world, at),
): { who: SpeciesId; level: number } | null {
  const table = ground && ZONES[at.zone].wild[ground];
  if (!table || random() * 100 >= chanceOf(ground, steps)) return null;
  let left = random() * 100;
  const found = out(table, when).find(({ chance }) => (left -= chance) < 0);
  if (!found) return null;
  const [low, high] = found.levels;
  return { who: found.who, level: low + Math.floor(random() * (high - low + 1)) };
}

/** Where a species lives in the wild, and at what times. */
export const homesOf = (who: SpeciesId): { zone: ZoneId; ground: Ground; when: When[] }[] =>
  Object.values(ZONES).flatMap(({ id, wild }) =>
    (Object.entries(wild) as [Ground, Wild[]][]).flatMap(([ground, table]) => {
      const when = TIMES.filter((time) => out(table, time).some((found) => found.who === who));
      return when.length ? [{ zone: id, ground, when }] : [];
    }),
  );

/** What is wrong with a zone's tables, in a sentence each. */
export function wildProblems(zone: Zone): string[] {
  const world = newWorld();
  const grounds = new Set(
    zone.rows.flatMap((row, y) =>
      row.split("").map((_, x) => groundAt(world, { zone: zone.id, x, y })),
    ),
  );
  if (zone.rows.some((row) => row.includes("~"))) grounds.add("rod");
  // `groundAt` believes the table, and it would cover every path outside.
  if (zone.kind === "outside") grounds.delete("cave");
  return (Object.entries(zone.wild) as [Ground, Wild[]][]).flatMap(([ground, table]) => {
    const name = `The ${ground} table of ${zone.id}`;
    return [
      ...(grounds.has(ground) ? [] : [`${name} is for ground the zone doesn’t have.`]),
      ...table.flatMap(({ who, levels: [low, high], chance }) => [
        ...(NAMES.creatures.includes(who) ? [] : [`${name} has ${who}, which has no sheet.`]),
        ...([low, high].every(Number.isInteger) && 1 <= low && low <= high && high <= 100
          ? []
          : [`${name} has ${who} at levels ${low} to ${high}.`]),
        ...(Number.isInteger(chance) && chance > 0
          ? []
          : [`${name} gives ${who} a chance of ${chance}, not a whole number above 0.`]),
      ]),
      ...TIMES.flatMap((when) => {
        const sum = out(table, when).reduce((total, { chance }) => total + chance, 0);
        return sum === 100 ? [] : [`${name} adds up to ${sum} in the ${when}, not 100.`];
      }),
    ];
  });
}
