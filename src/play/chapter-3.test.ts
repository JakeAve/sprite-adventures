import { expect, test } from "vite-plus/test";
import { healed } from "../creatures/creature";
import { EGG_STEPS } from "../creatures/breeding";
import { explore, steps, withoutLoose } from "../map/roam";
import { ahead, isTallGrass, keyOf, newWorld, type Ability } from "../map/rules";
import { type Flag } from "../map/story";
import { isDark, isUnlit, personAt, SIGHT, START, wayFrom, ZONES, type Place } from "../map/zones";
import { Game, QUICK } from "./game";
import { read, TIMES, toSave } from "./save";
import {
  SLOW,
  place,
  PROFESSOR,
  GYM_DOOR,
  STAIRS,
  LOCKED,
  BACK,
  GLIM,
  NEST,
  CARRIER,
  JOTTERBY,
  FOREST_END,
  BUSHES,
  KEEPER,
  ALL_TRAINERS,
  WON,
  GIVEN,
  HEALS,
  reach,
  game,
  FIGHTER,
  EGG,
  walk,
  stepOn,
  play,
  trainerOf,
  losing,
  saving,
  edging,
  forcing,
  COMING,
  comeTo,
  staysOut,
} from "./walkthrough";

/*
 * Chapter 3: home, the lake and the forest, and the first gym.
 */

losing(3);
forcing(3);
saving([
  {
    name: "the visit home",
    flags: [...WON, "packet-got", "packet-given"],
    from: { at: place("flyleaf-home", 2, 3), dir: "left" },
    done: ["home-map"],
  },
  {
    name: "the sweeper’s disc",
    flags: WON,
    from: { at: place("kitestring", 5, 19), dir: "up" },
    done: ["tower-disc"],
  },
  { name: "the egg in the nest", flags: WON, from: NEST, done: ["dust-egg"] },
  { name: "the Egg Carrier", flags: WON, from: CARRIER, done: ["egg-carrier"] },
  { name: "beating Glim", flags: GIVEN, from: GLIM, done: ["gym-1-disc"] },
  ...[[], ["badge-1" as Flag]].map((had) => ({
    name: `a beaten Glim${had.length ? " who still has the disc" : ", with no badge"}`,
    // A trainer's id is kept with the flags.
    // The badge alone is enough for Glim to be there.
    flags: [...(had.length ? WON : GIVEN), "gusset-twill" as string as Flag, ...had],
    from: GLIM,
    done: ["gym-1-disc" as Flag],
  })),
]);
edging([
  {
    zone: "fold4",
    side: "up",
    to: ["fold4-daycare", "lake", "pulpwood"],
    hows: ["biking", "walking"],
  },
]);

// The first gym.

/** The gaps in the gym’s three walls, from the bottom: how many bugs, and whether it goes on. */
test("in the jar house only one bug, then two, then three lead on", () => {
  const { bugs, rows, ways } = ZONES["gusset-gym"];
  const everyone = (one: Place) => withoutLoose(newWorld()).people[one.zone];
  expect(everyone(GYM_DOOR).length).toBeGreaterThan(0);
  const walls = [15, 9, 3].map((y) => bugs.filter((bug) => bug[1] === y));
  for (const [i, wall] of walls.entries()) {
    const gaps = rows[wall[0][1]].split("").flatMap((tile, x) => (tile === "." ? [x] : []));
    expect(wall.map(([x]) => x)).toEqual(gaps);
    expect(wall.map(([, , count]) => count).sort((a, b) => a - b)).toEqual([1, 2, 3]);
    for (const [x, y, count] of wall) expect(rows[y - 1][x] !== "#").toBe(count === i + 1);
  }
  expect(rows[2][7]).toBe("u");
  expect(ways.stairs.front).toEqual([STAIRS.x, STAIRS.y]);
});

test("the jar house is dark, but nobody is turned back, and Light lights it", () => {
  const one = game(GIVEN, { at: GYM_DOOR, dir: "up" });
  expect([one.unlit, one.can("light")]).toEqual([true, false]);
  one.pressQuick(QUICK.indexOf("Lamp"));
  play(one, true);
  expect(one.unlit).toBe(true);
  one.abilities.add("light");
  one.tick(400);
  one.pressQuick(QUICK.indexOf("Lamp"));
  expect(one.unlit).toBe(false);
  expect(read(toSave(one)).repairs).toEqual([]);
  walk(one, trainerOf("gusset-gym-fern").seen[0]);
  expect(one.cutscene).not.toBeNull();
});

