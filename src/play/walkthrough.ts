import { expect, test } from "vite-plus/test";
import { create, healed, type Creature } from "../creatures/creature";
import { withMore } from "../items/bag";
import { EGG_STEPS } from "../creatures/breeding";
import { explore, steps, withoutLoose } from "../map/roam";
import {
  act,
  ahead,
  canStand,
  DIRS,
  floorAt,
  keyOf,
  move,
  newWorld,
  same,
  watched,
  type Ability,
  type Dir,
} from "../map/rules";
import { BADGES, type Badge, type Flag, type Step } from "../map/story";
import { HOME, START, wayFrom, ZONES, type Place, type ZoneId } from "../map/zones";
import { ABILITIES, Game } from "./game";
import { read, TIMES, toSave, type State } from "./save";

/*
 * Walks through the game as a player would, for `chapter-1.test.ts` and on. Nobody can get stuck in it.
 * For a new part, add rows to `STAGES` and `TRAINERS`, and scenes and edges to the chapter's test.
 * Healing places are found by themselves.
 */

export const SLOW = 300_000;
export const dirs = Object.keys(DIRS) as Dir[];
export const place = (zone: ZoneId, x: number, y: number): Place => ({ zone, x, y });

/** Made for trying things, and not joined to the story. */
const STAGING = ["valley", "room", "cave"];
const STORY = Object.values(ZONES).filter(({ id }) => !STAGING.includes(id));

export type Spot = { at: Place; dir: Dir };
export const HUT: Spot = { at: place("fold2-papermaker", 5, 5), dir: "up" };
export const PROFESSOR: Spot = { at: place("flyleaf-lab", 6, 3), dir: "up" };
export const ANGLER: Spot = { at: place("jotterby-angler", 5, 5), dir: "up" };
export const TOP = place("fold2", 11, 2);
export const ROAD_END = place("fold3", 11, 4);
/** The last tile before the way out to Waxham. */
export const CAVE_END = place("pinhole", 33, 30);
export const GYM_DOOR = place("gusset-gym", 7, 19);
export const STAIRS = place("gusset-gym", 7, 3);
/** Below the gym's door in Gusset. */
const [doorX, doorY] = ZONES.gusset.ways.gym.at;
export const LOCKED = place("gusset", doorX, doorY + 1);
/** Where its scene walks you back to. */
export const BACK = ahead(LOCKED, "down");
export const GLIM: Spot = { at: place("gusset-loft", 7, 3), dir: "up" };
export const NEST: Spot = { at: place("kitestring", 7, 13), dir: "down" };
export const CARRIER: Spot = { at: place("lake", 16, 12), dir: "down" };
export const JOTTERBY = place("jotterby-healing", 4, 5);
export const MILL_DOOR = place("waxham-mill", 3, 14);
export const LEVER = place("waxham-mill", 8, 3);
export const FELT: Spot = { at: place("waxham-mill", 6, 5), dir: "left" };
/** Below the hive hall's door. */
export const HALL = place("waxham", 23, 9);
export const LOBBY = place("waxham-gym", 8, 35);
/** Where every wrong stair in the hive hall comes out. */
export const AGAIN = place("waxham-gym", 8, 33);
export const FOREST_END = place("pulpwood", 21, 42);
/** Before the bushes outside Cardstoke. */
export const BUSHES = place("fold4", 55, 13);
export const KEEPER: Spot = { at: place("fold4-daycare", 6, 4), dir: "up" };
export const SKEP: Spot = { at: place("waxham-gym", 8, 3), dir: "up" };

export const HALL_DOOR = place("cardstoke-gym", 7, 24);
export const SAM: Spot = { at: place("cardstoke-gym", 7, 3), dir: "up" };

/** In order. What has happened, and where to go next. The last one that holds is where a game is. */
export const STAGES: { name: string; flags: Flag[]; goal: Place }[] = [
  { name: "before the packet", flags: [], goal: HUT.at },
  { name: "with the packet", flags: ["packet-got"], goal: PROFESSOR.at },
  { name: "after giving it", flags: ["packet-got", "packet-given"], goal: GLIM.at },
  {
    name: "with the first badge",
    flags: ["packet-got", "packet-given", "badge-1"],
    goal: MILL_DOOR,
  },
  {
    name: "with Felt gone",
    flags: ["packet-got", "packet-given", "badge-1", "mill-felt"],
    goal: LEVER,
  },
  {
    name: "with the mill settled",
    flags: ["packet-got", "packet-given", "badge-1", "mill-felt", "mill-clear"],
    goal: SKEP.at,
  },
  {
    name: "with the second badge",
    flags: ["packet-got", "packet-given", "badge-1", "mill-felt", "mill-clear", "badge-2"],
    goal: HALL,
  },
];

