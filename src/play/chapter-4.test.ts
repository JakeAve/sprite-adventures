import { expect, test } from "vite-plus/test";
import { healed } from "../creatures/creature";
import { explore, steps } from "../map/roam";
import { ahead, keyOf, move, newWorld, same, type Ability } from "../map/rules";
import { type Flag } from "../map/story";
import { signAt, wayFrom, wordsAt, ZONES, type Place } from "../map/zones";
import { Game } from "./game";
import { read, TIMES, toSave } from "./save";
import {
  SLOW,
  dirs,
  place,
  type Spot,
  ROAD_END,
  CAVE_END,
  JOTTERBY,
  MILL_DOOR,
  LEVER,
  FELT,
  HALL,
  LOBBY,
  AGAIN,
  SKEP,
  WON,
  OPEN,
  reach,
  game,
  FIGHTER,
  EGG,
  walk,
  stepOn,
  play,
  trainerOf,
  EGGS,
  steady,
  losing,
  saving,
  edging,
  gets,
  forcing,
  COMING,
  comeTo,
  staysOut,
} from "./walkthrough";

/*
 * Chapter 4: Pinhole Cave, Waxham and the second gym.
 */

losing(4);
forcing(4);
saving([
  {
    name: "beating Felt",
    flags: [...WON, "badge-1", "mill-argument"],
    from: FELT,
    done: ["mill-felt"],
  },
  {
    name: "a beaten Felt who is still there",
    flags: [...WON, "badge-1", "mill-argument", "mill-felt-battle" as string as Flag],
    from: FELT,
    done: ["mill-felt"],
  },
  { name: "beating Skep", flags: [...WON, "badge-1"], from: SKEP, done: ["badge-2"] },
  {
    name: "a beaten Skep, with no badge",
    flags: [...WON, "badge-1", "waxham-skep" as string as Flag],
    from: SKEP,
    done: ["badge-2"],
  },
]);
edging(
  (["up", "right"] as const).map((side) => ({
    zone: "waxham",
    side,
    to: [
      "pinhole",
      "pulpwood",
      "waxham-gym",
      "waxham-healing",
      "waxham-inventor",
      "waxham-mill",
      "waxham-shop",
    ],
    // The millrace is on the right.
    hows: side === "right" ? ["biking", "surfing", "walking"] : ["biking", "walking"],
  })),
);

// The road north and the cave.

test(
  "the camper on Fold 3 heals you before Iris, and a loss to her brings you back to him",
  () => {
    const camper: Spot = { at: place("fold3", 7, 20), dir: "right" };
    const one = game([...WON, "badge-1", "fold3-ned"], camper);
    one.party = [{ ...FIGHTER, hp: 1 }];
    one.pressA();
    play(one, true);
    expect([one.party, keyOf(one.safe)]).toEqual([[healed(FIGHTER)], keyOf(camper.at)]);
    one.tick(400);
    one.party = [{ ...FIGHTER, hp: 1 }];
    walk(one, ROAD_END);
    play(one, false);
    expect([keyOf(one.at), one.world.flags.has("fold3-iris")]).toEqual([keyOf(camper.at), false]);
    one.tick(400);
    walk(one, ROAD_END);
    play(one, true);
    expect(one.world.flags).toContain("fold3-iris");
  },
  SLOW,
);

test(
  "the way through Pinhole Cave needs Light, and nothing else",
  () => {
    for (const when of TIMES)
      for (const can of [[], ["light"]] satisfies Ability[][]) {
        const all = reach(WON, when, can);
        expect(gets(all, CAVE_END, []), when).toBe(can.length > 0);
        expect([...all.stuck], when).toEqual([]);
      }
  },
  SLOW,
);

test("a save with the badge but no Light is given Light", () => {
  const at = place("waxham", 4, 7);
  const { state, repairs } = read({ version: 1, at, flags: [...WON, "badge-1"], abilities: [] });
  expect([[...state.abilities], repairs]).toEqual([["light"], ["light given, for badge-1"]]);
});