test("a save from the old gym or tower, safe place and all, can lose a battle and walk on", () => {
  // Beaten, so that nobody stops the walk.
  const flags = [
    ...WON,
    "gusset-gym-fern",
    "gusset-gym-jude",
    "gusset-twill",
    "badge-1",
    "gym-1-disc",
  ];
  const spots: [zone: string, x: number, y: number][] = [
    ["gusset-gym", 11, 4],
    ["gusset-gym", 11, 8],
    ["gusset-gym", 7, 13],
    ["gusset-loft", 7, 3],
    ["kitestring3", 5, 6],
    ["kitestring3", 1, 8],
  ];
  for (const [zone, x, y] of spots) {
    const spot = place(zone, x, y);
    const { state } = read({ version: 1, at: spot, safe: spot, flags });
    // Home, or the way out is open.
    for (const at of [state.at, state.safe].filter((at) => keyOf(at) !== keyOf(START))) {
      const one = game([], GLIM);
      one.load(state);
      one.at = at;
      walk(one, wayFrom(CAVE_MOUTH)!);
      expect(keyOf(one.at)).toBe(keyOf(wayFrom(CAVE_MOUTH)!));
    }
  }
});

test("a save from inside the old tower gets out", () => {
  const flags = [...WON, "tower-hal", "tower-june", "tower-odd", "tower-disc"];
  for (const zone of ["kitestring", "kitestring2", "kitestring3"])
    for (const [x, y] of [
      [5, 9],
      [1, 8],
    ]) {
      const { state } = read({ version: 1, at: place(zone, x, y), flags });
      expect([state.at.zone, state.world.flags.has("tower-disc")]).toEqual([zone, true]);
      const one = game([], GLIM);
      one.load(state);
      walk(one, wayFrom(CAVE_MOUTH)!);
      expect(keyOf(one.at)).toBe(keyOf(wayFrom(CAVE_MOUTH)!));
    }
});

test.each([
  { door: "minder", house: "gusset-minder" },
  { door: "lantern-maker", house: "gusset-lantern-maker" },
  { door: "sleeper", house: "gusset-sleeper" },
])("from the south road you can visit $house, and come out below its door", ({ door, house }) => {
  const [x, y] = ZONES.gusset.ways[door].at;
  const inside = wayFrom(place("gusset", x, y))!;
  expect(inside.zone).toBe(house);
  const one = game(WON, { at: place("gusset", 14, 27), dir: "up" });
  expect(one.abilities.size).toBe(0);
  walk(one, inside);
  expect(keyOf(one.at)).toBe(keyOf(inside));

  const [{ at }] = Object.values(ZONES[house].people);
  walk(one, place(house, at[0], at[1] + 1));
  one.dir = "up";
  one.tick(400);
  one.pressA();
  one.tick(10);
  expect(one.top?.kind).toBe("say");
  play(one, true);

  walk(one, inside);
  one.tick(400);
  stepOn(one, "down");
  expect(keyOf(one.at)).toBe(keyOf(place("gusset", x, y + 1)));
});

test("the gym from the door: each loss puts you back where you last rested, and a win gives it all", () => {
  const one = game(GIVEN, { at: GYM_DOOR, dir: "up" });
  for (const id of ["gusset-gym-fern", "gusset-gym-jude", "gusset-twill"]) {
    for (const win of [false, true]) {
      one.tick(400);
      if (one.at.zone === JOTTERBY.zone) Object.assign(one, { at: GYM_DOOR });
      walk(one, GLIM.at);
      if (!one.cutscene) one.tick(20);
      if (!win) one.party = one.party.map((hurt) => ({ ...hurt, hp: 1 }));
      play(one, win);
      expect([id, one.world.flags.has(id)]).toEqual([id, win]);
      // Nobody in here heals you.
      expect(keyOf(one.safe)).toBe(keyOf(JOTTERBY));
      if (!win) {
        expect(keyOf(one.at)).toBe(keyOf(JOTTERBY));
        expect([one.gyms, one.abilities.size, one.bag.get("rolling-pin-disc") ?? 0]).toEqual([
          0, 0, 0,
        ]);
      }
    }
  }
  expect([one.gyms, [...one.abilities], one.bag.get("rolling-pin-disc")]).toEqual([
    1,
    ["light"],
    1,
  ]);
  // The way out is open.
  walk(one, GYM_DOOR);
  expect(keyOf(one.at)).toBe(keyOf(GYM_DOOR));
});