/** What the badges among these flags allow. */
export const allowed = (flags: Iterable<string>): Ability[] =>
  [...flags].flatMap((flag) => BADGES[flag as Badge]?.ability ?? []);
/** Places that need Light to get to. */
export const isPastDark = ({ zone }: Place) => zone.startsWith("waxham");
/** Places that need Cut to get to. */
export const isPastBushes = ({ zone }: Place) => zone.startsWith("cardstoke");

/**
 * Every trainer on the way. `to` is the next place past them. `roundWith` is an
 * ability, won after them, that leads around them by the lake.
 */
type Forced = { id: string; forced: boolean; to: Place; roundWith?: Ability };
const TRAINERS: Record<2 | 3 | 4 | 5, Forced[]> = {
  2: [
    { id: "fold1-pip", forced: false, to: JOTTERBY },
    { id: "fold1-wren", forced: false, to: JOTTERBY },
    { id: "fold2-poppy", forced: true, roundWith: "climb", to: HUT.at },
    { id: "fold2-bram", forced: false, to: TOP },
    { id: "fold2-otis", forced: true, roundWith: "climb", to: TOP },
    { id: "fold2-lottie", forced: false, to: TOP },
    { id: "fold2-mabel", forced: true, roundWith: "climb", to: TOP },
  ],
  3: [
    { id: "gusset-gym-fern", forced: true, to: STAIRS },
    { id: "gusset-gym-jude", forced: true, to: STAIRS },
    // Nothing is past Glim, so this is only the way back.
    { id: "gusset-twill", forced: false, to: STAIRS },
    { id: "pulpwood-nell", forced: false, to: FOREST_END },
    { id: "pulpwood-orla", forced: false, to: FOREST_END },
    { id: "pulpwood-dag", forced: false, to: FOREST_END },
    { id: "pulpwood-tess", forced: false, to: FOREST_END },
    { id: "pulpwood-rolf", forced: false, to: FOREST_END },
    { id: "pulpwood-wim", forced: false, to: FOREST_END },
    { id: "fold4-ivo", forced: false, to: BUSHES },
    { id: "fold4-maud", forced: false, to: BUSHES },
    { id: "fold4-bert", forced: false, to: BUSHES },
    { id: "fold4-hugo", forced: false, to: BUSHES },
  ],
  4: [
    { id: "fold3-ned", forced: true, roundWith: "cut", to: ROAD_END },
    { id: "fold3-kit", forced: false, to: ROAD_END },
    { id: "fold3-iris", forced: true, roundWith: "cut", to: ROAD_END },
    { id: "fold3-vera", forced: false, to: ROAD_END },
    { id: "pinhole-moss", forced: false, to: CAVE_END },
    { id: "pinhole-gus", forced: true, roundWith: "cut", to: CAVE_END },
    { id: "pinhole-lost", forced: true, roundWith: "cut", to: CAVE_END },
    { id: "mill-one", forced: true, to: LEVER },
    { id: "mill-two", forced: true, to: LEVER },
    { id: "mill-three", forced: true, to: LEVER },
    { id: "mill-felt-battle", forced: true, to: LEVER },
    { id: "waxham-gym-ivy", forced: true, to: SKEP.at },
    { id: "waxham-gym-cole", forced: true, to: SKEP.at },
    // As with Glim, only the way back.
    { id: "waxham-skep", forced: false, to: LOBBY },
  ],
  5: [
    { id: "cardstoke-gym-marta", forced: true, to: SAM.at },
    { id: "cardstoke-gym-nils", forced: false, to: SAM.at },
    { id: "cardstoke-gym-piet", forced: false, to: SAM.at },
    { id: "cardstoke-sam", forced: false, to: HALL_DOOR },
  ],
};
export const ALL_TRAINERS = Object.values(TRAINERS).flat();

/** A side of a zone that is shut for now, and the only zones you can go to from there. */
export type Edge = { zone: ZoneId; side: Dir; to: ZoneId[]; hows: string[] };