test(
  "the side cave turns you back without Light, and lets you out from anywhere in it",
  () => {
    const mat = place("pinholedark", 13, 23);
    const lit = place("pinholedark", 13, 22);
    const enter = (can: Ability[]) => {
      const one = game([...WON, "badge-1"], { at: mat, dir: "up" });
      one.abilities = new Set(can);
      one.hold("up");
      for (let t = 0; t < 3000 && !one.top; t += 20) one.tick(20);
      one.hold(null);
      return one;
    };
    const without = enter([]);
    expect([keyOf(without.at), without.top?.kind]).toEqual([keyOf(lit), "say"]);
    play(without, true);
    walk(without, mat);
    without.hold("down");
    for (let t = 0; t < 2000 && without.at.zone !== "pinhole"; t += 20) without.tick(20);
    expect(keyOf(without.at)).toBe(keyOf(wayFrom(mat)!));

    const { at, top = null } = enter(["light"]);
    expect([at.zone, top, at.y < 20]).toEqual(["pinholedark", null, true]);
    const inside = explore([mat], (ability) => ability === "light", "pinholedark");
    // Everything lying there can be had with Light alone.
    for (const [x, y] of Object.values(ZONES.pinholedark.items))
      expect(inside.some((one) => same(one.at, place("pinholedark", x, y)))).toBe(true);
    // A save can lose its Light, or be made without it.
    const all = explore(
      inside.map((one) => one.at),
      () => false,
      "pinholedark",
    );
    const out = new Set(all.filter((one) => same(one.at, mat)));
    for (const state of out) for (const before of state.from) out.add(before);
    const home = new Set([...out].map((one) => keyOf(one.at)));
    expect(inside.map((one) => keyOf(one.at)).filter((key) => !home.has(key))).toEqual([]);
  },
  SLOW,
);

// Waxham and the mill.

test("from inside Waxham, no ability opens the edges", () => {
  const found = explore([place("waxham", 4, 7)], () => true, "waxham");
  const all = found.flatMap(({ world, at }) => steps(world, at, () => true));
  const out = new Set(all.map(({ at }) => at.zone));
  for (const zone of ["waxham", "pinhole", "pulpwood"]) out.delete(zone);
  expect([...out].sort()).toEqual([
    "waxham-gym",
    "waxham-healing",
    "waxham-inventor",
    "waxham-mill",
    "waxham-shop",
  ]);
});

/** Past Skep’s argument, which plays as you first come in. */
const SEEN: Flag[] = [...WON, "mill-argument"];
const MILL = ["mill-one", "mill-two", "mill-three", "mill-felt-battle"];
const inMill = (one: Game) => one.world.people["waxham-mill"].map(({ id }) => id);
/** Goes on from anywhere in the mill to the end, talking to a beaten Felt if he is still there. */
function settle(one: Game) {
  for (let tries = 0; !one.world.flags.has("mill-clear"); tries++) {
    expect(tries).toBeLessThan(8);
    one.tick(400);
    const { flags } = one.world;
    walk(one, flags.has("mill-felt") || !flags.has(MILL[3]) ? LEVER : FELT.at);
    if (!one.cutscene) {
      one.dir = FELT.dir;
      if (!flags.has("mill-felt")) one.pressA();
      one.tick(20);
    }
    play(one, true);
  }
}

test(
  "the mill from the door: nobody you beat heals you, a loss sends you out, and the lever ends it",
  () => {
    const one = game(SEEN, { at: MILL_DOOR, dir: "up" });
    for (const id of MILL)
      for (const win of [false, true]) {
        one.tick(400);
        if (one.at.zone === JOTTERBY.zone) Object.assign(one, { at: MILL_DOOR });
        walk(one, LEVER);
        if (!win) one.party = one.party.map((hurt) => ({ ...hurt, hp: 1 }));
        play(one, win);
        expect([id, one.world.flags.has(id)]).toEqual([id, win]);
        expect(keyOf(win ? one.safe : one.at)).toBe(keyOf(JOTTERBY));
        expect(one.world.flags.has("mill-felt")).toBe(win && id === MILL[3]);
      }
    // Felt took his grunts with him.
    expect(inMill(one)).toEqual(["beekeeper"]);
    expect(one.world.flags).not.toContain("mill-clear");

    walk(one, LEVER);
    expect(one.cutscene).not.toBeNull();
    play(one, true);
    expect(one.world.flags).toContain("mill-clear");
    // Skep walks out after asking you to the gym.
    expect(inMill(one)).toEqual([]);
    expect(keyOf(one.safe)).toBe(keyOf(JOTTERBY));
    // Once only.
    one.tick(400);
    for (const at of [place("waxham-mill", 8, 5), LEVER]) {
      walk(one, at);
      one.tick(20);
      expect([keyOf(one.at), one.cutscene]).toEqual([keyOf(at), null]);
    }
    // Out, and in again: everyone has gone home.
    walk(one, place("waxham", 23, 24));
    walk(one, LEVER);
    expect([keyOf(one.at), inMill(one)]).toEqual([keyOf(LEVER), []]);
  },
  SLOW,
);