test.each([
  { had: [], gyms: 1, discs: 1 },
  { had: ["badge-1"], gyms: 1, discs: 1 },
  { had: ["gym-1-disc"], gyms: 1, discs: 0 },
])("a beaten Glim gives only what is missing, with $had", ({ had, gyms, discs }) => {
  const one = game([...GIVEN, "gusset-twill", ...had], GLIM);
  // Nobody has to be able to battle for it.
  one.party = [EGG, { ...FIGHTER, hp: 0 }];
  one.tick(10);
  expect(one.cutscene).toBeNull();
  one.pressA();
  play(one, true);
  expect([one.gyms, one.bag.get("rolling-pin-disc") ?? 0]).toEqual([gyms, discs]);
  one.tick(400);
  const after = [one.gyms, one.bag];
  one.pressA();
  play(one, true);
  expect([one.gyms, one.bag]).toEqual(after);
});

test("Glim gives nothing to someone who can’t battle", () => {
  const one = game(GIVEN, GLIM);
  one.party = [EGG, { ...FIGHTER, hp: 0 }];
  one.tick(10);
  one.pressA();
  play(one, true);
  expect([one.gyms, one.bag.get("rolling-pin-disc") ?? 0]).toEqual([0, 0]);
  expect([...one.world.flags]).toEqual(GIVEN);
});

test("walking past the shut gym’s door says nothing", () => {
  const one = game([], { at: ahead(LOCKED, "left"), dir: "right" });
  for (let i = 0; i < 2; i++) stepOn(one, "right");
  expect([keyOf(one.at), one.cutscene, one.top]).toEqual([
    keyOf(ahead(LOCKED, "right")),
    null,
    undefined,
  ]);
});
const upstairs = (one: Game) => one.world.people["gusset-loft"].map(({ id }) => id);

test.each(COMING)(
  "the first gym is shut until the packet is given, $how $from, whatever you can do",
  ({ how, from }) => {
    for (const flags of [[], ["rival-1-professor"], ["packet-got"]] satisfies Flag[][]) {
      const one = comeTo(LOCKED, flags, how, from);
      expect(upstairs(one)).toEqual([]);
      staysOut(one);
    }
    for (const flag of ["packet-given", "badge-1"] satisfies Flag[]) {
      const one = comeTo(LOCKED, [flag], how, from);
      for (let t = 0; t < 2000 && one.at.zone === "gusset"; t += 10) one.tick(10);
      expect(keyOf(one.at), flag).toBe(keyOf(GYM_DOOR));
      one.hold(null);
      one.tick(400);
      Object.assign(one, { at: STAIRS });
      stepOn(one, "up");
      expect([one.at.zone, upstairs(one)], flag).toEqual(["gusset-loft", ["glim"]]);
    }
  },
  SLOW,
);

/** Plays what is starting to its end, and gives each page said. */
function hear(one: Game): string[] {
  const said: string[] = [];
  one.tick(10);
  expect(one.cutscene).not.toBeNull();
  play(one, true, () => {
    const page = one.top?.kind === "say" ? one.top.lines().join(" ") : "";
    if (page && page !== said.at(-1)) said.push(page);
  });
  return said;
}
const SHUT = ["It’s locked. A sign says “Visiting professor.”"];
/** Presses up at the door, and gives what is said. */
function knock(one: Game) {
  one.tick(400);
  one.hold("up");
  for (let t = 0; t < 1000 && !one.cutscene; t += 10) one.tick(10);
  one.hold(null);
  return hear(one);
}
/** A game opened from a save there. */
const openAt = (flags: string[], at: Place) => {
  const { state, repairs } = read(toSave(game(flags, { at, dir: "down" })));
  expect(repairs).toEqual([]);
  const one = game([], GLIM);
  one.load(state);
  expect(keyOf(one.at)).toBe(keyOf(at));
  return one;
};
/** For a while, nothing starts and nobody moves you. */
const staysPut = (one: Game) => {
  const at = keyOf(one.at);
  for (let t = 0; t < 3000; t += 10) {
    one.tick(10);
    expect([keyOf(one.at), one.free, one.cutscene]).toEqual([at, true, null]);
  }
};

