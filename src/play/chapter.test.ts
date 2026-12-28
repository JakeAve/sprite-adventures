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
  isTallGrass,
  keyOf,
  move,
  newWorld,
  same,
  watched,
  type Ability,
  type Dir,
} from "../map/rules";
import { BADGES, type Badge, type Flag, type Step } from "../map/story";
import {
  HOME,
  isDark,
  isUnlit,
  personAt,
  SIGHT,
  signAt,
  START,
  wayFrom,
  wordsAt,
  ZONES,
  type Place,
  type ZoneId,
} from "../map/zones";
import { STARTERS } from "./battle";
import { ABILITIES, Game, QUICK } from "./game";
import { read, SAVES, TIMES, toSave, type State } from "./save";

/*
 * Nobody can get stuck in chapter 1. For a new part, add rows to `STAGES`, `TRAINERS`, `SCENES` and
 * `EDGES`, and to `OLD` for a new kind of old save. Healing places are found by themselves.
 */

const SLOW = 300_000;
const dirs = Object.keys(DIRS) as Dir[];
const place = (zone: ZoneId, x: number, y: number): Place => ({ zone, x, y });

/** Made for trying things, and not joined to the story. */
const STAGING = ["valley", "room", "cave"];
const STORY = Object.values(ZONES).filter(({ id }) => !STAGING.includes(id));

type Spot = { at: Place; dir: Dir };
const HUT: Spot = { at: place("fold2-papermaker", 5, 5), dir: "up" };
const PROFESSOR: Spot = { at: place("flyleaf-lab", 6, 3), dir: "up" };
const ANGLER: Spot = { at: place("jotterby-angler", 5, 5), dir: "up" };
const TOP = place("fold2", 11, 2);
const ROAD_END = place("fold3", 11, 4);
/** The last tile before the way out to Waxham. */
const CAVE_END = place("pinhole", 33, 30);
const GYM_DOOR = place("gusset-gym", 7, 19);
const STAIRS = place("gusset-gym", 7, 3);
/** Below the gym's door in Gusset. */
const [doorX, doorY] = ZONES.gusset.ways.gym.at;
const LOCKED = place("gusset", doorX, doorY + 1);
/** Where its scene walks you back to. */
const BACK = ahead(LOCKED, "down");
const GLIM: Spot = { at: place("gusset-loft", 7, 3), dir: "up" };
const NEST: Spot = { at: place("kitestring", 7, 13), dir: "down" };
const CARRIER: Spot = { at: place("lake", 16, 12), dir: "down" };
const JOTTERBY = place("jotterby-healing", 4, 5);
const MILL_DOOR = place("waxham-mill", 3, 14);
const LEVER = place("waxham-mill", 8, 3);
const FELT: Spot = { at: place("waxham-mill", 6, 5), dir: "left" };
/** Below the hive hall's door. */
const HALL = place("waxham", 23, 9);
const LOBBY = place("waxham-gym", 8, 35);
/** Where every wrong stair in the hive hall comes out. */
const AGAIN = place("waxham-gym", 8, 33);
const FOREST_END = place("pulpwood", 21, 42);
/** Before the bushes outside Cardstoke. */
const BUSHES = place("fold4", 55, 13);
const KEEPER: Spot = { at: place("fold4-daycare", 6, 4), dir: "up" };
const SKEP: Spot = { at: place("waxham-gym", 8, 3), dir: "up" };