test(
  "Skep argues the first time you come in, once, and ends up back by the door",
  () => {
    const one = game(WON, { at: MILL_DOOR, dir: "up" });
    one.tick(20);
    expect(one.cutscene).not.toBeNull();
    play(one, true);
    const skep = one.world.people["waxham-mill"][0];
    expect([one.world.flags.has("mill-argument"), skep.at, skep.dir]).toEqual([
      true,
      [2, 12],
      "right",
    ]);
    one.tick(400);
    walk(one, place("waxham", 23, 24));
    walk(one, MILL_DOOR);
    one.tick(20);
    expect([keyOf(one.at), one.cutscene]).toEqual([keyOf(MILL_DOOR), null]);
    // A save from further in, made before the argument, is left alone.
    const deep = game(WON, { at: place("waxham-mill", 1, 14), dir: "up" });
    deep.tick(20);
    expect(deep.cutscene).toBeNull();
    // Walking in from the town starts it.
    const fresh = game(WON, { at: place("waxham", 23, 24), dir: "up" });
    stepOn(fresh, "up");
    for (let t = 0; t < 3000 && !fresh.cutscene; t += 20) fresh.tick(20);
    expect([fresh.at.zone, fresh.cutscene !== null]).toEqual(["waxham-mill", true]);
  },
  SLOW,
);

test(
  "after Felt you can leave, or save and reload, and the lever still waits",
  () => {
    const one = game([...SEEN, ...MILL, "mill-felt"], {
      at: place("waxham-mill", 8, 5),
      dir: "up",
    });
    walk(one, place("waxham", 23, 24));
    walk(one, place("waxham-mill", 7, 3));
    expect([one.cutscene, inMill(one)]).toEqual([null, ["beekeeper"]]);
    const { state, repairs } = read(toSave(one));
    expect(repairs).toEqual([]);
    const later = game([], { at: MILL_DOOR, dir: "up" });
    later.load(state);
    for (const each of [one, later]) {
      walk(each, LEVER);
      play(each, true);
      expect(each.world.flags).toContain("mill-clear");
    }
  },
  SLOW,
);

test(
  "a save from any moment from Felt’s battle to the end of the lever leads on",
  () => {
    const one = game([...SEEN, ...MILL.slice(0, 3)], { at: place("waxham-mill", 8, 6), dir: "up" });
    const saves = new Set<string>();
    const keep = () => saves.add(JSON.stringify(toSave(one)));
    for (const to of [place("waxham-mill", 8, 5), LEVER]) {
      one.tick(400);
      walk(one, to);
      keep();
      play(one, true, keep);
    }
    const found = [...saves].map((save) => JSON.parse(save) as { flags: string[] });
    // Beaten, but not yet gone; gone, but the lever is up; and the end.
    const has = (flag: string, not?: string) =>
      found.some(({ flags }) => flags.includes(flag) && !(not && flags.includes(not)));
    expect([has(MILL[3], "mill-felt"), has("mill-felt", "mill-clear"), has("mill-clear")]).toEqual([
      true,
      true,
      true,
    ]);
    for (const save of found) {
      const { state, repairs } = read(save);
      expect(repairs).toEqual([]);
      const later = game([], FELT);
      later.load(state);
      settle(later);
      expect([...later.world.flags]).toEqual(expect.arrayContaining(["mill-felt", "mill-clear"]));
    }
  },
  SLOW,
);