export const WON: Flag[] = ["new-game", "chose-oakub", "rival-1-fought", "rival-1-won"];
export const LOST = WON.slice(0, 3);
/** The first gym is open, and Glim is in it. */
export const GIVEN: Flag[] = [...WON, "packet-given"];
/** The hive hall is open. */
export const OPEN: Flag[] = ["mill-felt", "mill-clear", "rival-2-fought"];

/** Talks and scenes that change something. Each ends with one of `done`. */
export type SceneRow = { name: string; flags: Flag[]; from: Spot; done: Flag[] };

/** What comes with a flag, once. */
const GIFTS: [Flag, string][] = [
  ["rod", "fishing-rod"],
  ["packet-given", "crumb-tin"],
  ["gym-1-disc", "rolling-pin-disc"],
  ["tower-disc", "broom-swat-disc"],
  ["egg-carrier", "egg-carrier"],
  ["night-band", "night-band"],
  ["home-map", "map"],
];

const inSteps = (all: Step[], zone: ZoneId): Place[] =>
  all.flatMap((step) => (step.do === "heal" ? [place(zone, ...step.at)] : []));
/** Everywhere losing can take you. */
export const HEALS: Place[] = [
  HOME,
  START,
  ...STORY.flatMap(({ id, people, scenes }) => [
    ...Object.values(people).flatMap(({ talks = [], trainer }) => [
      ...talks.flatMap((talk) => ("do" in talk ? inSteps(talk.do, id) : [])),
      ...inSteps(trainer?.wins ?? [], id),
      ...inSteps(trainer?.loses ?? [], id),
    ]),
    ...Object.values(scenes).flatMap((scene) => inSteps(scene.do, id)),
  ]),
];

type Reached = ReturnType<typeof explore>[number];
type Known = {
  found: Reached[];
  places: Set<string>;
  /** Where some layout has no way home. */
  stuck: Set<string>;
};
const known = new Map<string, Known>();
/** Everywhere you can get to from the start, worked out once for the same people and abilities. */
export function reach(flags: Iterable<string>, when: State["when"], can: Iterable<Ability>): Known {
  const facts = { flags: new Set(flags), when };
  const list = ABILITIES.filter((ability) => new Set(can).has(ability));
  const { people } = withoutLoose(newWorld(facts));
  const key = JSON.stringify([people, list, facts.flags.has("rod")]);
  let all = known.get(key);
  if (!all) {
    const found = explore([START], (ability) => list.includes(ability), undefined, facts);
    const home = new Set([found[0]]);
    for (const state of home) for (const before of state.from) home.add(before);
    const stuck = found.filter((state) => !home.has(state));
    const keys = (states: Reached[]) => new Set(states.map(({ at }) => keyOf(at)));
    known.set(key, (all = { found, places: keys(found), stuck: keys(stuck) }));
  }
  return all;
}

/** What is wrong with going on from these places. A way home is also a way to all that home reaches. */
export function noWayOn({ places, stuck }: Known, from: Place[], goals: Place[]): string[] {
  return [
    ...[...from, ...goals]
      .map(keyOf)
      .filter((at) => !places.has(at))
      .map((at) => `no way to ${at}`),
    ...[...stuck].map((at) => `no way home from ${at}`),
  ];
}

// A real game.