/** In order. What has happened, and where to go next. The last one that holds is where a game is. */
const STAGES: { name: string; flags: Flag[]; goal: Place }[] = [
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
const allowed = (flags: Iterable<string>): Ability[] =>
  [...flags].flatMap((flag) => BADGES[flag as Badge]?.ability ?? []);
/** Places that need Light to get to. */
const isPastDark = ({ zone }: Place) => zone.startsWith("waxham");

/**
 * Every trainer on the way. `to` is the next place past them. `roundWith` is an
 * ability, won after them, that leads around them by the lake.
 */
const TRAINERS: { id: string; forced: boolean; to: Place; roundWith?: Ability }[] = [
  { id: "fold1-pip", forced: false, to: JOTTERBY },
  { id: "fold1-wren", forced: false, to: JOTTERBY },
  { id: "fold2-poppy", forced: true, roundWith: "climb", to: HUT.at },
  { id: "fold2-bram", forced: false, to: TOP },
  { id: "fold2-otis", forced: true, roundWith: "climb", to: TOP },
  { id: "fold2-lottie", forced: false, to: TOP },
  { id: "fold2-mabel", forced: true, roundWith: "climb", to: TOP },
  { id: "gusset-gym-fern", forced: true, to: STAIRS },
  { id: "gusset-gym-jude", forced: true, to: STAIRS },
  // Nothing is past Glim, so this is only the way back.
  { id: "gusset-twill", forced: false, to: STAIRS },
  { id: "fold3-ned", forced: true, roundWith: "cut", to: ROAD_END },
  { id: "fold3-kit", forced: false, to: ROAD_END },
  { id: "fold3-iris", forced: true, roundWith: "cut", to: ROAD_END },
  { id: "fold3-vera", forced: false, to: ROAD_END },
  { id: "pinhole-moss", forced: false, to: CAVE_END },
  { id: "pinhole-gus", forced: true, roundWith: "cut", to: CAVE_END },
  { id: "mill-one", forced: true, to: LEVER },
  { id: "mill-two", forced: true, to: LEVER },
  { id: "mill-three", forced: true, to: LEVER },
  { id: "mill-felt-battle", forced: true, to: LEVER },
  { id: "waxham-gym-ivy", forced: true, to: SKEP.at },
  { id: "waxham-gym-cole", forced: true, to: SKEP.at },
  // As with Glim, only the way back.
  { id: "waxham-skep", forced: false, to: LOBBY },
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
];

/** A side of a zone that is shut for now, and the only zones you can go to from there. */
const EDGES: { zone: ZoneId; side: Dir; to: ZoneId[]; hows: string[] }[] = [
  ...(["up", "right"] as const).map((side) => ({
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
    hows: ["biking", "walking"],
  })),
  {
    zone: "fold4",
    side: "up",
    to: ["fold4-daycare", "lake", "pulpwood"],
    hows: ["biking", "walking"],
  },
];

const WON: Flag[] = ["new-game", "chose-oakub", "rival-1-fought", "rival-1-won"];
const LOST = WON.slice(0, 3);
/** The first gym is open, and Glim is in it. */
const GIVEN: Flag[] = [...WON, "packet-given"];
/** The hive hall is open. */
const OPEN: Flag[] = ["mill-felt", "mill-clear", "rival-2-fought"];
/** Talks and scenes that change something. Each ends with one of `done`. */
const SCENES: { name: string; flags: Flag[]; from: Spot; done: Flag[] }[] = [
  {
    name: "the first battle, then the errand",
    flags: LOST.slice(0, 2),
    from: PROFESSOR,
    // The professor asks later if the game was closed during the battle.
    done: ["rival-1-won", "rival-1-professor"],
  },
  { name: "the errand after a loss", flags: LOST, from: PROFESSOR, done: ["rival-1-professor"] },
  { name: "the errand in an old save", flags: [], from: PROFESSOR, done: ["rival-1-professor"] },
  { name: "the angler’s rod", flags: WON, from: ANGLER, done: ["rod"] },
  { name: "the papermaker’s packet", flags: WON, from: HUT, done: ["packet-got"] },
  {
    name: "giving the packet",
    flags: [...WON, "packet-got"],
    from: PROFESSOR,
    done: ["packet-given"],
  },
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
  { name: "beating Felt", flags: [...WON, "badge-1"], from: FELT, done: ["mill-felt"] },
  {
    name: "a beaten Felt who is still there",
    flags: [...WON, "badge-1", "mill-felt-battle" as string as Flag],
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
];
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

/** Saves from before the story, and the abilities each keeps. */
const OLD: { name: string; raw: object; can: Ability[] }[] = [
  { name: "before the opening", raw: { flags: [], abilities: ABILITIES }, can: ABILITIES },
  { name: "after the opening, won", raw: { flags: WON, abilities: ABILITIES }, can: ABILITIES },
  { name: "after the opening, lost", raw: { flags: LOST, abilities: ABILITIES }, can: ABILITIES },
  { name: "no field for abilities", raw: {}, can: ABILITIES },
  { name: "no abilities", raw: { abilities: [] }, can: [] },
  {
    name: "on the sea by Fold 2",
    raw: { at: place("fold2", 0, 20), abilities: ABILITIES },
    can: ABILITIES,
  },
];

const inSteps = (all: Step[], zone: ZoneId): Place[] =>
  all.flatMap((step) => (step.do === "heal" ? [place(zone, ...step.at)] : []));
/** Everywhere losing can take you. */
const HEALS: Place[] = [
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
function reach(flags: Iterable<string>, when: State["when"], can: Iterable<Ability>): Known {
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
function noWayOn({ places, stuck }: Known, from: Place[], goals: Place[]): string[] {
  return [
    ...[...from, ...goals]
      .map(keyOf)
      .filter((at) => !places.has(at))
      .map((at) => `no way to ${at}`),
    ...[...stuck].map((at) => `no way home from ${at}`),
  ];
}

// 1. A way on and a way home.

const NEW = STARTERS.flatMap((yours) => {
  const lost: Flag[] = ["new-game", `chose-${yours}` as Flag, "rival-1-fought"];
  return [
    { name: `${yours}, won`, flags: [...lost, "rival-1-won" as Flag] },
    { name: `${yours}, lost`, flags: lost },
  ].map((one) => ({ ...one, can: [] as Ability[], from: [] as Place[] }));
});
const opened = OLD.map(({ name, raw, can }) => {
  const { state, repairs } = read({ version: 1, ...raw });
  const { at, safe, world, abilities } = state;
  return { name, can, repairs, abilities, flags: [...world.flags], from: [at, safe] };
});

test("old saves open as they are, and keep their abilities", () => {
  for (const { name, repairs, abilities, can } of opened)
    expect([name, repairs, [...abilities]]).toEqual([name, [], can]);
});

const GAMES = [...NEW, ...opened];
test.each(GAMES.flatMap((game) => STAGES.map((stage) => ({ game, stage, name: game.name }))))(
  "$name, $stage.name: from every healing place there is a way on and a way home",
  ({ game, stage }) => {
    for (const when of TIMES)
      for (const rod of [[], ["rod"]]) {
        const can = [...game.can, ...allowed(stage.flags)];
        const all = reach([...game.flags, ...stage.flags, ...rod], when, can);
        const heals = HEALS.filter((at) => can.includes("light") || !isPastDark(at));
        expect(noWayOn(all, [...heals, ...game.from], [stage.goal, ANGLER.at]), when).toEqual([]);
      }
  },
  SLOW,
);

test(
  "before the first battle there is a way to the lab",
  () => {
    const { state, repairs } = read(SAVES.get("new-game-no-creature"));
    expect([repairs, [...state.abilities], state.party]).toEqual([[], ABILITIES, []]);
    // Without a creature, you are turned back at the edge of town.
    const town = [...HEALS, state.at].filter(({ zone }) => zone.startsWith("flyleaf"));
    const chosen = STARTERS.map((yours) => ["new-game", `chose-${yours}`]);
    for (const flags of [[...state.world.flags], ...chosen])
      for (const can of [[], ABILITIES])
        for (const when of TIMES)
          expect(noWayOn(reach(flags, when, can), town, [PROFESSOR.at])).toEqual([]);
  },
  SLOW,
);

// A real game.

/** The same numbers every time during a battle, and nothing met on the way there. */
let seed = 0;
const random = () => {
  if (!seed) return 0.99;
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
const game = (flags: Iterable<string>, { at, dir }: Spot, calm = true) => {
  const one = new Game(calm, undefined, undefined, undefined, undefined, undefined, random);
  one.abilities = new Set(allowed(flags));
  for (const flag of flags) one.world.flags.add(flag);
  one.world = newWorld({ flags: one.world.flags, when: one.when });
  one.party = [FIGHTER];
  Object.assign(one, { at, dir, safe: JOTTERBY });
  return one;
};
/** Too strong to lose by attacking, and short of the level it changes at. */
const FIGHTER: Creature = {
  ...create("bruinut", 25, () => 0.5),
  moves: [
    { id: "button-bop", uses: 35 },
    { id: "sleeves-up", uses: 30 },
  ],
};
const EGG: Creature = { ...create("nibbin", 1, () => 0.5), hp: 0, egg: EGG_STEPS };

/** Walks there by the shortest way, or until something starts. */
function walk(one: Game, to: Place) {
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
function stepOn(one: Game, dir: Dir) {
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
function play(one: Game, win: boolean, each = () => {}) {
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

const everyTrainer = STORY.flatMap(({ id: zone, people }) =>
  Object.entries(people).flatMap(([key, person]) =>
    person.trainer ? [{ zone, key, person, id: person.trainer.id }] : [],
  ),
);
/** The trainer, every tile they can watch, and where else you can talk to them from. */
function trainerOf(id: string) {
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

// The rival is fought once each time, won or lost: see `opening.test.ts`, and the end of this file.
test("every trainer but the rival has a row here", () => {
  const ids = everyTrainer.map(({ id }) => id).filter((id) => !id.startsWith("rival-"));
  expect(TRAINERS.map(({ id }) => id).sort()).toEqual(ids.sort());
});

// 2. Losing, then trying again.

const EGGS: [string, Creature[]][] = [
  ["alone", []],
  ["with an egg", [EGG]],
];
test.each(
  TRAINERS.flatMap(({ id }) =>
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
    const ids = TRAINERS.map((one) => one.id);
    const others = ids.filter((one) => one !== id);
    // Or the guard stops you on the way to those after Glim.
    const badge = ids.indexOf(id) > ids.indexOf("gusset-twill") ? ["badge-1"] : [];
    // The mill is empty once it is settled, so only for those behind the hive hall's door.
    const open = trainerOf(id).at.zone === "waxham-gym" ? OPEN : [];
    const start = () => {
      const one = game([...GIVEN, ...others, ...badge, ...open], { at: JOTTERBY, dir: "down" });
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
    expect([keyOf(again.at), again.money]).toEqual([keyOf(JOTTERBY), 2700]);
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
/** An egg counts steps, and a second try takes more. */
function steady(party: Creature[]) {
  return party.map((one) => (one.egg === undefined ? one : { ...one, egg: EGG_STEPS }));
}

test.each([
  { from: TOP, to: HUT },
  { from: place("fold1", 40, 9), to: { at: JOTTERBY, dir: "up" as Dir } },
])(
  "a fainted creature and an egg get to $to.at.zone, and go on",
  ({ from, to }) => {
    for (const eggFirst of [false, true]) {
      const fainted = { ...FIGHTER, hp: 0 };
      const one = game(WON, { at: from, dir: "down" });
      one.party = eggFirst ? [EGG, fainted] : [fainted, EGG];
      // Past trainers, who let you by.
      walk(one, to.at);
      expect([keyOf(one.at), one.cutscene]).toEqual([keyOf(to.at), null]);
      one.dir = to.dir;
      one.pressA();
      play(one, true);
      expect(steady(one.party)).toEqual(eggFirst ? [EGG, healed(FIGHTER)] : [healed(FIGHTER), EGG]);
      expect(keyOf(one.safe)).toBe(keyOf(to.at));
      expect(read(toSave(one)).repairs).toEqual([]);
      const next = to === HUT ? "fold2-otis" : "fold2-poppy";
      if (to !== HUT) one.world.flags.add("fold2-bram");
      walk(one, trainerOf(next).seen[0]);
      play(one, true);
      expect(one.world.flags).toContain(next);
    }
  },
  SLOW,
);

// 3. Saving at any moment.

test.each(SCENES)(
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

// 4. Closed edges.

test.each(EDGES)(
  "$zone is shut ($side), whatever you can do",
  ({ zone, side, to, hows }) => {
    const can = () => true;
    const here = reach(WON, "day", ABILITIES).found.filter(({ at }) => at.zone === zone);
    const next = here.flatMap(({ at, world }) => steps(world, at, can).map((step) => step.at.zone));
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
        const one = game([...WON, ...TRAINERS.map(({ id }) => id)], { at, dir: side });
        one.abilities = new Set(ABILITIES);
        one.biking = how === "biking";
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

// 5. Forced trainers, and the others.

/** True if you can get there without stopping on any of these tiles. */
function gets({ found }: Known, to: Place, without: Place[]): boolean {
  const shut = new Set(without.map(keyOf));
  // Back from there, since each state knows what it was reached from.
  const back = new Set(found.filter(({ at }) => same(at, to)));
  for (const state of back)
    for (const before of state.from) if (!shut.has(keyOf(before.at))) back.add(before);
  return back.has(found[0]);
}

test.each(TRAINERS)(
  "$id: forced is $forced",
  ({ id, forced, to, roundWith }) => {
    const { moves, seen } = trainerOf(id);
    for (const can of [["light"], ABILITIES] satisfies Ability[][])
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

test("each goal is a tile you can stand on, facing who you came for", () => {
  for (const { name, flags, from } of SCENES) {
    const world = newWorld({ flags: new Set(flags), when: "day" });
    expect(act(world, from.at, from.dir, () => false)?.does, name).toBe("talk");
  }
  for (const at of [...HEALS, ...STAGES.map(({ goal }) => goal)])
    expect(canStand(newWorld(), at), keyOf(at)).toBe(true);
});

// 6. The first gym.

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

test("a save from inside the old tower comes out in Gusset", () => {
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

const COMING = ["walking", "biking"].flatMap((how) =>
  (["up", "left", "right"] as const).map((from) => ({ how, from })),
);
/** Steps onto the tile below a door with every ability, then holds up. */
function comeTo(below: Place, flags: Flag[], how: string, from: Dir) {
  const [dx, dy] = DIRS[from];
  const at = { ...below, x: below.x - dx, y: below.y - dy };
  const one = game(flags, { at, dir: from });
  one.abilities = new Set(ABILITIES);
  one.biking = how === "biking";
  stepOn(one, from);
  expect(keyOf(one.at)).toBe(keyOf(below));
  one.hold("up");
  return one;
}
/** Pressing up again and again, a scene stops you every time, and you end free and outside. */
function staysOut(one: Game) {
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
    const others = TRAINERS.map(({ id }) => id).filter((id) => !gym.includes(id));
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

// 7. The road north and the cave.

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

// 8. Pulpwood and Fold 4, open before the mill is settled.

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
  const beaten = TRAINERS.map(({ id }) => id);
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

// 9. Waxham and the mill.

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
    const one = game(WON, { at: MILL_DOOR, dir: "up" });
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
    expect(inMill(one)).not.toContain("felt");
    expect(one.world.flags).not.toContain("mill-clear");

    walk(one, LEVER);
    expect(one.cutscene).not.toBeNull();
    play(one, true);
    expect(one.world.flags).toContain("mill-clear");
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
  "after Felt you can leave, or save and reload, and the lever still waits",
  () => {
    const one = game([...WON, ...MILL, "mill-felt"], { at: place("waxham-mill", 8, 5), dir: "up" });
    walk(one, place("waxham", 23, 24));
    walk(one, place("waxham-mill", 7, 3));
    expect([one.cutscene, inMill(one)]).toEqual([null, ["beekeeper", "one", "two", "three"]]);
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
    const one = game([...WON, ...MILL.slice(0, 3)], { at: place("waxham-mill", 8, 6), dir: "up" });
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
  [["mill-felt"], ["beekeeper", "one", "two", "three"]],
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
      const one = game(WON, { at: MILL_DOOR, dir: "up" });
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
      expect([...one.world.flags]).toEqual(WON);
      // The beekeeper puts that right.
      Object.assign(one, { at: place("waxham-mill", 3, 13) });
      walk(one, place("waxham-mill", 3, 12));
      one.dir = "left";
      one.pressA();
      play(one, true);
      expect(steady(one.party)).toEqual(party.map((each) => (each.egg ? EGG : healed(each))));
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

// 10. The hive hall.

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

// 11. The second battle with the rival.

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

// 12. What Tam says about catching, and what waits behind a bush.

const HOME_EDGE = place("fold1", 62, 8);
test.each<[string, Flag[], boolean]>([
  ["after a win", WON, true],
  ["after a loss", LOST, true],
  ["an old save from before the story", [], false],
  ["with the packet", [...WON, "packet-got"], false],
  ["once more", [...WON, "rival-catching"], false],
])("Tam says how to catch on the way into Fold 1, %s: %s", (_, flags, says) => {
  const one = game(flags, { at: place("fold1", 63, 8), dir: "left" });
  stepOn(one, "left");
  one.tick(20);
  expect([keyOf(one.at), one.cutscene !== null]).toEqual([keyOf(HOME_EDGE), says]);
  play(one, true);
  expect(one.world.flags.has("rival-catching")).toBe(says || flags.includes("rival-catching"));
  expect(one.world.people.fold1.map(({ id }) => id)).not.toContain("rival");
  one.tick(400);
  walk(one, place("fold1", 53, 5));
  expect(one.at.x).toBe(53);
});

test.each([
  { bush: place("fold1", 25, 12), from: { at: place("fold1", 25, 11), dir: "down" as Dir } },
  { bush: place("fold2", 19, 34), from: { at: place("fold2", 18, 34), dir: "right" as Dir } },
])("the item behind the bush at $bush.zone needs Cut", ({ bush, from }) => {
  const item = ahead(bush, from.dir);
  const beside = (can: Ability[]) =>
    dirs.some((dir) => reach(WON, "day", can).places.has(keyOf(ahead(item, dir))));
  expect([beside([]), beside(ABILITIES.filter((one) => one !== "cut"))]).toEqual([false, false]);
  const one = game(WON, from);
  one.pressA();
  expect(one.top).toBeUndefined();
  one.abilities.add("cut");
  one.pressA();
  stepOn(one, from.dir);
  one.tick(400);
  one.pressA();
  play(one, true);
  expect(one.world.taken).toContain(keyOf(item));
});
