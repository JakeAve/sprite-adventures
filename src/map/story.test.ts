import { expect, test } from "vite-plus/test";
import { Game } from "../play/game";
import { read, toSave } from "../play/save";
import type { When } from "./draw";
import { openWorld, steps, wayOut } from "./roam";
import { canStand, gather, isLoose, keyOf, landings, newWorld, tileAt, type Dir } from "./rules";
import { holds, type Facts, type Flag } from "./story";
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

  const either: Flag[] = ["gentleman-parcel", "neighbour-met"];
  expect(holds({ any: either }, day)).toBe(true);
  expect(holds({ any: either }, facts("day"))).toBe(false);
  expect(holds({ any: either, not: ["badge-1"] }, day)).toBe(true);
  expect(holds({ any: either, not: ["neighbour-met"] }, day)).toBe(false);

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

test("every way out of Flyleaf is in the scene that stops you without a creature", () => {
  const all = () => true;
  const world = openWorld(all);
  const out = ZONES.flyleaf.rows.flatMap((row, y) =>
    row.split("").flatMap((_, x) => {
      const at = { zone: "flyleaf", x, y };
      const leaves =
        canStand(world, at) &&
        steps(world, at, all).some(
          ({ at: { zone } }) => zone !== "flyleaf" && ZONES[zone].kind !== "inside",
        );
      return leaves ? [keyOf(at)] : [];
    }),
  );
  const stopped = ZONES.flyleaf.scenes.edge.at!.map(([x, y]) => keyOf({ zone: "flyleaf", x, y }));
  expect(out.sort()).toEqual(stopped.sort());
});

/** A new game before the choice, unless other flags are given, two tiles from the west edge. */
function atEdge(y: number, flags: Flag[] = ["new-game"]) {
  const game = new Game(false, undefined, undefined, undefined, undefined, undefined, () => 0.99);
  for (const flag of flags) game.world.flags.add(flag);
  if (flags.length === 1) game.party = [];
  game.at = { zone: "flyleaf", x: 2, y };
  game.dir = "left";
  return game;
}
/** Holds a direction, turning pages, until `done` or the time is up. */
function go(game: Game, dir: Dir | null, done: () => boolean, ms = 20000) {
  game.hold(dir);
  for (let t = 0; t < ms && !done(); t += 10) {
    if (game.top && t % 200 === 0) game.pressA();
    game.tick(10);
  }
  game.hold(null);
}
const WAYS = [
  ...[14, 15, 16].flatMap((y) => [
    { y, how: "walking" },
    { y, how: "biking" },
  ]),
  ...[22, 23, 24, 25].map((y) => ({ y, how: "surfing" })),
];

test.each(WAYS)("$how west at row $y without a creature brings you back", ({ y, how }) => {
  const game = atEdge(y);
  game.biking = how === "biking";
  game.world.flags.add("bike");
  expect(game.surfing).toBe(how === "surfing");
  go(game, "left", () => game.cutscene !== null);
  expect(keyOf(game.at)).toBe(`flyleaf,0,${y}`);
  // Every tile on the way, so being put at the end doesn't pass for walking there.
  const trail = [game.at];
  go(game, null, () => {
    if (keyOf(game.at) !== keyOf(trail.at(-1)!)) trail.push(game.at);
    return game.cutscene === null;
  });
  trail.slice(1).forEach((at, i) => {
    expect(Math.abs(at.x - trail[i].x) + Math.abs(at.y - trail[i].y)).toBe(1);
  });
  if (how === "surfing") expect(trail.map(keyOf).join(" ")).toContain("flyleaf,2,22 flyleaf,2,21");
  expect([keyOf(game.at), game.surfing, game.free]).toEqual(["flyleaf,2,15", false, true]);
  go(game, "right", () => game.at.x === 3);
  expect(keyOf(game.at)).toBe("flyleaf,3,15");

  // Held all along: stopped every time, and never across.
  const held = atEdge(y);
  held.biking = how === "biking";
  held.world.flags.add("bike");
  let stops = 0;
  let playing = false;
  go(held, "left", () => {
    expect(held.at.zone).toBe("flyleaf");
    if (held.cutscene && !playing) stops++;
    playing = held.cutscene !== null;
    return false;
  });
  expect(stops).toBeGreaterThan(1);
});