test.each<[Flag[], string[]]>([
  [[], ["beekeeper", "one", "two", "three", "felt"]],
  [["mill-felt"], ["beekeeper"]],
  [["mill-felt", "mill-clear"], []],
])("in the mill after %j: %j", (flags, people) => {
  for (const when of TIMES)
    expect(
      newWorld({ flags: new Set(flags), when }).people["waxham-mill"].map(({ id }) => id),
    ).toEqual(people);
});

test(
  "with nobody who can battle, the mill lets you in and out, and nothing is settled",
  () => {
    for (const party of [[EGG, { ...FIGHTER, hp: 0 }], [{ ...FIGHTER, hp: 0 }]]) {
      const one = game(SEEN, { at: MILL_DOOR, dir: "up" });
      one.party = party;
      walk(one, LEVER);
      expect([keyOf(one.at), one.cutscene]).toEqual([keyOf(LEVER), null]);
      one.dir = "up";
      one.pressA();
      play(one, true);
      for (const id of MILL) {
        // Next to them, but only where nobody else is in between.
        Object.assign(one, trainerOf(id).beside[0]);
        one.tick(400);
        one.pressA();
        play(one, true);
      }
      expect([...one.world.flags]).toEqual(SEEN);
      // The worker outside puts that right.
      Object.assign(one, { at: place("waxham", 23, 24), dir: "right" });
      one.pressA();
      play(one, true);
      expect(keyOf(one.safe)).toBe(keyOf(place("waxham", 23, 24)));
      expect(steady(one.party)).toEqual(party.map((each) => (each.egg ? EGG : healed(each))));
      Object.assign(one, { at: MILL_DOOR });
      one.tick(400);
      settle(one);
      expect([...one.world.flags]).toEqual(expect.arrayContaining(MILL));
    }
  },
  SLOW,
);

test("the lever says one thing before it is pulled, and another after", () => {
  const facts = (flags: string[]) => ({ flags: new Set(flags), when: "day" as const });
  const at = ahead(LEVER, "up");
  expect(wordsAt(at, facts(["mill-felt"]))).toBe(signAt(at)!.says);
  expect(wordsAt(at, facts(["mill-felt", "mill-clear"]))).toBe(signAt(at)!.later!.says);
  const one = game(["mill-felt", "mill-clear"], { at: LEVER, dir: "up" });
  one.pressA();
  one.tick(3000);
  expect(one.top?.kind === "say" && one.top.lines()[0]).toBe("The lever is down. It looks");
});

// The hive hall.

const inHall = (x: number, y: number) => place("waxham-gym", x, y);
const HALL_TRAINERS = ["waxham-gym-ivy", "waxham-gym-cole", "waxham-skep"];

test.each(COMING)(
  "the hive hall is shut until the mill is settled, $how $from, whatever you can do",
  ({ how, from }) => {
    const begin = (flags: Flag[]) => comeTo(HALL, [...WON, "badge-1", ...flags], how, from);
    // Even after Felt, until the lever.
    for (const flags of [[], ["mill-felt" as Flag]]) staysOut(begin(flags));
    const one = begin(OPEN);
    for (let t = 0; t < 2000 && one.at.zone === "waxham"; t += 10) one.tick(10);
    expect(keyOf(one.at)).toBe(keyOf(LOBBY));
  },
  SLOW,
);

test("the sign by the hive hall changes once it is open", () => {
  const facts = (flags: string[]) => ({ flags: new Set(flags), when: "day" as const });
  const at = place("waxham", 27, 8);
  expect(wordsAt(at, facts([])).flat()).toContain("Closed for now.");
  expect(wordsAt(at, facts(["mill-clear"])).flat()).not.toContain("Closed for now.");
});

/** Everywhere in the hall you can walk from here without a stair. */
function onFoot(from: Place): Set<string> {
  const found = new Map([[keyOf(from), from]]);
  const world = newWorld();
  for (const at of found.values())
    for (const dir of dirs) {
      const step = move(world, at, dir, () => true);
      if (step.how === "walk") found.set(keyOf(step.to), step.to);
    }
  return new Set(found.keys());
}
/** Every stair up, as the tile below it, from the left. */
const UPS = ZONES["waxham-gym"].rows.flatMap((row, y) =>
  row.split("").flatMap((tile, x) => (tile === "u" ? [inHall(x, y + 1)] : [])),
);

