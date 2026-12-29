import { expect, test } from "vite-plus/test";
import { Crowd } from "./crowd";
import {
  ahead,
  DIRS,
  floorAt,
  gather,
  isLoose,
  keyOf,
  landings,
  move,
  newWorld,
  reset,
  same,
  watched,
  type Can,
  type Dir,
  type World,
} from "./rules";
import type { Trainer } from "./trainers";
import { build, personAt, ZONES, type Person, type Place, type ZoneFile } from "./zones";

const dirs = Object.keys(DIRS) as Dir[];
const all: Can = () => true;
const person = (x: number, y: number, more: Partial<Person> = {}): Person => ({
  at: [x, y],
  who: "elder",
  dir: "down",
  says: [],
  ...more,
});
const trainer: Trainer = {
  id: "street-al",
  name: "Al",
  skill: "new",
  says: [["Stop."]],
  team: [{ who: "nibbin", level: 5 }],
};
const street = (x: number, y = 0): Place => ({ zone: "street", x, y });
const wander = { moves: { wander: 2 } };

/** Run with one zone added, called `street`, and any others. */
function inStreet(
  zone: Partial<ZoneFile> & { grid: string },
  run: (world: World) => void,
  others: Record<string, ZoneFile> = {},
) {
  const added = { street: { name: "", kind: "outside" as const, ...zone }, ...others };
  Object.assign(ZONES, build(added));
  try {
    run(newWorld());
  } finally {
    for (const id of Object.keys(added)) delete ZONES[id];
  }
}
/** The same numbers every time. */
function dice(seed = 1) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const spotOf = (world: World, id: string, zone = "street") =>
  world.people[zone].find((who) => who.id === id)?.at;

test("movers never end up on the hero, a landing, ice, a wall, an item or each other", () => {
  const files = {
    grid: `
TTvTTTTTTT
T....__..T
T.D......T
T...==...~
T.C.~~.O.~
T........T
TTTTTTTTTT`,
    ways: { door: { at: [2, 2], to: "street/door" } },
    items: { "test-item": [7, 1, "bandage"] },
    people: {
      a: person(1, 5, { moves: { wander: 9 } }),
      b: person(8, 5, { moves: { wander: 3 } }),
      c: person(3, 1, {
        moves: {
          path: [
            [6, 3],
            [1, 5],
          ],
        },
      }),
      d: person(6, 5, { moves: { turn: ["up", "left"] } }),
    },
  } satisfies Partial<ZoneFile> & { grid: string };
  inStreet(files, (world) => {
    const roll = dice();
    const crowd = new Crowd(roll);
    const bad = new Set([...landings("street"), "street,7,1", "street,7,4"]);
    let hero = street(4, 2);
    const been = new Set<string>();
    for (let i = 0; i < 10_000; i++) {
      let to = hero;
      if (i % 20 === 0) {
        const dir = dirs[Math.floor(roll() * 4)];
        if (roll() < 0.5) crowd.makeWay(world, hero, dir, () => false);
        const step = move(world, hero, dir, () => false);
        if ("to" in step) to = step.to;
      }
      // Whoever swapped with the hero is on the tile the hero is leaving.
      const swapped = same(to, hero) ? undefined : personAt(world, hero)?.id;
      crowd.tick(world, 50, [hero, to], true);
      hero = to;
      const tiles = world.people.street.flatMap(({ at, from }) => (from ? [at, from] : [at]));
      const keys = tiles.map(([x, y]) => keyOf(street(x, y)));
      expect(new Set(keys).size).toBe(keys.length);
      expect(world.people.street).toHaveLength(4);
      if (!swapped) expect(keys).not.toContain(keyOf(hero));
      for (const [j, [x, y]] of tiles.entries()) {
        expect(".=").toContain(floorAt(world, street(x, y)));
        expect(bad.has(keys[j]), keys[j]).toBe(false);
        been.add(keys[j]);
      }
    }
    expect(been.size).toBeGreaterThan(20);
  });
});