test.each<Flag[]>([[], ["new-game", "chose-oakub"]])("with flags %j you cross", (...flags) => {
  for (const { y, how } of WAYS) {
    const game = atEdge(y, flags);
    game.biking = how === "biking";
    game.world.flags.add("bike");
    go(game, "left", () => game.at.zone !== "flyleaf");
    expect([game.at.zone, game.cutscene], `${how} at row ${y}`).toEqual(["fold1", null]);
  }
});

/** Fold 3's guard, who stops everyone without the first badge. */
const GATE = 62;
const SLOW = 60_000;
const FOLD3 = ZONES.fold3;

test(
  "the guard’s scene covers every way in from Gusset, whatever you can do",
  () => {
    const all = () => true;
    const world = openWorld(all);
    const stops = new Set(FOLD3.scenes.guard.at!.map(([x, y]) => keyOf({ zone: "fold3", x, y })));
    const south = [11, 12].map((x) => ({ zone: "fold3", x, y: FOLD3.rows.length - 1 }));
    const reached = new Map(south.map((at) => [keyOf(at), at]));
    for (const at of reached.values())
      // Stopping on one of his tiles is as far as anyone gets.
      if (!stops.has(keyOf(at)))
        for (const { at: next } of steps(world, at, all))
          if (next.zone === "fold3") reached.set(keyOf(next), next);
    const found = [...reached.values()];
    expect(Math.min(...found.map(({ y }) => y))).toBe(GATE);
    // Only on foot or by bike: there is no water on this side.
    expect(found.filter((at) => tileAt(world, at) === "~")).toEqual([]);
    // The rest of the gap is his own tile.
    const free = [...stops].filter((stop) => reached.has(stop));
    expect([...stops].filter((stop) => !free.includes(stop))).toEqual([
      keyOf({ zone: "fold3", x: FOLD3.people.guard.at[0], y: FOLD3.people.guard.at[1] }),
    ]);
  },
  SLOW,
);

/** On the way in, two tiles from the guard's gap, with every ability but only these flags. */
function atGate(x: number, how: string, flags: Flag[]) {
  const game = new Game(false, undefined, undefined, undefined, undefined, undefined, () => 0.99);
  for (const flag of flags) game.world.flags.add(flag);
  game.at = { zone: "fold3", x, y: GATE + 2 };
  game.dir = "up";
  game.biking = how === "biking";
  game.world.flags.add("bike");
  return game;
}
const GATES = [11, 12].flatMap((x) => ["walking", "biking"].map((how) => ({ x, how })));

test.each(GATES)(
  "$how north in column $x without a badge brings you back",
  ({ x, how }) => {
    const game = atGate(x, how, []);
    go(game, "up", () => game.cutscene !== null);
    expect(keyOf(game.at)).toBe(`fold3,${x},${GATE}`);
    go(game, null, () => {
      // Closing the game at any moment leaves you by the gap, never past it.
      expect(read(toSave(game)).repairs).toEqual([]);
      expect(game.at.y).toBeGreaterThanOrEqual(GATE);
      return game.cutscene === null;
    });
    expect([keyOf(game.at), game.free]).toEqual([`fold3,11,${GATE + 2}`, true]);
    go(game, "down", () => game.at.zone === "gusset");
    expect(game.at.zone).toBe("gusset");

    // Held all along: stopped every time, and never past.
    const held = atGate(x, how, []);
    let stops = 0;
    let playing = false;
    go(held, "up", () => {
      expect(held.at.y).toBeGreaterThanOrEqual(GATE);
      if (held.cutscene && !playing) stops++;
      playing = held.cutscene !== null;
      return false;
    });
    expect(stops).toBeGreaterThan(1);
  },
  SLOW,
);

test(
  "with the first badge you pass the guard, and he says so",
  () => {
    for (const { x, how } of GATES) {
      const game = atGate(x, how, ["badge-1"]);
      go(game, "up", () => game.at.y < GATE - 2);
      expect([game.at.y, game.cutscene], `${how} in column ${x}`).toEqual([GATE - 3, null]);
    }
    const said = (flags: Flag[]) => {
      const game = atGate(10, "walking", flags);
      game.at = { zone: "fold3", x: 10, y: GATE + 1 };
      game.pressA();
      for (let t = 0; t < 3000; t += 10) game.tick(10);
      return game.top?.kind === "say" && game.top.lines()[0];
    };
    expect(said([])).toBe("Halt! No badge, no Fold 3.");
    expect(said(["badge-1"])).toBe("A badge! Go on through. I’ll");
  },
  SLOW,
);