test("only left, right, right goes to Skep, and every other stair starts you again", () => {
  const take = (below: Place) => wayFrom(ahead(below, "up"))!;
  const right: string[] = [];
  const names = ["left", "middle", "right"];
  const all = names.flatMap((a) => names.flatMap((b) => names.map((c) => [a, b, c])));
  for (const picks of all) {
    let at = LOBBY;
    for (const pick of picks) {
      const here = onFoot(at);
      const stairs = UPS.filter((below) => here.has(keyOf(below)));
      expect(stairs).toHaveLength(3);
      at = take(stairs[names.indexOf(pick)]);
    }
    if (onFoot(at).has(keyOf(SKEP.at))) right.push(picks.join(" "));
  }
  expect(right).toEqual(["left right right"]);
  const wrong = UPS.filter((below) => same(take(below), AGAIN));
  expect([UPS.length, wrong.length]).toEqual([9, 6]);

  // Neither trainer is behind you there, and what the sign says is true.
  const seen = trainerOf("waxham-gym-ivy").seen.map(keyOf);
  expect(onFoot(LOBBY)).toEqual(onFoot(AGAIN));
  expect(seen).not.toContain(keyOf(AGAIN));
  expect(wordsAt(inHall(5, 29)).flat().join(" ")).toBe(
    "The bees dance: left, then right, then right again.",
  );
});

test("walking up each wrong stair, with everyone beaten, puts you in the lobby", () => {
  for (const below of UPS) {
    if (!same(wayFrom(ahead(below, "up"))!, AGAIN)) continue;
    const one = game([...WON, ...OPEN, ...HALL_TRAINERS, "badge-2"], { at: AGAIN, dir: "up" });
    walk(one, below);
    expect(keyOf(one.at)).toBe(keyOf(below));
    stepOn(one, "up");
    expect([keyOf(one.at), one.free]).toEqual([keyOf(AGAIN), true]);
    // The way out is open.
    walk(one, HALL);
    expect(keyOf(one.at)).toBe(keyOf(HALL));
  }
});

test.each(EGGS)(
  "the hive hall from the door, %s: nobody in it heals you, a loss sends you out, and a win gives it all",
  (_, eggs) => {
    const one = game([...WON, ...OPEN, "badge-1"], { at: LOBBY, dir: "up" });
    one.party = [...eggs, FIGHTER];
    one.abilities = new Set(["light"]);
    for (const id of HALL_TRAINERS)
      for (const win of [false, true]) {
        one.tick(400);
        if (one.at.zone === JOTTERBY.zone) Object.assign(one, { at: LOBBY });
        walk(one, SKEP.at);
        if (!one.cutscene) one.tick(20);
        if (!win)
          one.party = one.party.map((hurt) => (hurt.egg === undefined ? { ...hurt, hp: 1 } : hurt));
        play(one, win);
        expect([id, one.world.flags.has(id)]).toEqual([id, win]);
        expect(keyOf(win ? one.safe : one.at)).toBe(keyOf(JOTTERBY));
        if (!win) {
          expect([one.gyms, [...one.abilities]]).toEqual([1, ["light"]]);
        }
        expect(read(toSave(one)).repairs).toEqual([]);
      }
    expect([one.gyms, [...one.abilities]]).toEqual([2, ["light", "cut"]]);
    // Talking again gives nothing more.
    const flags = [...one.world.flags];
    one.tick(400);
    one.dir = "up";
    one.pressA();
    play(one, true);
    expect([one.gyms, [...one.world.flags]]).toEqual([2, flags]);
    walk(one, HALL);
    expect(keyOf(one.at)).toBe(keyOf(HALL));
  },
  SLOW,
);