test("a mover on a bridge stays on it", () => {
  const people = { a: person(2, 1, { moves: { wander: 9 } }) };
  inStreet({ grid: ".....\n.===.\n.....", people }, (world) => {
    const crowd = new Crowd(dice());
    let last = [2, 1];
    for (let i = 0; i < 5000; i++) {
      crowd.tick(world, 100, [street(0, 0)], true);
      const [x, y] = spotOf(world, "a")!;
      const onBridge = [last, [x, y]].some(([i, j]) => j === 1 && i > 0 && i < 4);
      if (onBridge) expect(y).toBe(last[1]);
      last = [x, y];
    }
  });
});

test("a path repeats, waits for whoever is in the way, and doesn't depend on the frame rate", () => {
  const people = { a: person(0, 0, { moves: { path: [[4, 0]] } }) };
  const run = (ms: number, hero: (t: number) => Place) => {
    const been: number[] = [];
    inStreet({ grid: ".....\n.TTTT\n.TTTT", people }, (world) => {
      const crowd = new Crowd(() => 0);
      for (let t = 0; t < 12_000; t += ms) {
        crowd.tick(world, ms, [hero(t)], true);
        const [x] = spotOf(world, "a")!;
        if (x !== been.at(-1)) been.push(x);
      }
    });
    return been;
  };
  const round = [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 0];
  for (const ms of [5, 16, 40, 100])
    expect(run(ms, () => street(0, 2)).slice(0, round.length)).toEqual(round);
  const blocked = run(10, (t) => (t < 5000 ? street(2) : street(0, 2)));
  expect(blocked.slice(0, 5)).toEqual([0, 1, 2, 3, 4]);
  expect(run(10, () => street(2))).toEqual([0, 1]);
});

test("without `start`, people only finish the step they are on", () => {
  inStreet({ grid: ".....", people: { a: person(1, 0, wander) } }, (world) => {
    const crowd = new Crowd(() => 0);
    const [a] = world.people.street;
    expect(crowd.step(world, "street", "a", "right", [street(4)])).toBe(true);
    expect(crowd.step(world, "street", "a", "right", [street(4)])).toBe(false);
    crowd.tick(world, 100, [street(4)], false);
    expect(crowd.look(a).x).toBeCloseTo(1 + 100 / 220);
    expect([1, 2].map((x) => personAt(world, street(x))?.id)).toEqual(["a", "a"]);
    crowd.tick(world, 60_000, [street(4)], false);
    expect([a.at, a.from, crowd.look(a)]).toEqual([[2, 0], undefined, { x: 2, y: 0, frame: 0 }]);
    // Not onto the hero, nor where the hero is going.
    expect(crowd.step(world, "street", "a", "right", [street(4), street(3)])).toBe(false);
  });
});

/** Walk into whoever is there, and say where the hero can go and where they went. */
function pass(world: World, hero: Place, dir: Dir, can = all) {
  const crowd = new Crowd(() => 0);
  const made = crowd.makeWay(world, hero, dir, can);
  const step = move(world, hero, dir, can);
  return { made, how: step.how, to: "to" in step ? keyOf(step.to) : "" };
}

test("two people in a row in a corridor each swap with the hero", () => {
  const people = { a: person(1, 0, wander), b: person(2, 0, wander) };
  inStreet({ grid: "....", people }, (world) => {
    expect(pass(world, street(0), "right")).toEqual({ made: true, how: "walk", to: "street,1,0" });
    expect(pass(world, street(1), "right")).toEqual({ made: true, how: "walk", to: "street,2,0" });
    expect([spotOf(world, "a"), spotOf(world, "b")]).toEqual([
      [0, 0],
      [1, 0],
    ]);
  });
});

test.each<[string, string, Place, Dir, [number, number]]>([
  ["water", "~..", street(0), "right", [1, 0]],
  ["ice", "_..", street(0), "right", [1, 0]],
  ["a mat", "m..", street(0), "right", [1, 0]],
  ["a warp panel", "0..", street(0), "right", [1, 0]],
  ["the top of a ledge", ".v..", street(0), "right", [2, 0]],
])("nobody is put on %s", (name, grid, hero, dir, at) => {
  if (name.includes("ledge")) {
    // Hopping down on someone: they go to the side, and the hero lands.
    grid = "T.T\nTvT\n...";
    [hero, dir, at] = [street(1, 0), "down", [1, 2]];
  }
  inStreet({ grid, people: { a: person(...at, wander) } }, (world) => {
    const got = pass(world, hero, dir);
    expect(got.made).toBe(true);
    expect(got.to).toBe(keyOf(street(...at)));
    const now = spotOf(world, "a")!;
    expect(floorAt(world, street(...now))).toBe(".");
    expect(now).not.toEqual(at);
  });
});