test.each([GYM_DOOR, STAIRS, GLIM.at])(
  "a save inside the shut gym, at $zone $x,$y, gets out, and in again once the packet is given",
  (at) => {
    const one = openAt([...WON, "gusset-gym-fern", "gusset-gym-jude"], at);
    expect(upstairs(one)).toEqual([]);
    // The way out ends below the door, which says why it is shut to whoever tries it.
    expect(keyOf(wayFrom(GYM_DOOR)!)).toBe(keyOf(LOCKED));
    walk(one, LOCKED);
    expect(keyOf(one.at)).toBe(keyOf(LOCKED));
    staysPut(one);
    expect(knock(one)).toEqual(SHUT);
    expect([keyOf(one.at), one.free]).toEqual([keyOf(LOCKED), true]);
    const bed = HEALS.find(({ zone }) => zone === "gusset-healing")!;
    walk(one, bed);
    expect(keyOf(one.at)).toBe(keyOf(bed));
    one.world.flags.add("packet-given");
    walk(one, GLIM.at);
    expect([keyOf(one.at), upstairs(one)]).toEqual([keyOf(GLIM.at), ["glim"]]);
  },
);

test("a save below the gym’s door is told it is shut only on trying it", () => {
  const one = openAt(WON, LOCKED);
  staysPut(one);
  expect(knock(one)).toEqual(SHUT);
  expect(keyOf(one.at)).toBe(keyOf(LOCKED));
  staysPut(one);
  for (const flag of ["packet-given", "badge-1"]) staysPut(openAt([...WON, flag], LOCKED));
});

test(
  "from the locked door to the lab, back to an open door, and on to the badge",
  () => {
    const gym = ["gusset-gym-fern", "gusset-gym-jude", "gusset-twill"];
    const others = ALL_TRAINERS.map(({ id }) => id).filter((id) => !gym.includes(id));
    const one = game([...WON, "rival-1-professor", "packet-got", ...others], {
      at: BACK,
      dir: "up",
    });
    walk(one, LOCKED);
    expect(knock(one)).toEqual(SHUT);
    walk(one, PROFESSOR.at);
    expect(keyOf(one.at)).toBe(keyOf(PROFESSOR.at));
    one.dir = PROFESSOR.dir;
    one.tick(400);
    one.pressA();
    expect(hear(one)).toContain("I’ll go and unlock it. Come and find me, " + one.name + "!");
    expect([one.world.flags.has("packet-given"), one.bag.get("crumb-tin")]).toEqual([true, 1]);
    walk(one, LOCKED);
    expect(keyOf(one.at)).toBe(keyOf(LOCKED));
    staysPut(one);
    for (const id of gym) {
      one.tick(400);
      walk(one, GLIM.at);
      if (!one.cutscene) one.tick(20);
      play(one, true);
      expect(one.world.flags).toContain(id);
    }
    expect([one.gyms, one.can("light")]).toEqual([1, true]);
  },
  SLOW,
);

// The Blind Fold and the lake.

/** Where you can walk in the Blind Fold from here, with no abilities, by `keyOf`. */
const walks = (from: Place) =>
  new Set(explore([from], () => false, "kitestring").map(({ at }) => keyOf(at)));
const CAVE_MOUTH = place("kitestring", ...ZONES.kitestring.ways.out.at);

test("all of the Blind Fold is dark, and can be walked without Light", () => {
  const reached = walks(CAVE_MOUTH);
  ZONES.kitestring.rows.forEach((row, y) =>
    row.split("").forEach((tile, x) => {
      const at = place("kitestring", x, y);
      if (tile !== ".") return;
      expect([isUnlit(at), isDark(at)], keyOf(at)).toEqual([true, false]);
      if (!personAt(newWorld(), at)) expect(reached, keyOf(at)).toContain(keyOf(at));
    }),
  );
  // Whoever is in there can feel their way out.
  const found = explore([CAVE_MOUTH], () => false, "kitestring");
  const home = new Set([found[0]]);
  for (const state of home) for (const before of state.from) home.add(before);
  expect(found.filter((state) => !home.has(state))).toEqual([]);
});

test.each([
  [5, 9],
  [1, 8],
])("a save from the old tower at %d,%d, with no Light, opens in the cave", (x, y) => {
  const spot = place("kitestring", x, y);
  const { state } = read({ version: 1, at: spot, safe: spot, flags: WON, abilities: [] });
  expect(state.at.zone).toBe("kitestring");
  for (const from of [state.at, state.safe])
    expect(explore([from], () => false).map(({ at }) => at.zone)).toContain("gusset");
});