test("a beaten Skep with no badge still gives it, once, even to someone who can’t battle", () => {
  const one = game([...WON, ...OPEN, "badge-1", "waxham-skep"], SKEP);
  one.party = [EGG, { ...FIGHTER, hp: 0 }];
  one.tick(10);
  expect(one.cutscene).toBeNull();
  one.pressA();
  play(one, true);
  expect([one.gyms, [...one.abilities]]).toEqual([2, ["light", "cut"]]);
  one.tick(400);
  const after = [...one.world.flags];
  one.pressA();
  play(one, true);
  expect([one.gyms, [...one.world.flags]]).toEqual([2, after]);
});

test("someone with nobody who can battle walks through the hall and gets nothing", () => {
  const flags = [...WON, ...OPEN];
  const one = game(flags, { at: LOBBY, dir: "up" });
  one.party = [EGG, { ...FIGHTER, hp: 0 }];
  walk(one, SKEP.at);
  expect([keyOf(one.at), one.cutscene]).toEqual([keyOf(SKEP.at), null]);
  one.dir = "up";
  one.pressA();
  play(one, true);
  expect([one.gyms, one.abilities.size, [...one.world.flags]]).toEqual([0, 0, flags]);
  walk(one, HALL);
  expect(keyOf(one.at)).toBe(keyOf(HALL));
});

// The second battle with the rival.

const CHOICES: { yours: string; chose: Flag[]; team: [string, number][] }[] = [
  {
    yours: "oakub",
    chose: ["new-game", "chose-oakub"],
    team: [
      ["nibbin", 8],
      ["wickling", 9],
    ],
  },
  {
    yours: "wickling",
    chose: ["new-game", "chose-wickling"],
    team: [
      ["nibbin", 8],
      ["stillet", 9],
    ],
  },
  {
    yours: "stillet",
    chose: ["new-game", "chose-stillet"],
    team: [
      ["nibbin", 8],
      ["oakub", 8],
    ],
  },
  // From before there was a choice.
  {
    yours: "oakub",
    chose: [],
    team: [
      ["nibbin", 8],
      ["wickling", 9],
    ],
  },
];
const FOUGHT = CHOICES.flatMap((one) =>
  EGGS.flatMap(([name, eggs]) =>
    [true, false].map((win) => ({ ...one, name, eggs, win, first: one.chose[1] ?? "no choice" })),
  ),
);
const tamsIn = (one: Game) =>
  one.world.people["waxham-gym"].map(({ id }) => id).filter((id) => /^(rival-|tam)/.test(id));
const LEVER_OPEN: Flag[] = ["mill-felt", "mill-clear"];