test("a slide, a waterfall and a pushed boulder clear everyone in line", () => {
  const people = { a: person(3, 0, wander) };
  inStreet({ grid: ".__..", people }, (world) => {
    // The slide stops short of them, and from there they make way.
    expect(move(world, street(0), "right", all)).toEqual({ how: "slide", to: street(2) });
    expect(pass(world, street(2), "right")).toEqual({ made: true, how: "walk", to: "street,3,0" });
    expect(spotOf(world, "a")).toEqual([4, 0]);
  });
  inStreet({ grid: "~T\nYT\n..", people: { a: person(0, 2, wander) } }, (world) => {
    expect(pass(world, street(0), "down")).toEqual({ made: true, how: "slide", to: "street,0,2" });
    expect(spotOf(world, "a")).toEqual([1, 2]);
  });
  inStreet({ grid: "..O..", people: { a: person(3, 0, wander) } }, (world) => {
    const boulders = world.boulders;
    expect(pass(world, street(1), "right", () => false).made).toBe(false);
    expect(new Crowd().makeWay(world, street(1), "right", all)).toBe(true);
    expect(world.boulders).toBe(boulders);
    expect(spotOf(world, "a")).toEqual([4, 0]);
    expect(move(world, street(1), "right", all)).toMatchObject({ how: "push", to: street(3) });
  });
});

test("someone halfway through a step makes way, whichever tile the hero wants", () => {
  for (const [dir, ends] of [
    ["right", 2],
    ["left", 0],
  ] as const)
    inStreet(
      { grid: "....", people: { a: person(dir === "right" ? 1 : 2, 0, wander) } },
      (world) => {
        const crowd = new Crowd(() => 0);
        const hero = street(0);
        crowd.step(world, "street", "a", dir, [hero]);
        crowd.tick(world, 100, [hero], true);
        const before = crowd.look(world.people.street[0]).x;
        expect(crowd.makeWay(world, hero, "right", all)).toBe(true);
        expect(move(world, hero, "right", all)).toMatchObject({ how: "walk", to: street(1) });
        expect(spotOf(world, "a")).toEqual([ends, 0]);
        // They carry on from where they were seen.
        expect(crowd.look(world.people.street[0]).x).toBeCloseTo(before);
      },
    );
});

test("someone over a joined edge makes way in their own zone", () => {
  const grid = "...";
  const joins: ZoneFile["joins"] = [{ side: "right", to: "lane", by: 0 }];
  const lane: ZoneFile = {
    name: "",
    kind: "outside",
    grid,
    joins: [{ side: "left", to: "street", by: 0 }],
    people: { a: person(0, 0, wander) },
  };
  inStreet(
    { grid, joins },
    (world) => {
      expect(pass(world, street(2), "right")).toEqual({ made: true, how: "walk", to: "lane,0,0" });
      expect(spotOf(world, "a", "lane")).toEqual([1, 0]);
      // Nor do they walk out of it.
      const crowd = new Crowd(dice());
      for (let i = 0; i < 2000; i++) crowd.tick(world, 100, [street(0)], true);
      expect(world.people.street).toEqual([]);
      expect(world.people.lane).toHaveLength(1);
    },
    { lane },
  );
});

test("people who stand still are never moved, or left at home to shut the hero in", () => {
  const watcher = person(1, 0, { dir: "right", trainer, moves: { turn: ["right"] } });
  inStreet({ grid: "...", people: { a: watcher } }, (world) => {
    expect(pass(world, street(0), "right").made).toBe(false);
    // Back home after a swap, where someone solid would shut the hero in at the end.
    const [a] = world.people.street;
    a.at = [2, 0];
    expect(pass(world, street(1), "right")).toEqual({ made: true, how: "walk", to: "street,2,0" });
    expect([a.at, a.dir, isLoose("street", a)]).toEqual([[1, 0], "right", true]);
    const crowd = new Crowd(dice());
    for (let i = 0; i < 1000; i++) crowd.tick(world, 100, [street(2)], true);
    expect([a.at, a.dir]).toEqual([[1, 0], "right"]);
    expect(pass(world, street(2), "left")).toEqual({ made: true, how: "walk", to: "street,1,0" });
    gather(world, "day", street(0));
    expect(isLoose("street", world.people.street[0])).toBe(false);
  });
});