test("without Light you can feel your way to the egg and back out", () => {
  const one = game(WON, { at: CAVE_MOUTH, dir: "up" });
  expect([one.unlit, one.can("light")]).toEqual([true, false]);
  walk(one, NEST.at);
  one.dir = NEST.dir;
  one.tick(400);
  one.pressA();
  play(one, true);
  expect(one.party.filter(({ egg }) => egg !== undefined)).toMatchObject([{ species: "dustkit" }]);
  const out = wayFrom(CAVE_MOUTH)!;
  walk(one, out);
  expect([keyOf(one.at), one.top]).toEqual([keyOf(out), undefined]);
  expect(read(toSave(one)).repairs).toEqual([]);
});

test.each([1, 6])("with %d in the team, the nest gives one egg, once", (count) => {
  const one = game([...WON, "badge-1"], NEST);
  one.party = Array.from({ length: count }, () => FIGHTER);
  one.tick(10);
  expect(one.a).toBe("Take");
  one.pressA();
  play(one, true);
  const eggs = () => [...one.party, ...one.kept].filter(({ egg }) => egg !== undefined);
  expect(eggs()).toMatchObject([{ species: "dustkit", level: 1, egg: EGG_STEPS, hp: 0 }]);
  expect([one.party.length, one.kept.length]).toEqual(count < 6 ? [count + 1, 0] : [6, 1]);
  expect(read(toSave(one)).repairs).toEqual([]);
  expect(one.world.people.kitestring.map(({ id }) => id)).toEqual(["sweeper"]);
  one.tick(400);
  expect(one.a).toBe("");
  // Gone for good.
  walk(one, wayFrom(CAVE_MOUTH)!);
  walk(one, NEST.at);
  expect([one.a, eggs().length]).toEqual(["", 1]);
});

test.each([
  { light: "no light", had: [] },
  { light: "a light", had: ["badge-1"] },
])(
  "with $light you can walk from Gusset to the lake, take the Egg Carrier, and walk back",
  ({ had }) => {
    const one = game([...WON, ...had], { at: wayFrom(CAVE_MOUTH)!, dir: "up" });
    walk(one, CARRIER.at);
    one.dir = CARRIER.dir;
    one.tick(400);
    one.pressA();
    play(one, true);
    expect(one.bag.get("egg-carrier")).toBe(1);
    expect(one.world.people.lake.map(({ id }) => id)).toEqual(["minnarch"]);
    expect(read(toSave(one)).repairs).toEqual([]);
    one.party = [FIGHTER, { ...EGG, egg: 101 }];
    walk(one, place("lake", 16, 9));
    expect(one.party[1].egg).toBe(95);
  },
);

test("the lake road opens the forest with no badge, and only Cut joins the forest to Waxham", () => {
  const zones = (from: Place, can: Ability[]) =>
    new Set(explore([from], (ability) => can.includes(ability)).map(({ at }) => at.zone));
  const shore = place("lake", 18, 4);
  const none = zones(shore, []);
  for (const zone of ["fold4-daycare", "pulpwood", "gusset"]) expect(none, zone).toContain(zone);
  expect(none).not.toContain("waxham");
  // Someone who was in the forest before the bushes were there.
  for (const at of [place("pulpwood", 16, 4), KEEPER.at]) {
    expect(zones(at, ["light"])).toContain("gusset");
    expect(zones(at, [])).toContain("gusset");
  }
  expect(zones(place("pulpwood", 16, 4), ["cut"])).toContain("waxham");
});

test("the forest road can't be walked without crossing tall grass, but the lake to the day care can", () => {
  const dry = (from: Place, to: Place) => {
    const world = newWorld();
    const can = (ability: Ability) => ability === "cut";
    const seen = new Map([[keyOf(from), from]]);
    for (const at of seen.values())
      for (const { at: next } of steps(world, at, can))
        if (/^(lake|fold4|pulpwood)$/.test(next.zone) && !isTallGrass(world, next))
          seen.set(keyOf(next), next);
    return seen.has(keyOf(to));
  };
  const door = place("fold4", 25, 21);
  expect(dry(place("lake", 18, 4), door)).toBe(true);
  expect(dry(place("pulpwood", 16, 4), FOREST_END)).toBe(false);
  expect(dry(FOREST_END, door)).toBe(false);
  expect(dry(door, BUSHES)).toBe(false);
});