test.each(FOUGHT)(
  "the rival in the hive hall, $first, $name, won: $win: once, and any save leads on",
  ({ yours, chose, team, eggs, win }) => {
    const { trainer } = ZONES["waxham-gym"].people[`rival-${yours}`];
    const id = `rival-2-${yours}`;
    expect(trainer).toMatchObject({ id, name: "Tam", skill: "able" });
    expect(trainer!.team.map(({ who, level }) => [who, level])).toEqual(team);

    const one = game([...chose, "badge-1", ...LEVER_OPEN], { at: HALL, dir: "up" }, false);
    one.party = [...eggs, win ? FIGHTER : { ...FIGHTER, hp: 1 }];
    one.safe = LEVER;
    stepOn(one, "up");
    // The door fades to black first.
    for (let t = 0; t < 3000 && !same(one.at, LOBBY); t += 10) one.tick(10);
    expect([keyOf(one.at), tamsIn(one)]).toEqual([keyOf(LOBBY), [`rival-${yours}`]]);
    let battles = 0;
    let fighting = false;
    const saves = new Set<string>();
    const keep = () => {
      const now = one.top?.kind === "battle";
      if (now && !fighting) battles++;
      // Its messages open over it.
      if (now || one.free) fighting = now;
      saves.add(JSON.stringify(toSave(one)));
    };
    keep();
    // It starts by itself.
    for (let t = 0; t < 3000 && !one.cutscene; t += 10) one.tick(10);
    expect(one.cutscene).not.toBeNull();
    play(one, win, keep);
    expect(battles).toBe(1);

    const { flags } = one.world;
    expect([...flags].filter((flag) => flag.startsWith("rival-2-")).sort()).toEqual(
      win ? ["rival-2-fought", id, "rival-2-won"].sort() : ["rival-2-fought"],
    );
    expect([keyOf(one.at), keyOf(one.safe)]).toEqual(
      [win ? inHall(8, 31) : LEVER, LEVER].map(keyOf),
    );
    expect(one.money).toBe(win ? 3000 + 16 * team[1][1] : 2700);
    if (!win) expect(steady(one.party)).toEqual(steady([...eggs, healed(FIGHTER)]));

    /** On to Ivy without another battle first. */
    const goOn = (later: Game) => {
      later.tick(400);
      walk(later, HALL);
      expect(later.cutscene).toBeNull();
      stepOn(later, "up");
      later.tick(2000);
      expect([later.cutscene, tamsIn(later)]).toEqual([null, ["tam"]]);
      const met = trainerOf("waxham-gym-ivy").seen[0];
      walk(later, met);
      later.tick(20);
      expect(later.cutscene).not.toBeNull();
      play(later, true);
      expect(later.world.flags).toContain("waxham-gym-ivy");
    };

    const kinds = new Set<string>();
    for (const save of saves) {
      const { state, repairs } = read(JSON.parse(save));
      expect(repairs).toEqual([]);
      const had = state.world.flags.has("rival-2-fought");
      const key = JSON.stringify([[...state.world.flags], keyOf(state.at), keyOf(state.safe)]);
      if (kinds.has(key)) continue;
      kinds.add(key);
      const later = game([], { at: LOBBY, dir: "up" });
      later.load(state);
      later.tick(20);
      // Again only if it was never begun.
      expect(later.cutscene !== null, save).toBe(!had);
      if (!had) {
        later.party = later.party.map(healed);
        play(later, true);
        expect(later.world.flags).toContain("rival-2-won");
      }
      goOn(later);
    }
    expect(kinds.size).toBeGreaterThan(1);
    goOn(one);
  },
  SLOW,
);

test.each(CHOICES)(
  "with nobody who can battle, the rival waits, wins nothing, and battles you later: $chose",
  ({ yours, chose }) => {
    const flags = [...chose, "badge-1", ...LEVER_OPEN];
    const one = game(flags, { at: HALL, dir: "up" });
    one.party = [EGG, { ...FIGHTER, hp: 0 }];
    stepOn(one, "up");
    one.tick(1000);
    expect([one.cutscene, tamsIn(one)]).toEqual([null, [`rival-${yours}`]]);
    // In front of him, and beside him.
    for (const [at, dir] of [
      [inHall(11, 31), "right"],
      [inHall(12, 32), "up"],
    ] as const) {
      walk(one, at);
      one.dir = dir;
      one.pressA();
      play(one, true);
      one.tick(400);
    }
    // Past him as well.
    walk(one, SKEP.at);
    expect([keyOf(one.at), [...one.world.flags]]).toEqual([keyOf(SKEP.at), flags]);
    walk(one, HALL);
    one.party = one.party.map(healed);
    stepOn(one, "up");
    one.tick(20);
    play(one, true);
    expect([...one.world.flags]).toEqual([
      ...flags,
      "rival-2-fought",
      `rival-2-${yours}`,
      "rival-2-won",
    ]);
  },
  SLOW,
);

test(
  "the hive hall after losing to everyone in it once, from the door to the badge",
  () => {
    const one = game([...WON, "badge-1", ...LEVER_OPEN], { at: HALL, dir: "up" });
    one.safe = LEVER;
    const ids = ["rival-2-oakub", ...HALL_TRAINERS];
    for (const [i, id] of ids.entries())
      for (const win of i ? [false, true] : [false]) {
        one.tick(400);
        walk(one, SKEP.at);
        if (!one.cutscene) one.tick(20);
        if (!win) one.party = one.party.map((hurt) => ({ ...hurt, hp: 1 }));
        play(one, win);
        expect([id, one.world.flags.has(id)]).toEqual([id, win]);
        if (!win) expect(keyOf(one.at)).toBe(keyOf(LEVER));
      }
    expect([one.gyms, one.can("cut")]).toEqual([2, true]);
    expect(one.world.flags).not.toContain("rival-2-won");
  },
  SLOW,
);