test("someone put far from home walks back, or stays loose if there is no way", () => {
  for (const [grid, ends] of [
    [".......\nT.TTTTT", 0],
    ["...T...\nT.TTTTT", 6],
  ] as const)
    inStreet({ grid, people: { a: person(0, 0, { moves: { path: [[1, 0]] } }) } }, (world) => {
      const [a] = world.people.street;
      a.at = [6, 0];
      const crowd = new Crowd(() => 0);
      for (let i = 0; i < 300; i++) crowd.tick(world, 50, [street(1, 1)], true);
      expect(isLoose("street", a)).toBe(true);
      // Back on the path between 0 and 1, or where they were put.
      expect(a.at[0] > 1 ? a.at[0] : 0).toBe(ends);
    });
});

test("nobody stops where a bush or a boulder comes back", () => {
  inStreet(
    { grid: "TTT\n.C.\nTTT", people: { a: person(0, 1, { moves: { wander: 9 } }) } },
    (world) => {
      world.cleared.add("street,1,1");
      const crowd = new Crowd(dice());
      for (let i = 0; i < 1000; i++) crowd.tick(world, 100, [street(2, 1)], true);
      expect(spotOf(world, "a")).toEqual([0, 1]);
      reset(world, "street");
      expect(floorAt(world, street(1, 1))).toBe("C");
    },
  );
});

test("the hero can cross any crowd, whatever they are standing on", () => {
  // Every tile of a corridor with ice, a ledge, a landing and a bridge is crossed past two people.
  const grid = ".._.>..==.";
  for (let seed = 1; seed <= 40; seed++) {
    const roll = dice(seed);
    const people = { a: person(1, 0, wander), b: person(6, 0, wander) };
    inStreet({ grid, people }, (world) => {
      const crowd = new Crowd(roll);
      let hero = street(0);
      let tries = 0;
      for (; hero.x < 9 && tries < 200; tries++) {
        let step = move(world, hero, "right", () => false);
        if (step.how === "bump" && crowd.makeWay(world, hero, "right", () => false))
          step = move(world, hero, "right", () => false);
        const to = "to" in step ? step.to : hero;
        crowd.tick(world, roll() * 900, [hero, to], true);
        hero = to;
      }
      expect(hero, `seed ${seed}`).toEqual(street(9));
      expect(ahead(hero, "left")).toEqual(street(8));
    });
  }
});

test("someone can walk to everything they watch", () => {
  const crowd = new Crowd();
  const world = newWorld();
  let count = 0;
  for (const zone of ["valley", "cave"])
    ZONES[zone].rows.forEach((row, y) =>
      row.split("").forEach((_, x) => {
        const from = { zone, x, y };
        if (!".,xfpwEs=".includes(floorAt(world, from))) return;
        for (const dir of dirs)
          for (const to of watched(world, from, dir)) {
            count++;
            const path = crowd.wayTo(world, from, [], (at) => same(at, to));
            expect(path?.way, `${keyOf(from)} to ${keyOf(to)}`).toBeDefined();
          }
      }),
    );
  expect(count).toBeGreaterThan(1000);
});

test("a scene’s walk goes behind things only when there is no way in full view", () => {
  const walk = (grid: string, to: Place) => {
    let way: Dir[] | undefined;
    inStreet({ grid }, (world) => {
      way = new Crowd().wayTo(world, street(0), [], (at) => same(at, to))?.way;
    });
    return way;
  };
  expect(walk("...\n.^.\n.H.", street(2, 1))).toEqual(["right", "right", "down"]);
  expect(walk(".#.\n.^.\n...", street(2, 1))).toHaveLength(5);
  expect(walk(".L.", street(2))).toEqual(["right", "right"]);
});