/** The same numbers every time during a battle, and nothing met on the way there. */
let seed = 0;
const random = () => {
  if (!seed) return 0.99;
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
export const game = (flags: Iterable<string>, { at, dir }: Spot, calm = true) => {
  const one = new Game(calm, undefined, undefined, undefined, undefined, undefined, random);
  one.abilities = new Set(allowed(flags));
  for (const flag of flags) one.world.flags.add(flag);
  one.world = newWorld({ flags: one.world.flags, when: one.when });
  one.party = [FIGHTER];
  Object.assign(one, { at, dir, safe: JOTTERBY });
  return one;
};
/** Too strong to lose by attacking, and short of the level it changes at. */
export const FIGHTER: Creature = {
  ...create("bruinut", 25, () => 0.5),
  moves: [
    { id: "button-bop", uses: 35 },
    { id: "sleeves-up", uses: 30 },
  ],
};
export const EGG: Creature = { ...create("nibbin", 1, () => 0.5), hp: 0, egg: EGG_STEPS };

/** Walks there by the shortest way, or until something starts. */
export function walk(one: Game, to: Place) {
  const world = withoutLoose(one.world);
  const ways = new Map([[keyOf(one.at), { at: one.at, way: [] as Dir[] }]]);
  for (const { at, way } of ways.values())
    for (const dir of dirs) {
      const step = move(world, at, dir, one.can);
      if ("to" in step && !ways.has(keyOf(step.to)))
        ways.set(keyOf(step.to), { at: step.to, way: [...way, dir] });
    }
  const found = ways.get(keyOf(to));
  if (!found) throw new Error(`No way from ${keyOf(one.at)} to ${keyOf(to)}`);
  one.running = true;
  for (const dir of found.way) {
    stepOn(one, dir);
    if (one.cutscene) return;
  }
}
/** One step, or through a way, or until something starts. */
export function stepOn(one: Game, dir: Dir) {
  const from = one.at;
  for (let t = 0; same(one.at, from) && !one.cutscene; t += 20) {
    if (t > 20_000) throw new Error(`Stopped at ${keyOf(from)}, going ${dir}`);
    const how = one.motion?.how;
    // Let go once a turn or a step has begun, so there is only one. A mat takes you at once.
    one.hold(!how || how === "bump" ? dir : null);
    if (same(one.at, from)) one.tick(20);
  }
  one.hold(null);
}
/** Presses on until the game is free. Loses by never attacking. */
export function play(one: Game, win: boolean, each = () => {}) {
  seed = 7;
  for (let t = 0; t < 600_000; t += 10) {
    one.tick(10);
    each();
    const { top } = one;
    if (!top && one.free) {
      seed = 0;
      return;
    }
    if (top?.kind === "say") one.pressA();
    else if (top?.kind === "battle") {
      const { ask } = top.state();
      if (ask?.kind === "choices") one.pressA();
      if (ask?.kind === "moves") {
        const want = ask.moves.findIndex(({ id }) => id === (win ? "button-bop" : "sleeves-up"));
        while (ask.at !== want) top.move!("down");
        one.pressA();
      }
    } else if (top) throw new Error(`${top.kind} is open`);
    each();
  }
  throw new Error("It never ended");
}

export const everyTrainer = STORY.flatMap(({ id: zone, people }) =>
  Object.entries(people).flatMap(([key, person]) =>
    person.trainer ? [{ zone, key, person, id: person.trainer.id }] : [],
  ),
);
/** The trainer, every tile they can watch, and where else you can talk to them from. */
export function trainerOf(id: string) {
  const { zone, person } = everyTrainer.find((one) => one.id === id)!;
  const { moves, dir } = person;
  const at = place(zone, ...person.at);
  const looks = moves && ("turn" in moves ? moves.turn : dirs);
  const seen = new Set([dir, ...(looks ?? [])].flatMap((way) => watched(newWorld(), at, way)));
  const beside = dirs.flatMap((dir) => {
    const next = ahead(at, dir);
    const isSeen = [...seen].some((spot) => same(spot, next));
    const back = dirs.find((way) => same(ahead(next, way), at))!;
    return canStand(newWorld(), next) && !isSeen ? [{ at: next, dir: back }] : [];
  });
  return { at, moves, seen: [...seen], beside };
}

export const EGGS: [string, Creature[]][] = [
  ["alone", []],
  ["with an egg", [EGG]],
];

/** An egg counts steps, and a second try takes more. */
export function steady(party: Creature[]) {
  return party.map((one) => (one.egg === undefined ? one : { ...one, egg: EGG_STEPS }));
}

/** Losing to each trainer of a chapter, then trying again. */
export function losing(chapter: keyof typeof TRAINERS, from = JOTTERBY) {
  test.each(
    TRAINERS[chapter].flatMap(({ id }) =>
      EGGS.flatMap(([name, eggs]) =>
        // Glim sees the only tile you can talk from.
        (trainerOf(id).beside.length ? ["sight", "talk"] : ["sight"]).map((by) => ({
          id,
          name,
          eggs,
          by,
        })),
      ),
    ),
  )(
    "$id by $by, $name: a loss is healed, and winning later ends the same",
    ({ id, eggs, by }) => {
      const { seen, moves, beside } = trainerOf(id);
      const ids = ALL_TRAINERS.map((one) => one.id);
      const others = ids.filter((one) => one !== id);
      // Or the guard stops you on the way to those after Glim.
      const badge = ids.indexOf(id) > ids.indexOf("gusset-twill") ? ["badge-1"] : [];
      // The mill is empty once it is settled, so only for those behind the hive hall's door. The wrestling hall opens once the lock is mended.
      const { zone } = trainerOf(id).at;
      const open: Flag[] =
        zone === "cardstoke-gym"
          ? ["badge-2", "rival-bike", "lock-fixed"]
          : zone === "waxham-gym"
            ? OPEN
            : zone === "waxham-mill"
              ? ["mill-argument"]
              : [];
      const start = () => {
        const one = game([...GIVEN, ...others, ...badge, ...open], { at: from, dir: "down" });
        one.safe = from;
        // Eggs first, so the battle has to skip them.
        one.party = [...eggs, FIGHTER];
        return one;
      };
      const meet = (one: Game) => {
        // Nothing can be pressed right after a battle.
        one.tick(400);
        if (by === "sight") {
          walk(one, seen[0]);
          // Until they look this way.
          for (let t = 0; t < 10_000 && !one.cutscene; t += 20) one.tick(20);
        } else {
          Object.assign(one, beside[0]);
          one.pressA();
        }
        expect(one.cutscene).not.toBeNull();
      };

      const first = start();
      meet(first);
      play(first, true);
      expect(first.world.flags).toContain(id);

      const again = start();
      again.party = again.party.map((one) => (one.egg === undefined ? { ...one, hp: 1 } : one));
      meet(again);
      play(again, false);
      expect(again.world.flags).not.toContain(id);
      expect([keyOf(again.at), again.money]).toEqual([keyOf(from), 2700]);
      expect(steady(again.party)).toEqual(steady([...eggs, healed(FIGHTER)]));
      expect(read(toSave(again)).repairs).toEqual([]);
      meet(again);
      play(again, true);

      const [a, b] = [first, again].map((one) => {
        const save = toSave(one);
        // Someone who looks about can see you sooner or later on the way.
        const { at, dir } = moves ? first : save;
        return { ...save, party: steady(save.party), at, dir };
      });
      expect({ ...b, money: b.money + 300 }).toEqual(a);
    },
    SLOW,
  );
}

/** Saving at any moment of these scenes. */
export function saving(scenes: SceneRow[]) {
  test("each scene starts facing who you came for", () => {
    for (const { name, flags, from } of scenes) {
      const world = newWorld({ flags: new Set(flags), when: "day" });
      expect(act(world, from.at, from.dir, () => false)?.does, name).toBe("talk");
    }
  });

  test.each(scenes)(
    "$name: a save from any moment opens whole and leads on",
    ({ flags, from, done }) => {
      /** Talks to whoever is there, unless a scene starts by itself. */
      const begin = (one: Game, each?: () => void) => {
        Object.assign(one, from);
        one.tick(10);
        if (!one.cutscene) one.pressA();
        play(one, true, each);
      };
      const saves = new Set<string>();
      const one = game(flags, from, false);
      for (const [flag, item] of GIFTS)
        if (flags.includes(flag)) one.bag = withMore(one.bag, item, 1);
      const keep = () => saves.add(JSON.stringify(toSave(one)));
      keep();
      begin(one, keep);
      expect(done.some((flag) => one.world.flags.has(flag))).toBe(true);
      // Before and after, at least.
      expect(saves.size).toBeGreaterThan(1);

      const whole = ({ world, bag }: Pick<State, "world" | "bag">) => {
        for (const [flag, item] of GIFTS)
          expect(bag.get(item) ?? 0, item).toBe(world.flags.has(flag) ? 1 : 0);
      };
      for (const save of saves) {
        const { state, repairs } = read(JSON.parse(save));
        expect(repairs).toEqual([]);
        whole(state);
        const { world, when, abilities, at, safe } = state;
        const stage = STAGES.findLast((row) => row.flags.every((flag) => world.flags.has(flag)))!;
        const all = reach(world.flags, when, abilities);
        expect(noWayOn(all, [at, safe], [stage.goal])).toEqual([]);

        const later = game([], from);
        later.load(state);
        begin(later);
        expect(
          done.some((flag) => later.world.flags.has(flag)),
          save,
        ).toBe(true);
        whole(later);
      }
    },
    SLOW,
  );
}

/** Edges that are closed for now. */
export function edging(edges: Edge[]) {
  test.each(edges)(
    "$zone is shut ($side), whatever you can do",
    ({ zone, side, to, hows }) => {
      const can = () => true;
      const here = reach(WON, "day", ABILITIES).found.filter(({ at }) => at.zone === zone);
      const next = here.flatMap(({ at, world }) =>
        steps(world, at, can).map((step) => step.at.zone),
      );
      expect([...new Set(next)].filter((id) => id !== zone).sort()).toEqual(to);

      // The furthest you can get, along every row or column.
      const [dx, dy] = DIRS[side];
      const far = new Map<number, Place>();
      for (const { at } of here) {
        const line = dx ? at.y : at.x;
        const last = far.get(line);
        if (!last || (at.x - last.x) * dx + (at.y - last.y) * dy > 0) far.set(line, at);
      }
      // A way or a join is one of `to`, not an edge.
      for (const [line, at] of far) {
        const next = ahead(at, side);
        if (wayFrom(next) || next.zone !== zone) far.delete(line);
      }
      const tried = new Set<string>();
      for (const at of far.values()) {
        const onWater = floorAt(newWorld(), at) === "~";
        for (const how of onWater ? ["surfing"] : ["walking", "biking"]) {
          const one = game([...WON, ...ALL_TRAINERS.map(({ id }) => id)], { at, dir: side });
          one.abilities = new Set(ABILITIES);
          one.biking = how === "biking";
          one.world.flags.add("bike");
          expect(one.surfing).toBe(onWater);
          one.hold(side);
          for (let t = 0; t < 3000; t += 20) {
            if (t % 400 === 0) one.pressA();
            one.tick(20);
            expect(keyOf(one.at), how).toBe(keyOf(at));
          }
          tried.add(how);
        }
      }
      expect([...tried].sort()).toEqual(hows);
    },
    SLOW,
  );
}

/** True if you can get there without stopping on any of these tiles. */
export function gets({ found }: Known, to: Place, without: Place[]): boolean {
  const shut = new Set(without.map(keyOf));
  // Back from there, since each state knows what it was reached from.
  const back = new Set(found.filter(({ at }) => same(at, to)));
  for (const state of back)
    for (const before of state.from) if (!shut.has(keyOf(before.at))) back.add(before);
  return back.has(found[0]);
}

/** Which trainers of a chapter you can walk past. */
export function forcing(chapter: keyof typeof TRAINERS) {
  test.each(TRAINERS[chapter])(
    "$id: forced is $forced",
    ({ id, forced, to, roundWith }) => {
      const { moves, seen } = trainerOf(id);
      for (const can of [
        chapter === 5 ? ["light", "cut"] : ["light"],
        ABILITIES,
      ] satisfies Ability[][])
        for (const when of TIMES) {
          const all = reach(GIVEN, when, can);
          expect(gets(all, to, [])).toBe(true);
          const round = can.some((ability) => ability === roundWith);
          expect(gets(all, to, seen), `${when}, with ${can.join(" ")}`).toBe(round || !forced);
        }
      if (!forced) return;
      // Looking away would let you past, and so would a tile where they can't walk up to you.
      expect(moves).toBeUndefined();
      for (const at of seen) {
        const one = game(GIVEN, { at, dir: "up" });
        one.tick(10);
        expect(one.cutscene, keyOf(at)).not.toBeNull();
      }
    },
    SLOW,
  );
}

export const COMING = ["walking", "biking"].flatMap((how) =>
  (["up", "left", "right"] as const).map((from) => ({ how, from })),
);
/** Steps onto the tile below a door with every ability, then holds up. */
export function comeTo(below: Place, flags: Flag[], how: string, from: Dir) {
  const [dx, dy] = DIRS[from];
  const at = { ...below, x: below.x - dx, y: below.y - dy };
  const one = game(flags, { at, dir: from });
  one.abilities = new Set(ABILITIES);
  one.biking = how === "biking";
  one.world.flags.add("bike");
  stepOn(one, from);
  expect(keyOf(one.at)).toBe(keyOf(below));
  one.hold("up");
  return one;
}
/** Pressing up again and again, a scene stops you every time, and you end free and outside. */
export function staysOut(one: Game) {
  const { zone } = one.at;
  let stops = 0;
  let playing = false;
  for (let t = 0; t < 15_000; t += 10) {
    if (one.cutscene && !playing) stops++;
    playing = one.cutscene !== null;
    if (one.top && t % 200 === 0) one.pressA();
    if (t % 1000 === 0) {
      one.hold(null);
      one.hold("up");
    }
    one.tick(10);
    expect(one.at.zone).toBe(zone);
  }
  expect(stops).toBeGreaterThan(1);
  one.hold(null);
  play(one, true);
  expect([one.at.zone, one.free]).toEqual([zone, true]);
}