test("the lake shore shows a waterfall and a Minnarch that nobody can get to yet", () => {
  const { rows, people } = ZONES.lake;
  const tip = place("lake", 16, 13);
  const { at: minnarch } = people.minnarch;
  const falls = rows.flatMap((row, y) =>
    row.split("").flatMap((tile, x) => (tile === "Y" ? [[x, y]] : [])),
  );
  // On the smallest screen, too.
  const inView = ([x, y]: number[], at: Place, down = 4) =>
    Math.abs(x - at.x) <= 4 && Math.abs(y - at.y) <= down;
  for (const fall of falls) expect(inView(fall, tip)).toBe(true);
  // The Minnarch only just: from the right of the tip, in the corner of the view.
  expect([16, 17].map((x) => inView(minnarch, place("lake", x, 13)))).toEqual([false, true]);
  // The way in to it can't be seen from land, even on the tallest phone.
  const y = rows.findIndex((row) => row.includes("@"));
  const whirlpool = [rows[y].indexOf("@"), y];
  for (const { at } of explore([tip], () => false))
    if (at.zone === "lake") expect(inView(whirlpool, at, SIGHT - 1), keyOf(at)).toBe(false);
  expect(newWorld().people.lake).toContainEqual({ id: "minnarch", at: minnarch, dir: "left" });

  const reach = (can: Ability[]) => explore([tip], (ability) => can.includes(ability), "lake");
  const isBeside = ({ at }: { at: Place }) =>
    Math.abs(at.x - minnarch[0]) + Math.abs(at.y - minnarch[1]) === 1;
  // A raft can go over the fall, and the stream leads home. Only Climb leads back up.
  const foot = Math.max(...falls.map(([, y]) => y));
  const below = place("lake", falls[0][0], foot + 1);
  const from = (at: Place, can: Ability[]) =>
    new Set(explore([at], (ability) => can.includes(ability)).map((state) => keyOf(state.at)));
  expect(from(tip, [])).not.toContain(keyOf(below));
  expect(from(tip, ["surf"])).toContain(keyOf(below));
  expect(from(below, ["surf"])).toContain(keyOf(START));
  expect(from(START, ["surf"])).toContain(keyOf(below));
  const up = (can: Ability[]) =>
    explore([below], (ability) => can.includes(ability), "lake").some(
      ({ at }) => at.y < falls[0][1],
    );
  expect([up(["surf"]), up(["surf", "climb"])]).toEqual([false, true]);
  for (const can of [["light"], ["light", "surf"], ["surf", "climb", "push"]] as Ability[][])
    expect(reach(can).some(isBeside)).toBe(false);
  expect(reach(["surf", "whirl"]).some(isBeside)).toBe(true);
});

// Pulpwood and Fold 4, open before the mill is settled.

test(
  "with Light alone you can get to all of the forest but what is past the bushes, which Cut opens",
  () => {
    const flags = [...WON, "badge-1"];
    const items = Object.entries(ZONES.fold4.items).map(([id, [x, y]]) => ({
      id,
      at: keyOf(place("fold4", x, y)),
    }));
    const past = (id: string) => id === "fold4-past-bushes";
    for (const when of TIMES) {
      const { places, stuck } = reach(flags, when, ["light"]);
      expect([...stuck]).toEqual([]);
      for (const at of [KEEPER.at, BUSHES, FOREST_END]) expect(places).toContain(keyOf(at));
      for (const { id, at } of items) expect(places.has(at), id).toBe(!past(id));
      for (const { at } of items) expect(reach(flags, when, ["light", "cut"]).places).toContain(at);
    }
  },
  SLOW,
);

test("you walk from Waxham to the day care, rest there, and leave someone", () => {
  const beaten = ALL_TRAINERS.map(({ id }) => id);
  const one = game([...WON, "badge-1", ...beaten], { at: place("waxham", 15, 25), dir: "down" });
  one.party = [{ ...FIGHTER, hp: 1 }, FIGHTER];
  walk(one, place("fold4-daycare", 3, 7));
  one.dir = "up";
  one.tick(400);
  one.pressA();
  play(one, true);
  expect([one.party[0], keyOf(one.safe)]).toEqual([healed(FIGHTER), "fold4-daycare,3,7"]);
  walk(one, KEEPER.at);
  one.dir = KEEPER.dir;
  one.tick(400);
  one.pressA();
  for (let t = 0; t < 20_000 && one.top?.kind !== "list"; t += 10) {
    one.tick(10);
    if (one.top?.kind === "say") one.pressA();
  }
  expect(one.top?.kind).toBe("list");
  expect(read(toSave(one)).repairs).toEqual([]);
});
