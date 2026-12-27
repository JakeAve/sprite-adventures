import { expect, test } from "vite-plus/test";
import type { When } from "./draw";
import { wayOut } from "./roam";
import { gather, isLoose, keyOf, landings, newWorld, tileAt } from "./rules";
import { holds, type Facts } from "./story";
import { build, personAt, ZONES, type Person, type ZoneFile } from "./zones";

const facts = (when: When, ...flags: string[]): Facts => ({ flags: new Set(flags), when });

test("a condition holds when every part of it does", () => {
  const day = facts("day", "neighbour-met");
  expect(holds(undefined, day)).toBe(true);
  expect(holds({}, day)).toBe(true);
  expect(holds({ has: ["neighbour-met"] }, day)).toBe(true);
  expect(holds({ has: ["neighbour-met", "gentleman-parcel"] }, day)).toBe(false);
  expect(holds({ not: ["gentleman-parcel"] }, day)).toBe(true);
  expect(holds({ not: ["gentleman-parcel", "neighbour-met"] }, day)).toBe(false);
  expect(holds({ time: ["morning", "day"] }, day)).toBe(true);
  expect(holds({ time: ["night"] }, day)).toBe(false);

  const every = { has: ["neighbour-met"], not: ["gentleman-parcel"], time: ["night"] } as const;
  const cond = { has: [...every.has], not: [...every.not], time: [...every.time] };
  expect(holds(cond, facts("night", "neighbour-met"))).toBe(true);
  expect(holds(cond, facts("night"))).toBe(false);
  expect(holds(cond, facts("night", "neighbour-met", "gentleman-parcel"))).toBe(false);
  expect(holds(cond, facts("day", "neighbour-met"))).toBe(false);
});

/** Run with one zone added, called `street`. */
function inStreet(zone: Partial<ZoneFile> & { grid: string }, run: () => void) {
  Object.assign(ZONES, build({ street: { name: "", kind: "outside", ...zone } }));
  try {
    run();
  } finally {
    delete ZONES.street;
  }
}
const person = (x: number, y: number, more: Partial<Person> = {}): Person => ({
  at: [x, y],
  who: "elder",
  dir: "down",
  says: [],
  ...more,
});
const street = (x: number, y = 0) => ({ zone: "street", x, y });

test("someone who comes out at night is only there at night", () => {
  inStreet({ grid: "...", people: { owl: person(1, 0, { if: { time: ["night"] } }) } }, () => {
    const world = newWorld(facts("day"));
    expect([personAt(world, street(1)), tileAt(world, street(1))]).toEqual([undefined, "."]);
    gather(world, "night");
    expect(personAt(world, street(1))?.id).toBe("owl");
    expect(tileAt(world, street(1))).toBe("N");
    expect(newWorld(facts("night")).people).toEqual(world.people);
  });
});

test("gathering keeps everyone off the hero, landings, boulders and each other", () => {
  const files: Partial<ZoneFile> & { grid: string } = {
    // Under the ledge, by the door and below the waterfall are all landings.
    grid: "Tv.D..Y~\nT.....,T\nTO.....T",
    ways: { door: { at: [3, 0], to: "street/door" } },
    people: { a: person(2, 1), b: person(4, 1), c: person(1, 2) },
  };
  inStreet(files, () => {
    const kept = landings("street");
    expect(kept).toEqual(new Set(["street,1,1", "street,3,1", "street,6,1"]));
    const rows = ZONES.street.rows;
    rows.forEach((row, y) =>
      row.split("").forEach((_, x) => {
        const hero = street(x, y);
        const world = newWorld();
        gather(world, "day", hero);
        const spots = world.people.street.map(({ at }) => keyOf(street(...at)));
        expect(new Set(spots).size, keyOf(hero)).toBe(3);
        for (const spot of [keyOf(hero), "street,1,2", ...kept]) expect(spots).not.toContain(spot);
      }),
    );
  });
});

test("someone mid-step is on both tiles, and searches leave out only loose people", () => {
  const people = {
    still: person(1, 0, { moves: { turn: ["left"] } }),
    wanderer: person(1, 1, { moves: { wander: 2 } }),
  };
  const ways = {
    exit: { at: [3, 0], to: "valley/east", front: [2, 0] },
  } satisfies ZoneFile["ways"];
  inStreet({ grid: "...X\nT..T", people, ways }, () => {
    const world = newWorld();
    const [still, wanderer] = world.people.street;
    expect([isLoose("street", still), isLoose("street", wanderer)]).toEqual([false, true]);
    expect(wayOut(world, street(0), () => true)).toBe(false);
    expect(wayOut(world, street(1, 1), () => true)).toBe(true);
    still.from = [1, 0];
    still.at = [2, 0];
    expect(isLoose("street", still)).toBe(true);
    expect([1, 2].map((x) => tileAt(world, street(x)))).toEqual(["N", "N"]);
    expect(wayOut(world, street(0), () => true)).toBe(true);
    expect(world.people.street).toHaveLength(2);
  });
});
