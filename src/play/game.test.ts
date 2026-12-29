import { beforeEach, expect, test } from "vite-plus/test";
import { hatched, layEgg } from "../creatures/breeding";
import { create, healed, type Creature } from "../creatures/creature";
import { MOVES } from "../creatures/moves";
import { expAt } from "../creatures/rules";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { BAG } from "../items/bag";
import type { ItemId } from "../items/items";
import { ahead, DIRS, keyOf, move, nearest, tileAt, type Dir } from "../map/rules";
import { SPOTS } from "../map/staging";
import { BADGES, type Moves, type Step } from "../map/story";
import { TRAINER_KINDS, type Trainer } from "../map/trainers";
import {
  around,
  build,
  HOME,
  wayFrom,
  wordsAt,
  ZONES,
  type Person,
  type ZoneFile,
  type ZoneId,
} from "../map/zones";
import { arrange, FRAME, sample, type Driver } from "./battle";
import { facing, gained } from "./cutscene";
import { BAD_LINKS, Game } from "./game";
import source from "./game.ts?raw";
import { canWrite, isName, LINE_HEIGHT, measure, wrap } from "./lettering";
import { cueFor } from "./music";
import { BADGE_W } from "./panel";
import { MONEY, read, toSave } from "./save";
import { SAVE_TEXT, sliderBox } from "./screens";
import { camera } from "./view";

let game: Game;
/** What every random draw gives. At first nothing wild is met; 0 meets something at each step. */
let roll: number;
const newGame = (calm = false, sound?: Game["sound"], jingle?: Game["jingle"]) =>
  new Game(calm, undefined, sound, undefined, undefined, jingle, () => roll);
beforeEach(() => {
  roll = 0.99;
  game = newGame();
  // Most tests are about the staging map.
  put("valley", 8, 9, "down");
});

const put = (zone: ZoneId, x: number, y: number, dir: Dir) => {
  game.at = { zone, x, y };
  game.dir = dir;
};
const wait = (ms: number) => {
  for (let t = 0; t < ms; t += 10) game.tick(10);
};
const walk = (dir: Dir, ms: number) => {
  game.hold(dir);
  wait(ms);
  game.hold(null);
  wait(600);
};
const where = () => keyOf(game.at);

test("a tap turns, a hold walks", () => {
  game.hold("right");
  wait(50);
  game.hold(null);
  wait(500);
  expect([where(), game.dir]).toEqual(["valley,8,9", "right"]);
  walk("right", 300);
  expect(where()).toBe("valley,10,9");
});

test("a flick shorter than a frame still turns", () => {
  game.hold("right");
  game.hold(null);
  wait(500);
  expect([where(), game.dir]).toEqual(["valley,8,9", "right"]);
});

test("speed does not depend on the frame rate", () => {
  const far = [7, 16, 33].map((frame) => {
    const g = newGame();
    g.dir = "right";
    g.running = true;
    g.hold("right");
    for (let t = 0; t < 1000; t += frame) g.tick(frame);
    return g.spot.x;
  });
  expect(Math.max(...far) - Math.min(...far)).toBeLessThan(0.3);
});

test("the door leads in, and the mat leads out", () => {
  put("valley", 12, 9, "up");
  walk("up", 200);
  expect(where()).toBe("room,4,7");
  walk("down", 200);
  expect(where()).toBe("valley,12,9");
});

test("steps count at the day care, through a door too, but not turns and bumps", () => {
  const steps = () => game.dayCare.left[0].steps;
  game.dayCare.left = [{ creature: create("minnet", 5, () => 0.5), steps: 0 }];
  game.party.push({ ...create("minnet", 1, () => 0.5), hp: 0, egg: 9 });
  game.hold("right");
  wait(50);
  game.hold(null);
  wait(500);
  expect([where(), game.dir, steps()]).toEqual(["valley,8,9", "right", 0]);
  walk("right", 300);
  expect([where(), steps()]).toEqual(["valley,10,9", 2]);
  // The house is in the way.
  put("valley", 11, 9, "up");
  walk("up", 500);
  expect([where(), steps()]).toEqual(["valley,11,9", 2]);
  put("valley", 12, 9, "up");
  walk("up", 200);
  expect([where(), steps(), game.party[1].egg]).toEqual(["room,4,7", 3, 6]);
});

test("bikes stay out of the house and off the water", () => {
  game.world.flags.add("bike");
  put("valley", 12, 9, "up");
  game.pressQuick(0);
  expect(game.biking).toBe(true);
  walk("up", 50);
  expect(game.biking).toBe(false);
  put("valley", 18, 11, "right");
  game.pressQuick(0);
  expect(game.a).toBe("Surf");
  game.pressA();
  wait(400);
  expect([game.surfing, game.biking]).toEqual([true, false]);
});

test("a bike rolls down the slope with no key held, and a walker does not", () => {
  put("valley", 24, 15, "down");
  wait(1000);
  expect(where()).toBe("valley,24,15");
  game.world.flags.add("bike");
  game.pressQuick(0);
  wait(1000);
  expect(where()).toBe("valley,24,21");
});

test("reading a sign types out, turns the page and closes", () => {
  put("valley", 10, 9, "up");
  expect(game.a).toBe("Read");
  game.pressA();
  expect(game.a).toBe("Next");
  walk("left", 300);
  expect(where()).toBe("valley,10,9");
  // The first page is already typed out: turn it, finish the second, close.
  for (let i = 0; i < 3; i++) game.pressA();
  expect(game.top).toBeUndefined();
});

test("the menu takes the directions, wraps, and remembers its place", () => {
  game.pressMenu();
  game.hold("up");
  game.hold(null);
  game.pressMenu();
  game.pressMenu();
  expect(game.top?.kind === "menu" && game.top.at()).toBe(7);
  expect(where()).toBe("valley,8,9");
});

test("holding against a boulder pushes it a tile a stride, following", () => {
  put("valley", 17, 17, "right");
  walk("right", 100);
  expect(tileAt(game.world, { zone: "valley", x: 19, y: 17 })).toBe("O");
  expect(where()).toBe("valley,18,17");
});

test("a pushed boulder slides with the hero behind it", () => {
  put("valley", 17, 17, "right");
  game.hold("right");
  game.tick(200);
  game.hold(null);
  expect(game.rolling!.x).toBeCloseTo(18.5);
  expect(game.spot.x).toBeCloseTo(17.5);
  expect(game.spot.lean[0]).toBeGreaterThan(0);
  expect(game.spot.frame).toBeGreaterThan(2);
  game.tick(200);
  expect(where()).toBe("valley,18,17");
});

test("getting on to surf is a hop to a waiting raft, splashing on landing", () => {
  const heard: string[] = [];
  game = newGame(false, (name) => heard.push(name));
  put("valley", 18, 11, "right");
  game.pressA();
  game.tick(200);
  expect(game.spot.lift).toBeGreaterThan(0);
  expect([game.surfing, game.boarding?.x, heard]).toEqual([false, 19, []]);
  wait(200);
  expect([game.surfing, game.boarding, heard]).toEqual([true, null, ["splash"]]);
});

test("pushing gets you off the bike, and a jump mid-push repaints", () => {
  put("valley", 17, 17, "right");
  game.world.flags.add("bike");
  game.biking = true;
  game.hold("right");
  game.tick(100);
  expect(game.biking).toBe(false);
  const painted = game.changes;
  game.jump(0);
  expect(game.changes).toBeGreaterThan(painted);
});

test("every spot can be jumped to", () => {
  SPOTS.forEach(([name, zone, x, y], i) => {
    game.jump(i);
    expect(game.at.zone, name).toBe(zone);
    expect(Math.hypot(game.at.x - x, game.at.y - y), name).toBeLessThan(4);
  });
});

test("every line can be written and fits its panel", () => {
  // Some lines are written where they are said.
  const said = (source.match(/this\.say\(\[\[.*/g) ?? []).flatMap((call) =>
    Array.from(call.matchAll(/"([^"]*)"/g), ([, line]) => line),
  );
  expect(said).toContain("No bikes indoors.");
  expect(said).toContain("You have no bike of");
  expect(said).toContain("without a light.");
  const inSteps = (steps: Step[]) =>
    steps.flatMap((step) => {
      if (step.do === "say") return [step.says];
      if (step.do === "badge") return [BADGES[step.flag].says];
      return step.do === "give" ? [gained("got", step.item, step.count)] : [];
    });
  const inZones = (zones: typeof ZONES) =>
    Object.values(zones).flatMap(({ people, signs, scenes }) => [
      ...[...Object.values(people), ...signs].map(({ says }) => says),
      ...signs.flatMap(({ later }) => (later ? [later.says] : [])),
      ...Object.values(people).flatMap(({ trainer: one }) =>
        one ? [one.says, ...inSteps(one.wins ?? []), ...inSteps(one.loses ?? [])] : [],
      ),
      ...[...Object.values(people), ...signs].flatMap(({ talks = [] }) =>
        talks.flatMap((talk) => ("do" in talk ? inSteps(talk.do) : [talk.says])),
      ),
      ...Object.values(scenes).flatMap((scene) => inSteps(scene.do)),
    ]);
  // No zone has every kind yet, so look for each in one made up.
  const give: Step = { do: "give", item: "bandage", flag: "gentleman-parcel" };
  const one = { at: [0, 0], who: "elder", dir: "down", says: [["a"]] } satisfies Person;
  const talks: Person["talks"] = [{ says: [["b"]] }, { do: [{ do: "say", says: [["c"]] }] }];
  const wins: Step[] = [{ do: "say", says: [["d"]] }];
  const loses: Step[] = [{ do: "say", says: [["e"]] }];
  const scenes = { all: { if: {}, do: [give] } };
  const made = build({
    made: {
      name: "",
      kind: "inside",
      grid: ".",
      people: { one: { ...one, talks, trainer: { ...trainer, wins, loses } } },
      signs: [{ at: [0, 0], says: [["f"]], talks: [{ says: [["g"]] }] }],
      scenes,
    },
  });
  expect(inZones(made).flat(2)).toEqual([
    "a",
    "f",
    "Stop.",
    "d",
    "e",
    "b",
    "c",
    "g",
    "You got a Bandage.",
  ]);
  const words = [...inZones(ZONES), ...Object.values(BADGES).map(({ says }) => says)];
  words.push(wordsAt({ zone: "room", x: 2, y: 3 }));
  const widest = "MMMMMMMMa";
  expect([isName(widest), measure(widest)]).toEqual([true, 52]);
  for (const raw of [...words, ...Object.values(BAD_LINKS), said].flat(2)) {
    const line = raw.replaceAll("{name}", widest).replaceAll("{starter}", widest);
    expect(canWrite(line), line).toBe(true);
    expect(measure(line), line).toBeLessThan(140);
  }
  for (const page of words.flat()) expect(page.length, page[0]).toBeLessThanOrEqual(2);
});

test("the Player screen shows name, money and badges, and every line fits", () => {
  const open = () => {
    game.pressMenu();
    const { top: list } = game;
    if (list?.kind !== "menu") throw new Error("no menu");
    list.rows.find(({ label }) => label === "Player")!.go();
    const { top } = game;
    if (top?.kind !== "list") throw new Error("no list");
    for (const { label, value, help, badge } of top.rows) {
      const shown = value?.() ?? "";
      const left = 9 + (badge ? BADGE_W : 0);
      expect(left + measure(label) + 3 + measure(shown), label).toBeLessThanOrEqual(
        top.frame.area[2],
      );
      expect(canWrite(label + shown + help), label).toBe(true);
      expect(wrap(help, top.frame.help![2] - 20).length, help).toBeLessThanOrEqual(2);
    }
    expect(top.rows.length * top.frame.rowH).toBeLessThanOrEqual(top.frame.area[3]);
    const rows = top.rows.map(({ label, value, badge }) => [label, value?.(), badge]);
    game.pressB();
    game.pressB();
    expect(game.top).toBeUndefined();
    return rows;
  };
  game.name = "MMMMMMMMa";
  game.money = MONEY.most;
  const first = [
    ["Name", "MMMMMMMMa", undefined],
    ["Money", "¤999,999", undefined],
  ];
  expect(open()).toEqual([...first, ["No badges yet", undefined, undefined]]);
  const [jarlight, beeswax, lock] = [
    ["Jarlight Badge", "Light", "badge-1"],
    ["Beeswax Badge", "Cut", "badge-2"],
    ["Lockwheel Badge", "Push", "badge-3"],
  ];
  game.world.flags.add("badge-2");
  expect(open()).toEqual([...first, beeswax]);
  game.world.flags.add("badge-1");
  expect(open()).toEqual([...first, jarlight, beeswax]);
  game.world.flags.add("badge-3");
  expect(open()).toEqual([...first, jarlight, beeswax, lock]);
});

test("a new game starts with no abilities", () => {
  game.newGame();
  expect((["surf", "cut", "light"] as const).filter(game.can)).toEqual([]);
  expect(game.abilities.size).toBe(0);
});

test("names are said as they are, wherever a line has {name} or {starter}", () => {
  game = newGame(true);
  game.name = "$&";
  game.party[0].name = "$&!";
  game.say([["Hi, {name}. {name}!", "It’s {name}."], ["Bye, {name}."], ["Go, {starter}!"]]);
  const lines = () => (game.top?.kind === "say" ? game.top.lines() : []);
  expect(lines()).toEqual(["Hi, $&. $&!", "It’s $&."]);
  game.pressA();
  expect(lines()).toEqual(["Bye, $&."]);
  game.pressA();
  expect(lines()).toEqual(["Go, $&!!"]);
});

test("every choice, value and help line can be written and fits", () => {
  const seen: string[] = [];
  const check = () => {
    const { top } = game;
    if (!top || !("rows" in top)) throw new Error("no rows");
    seen.push(top.kind);
    const [, , w] = top.frame.area;
    const right = top.kind === "options" ? sliderBox(0)[0] - top.frame.area[0] : w;
    for (const { label, help, value } of top.rows) {
      expect(canWrite(label + help + (value?.() ?? "")), label).toBe(true);
      expect(9 + measure(label), label).toBeLessThanOrEqual(right);
      if (value) expect(measure(value()), label).toBeLessThanOrEqual(sliderBox(0)[2]);
      const box = top.frame.help;
      if (!box) continue;
      const lines = wrap(help, box[2] - 20).length;
      expect((lines - 1) * 11 + LINE_HEIGHT, help).toBeLessThanOrEqual(box[3] - 2);
    }
  };
  game.openTitle(read(toSave(game)).state);
  check();
  game.screens = [];
  game.pressMenu();
  check();
  const { top } = game;
  if (top?.kind === "menu") top.rows.find(({ label }) => label === "Options")!.go();
  check();
  expect(seen).toEqual(["title", "menu", "options"]);
});

test("every message about saves can be written in five lines", () => {
  for (const text of Object.values(SAVE_TEXT)) {
    expect(canWrite(text), text).toBe(true);
    expect(wrap(text, 140).length, text).toBeLessThanOrEqual(5);
  }
});

test("the camera stops at the edges and centres a small map", () => {
  expect(camera(0, 448, 160)).toBe(0);
  expect(camera(440, 448, 160)).toBe(288);
  expect(camera(64, 128, 144)).toBe(-8);
  // An odd screen size must not leave the map half a pixel off.
  expect(camera(200, 448, 167)).toBe(125);
  // A map that carries on into the next never stops the camera.
  expect(camera(0, 448, 160, true)).toBe(-72);
  expect(camera(440, 448, 160, true)).toBe(368);
});

test("every door, stair, hole, panel and edge leads where it should", () => {
  // Or a scene stops you at the gym's door, at home, at the hive hall's, behind that one, and in Cardstoke.
  for (const flag of ["packet-given", "home-map", "mill-clear", "rival-2-fought", "rival-bike"])
    game.world.flags.add(flag);
  const ways = Object.entries(ZONES).flatMap(([zone, z]) =>
    Object.values(z.ways).map(({ at: [x, y] }) => ({ zone, x, y })),
  );
  for (const way of ways) {
    const to = wayFrom(way);
    if (!to) continue;
    const key = keyOf(way);
    const tries = (Object.keys(DIRS) as Dir[]).flatMap((dir) =>
      [way, ...(Object.keys(DIRS) as Dir[]).map((side) => ahead(way, side))].map((from) => ({
        from,
        dir,
      })),
    );
    const found = tries.find(({ from, dir }) => {
      if (tileAt(game.world, from) === undefined) return false;
      const step = move(game.world, from, dir, game.can);
      return (step.how === "way" || step.how === "edge") && keyOf(step.to) === keyOf(to);
    });
    expect(found, key).toBeDefined();
    put(found!.from.zone, found!.from.x, found!.from.y, found!.dir);
    walk(found!.dir, 50);
    expect(where(), key).toBe(keyOf(to));
  }
});

test("boulders go back when the player leaves by the edge", () => {
  put("valley", 17, 17, "right");
  walk("right", 100);
  put("valley", 26, 9, "right");
  walk("right", 50);
  expect(where()).toBe("valley,16,22");
  expect(tileAt(game.world, { zone: "valley", x: 18, y: 17 })).toBe("O");
});

test("a direction held while the menu opens does not move the cursor", () => {
  put("valley", 8, 9, "down");
  game.hold("down");
  wait(20);
  game.motion = null;
  game.pressMenu();
  wait(1000);
  expect(game.top?.kind === "menu" && game.top.at()).toBe(0);
});

test("moving around makes its sounds", () => {
  const heard: string[] = [];
  game = newGame(false, (name) => heard.push(name));
  put("valley", 12, 9, "up");
  walk("up", 200);
  expect(heard).toEqual(["door"]);

  heard.length = 0;
  game.jump(4); // Ledges
  walk(game.dir, 200);
  expect(heard).toEqual(["jump", "land"]);

  heard.length = 0;
  put("valley", 1, 12, "right");
  walk("right", 200);
  expect(heard).toEqual(["grass"]);

  heard.length = 0;
  put("valley", 1, 9, "left");
  walk("left", 1000);
  expect(heard.filter((name) => name === "bump").length).toBeLessThanOrEqual(3);
  expect(heard).toContain("bump");
});

test("finding an item and being seen play a jingle, not a sound", () => {
  const heard: string[] = [];
  const hear = (name: string) => heard.push(name);
  game = newGame(false, hear, hear);
  game.jump(16); // Item on the ground
  game.pressA();
  expect(heard).toEqual(["found"]);

  heard.length = 0;
  game.screens = [];
  put("valley", 11, 12, "down");
  walk("down", 200);
  expect(heard).toEqual(["spotted"]);
});

test("cutting plays out on the tile, unless calm", () => {
  put("valley", 3, 16, "up");
  game.pressA();
  expect(game.effects).toMatchObject([{ kind: "cut", at: { x: 3, y: 15 } }]);
  game = newGame(true);
  put("valley", 3, 16, "up");
  game.pressA();
  expect([game.effects, tileAt(game.world, { zone: "valley", x: 3, y: 15 })]).toEqual([[], "."]);
});

test("the title: skip the intro, open the choices, start a new game", () => {
  game.openTitle();
  const top = game.top;
  if (top?.kind !== "title") throw new Error("no title");
  // Silent and unmoving until the first press, which starts the intro and its music.
  wait(3000);
  game.pressB();
  expect([top.age(), game.scene.music]).toEqual([0, null]);
  game.pressA();
  expect(game.scene.music).toBe("Shimmer");
  game.pressA();
  // Still a real number, or the prompt, clouds and twinkling stop.
  expect([top.open(), Number.isFinite(top.age())]).toEqual([false, true]);
  game.pressA();
  expect([top.open(), top.rows.map((row) => row.label)]).toEqual([true, ["New game", "Load file"]]);
  game.pressA();
  wait(600);
  game.pressB();
  expect(game.top?.kind === "list" && game.top.rows.map((row) => row.label)).toEqual([
    "Boy",
    "Girl",
  ]);
  expect(where()).toBe(keyOf(HOME));
});

test("Continue loads the recent game behind the fade", () => {
  const state = read({ version: 1, at: { zone: "cave", x: 1, y: 2 } }).state;
  game.openTitle(state);
  game.pressA();
  game.pressA();
  game.pressA();
  game.pressA();
  wait(200);
  expect([where(), game.top, game.darkness > 0]).toEqual(["cave,1,2", undefined, true]);
  wait(600);
  expect(game.free).toBe(true);
});

test("a double tap on Begin leaves the intro playing", () => {
  game.openTitle();
  const top = game.top;
  if (top?.kind !== "title") throw new Error("no title");
  game.tap(80, 70);
  wait(100);
  game.tap(80, 70);
  expect(top.age()).toBe(100);
});

test("a double tap on the title only opens the choices", () => {
  game.openTitle();
  game.pressA();
  wait(3000);
  game.tap(80, 70);
  game.tap(80, 70);
  wait(600);
  expect(game.top?.kind).toBe("title");
  game.tap(80, 70);
  wait(600);
  // New game: the story, not the title.
  expect(game.top?.kind).toBe("say");
});

const trainer: Trainer = {
  id: "east-guard",
  name: "Al",
  skill: "new",
  says: [["Stop."]],
  team: [{ who: "nibbin", level: 5 }],
};
/** West's row y is east's row y - 1. */
function withPair(run: () => void) {
  Object.assign(
    ZONES,
    build({
      west: {
        name: "",
        kind: "outside",
        grid: `
#####
#C...
#.~~~
#...>
#..__
#...~
#....`,
        joins: [{ side: "right", to: "east", by: 1 }],
      },
      east: {
        name: "",
        kind: "outside",
        grid: `
...##
~~~~#
...##
__..#
~~~~#
....#`,
        joins: [{ side: "left", to: "west", by: -1 }],
        people: { guard: { at: [3, 5], who: "netter", dir: "left", says: [], trainer } },
      },
    }),
  );
  game = newGame();
  try {
    run();
  } finally {
    delete ZONES.west;
    delete ZONES.east;
  }
}
/** Tick until the hero stops, checking that the picture never jumps and never fades. */
function glide(dir: Dir | null, stop: string) {
  const frame = around(game.at.zone);
  const seen = () => {
    const corner = frame.find(({ zone }) => zone === game.at.zone)!;
    return [game.spot.x + corner.x, game.spot.y + corner.y];
  };
  let last = seen();
  game.hold(dir);
  for (let t = 0; t < 10_000; t += 10) {
    game.tick(10);
    const now = seen();
    // The fastest here is a slide, at 67 ms a tile.
    expect(Math.hypot(now[0] - last[0], now[1] - last[1])).toBeLessThan(0.2);
    expect(game.fade).toBeNull();
    last = now;
    // Let go on the way there, so this is the last step.
    if (game.motion && keyOf(game.motion.to) === stop) game.hold(null);
    if (where() === stop && !game.motion) break;
  }
  expect(where()).toBe(stop);
}

test("walking, surfing, hopping and sliding carry on over a joined edge", () => {
  withPair(() => {
    put("west", 3, 1, "right");
    glide("right", "east,1,0");
    glide("left", "west,3,1");

    put("west", 3, 2, "right");
    glide("right", "east,2,1");
    glide("left", "west,2,2");

    put("west", 3, 3, "right");
    glide("right", "east,0,2");

    put("west", 2, 4, "right");
    glide("right", "east,2,3");
    glide("left", "west,2,4");
  });
});

test("a new game walks from your house to Fold 1 and back, and in and out of every door", () => {
  game = newGame();
  expect([where(), game.dir]).toEqual(["flyleaf,6,7", "down"]);
  glide("down", "flyleaf,6,8");
  glide("right", "flyleaf,8,8");
  glide("down", "flyleaf,8,14");
  glide("left", "fold1,60,8");
  glide("right", "flyleaf,8,14");
  glide("up", "flyleaf,8,8");
  glide("left", "flyleaf,6,8");
  glide("up", "flyleaf,6,7");

  for (const [name, { at }] of Object.entries(ZONES.flyleaf.ways)) {
    put("flyleaf", at[0], at[1] + 1, "up");
    walk("up", 200);
    expect(game.at.zone).toBe(`flyleaf-${name}`);
    walk("down", 200);
    expect(where()).toBe(`flyleaf,${at[0]},${at[1] + 1}`);
  }
});

test("jumping onto water over the edge keeps its raft and its splash", () => {
  withPair(() => {
    Object.assign(ZONES.west, { rows: ZONES.west.rows.with(5, "#....") });
    put("west", 4, 5, "right");
    game.pressA();
    game.tick(200);
    expect(game.boarding).toEqual({ x: 5, y: 5 });
    glide(null, "east,0,4");
    expect(game.effects).toMatchObject([{ kind: "splash", at: { zone: "east", x: 0, y: 4 } }]);
  });
});

test("a bush stays cut over a join, where it is still in sight", () => {
  withPair(() => {
    put("west", 2, 1, "left");
    game.pressA();
    const bush = { zone: "west", x: 1, y: 1 };
    expect(tileAt(game.world, bush)).toBe(".");
    game.dir = "right";
    glide("right", "east,0,0");
    expect(tileAt(game.world, bush)).toBe(".");
  });
});

test("a trainer doesn’t see you from over the edge", () => {
  withPair(() => {
    put("west", 3, 6, "right");
    walk("right", 100);
    expect([where(), game.top]).toEqual(["west,4,6", undefined]);
    walk("right", 100);
    expect([where(), game.cutscene !== null]).toEqual(["east,0,5", true]);
  });
});

test("the dark is refused once a press, and can be closed and walked away from", () => {
  game.abilities.delete("light");
  put("valley", 3, 6, "up");
  game.hold("up");
  wait(1000);
  const { top } = game;
  if (top?.kind !== "say") throw new Error("nothing said");
  expect([where(), top.lines()]).toEqual([
    "valley,3,6",
    ["It’s too dark to go on", "without a light."],
  ]);
  game.pressA();
  // Still held.
  wait(1000);
  expect([where(), game.top]).toEqual(["valley,3,6", undefined]);
  game.hold("down");
  wait(400);
  expect(game.at.y).toBeGreaterThan(6);
  game.hold(null);
  wait(600);

  put("valley", 3, 6, "up");
  game.hold("up");
  expect(game.top?.kind).toBe("say");
});

test("a bike rolls to a stop at the dark, and says nothing", () => {
  const grid = "s\ns\n.";
  Object.assign(ZONES, build({ hill: { name: "", kind: "outside", grid, dark: [[0, 2, 1, 1]] } }));
  game = new Game();
  try {
    game.abilities.delete("light");
    put("hill", 0, 0, "down");
    game.world.flags.add("bike");
    game.biking = true;
    wait(1000);
    expect([where(), game.top, game.motion]).toEqual(["hill,0,1", undefined, null]);
  } finally {
    delete ZONES.hill;
  }
});

test("in the dark without a light, you can still walk to the mat and leave", () => {
  game.abilities.delete("light");
  put("cave", 3, 11, "down");
  walk("down", 100);
  expect(where()).toBe("cave,3,12");
  walk("down", 100);
  expect(where()).toBe("valley,3,6");
});

const SAMPLE = sample("oakub", { hero: "boy", place: "field", when: "day" })!;
const ask = () => (game.screens[0]?.kind === "battle" ? game.screens[0].state().ask : null);
/** Closes messages until you can choose, or until `last` is on screen in full. */
const listen = (last?: string) => {
  for (let i = 0; i < 50 && game.top && !ask(); i++) {
    wait(3000);
    if (game.top?.kind !== "say") continue;
    if (game.top.lines().join(" ") === last) return;
    game.pressA();
  }
};
/** Both use their first move, so one side has to be much weaker. */
const against = (you: number, foe: number) => ({
  ...SAMPLE,
  you: create("oakub", you, () => 0.5),
  foe: create("wickling", foe, () => 0.5),
});

test.each([
  ["You won!", against(50, 2), 0],
  ["You lost the battle.", against(2, 50), 0],
  ["You got away.", against(50, 2), 3],
])("a linked battle ends with “%s” and changes nothing", (last, battle, choice) => {
  const before = toSave(game);
  game.pressMenu();
  game.openSample(battle, () => 0.5);
  listen();
  expect([game.screens.length, ask()]).toEqual([1, { kind: "choices", at: 0 }]);
  if (choice) {
    game.hold("down");
    game.hold("right");
    game.hold(null);
  }
  game.pressA();
  if (!choice) game.pressA();
  listen(last);
  expect(game.top?.kind).toBe("say");
  game.pressA();
  game.tick(10);
  expect(game.screens).toEqual([]);
  expect(toSave(game)).toEqual(before);
});

test("what was held or pressed twice at the end of a battle does nothing on the map", () => {
  // Facing a sign, so A would read it.
  put("valley", 10, 9, "up");
  game.openSample(against(50, 2), () => 0.5);
  listen();
  game.hold("down");
  game.hold("right");
  game.pressA();
  listen("You got away.");
  game.hold("left");
  game.tap(80, 120);
  game.tick(10);
  expect(game.screens).toEqual([]);
  // A full screen sends a tap on nothing to A.
  expect(game.tap(80, 120)).toBe(false);
  game.pressA();
  game.pressB();
  game.pressMenu();
  // The pad says the same direction again as a thumb moves.
  game.hold("left");
  wait(1000);
  expect([where(), game.dir, game.running, game.screens]).toEqual(["valley,10,9", "up", false, []]);
  expect(game.a).toBe("Read");

  game.hold(null);
  walk("left", 300);
  expect(where()).not.toBe("valley,10,9");
});

test("a double tap on a message over a battle only closes it", () => {
  game.openSample(SAMPLE, () => 0.5);
  listen();
  game.pressA();
  const { bottom } = arrange(FRAME);
  const row = () => game.tap(bottom[0] + 18, bottom[1] + 6);
  game.say([["Wait."]]);
  wait(1000);
  row();
  row();
  expect([game.top?.kind, ask()?.kind]).toEqual(["battle", "moves"]);
  wait(300);
  row();
  game.tick(10);
  expect([game.top?.kind, ask()]).toEqual(["say", null]);
});

test("a battle gets time only while nothing is over it", () => {
  let spent = 0;
  const state = { ...SAMPLE.look, mate: null, foe: null, ask: null };
  game.openBattle({ state, pick: () => {}, back: () => {}, tick: (ms) => (spent += ms) });
  game.tick(10);
  expect(spent).toBe(10);

  game.say([["Wait."]]);
  wait(1000);
  expect(spent).toBe(10);
  game.pressA();
  game.tick(10);
  expect(spent).toBe(20);

  game.fade = { spent: 0, to: null };
  while (game.fade) game.tick(10);
  expect(spent).toBe(20);
  game.tick(10);
  expect(spent).toBe(30);
});

test("people in sight stay put over a join, and a way puts them back home", () => {
  withPair(() => {
    const [guard] = game.world.people.east;
    guard.at = [2, 5];
    put("west", 4, 1, "right");
    game.hold("right");
    wait(300);
    game.hold(null);
    wait(600);
    expect(game.at.zone).toBe("east");
    expect(game.world.people.east[0].at).toEqual([2, 5]);

    put("valley", 12, 9, "up");
    walk("up", 200);
    expect(game.at.zone).toBe("room");
    expect(game.world.people.east[0].at).toEqual([3, 5]);
  });
});

test("over a join, people come and go with the time where the hero can't see", () => {
  const night = { who: "elder", dir: "down", says: [], if: { time: ["night"] } } as const;
  const day = { ...night, if: { time: ["day"] } } as const;
  const people = { owl: { ...night, at: [30, 0] }, near: { ...night, at: [5, 0] } } as const;
  const larks = { lark: { ...day, at: [31, 0] }, close: { ...day, at: [6, 0] } } as const;
  const grid = ".".repeat(40);
  const files = {
    west: { grid: "...", joins: [{ side: "right", to: "east", by: 0 }] },
    east: {
      grid,
      joins: [{ side: "left", to: "west", by: 0 }],
      people: { ...people, ...larks },
    },
  } as unknown as Record<string, ZoneFile>;
  Object.assign(ZONES, build(files));
  game = new Game();
  try {
    const here = () => game.world.people.east.map(({ id }) => id).sort();
    expect(here()).toEqual(["close", "lark"]);
    put("west", 2, 0, "right");
    game.when = "night";
    walk("right", 300);
    expect(game.at.zone).toBe("east");
    expect(here()).toEqual(["close", "owl"]);
  } finally {
    delete ZONES.west;
    delete ZONES.east;
  }
});

/** Run with one zone added, called `street`, with one person in it. */
function withMover(
  grid: string,
  at: [number, number],
  run: () => void,
  moves: Moves = { wander: 1 },
) {
  const people = {
    one: { at, who: "elder", dir: "left", says: [["Hello."]], moves },
  } satisfies ZoneFile["people"];
  Object.assign(ZONES, build({ street: { name: "", kind: "outside", grid, people } }));
  game = newGame();
  try {
    run();
  } finally {
    delete ZONES.street;
  }
}

test("walking into someone who moves about for 400 ms makes them swap places", () => {
  for (const frame of [7, 10, 33])
    withMover("....", [1, 0], () => {
      put("street", 0, 0, "right");
      game.hold("right");
      let t = 0;
      for (; t + frame < 400; t += frame) game.tick(frame);
      expect(game.world.people.street[0].at).toEqual([1, 0]);
      game.tick(frame);
      game.tick(frame);
      expect(game.world.people.street[0].at).toEqual([0, 0]);
      expect(game.motion?.how).toBe("walk");
      game.tick(260);
      expect(where()).toBe("street,1,0");
    });
});

test("someone below a ledge moves aside after 400 ms, and the hop goes ahead", () => {
  withMover("T.T\nTvT\n...", [1, 2], () => {
    put("street", 1, 0, "down");
    game.hold("down");
    wait(390);
    expect([game.world.people.street[0].at, game.motion?.how]).toEqual([[1, 2], "bump"]);
    wait(20);
    expect(game.motion?.how).toBe("hop");
    game.hold(null);
    wait(600);
    expect(where()).toBe("street,1,2");
    expect(game.world.people.street[0].at[0]).not.toBe(1);
  });
});

test("letting go or turning starts the 400 ms again", () => {
  withMover("....", [1, 0], () => {
    put("street", 0, 0, "right");
    for (let i = 0; i < 3; i++) {
      game.hold("right");
      wait(200);
      game.hold(null);
      wait(20);
    }
    expect(where()).toBe("street,0,0");
    expect(game.world.people.street[0].at).toEqual([1, 0]);
  });
});

test("people walk about, and stop while a menu is open", () => {
  withMover(
    "......\n......",
    [0, 0],
    () => {
      put("street", 0, 1, "down");
      const seen = () => game.people.map(({ x, y }) => [x, y])[0];
      expect(game.people).toEqual([{ who: "elder", dir: "left", frame: 0, x: 0, y: 0 }]);
      for (let t = 0; t < 5000 && Number.isInteger(seen()[0]); t += 10) game.tick(10);
      expect([game.people[0].dir, game.people[0].frame > 0]).toEqual(["right", true]);
      game.pressMenu();
      // The step they are on, and no more.
      wait(300);
      const stopped = seen();
      expect(Number.isInteger(stopped[0])).toBe(true);
      wait(5000);
      expect(seen()).toEqual(stopped);
      game.pressMenu();
      wait(1000);
      expect(seen()).not.toEqual(stopped);
    },
    { path: [[5, 0]] },
  );
});

test("the music follows the place, the title and battles", () => {
  const tune = () => cueFor(game.scene)?.tune;
  const outside = { zone: "valley", kind: "outside", surfing: false, when: "day" };
  game.openTitle();
  game.pressA();
  expect(game.scene).toEqual({ ...outside, music: "Shimmer" });
  for (let i = 0; i < 3; i++) game.pressA();
  wait(600);
  game.pressB();
  wait(400);
  const home = { ...outside, zone: HOME.zone, kind: "inside" };
  for (const press of ["pressA", "pressB", "pressA"] as const) {
    expect([game.scene, tune()]).toEqual([{ ...home, music: "Music Box" }, "Music Box"]);
    game[press]();
    wait(400);
  }
  // Goodbye from the professor, then awake.
  for (let i = 0; i < 6 && game.top; i++) {
    game.pressA();
    wait(3000);
  }
  expect([game.top?.kind, game.scene, tune()]).toEqual([undefined, home, "Warm Cup"]);

  game = newGame();
  put("valley", 8, 9, "down");
  expect([game.scene, tune()]).toEqual([outside, "First Steps"]);

  put("valley", 12, 9, "up");
  walk("up", 200);
  expect([game.scene, tune()]).toEqual([{ ...outside, zone: "room", kind: "inside" }, "Warm Cup"]);
  walk("down", 200);

  put("valley", 18, 11, "right");
  game.pressA();
  wait(400);
  expect([game.scene, tune()]).toEqual([{ ...outside, surfing: true }, "Little Boat"]);

  const state = { ...SAMPLE.look, mate: null, foe: null, ask: null };
  const driver: Driver = { state, pick: () => {}, back: () => {} };
  game.openBattle(driver);
  expect(tune()).toBe("Scuffle");
  game.say([["Hello."]]);
  expect(tune()).toBe("Scuffle");
  driver.music = "Face Off";
  expect(tune()).toBe("Face Off");
  driver.music = null;
  expect([game.scene.music, tune()]).toEqual([null, undefined]);
  game.screens = [];
  expect(tune()).toBe("Little Boat");
});

/** One step, with something wild there. */
const stepInto = (dir: Dir) => {
  roll = 0;
  game.wildSteps = 14;
  game.hold(dir);
  game.tick(300);
  game.hold(null);
  // Past the intro to a battle.
  while (game.fade) game.tick(10);
  roll = 0.5;
};
const fighting = () => game.screens[0]?.kind === "battle";
/** Turns to Run from a new battle, or uses the first move. */
const choose = (what: "move" | "run") => {
  listen();
  if (what === "run") {
    game.hold("down");
    game.hold("right");
    game.hold(null);
  }
  game.pressA();
  if (ask()?.kind === "moves") game.pressA();
};
const strong = () => create("oakub", 50, () => 0.5);
/** Faints from its own last resort, whoever it meets. */
const doomed = () => {
  const you = create("oakub", 5, () => 0.5);
  return { ...you, hp: 1, moves: you.moves.map(({ id }) => ({ id, uses: 0 })) };
};

test("a step in tall grass can start a battle; a turn, a bump, a door and a fall can’t", () => {
  put("valley", 1, 12, "up");
  roll = 0;
  game.hold("left");
  wait(60);
  game.hold(null);
  wait(500);
  expect([game.dir, fighting()]).toEqual(["left", false]);
  walk("left", 1000);
  expect([where(), fighting()]).toEqual(["valley,1,12", false]);

  // Both land on cave floor.
  const stairs = ZONES.room.ways.stairs.at;
  put("room", stairs[0], stairs[1] + 1, "up");
  walk("up", 100);
  expect([game.at.zone, fighting()]).toEqual(["cave", false]);
  put("cave", 13, 4, "down");
  walk("down", 100);
  expect([where(), fighting()]).toEqual(["cave,13,8", false]);

  put("valley", 1, 12, "right");
  game.party = [{ ...strong(), hp: 0 }];
  stepInto("right");
  expect([where(), fighting()]).toEqual(["valley,2,12", false]);
  game.party.push(strong());
  stepInto("right");
  expect([where(), fighting()]).toEqual(["valley,3,12", true]);
  expect(game.screens[0]).toMatchObject({ kind: "battle", music: "Scuffle" });
});

test("nothing wild comes in the first four steps on grass, after a battle too", () => {
  put("valley", 1, 12, "right");
  game.party = [strong()];
  /** How many steps until something comes, when it comes as soon as it can. */
  const until = () => {
    let steps = 0;
    for (; !fighting() && steps < 20; steps++) {
      roll = 0;
      game.hold(steps % 2 ? "left" : "right");
      wait(60);
      const from = where();
      for (let t = 0; t < 1000 && where() === from; t += 10) game.tick(10);
      game.hold(null);
      // Past the intro to a battle.
      while (game.fade) game.tick(10);
    }
    return steps;
  };
  expect(until()).toBe(5);
  roll = 0.5;
  choose("run");
  listen("You got away.");
  game.pressA();
  wait(1000);
  expect([game.free, until()]).toEqual([true, 5]);
});

test("with nobody in the party, nothing wild comes, no trainer sees you, and Team says so", () => {
  let steps = 0;
  game = newGame(true, (name) => (steps += Number(name === "grass")));
  game.party = [];
  put("valley", 1, 12, "right");
  roll = 0;
  for (let i = 0; i < 400 && steps < 200; i++) {
    walk(i % 2 ? "left" : "right", 300);
    expect(game.free).toBe(true);
  }
  expect(steps).toBeGreaterThanOrEqual(200);
  game.party = [strong()];
  stepInto("right");
  expect(fighting()).toBe(true);

  withPair(() => {
    game.party = [];
    put("east", 0, 5, "left");
    wait(1000);
    expect([game.free, game.cutscene]).toEqual([true, null]);
    game.party = [strong()];
    wait(10);
    expect(game.cutscene).not.toBeNull();
  });

  game = newGame(true);
  game.party = [];
  game.pressMenu();
  game.pressA();
  expect(game.top?.kind === "say" && game.top.lines()).toEqual(["You have no creatures yet."]);
  game.pressA();
  expect(game.top?.kind).toBe("menu");
});

test("a step over a joined edge starts no battle, and the next can, unless a trainer sees you", () => {
  withPair(() => {
    const cave = [{ who: "cobblet" as const, levels: [2, 2] as [number, number], chance: 100 }];
    for (const zone of ["west", "east"])
      Object.assign(ZONES[zone], { kind: "cave", wild: { cave } });
    put("west", 4, 1, "right");
    stepInto("right");
    expect([where(), fighting(), game.wildSteps]).toEqual(["east,0,0", false, 1]);
    wait(400);
    stepInto("right");
    expect([where(), fighting()]).toEqual(["east,2,0", true]);

    game.restart();
    put("west", 4, 6, "right");
    stepInto("right");
    roll = 0;
    wait(300);
    expect([where(), game.screens, game.cutscene !== null]).toEqual(["east,0,5", [], true]);

    game.restart();
    game.world.flags.add("east-guard");
    put("east", 1, 5, "left");
    stepInto("left");
    expect([where(), fighting()]).toEqual(["east,0,5", true]);
  });
});

test.each([
  ["move", "You won!", ["wonWild"]],
  ["run", "You got away.", []],
] as const)("a wild battle: %s, and who can grow changes", (what, last, jingles) => {
  const heard: string[] = [];
  game = newGame(false, undefined, (name) => heard.push(name));
  const party = [{ ...strong(), hp: 0 }, { ...strong(), hp: 40 }, doomed()];
  game.party = [...party];
  put("valley", 1, 12, "right");
  stepInto("right");
  const before = toSave(game);
  choose(what);
  listen(last);
  expect([heard, game.scene.music]).toEqual([jingles, what === "move" ? null : "Scuffle"]);
  expect(toSave(game)).toEqual(before);
  game.pressA();
  game.tick(10);
  // On the way to black, which is at 160.
  for (let t = 0; t < 150; t += 10) {
    game.tick(10);
    game.pressMenu();
    expect([game.darkness > 0, fighting(), game.screens.length]).toEqual([true, true, 1]);
    expect(toSave(game)).toEqual(before);
  }
  wait(400);
  expect([game.free, game.scene.music, where()]).toEqual([true, undefined, "valley,2,12"]);
  const [first, fought, third] = game.party;
  expect(first).toEqual(party[0]);
  expect(third).toEqual({ ...party[2], exp: third.exp, training: third.training });
  expect(third.exp > party[2].exp).toBe(what === "move");
  const used = what === "move" ? 1 : 0;
  expect(fought.moves[0].uses).toBe(party[1].moves[0].uses - used);
  const { exp, training } = fought;
  expect(fought).toEqual({ ...party[1], hp: fought.hp, moves: fought.moves, exp, training });
  expect(exp > party[1].exp).toBe(what === "move");
  expect(fought.hp).toBeLessThanOrEqual(40);
});

test.each([
  ["from water", false, ["valley", 20, 11, "right"]],
  ["from water, calm", true, ["valley", 20, 11, "right"]],
  ["from the dark", false, ["cave", 3, 11, "up"]],
  ["from the dark, calm", true, ["cave", 3, 11, "up"]],
] as const)("losing %s takes you to the safe place", (_, calm, [zone, x, y, dir]) => {
  game = newGame(calm);
  game.party = [{ ...strong(), hp: 0 }, doomed()];
  game.safe = { zone: "valley", x: 17, y: 17 };
  put(zone, x, y, dir);
  game.lamp = zone === "cave";
  game.world.flags.add("bike");
  game.biking = zone === "cave";
  const moved = { zone, x: 1, y: 1 };
  game.world.cleared.add(keyOf(moved));
  stepInto(dir);
  expect(fighting()).toBe(true);
  choose("move");
  listen("You lost the battle.");
  game.pressA();
  listen("You hurry back to safety.");
  expect(game.screens.map(({ kind }) => kind)).toEqual(["say"]);
  expect([
    where(),
    game.dir,
    game.biking,
    game.lamp,
    game.surfing,
    game.world.cleared.size,
  ]).toEqual(["valley,17,17", "down", false, false, false, 0]);
  expect(game.party).toEqual([strong(), healed(doomed())]);
  expect(read(toSave(game)).repairs).toEqual([]);
  game.pressA();
  listen("You lost ¤300.");
  game.pressA();
  walk("up", 700);
  expect(where()).not.toBe("valley,17,17");
});

test("a win after a switch is saved: all of it for two, half for the third", () => {
  game.party = ["Ash", "Bo", "Cy"].map((name) => ({ ...create("oakub", 14, () => 0.5), name }));
  const before = game.party;
  put("valley", 1, 12, "right");
  stepInto("right");
  listen();
  // Team, the second one, then Send in.
  game.hold("right");
  game.hold(null);
  game.pressA();
  wait(400);
  game.hold("down");
  game.hold(null);
  game.pressA();
  wait(400);
  game.pressA();
  listen();
  expect(before).toEqual(game.party);
  for (let i = 0; i < 5 && ask(); i++) {
    game.pressA();
    if (ask()?.kind === "moves") game.pressA();
    listen("You won!");
  }
  game.pressA();
  wait(600);
  const { party } = read(JSON.parse(JSON.stringify(toSave(game)))).state;
  expect(party).toEqual(game.party);
  const [ash, bo, cy] = party.map(({ exp }, at) => exp - before[at].exp);
  expect(ash).toBeGreaterThan(cy);
  expect([bo, cy > 0]).toEqual([ash, true]);
  expect(party.map(({ name }) => name)).toEqual(["Ash", "Bo", "Cy"]);
});

test("the whole team fights, and comes back in its own order", () => {
  const party = [{ ...strong(), hp: 0 }, doomed(), { ...strong(), name: "Moss" }];
  game.party = [...party];
  put("valley", 1, 12, "right");
  stepInto("right");
  choose("move");
  // The last resort knocks out the second one, so the third is sent in.
  wait(5000);
  while (game.top?.kind === "say" || game.top?.kind === "battle") {
    if (ask()) break;
    game.pressA();
    wait(3000);
  }
  if (game.top?.kind === "list") {
    game.hold("down");
    game.hold(null);
    game.hold("down");
    game.hold(null);
    game.pressA();
    game.pressA();
  }
  choose("move");
  listen("You won!");
  game.pressA();
  wait(600);
  expect(game.free).toBe(true);
  expect(game.party.map(({ hp, name }) => [hp > 0, name])).toEqual([
    [false, undefined],
    [false, undefined],
    [true, "Moss"],
  ]);
  expect(game.party[2].moves[0].uses).toBe(party[2].moves[0].uses - 1);
});

/** Walks into something wild and catches it, up to just before the battle fades. */
const catchOne = () => {
  put("valley", 1, 12, "right");
  stepInto("right");
  listen();
  game.hold("down");
  game.hold(null);
  game.pressA();
  wait(400);
  roll = 0;
  const before = toSave(game);
  game.pressA();
  listen("Nibbin is caught!");
  expect(toSave(game)).toEqual(before);
  game.pressA();
  // Then who grew.
  while (!game.darkness && game.top?.kind !== "name") {
    game.tick(10);
    if (game.top?.kind === "say") game.pressA();
  }
};
const counts = () => [game.party.length, game.kept.length];
const newest = () => (game.kept.length ? game.kept : game.party).at(-1)!;

test.each([
  [1, 0, [2, 0]],
  [5, 0, [6, 0]],
  [6, 0, [6, 1]],
  [6, 3, [6, 4]],
])("a catch is never lost, with %d in the team and %d kept", (team, kept, after) => {
  for (const [calm, end] of [
    [false, "skip"],
    [false, "name"],
    [false, "jump"],
    [true, "name"],
  ] as const) {
    game = newGame(calm);
    game.party = Array.from({ length: team }, strong);
    game.kept = Array.from({ length: kept }, () => create("minnet", 9, () => 0.5));
    catchOne();
    if (!calm) {
      // Not before black, which is at 160.
      wait(140);
      expect(counts()).toEqual([team, kept]);
    }
    wait(400);
    expect([game.top?.kind, counts()]).toEqual(["name", after]);
    const safe = () => {
      const { state, repairs } = read(JSON.parse(JSON.stringify(toSave(game))));
      expect(repairs).toEqual([]);
      expect([state.party, state.kept]).toEqual([game.party, game.kept]);
      expect([counts(), newest().species]).toEqual([after, "nibbin"]);
    };
    safe();
    if (end === "jump") {
      // As the Testing panel does.
      game.screens = [];
      safe();
      continue;
    }
    const { top } = game;
    if (top?.kind !== "name") throw new Error("not asked for a name");
    top.type(end === "skip" ? "Escape" : "M");
    if (end === "name") top.type("Enter");
    if (end === "name") game.pressA();
    expect(newest().name).toBe(end === "name" ? "M" : undefined);
    safe();
    if (after[1]) {
      listen("Your team is full.");
      game.pressA();
      listen(`${end === "name" ? "M" : "Nibbin"} went to Box 1.`);
      expect(game.top?.kind === "say" && game.top.lines().join(" ")).toContain("went to Box 1.");
      game.pressA();
    }
    expect(game.free).toBe(true);
    safe();
  }
});

/** Down to a row of the list on top, then A, once it can be read. */
const pickRow = (label: string) => {
  wait(310);
  const { top } = game;
  if (top?.kind !== "list") throw new Error(`${top?.kind} is open`);
  for (let i = top.rows.findIndex((row) => row.label === label) - top.at(); i > 0; i--) {
    game.hold("down");
    game.hold(null);
  }
  game.pressA();
};
/** From the first choice in a battle. */
const useItem = (...rows: string[]) => {
  listen();
  game.hold("up");
  game.hold("left");
  game.hold("down");
  game.hold(null);
  game.pressA();
  rows.forEach(pickRow);
};

test.each(
  (["won", "lost", "ran", "caught"] as const).flatMap((how) =>
    [false, true].map((calm) => [how, calm] as const),
  ),
)("%s, calm %s: what was used and who was healed are saved together", (how, calm) => {
  game = newGame(calm);
  game.party = how === "lost" ? [{ ...doomed(), level: 1, exp: 0 }] : [{ ...strong(), hp: 40 }];
  // Eaten at the end of the first turn.
  game.party[0].held = "dried-plum";
  game.bag = new Map([
    ["capsule", 3],
    ["bandage", 1],
  ]);
  put("valley", 1, 12, "right");
  stepInto("right");
  const held = new Set([JSON.stringify(toSave(game))]);
  const tick = game.tick.bind(game);
  game.tick = (ms) => {
    tick(ms);
    held.add(JSON.stringify(toSave(game)));
  };
  roll = 0.999;
  useItem("Capsule");
  roll = 0.5;
  useItem("Bandage", "Oakub");
  listen();
  expect(held.size).toBe(1);

  if (how === "caught") {
    roll = 0;
    useItem("Capsule");
  } else {
    if (how === "ran") choose("run");
    for (let i = 0; i < 40 && ask(); i++) {
      game.hold("up");
      game.hold("left");
      game.hold(null);
      choose("move");
      listen();
    }
  }
  for (let i = 0; i < 2000 && !game.free; i++) {
    game.tick(10);
    if (game.top?.kind === "name") game.top.type("Escape");
    else if (game.top?.kind === "say") game.pressA();
  }
  expect(game.free).toBe(true);
  const [before, after] = Array.from(held, (one) => JSON.parse(one) as ReturnType<typeof toSave>);
  expect(held.size).toBe(2);
  expect(before.bag).toEqual({ capsule: 3, bandage: 1 });
  expect(after.bag).toEqual({ capsule: how === "caught" ? 1 : 2 });
  expect(after.party.length).toBe(how === "caught" ? 2 : 1);
  expect([before.party[0].held, "held" in after.party[0]]).toEqual(["dried-plum", false]);
  expect(after.money < before.money).toBe(how === "lost");
  if (how !== "lost") expect(after.party[0].hp).toBeGreaterThan(before.party[0].hp);
});

test("a sample battle shows the bag, and using it changes nothing", () => {
  game.bag = new Map([
    ["capsule", 2],
    ["bandage", 1],
  ]);
  const before = toSave(game);
  const { you, ...others } = against(50, 2);
  game.openSample({ ...others, you: { ...you, hp: 40 } }, () => 0);
  useItem("Bandage", "Oakub");
  useItem("Capsule");
  listen("Wickling is caught!");
  expect(game.top?.kind).toBe("say");
  while (game.top) {
    game.pressA();
    game.tick(10);
  }
  expect(toSave(game)).toEqual(before);
});

/** Any win or catch takes it to the next level. Its first move always does damage. */
const almost = (species: SpeciesId, level: number, more: Partial<Creature> = {}): Creature => {
  const creature = create(species, level, () => 0.5);
  const moves = creature.moves.with(0, { id: "button-bop", uses: MOVES["button-bop"].uses });
  return { ...creature, moves, exp: expAt(SPECIES[species].curve, level + 1) - 1, ...more };
};
/** Beats something wild with first moves, up to `last`, and closes it. */
const beat = (last = "You won!") => {
  put("valley", 1, 12, "right");
  stepInto("right");
  do {
    choose("move");
    listen(last);
  } while (ask());
  expect(game.top?.kind === "say" && game.top.lines().join(" ")).toBe(last);
};
const loaded = () => {
  const { state, repairs } = read(JSON.parse(JSON.stringify(toSave(game))));
  expect(repairs).toEqual([]);
  return state;
};
const kinds = () => game.screens.map(({ kind }) => kind);

test.each([false, true])(
  "a win evolves who levelled, or asks again next time, calm: %s",
  (calm) => {
    game = newGame(calm);
    const other = create("minnet", 9, () => 0.5);
    game.party = [other, almost("oakub", 15, { name: "Moss" })].reverse();
    beat();
    game.pressA();
    listen("Moss is changing shape!");
    expect(loaded().party[0]).toMatchObject({ species: "oakub", level: 16 });
    game.pressA();
    wait(400);
    game.pressB();
    wait(600);
    expect([game.free, loaded().party[0].species]).toEqual([true, "oakub"]);

    game.party[0] = { ...game.party[0], exp: expAt("mediumSlow", 17) - 1 };
    beat();
    game.pressA();
    listen("Moss is changing shape!");
    game.pressA();
    wait(400);
    game.pressA();
    listen("Moss became Bruinut!");
    game.pressA();
    wait(600);
    expect(game.free).toBe(true);
    expect(loaded().party[0]).toMatchObject({ species: "bruinut", level: 17, name: "Moss" });
    expect([...loaded().caught]).toEqual(expect.arrayContaining(["oakub", "bruinut"]));
  },
);

test("at level 100 a stopped one is asked after every win, but not after running", () => {
  game.party = [create("oakub", 100, () => 0.5)];
  for (let i = 0; i < 2; i++) {
    beat();
    game.pressA();
    listen("Oakub is changing shape!");
    game.pressA();
    wait(400);
    game.pressB();
    wait(600);
    expect(game.free).toBe(true);
  }
  put("valley", 1, 12, "right");
  stepInto("right");
  choose("run");
  listen("You got away.");
  game.pressA();
  wait(600);
  expect(game.free).toBe(true);
});

test("running from a wild creature marks it as seen, not caught", () => {
  put("valley", 1, 12, "right");
  stepInto("right");
  choose("run");
  listen("You got away.");
  expect([...loaded().seen]).toEqual(["oakub"]);
  game.pressA();
  wait(600);
  expect(game.free).toBe(true);
  expect([...loaded().seen].sort()).toEqual(["nibbin", "oakub"]);
  expect([...loaded().caught]).toEqual(["oakub"]);
});

test("a catch past a full box says the name of the next one", () => {
  game.party = Array.from({ length: 6 }, strong);
  game.kept = Array.from({ length: 20 }, strong);
  game.boxes = ["", "Pals"];
  catchOne();
  wait(600);
  const { top } = game;
  if (top?.kind !== "name") throw new Error("not asked for a name");
  top.type("Escape");
  listen("Nibbin went to Pals.");
  expect(game.top?.kind === "say" && game.top.lines()).toEqual(["Nibbin went to Pals."]);
});

test("nobody evolves after a loss", () => {
  game.party = [doomed(), { ...create("oakub", 100, () => 0.5), hp: 0 }];
  beat("You lost the battle.");
  game.pressA();
  listen("You hurry back to safety.");
  game.pressA();
  listen("You lost ¤300.");
  game.pressA();
  wait(600);
  expect(game.free).toBe(true);
});

test.each([
  [3000, 2700, "You lost ¤300."],
  [999_999, 900_000, "You lost ¤99,999."],
  [10, 9, "You lost ¤1."],
  [9, 9, undefined],
  [0, 0, undefined],
])("losing with %d leaves %d, all at once", (money, left, words) => {
  for (const calm of [false, true]) {
    game = newGame(calm);
    game.party = [doomed()];
    game.money = money;
    game.safe = { zone: "valley", x: 17, y: 17 };
    beat("You lost the battle.");
    const held = () => {
      const { money: has, party, at } = toSave(game);
      return JSON.stringify([has, party[0].hp, keyOf(at)]);
    };
    const seen = new Set([held()]);
    game.pressA();
    seen.add(held());
    for (let t = 0; t < 400; t += 10) {
      game.tick(10);
      seen.add(held());
    }
    const { hp } = healed(doomed());
    expect([...seen]).toEqual([
      JSON.stringify([money, 1, "valley,2,12"]),
      JSON.stringify([left, hp, "valley,17,17"]),
    ]);
    listen("You hurry back to safety.");
    game.pressA();
    if (words) {
      listen(words);
      const lines = game.top?.kind === "say" ? game.top.lines() : [];
      expect(lines).toEqual([words]);
      expect([canWrite(words), measure(words) <= 139]).toEqual([true, true]);
      game.pressA();
    }
    expect(game.top).toBeUndefined();
  }
});

test("losing ends the scene that was playing", () => {
  game.party = [doomed()];
  put("valley", 1, 12, "right");
  stepInto("right");
  game.play([{ do: "set", flag: "neighbour-met" }]);
  choose("move");
  listen();
  wait(600);
  expect([game.free, game.world.flags.size]).toEqual([true, 0]);
});

test.each([1, 6])("after a catch with %i in the team, naming comes before evolution", (team) => {
  game.party = [almost("oakub", 15), ...Array.from({ length: team - 1 }, strong)];
  catchOne();
  wait(600);
  expect(kinds()).toEqual(["name"]);
  expect(loaded().party[0]).toMatchObject({ species: "oakub", level: 16 });
  const { top } = game;
  if (top?.kind !== "name") throw new Error("not asked for a name");
  top.type("M");
  top.type("Enter");
  game.pressA();
  if (team === 6) {
    expect(kinds()).toEqual(["say"]);
    listen("Your team is full.");
    game.pressA();
    listen("M went to Box 1.");
    expect(game.top?.kind === "say" && game.top.lines()).toEqual(["M went to Box 1."]);
    expect(kinds()).toEqual(["say"]);
    game.pressA();
  }
  expect(kinds()).toEqual(["battle"]);
  listen("Oakub is changing shape!");
  game.pressA();
  wait(400);
  game.pressA();
  listen("Oakub became Bruinut!");
  game.pressA();
  // Nobody else gained a level, and the caught one is never asked.
  wait(600);
  expect(game.free).toBe(true);
  const { party, kept } = loaded();
  expect([party.length, kept.length]).toEqual(team === 6 ? [6, 1] : [2, 0]);
  expect(party[0]).toMatchObject({ species: "bruinut", level: 16 });
  expect((team === 6 ? kept : party).at(-1)).toMatchObject({ species: "nibbin", name: "M" });
});

test("a jump while naming skips the evolution until the next level", () => {
  game.party = [almost("oakub", 15)];
  catchOne();
  wait(400);
  game.jump(0);
  wait(1000);
  expect(kinds()).toEqual([]);
  expect(loaded().party.map(({ species }) => species)).toEqual(["oakub", "nibbin"]);
  game.party[0] = { ...game.party[0], exp: expAt("mediumSlow", 17) - 1 };
  beat();
  game.pressA();
  listen("Oakub is changing shape!");
  expect(kinds()).toEqual(["battle", "say"]);
});

test("a jump from a move choice in battle leaves the one from before it", () => {
  const you = almost("linenshade", 31);
  expect(you.moves.length).toBe(4);
  game.party = [you];
  const before = structuredClone(game.party);
  beat("Linenshade can learn Sheet Snap.");
  game.pressA();
  wait(3000);
  game.pressA();
  wait(400);
  expect(kinds()).toEqual(["battle", "list"]);
  expect(loaded().party).toEqual(before);
  game.jump(0);
  wait(1000);
  expect([kinds(), loaded().party]).toEqual([[], before]);
});

test("a scene that comes due in a battle waits for the evolution, and none has a battle in it", () => {
  const { scenes } = ZONES.valley;
  const due: Step[] = [{ do: "say", says: [["Hello there."]] }];
  try {
    game.party = [almost("oakub", 15)];
    put("valley", 1, 12, "right");
    roll = 0;
    game.play([{ do: "walk", who: "hero", to: [3, 12] }]);
    wait(3000);
    expect([where(), kinds(), game.cutscene]).toEqual(["valley,3,12", [], null]);

    beat();
    scenes.due = { if: {}, do: due };
    game.pressA();
    listen("Oakub is changing shape!");
    game.pressA();
    wait(400);
    expect([kinds(), game.cutscene]).toEqual([["battle", "list"], null]);
    game.pressB();
    listen("Hello there.");
    expect([kinds(), game.cutscene !== null]).toEqual([["say"], true]);
  } finally {
    delete scenes.due;
  }
});

test("a status outlasts a battle, a save and a load, and losing clears it", () => {
  game.party = [{ ...strong(), status: { kind: "burn" } }, doomed()];
  put("valley", 1, 12, "right");
  stepInto("right");
  choose("move");
  listen("You won!");
  game.pressA();
  wait(600);
  expect([game.free, game.party[0].status]).toEqual([true, { kind: "burn" }]);

  const { state, repairs } = read(JSON.parse(JSON.stringify(toSave(game))));
  expect(repairs).toEqual([]);
  game.load(state);
  expect(game.party[0].status).toEqual({ kind: "burn" });

  game.party = [
    { ...doomed(), status: { kind: "poison" } },
    { ...strong(), hp: 0 },
  ];
  put("valley", 1, 12, "right");
  stepInto("right");
  choose("move");
  listen("You lost the battle.");
  game.pressA();
  listen("You hurry back to safety.");
  expect(game.party).toEqual([healed(doomed()), strong()]);
});

test.each(["load", "restart"] as const)("%s drops a battle, even as it fades out", (how) => {
  const state = read({ version: 1, party: [create("minnet", 9, () => 0.5)] }).state;
  for (const fading of [false, true]) {
    game.restart();
    game.party = [doomed()];
    put("valley", 1, 12, "right");
    stepInto("right");
    choose("move");
    if (fading) {
      listen("You lost the battle.");
      game.pressA();
      wait(50);
      expect([fighting(), game.darkness > 0]).toEqual([true, true]);
    }
    if (how === "load") game.load(state);
    else game.restart();
    const after = toSave(game);
    wait(1000);
    expect([game.free, toSave(game)]).toEqual([true, after]);
    expect(after.party[0].species).toBe(how === "load" ? "minnet" : "oakub");
  }
});

test("losing puts people back home, and nobody is where you end up", () => {
  withMover("....", [1, 0], () => {
    game.safe = { zone: "street", x: 1, y: 0 };
    game.party = [doomed()];
    put("valley", 1, 12, "right");
    game.world.flags.add("neighbour-met");
    game.world.people.valley = [];
    stepInto("right");
    choose("move");
    listen("You lost the battle.");
    game.pressA();
    wait(400);
    expect(where()).toBe("street,1,0");
    expect(game.world.people.street.map(({ at }) => at)).not.toContainEqual([1, 0]);
    expect(game.world.people.street).toHaveLength(1);
    expect(game.world.people.valley.length).toBeGreaterThan(0);
  });
});

test("a key still held from a battle pushes nobody aside", () => {
  withMover("....", [1, 0], () => {
    put("street", 0, 0, "right");
    game.hold("right");
    wait(200);
    const state = { ...SAMPLE.look, mate: null, foe: null, ask: null };
    game.openBattle({ state, pick: () => {}, back: () => {} })();
    // Long enough together, but too soon for anyone to wander off.
    wait(500);
    expect([where(), game.world.people.street[0].at]).toEqual(["street,0,0", [1, 0]]);
  });
});

/** Ticks until the hero is free, pressing A, or B while `isB`. Gives every different save, in order. */
function rows(isB = (_said: string) => false) {
  const held: string[] = [];
  const said: string[] = [];
  const keep = () => {
    const now = JSON.stringify(toSave(game));
    if (now !== held.at(-1)) held.push(now);
  };
  keep();
  for (let t = 0; !game.free; t++) {
    if (t > 30_000) throw new Error("the hero is never let go");
    // Nobody can save until it is all over.
    game.pressMenu();
    expect(kinds()).not.toContain("menu");
    if (t % 25 === 0) {
      if (isB(said.at(-1) ?? "")) game.pressB();
      else game.pressA();
      keep();
    }
    game.tick(10);
    keep();
    if (game.top?.kind === "say" && game.top.full()) {
      const words = game.top.lines().join(" ");
      if (words !== said.at(-1)) said.push(words);
    }
    // The scene lasts until the hero is free, unless it was lost.
    if (game.money >= 3000) expect(game.cutscene === null).toBe(game.free);
  }
  return { said, held: held.map((one) => JSON.parse(one) as ReturnType<typeof toSave>) };
}

test.each([false, true])(
  "beating a trainer changes everything at once, then each evolution, calm: %s",
  (calm) => {
    withPair(() => {
      const heard: string[] = [];
      game = newGame(calm, undefined, (name) => heard.push(name));
      roll = 0.5;
      game.party = ["Ash", "Bo", "Cy"].map((name) => almost("oakub", 15, { name }));
      put("east", 0, 5, "right");
      const { said, held } = rows((last) => last === "Bo is changing shape!");

      const [before, won, ash, cy] = held;
      expect(held).toHaveLength(4);
      expect(before).toMatchObject({ money: 3000, flags: [] });
      const seen = ["oakub", "nibbin"];
      expect(won).toEqual({
        ...before,
        money: 3060,
        flags: ["east-guard"],
        party: won.party,
        seen,
      });
      expect(won.party.map(({ species, level }) => [species, level])).toEqual(
        Array.from({ length: 3 }, () => ["oakub", 16]),
      );
      expect(ash).toEqual({
        ...won,
        party: won.party.with(0, ash.party[0]),
        seen: ["oakub", "bruinut", "nibbin"],
        caught: ["oakub", "bruinut"],
      });
      expect(cy).toEqual({ ...ash, party: ash.party.with(2, cy.party[2]) });
      expect(cy.party.map(({ species }) => species)).toEqual(["bruinut", "oakub", "bruinut"]);

      const after = said.slice(said.indexOf("You beat Netter Al!"));
      expect(after.filter((words) => !words.includes("learn"))).toEqual([
        "You beat Netter Al!",
        ...after.filter((words) => /gained|grew|team/.test(words)),
        "You got ¤60 for winning.",
        "Ash is changing shape!",
        "Ash became Bruinut!",
        "Bo is changing shape!",
        "Cy is changing shape!",
        "Cy became Bruinut!",
      ]);
      wait(3000);
      expect([game.free, heard.filter((name) => name === "spotted")]).toEqual([true, ["spotted"]]);
    });
  },
);

test("losing to a trainer marks as seen only those that were sent in", () => {
  withPair(() => {
    ZONES.east.people.guard.trainer = {
      ...trainer,
      team: [
        { who: "nibbin", level: 1 },
        { who: "cobblet", level: 100 },
        { who: "minnet", level: 5 },
      ],
    };
    game.party = [strong()];
    put("east", 0, 5, "right");
    const { said } = rows();
    expect(said).toContain("You lost the battle.");
    expect([[...loaded().seen].sort(), [...loaded().caught]]).toEqual([
      ["cobblet", "nibbin", "oakub"],
      ["oakub"],
    ]);
  });
});

test.each([false, true])("losing to a trainer ends it all at once, calm: %s", (calm) => {
  withPair(() => {
    const heard: string[] = [];
    game = newGame(calm, undefined, (name) => heard.push(name));
    roll = 0.5;
    game.party = [doomed(), { ...strong(), hp: 0 }];
    game.safe = { zone: "west", x: 2, y: 1 };
    put("east", 0, 5, "right");
    game.biking = true;
    const { said, held } = rows();
    const [before, lost] = held;
    expect(held).toHaveLength(2);
    expect(before).toMatchObject({ money: 3000, flags: [] });
    expect(lost).toEqual({
      ...before,
      at: game.safe,
      dir: "down",
      biking: false,
      money: 2700,
      seen: ["oakub", "nibbin"],
      party: JSON.parse(JSON.stringify([healed(doomed()), strong()])),
    });
    expect(said.slice(-3)).toEqual([
      "You lost the battle.",
      "You hurry back to safety.",
      "You lost ¤300.",
    ]);
    expect(game.world.people.east[0]).toEqual({ id: "guard", at: [3, 5], dir: "left" });
    wait(3000);
    expect([game.free, heard.filter((name) => name === "spotted")]).toEqual([true, ["spotted"]]);
  });
});

test("a scene carries on after a battle that is won, and not after one that is lost", () => {
  withPair(() => {
    for (const [you, flags] of [
      [strong(), ["east-guard", "neighbour-met"]],
      [doomed(), []],
    ] as const) {
      game = newGame(true);
      roll = 0.5;
      game.party = [you];
      put("east", 0, 0, "right");
      const battle: Step = { do: "battle", who: "guard" };
      game.play([battle, battle, { do: "set", flag: "neighbour-met" }]);
      const { said } = rows();
      expect(said.filter((words) => words === "Netter Al wants to battle!")).toHaveLength(1);
      expect([...game.world.flags]).toEqual(flags);
    }
  });
});

test("money stops at the most, and the prize is said in full", () => {
  withPair(() => {
    game = newGame(true);
    roll = 0.5;
    game.party = [strong()];
    game.money = 999_990;
    put("east", 0, 5, "right");
    const { said, held } = rows();
    expect(held.map(({ money }) => money)).toEqual([999_990, 999_999]);
    expect(said.at(-1)).toBe("You got ¤60 for winning.");
  });
  const most = Math.max(...Object.values(TRAINER_KINDS).map(({ pay }) => pay)) * 100;
  expect(measure(`You got ¤${most.toLocaleString("en")} for winning.`)).toBeLessThanOrEqual(139);
});

/** Beside an item on the ground, facing it. */
const besideItem = (zone: ZoneId, id: string) => {
  const [x, y] = ZONES[zone].items[id];
  const at = nearest(game.world, { zone, x, y })!;
  put(zone, at.x, at.y, facing(at, { zone, x, y })!);
};
const reload = () => {
  const { state, repairs } = read(JSON.parse(JSON.stringify(toSave(game))));
  expect(repairs).toEqual([]);
  game.load(state);
};

/** Behind a bush or a boulder. Taken in `chapter-2.test.ts` and `chapter-5.test.ts`. */
const TAKEN_ELSEWHERE = ["fold1-behind-bush", "fold2-behind-bush", "fold4-behind-boulder"];
const ON_THE_GROUND: [ZoneId, string, ItemId][] = [
  ["valley", "valley-above-waterfall", "grand-capsule"],
  ["valley", "valley-lake", "fine-capsule"],
  ["valley", "valley-by-path", "bandage"],
  ["valley", "valley-behind-boulder", "wake-up-bell"],
  ["valley", "valley-behind-bush", "tea-bag"],
  ["valley", "valley-behind-rock", "big-bandage"],
  ["cave", "cave-behind-hole", "grand-capsule"],
  ["fold2", "fold2-behind-grass", "bandage"],
  ["fold2", "fold2-lookout", "capsule"],
  ["fold3", "fold3-behind-grass", "bandage"],
  ["fold3", "fold3-behind-pond", "capsule"],
  ["fold3", "fold3-under-cliff", "tea-bag"],
  ["pinhole", "pinhole-nook", "dried-plum"],
  ["pinhole", "pinhole-past-gus", "fine-capsule"],
  ["pinholedark", "pinholedark-whetstone", "whetstone"],
  ["pinholedark", "pinholedark-east", "big-bandage"],
  ["pulpwood", "pulpwood-north-east", "fine-capsule"],
  ["pulpwood", "pulpwood-short-stub", "tea-bag"],
  ["pulpwood", "pulpwood-south-west", "big-bandage"],
  ["pulpwood", "pulpwood-by-grower", "dried-plum"],
  ["fold4", "fold4-west-end", "capsule"],
  ["fold4", "fold4-in-the-letter", "fine-capsule"],
  ["fold4", "fold4-east-end", "wake-up-bell"],
  ["fold4", "fold4-past-bushes", "grand-capsule"],
];

test.each(ON_THE_GROUND)("in the %s, %s gives one %s, once", (zone, id, item) => {
  game.bag = new Map();
  // Nobody there is left to battle.
  for (const { trainer } of Object.values(ZONES[zone].people))
    if (trainer) game.world.flags.add(trainer.id);
  besideItem(zone, id);
  expect(game.a).toBe("Take");
  game.pressA();
  // Both are there while the words still show.
  const saved = toSave(game);
  expect([game.top?.kind, saved.taken, saved.bag]).toEqual(["say", [id], { [item]: 1 }]);
  listen();

  const { at, dir } = game;
  const again = () => {
    put(zone, at.x, at.y, dir);
    game.pressA();
    listen();
    wait(1000);
    expect([toSave(game).taken, Object.fromEntries(game.bag)]).toEqual([[id], { [item]: 1 }]);
  };
  again();
  game.jump(SPOTS.findIndex(([, other]) => other !== zone));
  again();
  reload();
  again();
});

test("those are all the items on the ground", () => {
  const ids = Object.values(ZONES).flatMap(({ items }) => Object.keys(items));
  expect(ids.sort()).toEqual([...ON_THE_GROUND.map(([, id]) => id), ...TAKEN_ELSEWHERE].sort());
});

test.each([
  [99, 101],
  [BAG.most, BAG.most],
])("with %d held, one found and one given make %d, and the scene ends", (count, after) => {
  game.bag = new Map([["big-bandage", count]]);
  besideItem("valley", "valley-behind-rock");
  game.pressA();
  listen("You found a Big Bandage.");
  listen();
  const found = game.bag.get("big-bandage");

  put("valley", 4, 8, "left");
  walk("left", 100);
  expect([where(), game.cutscene === null]).toEqual(["valley,3,8", false]);
  const { said, held } = rows();
  expect(said).toContain("You got a Big Bandage.");
  // The flag and the item, with nothing in between.
  const [before, given] = held;
  expect(held).toHaveLength(2);
  expect(before).toMatchObject({ flags: [], bag: { "big-bandage": found } });
  expect(given).toEqual({
    ...before,
    flags: ["gentleman-parcel"],
    dir: given.dir,
    bag: { "big-bandage": after },
  });
  reload();
  expect(toSave(game).bag).toEqual({ "big-bandage": after });

  put("valley", 4, 8, "left");
  walk("left", 100);
  wait(1000);
  expect([where(), game.free, toSave(game).bag]).toEqual([
    "valley,3,8",
    true,
    { "big-bandage": after },
  ]);
});

test("the visitor gives both discs once, and still warns of the ice", () => {
  game.bag = new Map();
  const talk = () => {
    put("room", 3, 6, "up");
    expect(game.a).toBe("Talk");
    game.pressA();
    return rows();
  };
  const ice = "The stairs go down to the cave. Mind the ice.";
  const { said, held } = talk();
  expect(said).toEqual([
    "Take these two discs. Each one teaches a move.",
    "You got a Broom Swat Disc.",
    "You got a Geode Gleam Disc.",
    ice,
  ]);
  const [broom, geode] = ["visitor-broom-disc", "visitor-geode-disc"];
  expect(held.map(({ flags, bag }) => [flags, bag])).toEqual([
    [[], {}],
    [[broom], { "broom-swat-disc": 1 }],
    [[broom, geode], { "broom-swat-disc": 1, "geode-gleam-disc": 1 }],
  ]);
  for (let i = 0; i < 2; i++) {
    expect(talk().said).toEqual([ice]);
    expect(toSave(game).bag).toEqual({ "broom-swat-disc": 1, "geode-gleam-disc": 1 });
    reload();
  }
});

/** Hurt, ill, fainted and out of uses. */
const worn = (): Creature[] => {
  const [hurt, ill, out] = [strong(), strong(), strong()];
  return [
    { ...hurt, hp: 3, moves: hurt.moves.map(({ id }) => ({ id, uses: 0 })) },
    { ...ill, status: { kind: "sleep", turns: 2 } },
    { ...out, hp: 0 },
  ];
};
/** At the counter, with the healer asked. */
const askHealer = (calm = false, [x, y, dir]: readonly [number, number, Dir] = [4, 5, "up"]) => {
  const heard: string[] = [];
  game = newGame(calm, undefined, (name) => heard.push(name));
  game.party = worn();
  game.kept = worn();
  put("flyleaf-healing", x, y, dir);
  expect(game.a).toBe("Talk");
  game.pressA();
  return heard;
};
const SAFE = { zone: "flyleaf-healing", x: 4, y: 5 };

test.each(
  (
    [
      ["below", [4, 5, "up"]],
      ["behind the counter", [5, 3, "left"]],
    ] as const
  ).flatMap(([from, spot]) => [false, true].map((calm) => [from, calm, spot] as const)),
)("the healer, from %s, calm %s: the team and the safe place change together", (_, calm, spot) => {
  const heard = askHealer(calm, spot);
  const { said, held } = rows();
  expect(said).toEqual([
    "Welcome to Flyleaf’s healing house.",
    "Let me look after your team.",
    "All better. Take care out there.",
  ]);
  const [before] = held;
  expect(held).toEqual([
    before,
    { ...before, party: JSON.parse(JSON.stringify(worn().map(healed))), safe: SAFE },
  ]);
  expect([heard, game.kept]).toEqual([["healed"], worn()]);

  for (const abilities of [[], [...game.abilities]]) {
    game.abilities = new Set(abilities);
    reload();
    expect(game.safe).toEqual(SAFE);
  }
});

test("healing happens at the darkest point", () => {
  askHealer();
  while (!game.fade) {
    game.tick(10);
    if (game.top?.kind === "say") game.pressA();
  }
  wait(150);
  expect([game.party, game.safe]).toEqual([worn(), { zone: "flyleaf", x: 6, y: 7 }]);
  wait(10);
  expect([game.darkness, game.party, game.safe]).toEqual([1, worn().map(healed), SAFE]);
});

test.each(["load", "restart"] as const)(
  "%s as the healer’s picture dips changes nothing",
  (how) => {
    const { state } = read({ version: 1, party: [{ ...strong(), hp: 5 }], money: 7 });
    for (const ms of [0, 80, 150, 170, 300]) {
      askHealer();
      while (!game.fade) {
        game.tick(10);
        if (game.top?.kind === "say") game.pressA();
      }
      wait(ms);
      if (how === "load") game.load(state);
      else game.restart();
      const after = toSave(game);
      wait(1000);
      expect([game.free, toSave(game)]).toEqual([true, after]);
      expect(after.safe).toEqual({ zone: "flyleaf", x: 6, y: 7 });
      if (how === "load") expect([after.party[0].hp, after.money]).toEqual([5, 7]);
    }
  },
);

test("losing on Fold 1 takes you back to the healer, and what was used stays used", () => {
  askHealer();
  rows();
  game.party = [{ ...doomed(), level: 1, exp: 0 }];
  game.bag = new Map([["bandage", 2]]);
  put("fold1", 5, 3, "right");
  stepInto("right");
  expect(fighting()).toBe(true);
  useItem("Bandage", "Oakub");
  listen();
  for (let i = 0; i < 40 && ask(); i++) {
    game.hold("up");
    game.hold("left");
    game.hold(null);
    choose("move");
    listen();
  }
  for (let i = 0; i < 2000 && !game.free; i++) {
    game.tick(10);
    if (game.top?.kind === "say") game.pressA();
  }
  expect([game.at, game.dir, Object.fromEntries(game.bag)]).toEqual([SAFE, "down", { bandage: 1 }]);
  expect(game.party[0]).toEqual(healed(game.party[0]));
  reload();
});

/** On Fold 1's shore with a rod, facing the sea. */
const toShore = (calm = false) => {
  const heard: string[] = [];
  game = newGame(calm, (name) => heard.push(name));
  game.abilities.clear();
  game.party = [strong()];
  game.world.flags.add("rod");
  put("fold1", 5, 15, "down");
  return heard;
};
const lines = () => (game.top?.kind === "say" ? game.top.lines().join(" ") : null);

test.each([false, true])("a cast ends in a bite or in words, calm: %s", (calm) => {
  const heard = toShore(calm);
  expect(game.a).toBe("Fish");
  const before = toSave(game);
  game.pressA();
  if (!calm) {
    wait(500);
    // Nothing can be pressed, and a save made now is as if the cast never was.
    for (const press of [() => game.pressA(), () => game.pressMenu()]) press();
    expect([game.a, game.free, game.top]).toEqual(["", false, undefined]);
    expect(read(toSave(game))).toMatchObject({ repairs: [] });
    expect(toSave(game)).toEqual(before);
    wait(2000);
  }
  expect([lines(), heard]).toEqual(["Nothing took the bait.", ["splash"]]);
  game.pressA();
  expect([game.free, where(), game.a]).toEqual([true, "fold1,5,15", "Fish"]);

  roll = 0;
  game.pressA();
  wait(2000);
  expect(fighting()).toBe(true);
  const [battle] = game.screens;
  expect(battle.kind === "battle" && battle.state().foe?.species).toBe("minnet");
});

test.each(["load", "restart"] as const)("%s in the middle of a cast ends it", (how) => {
  toShore();
  roll = 0;
  game.pressA();
  wait(500);
  if (how === "load") game.load(read(toSave(game)).state);
  else game.restart();
  wait(3000);
  expect([game.top, game.free]).toEqual([undefined, true]);
});

test("with nobody who can battle, the rod says why", () => {
  toShore(true);
  roll = 0;
  for (const party of [[], [{ ...strong(), hp: 0 }]]) {
    game.party = party;
    game.pressA();
    expect(lines()).toBe("None of your creatures can battle right now.");
    game.pressA();
    expect(game.free).toBe(true);
  }
});

test("with the rod and Surf, A asks which", () => {
  toShore();
  game.abilities.add("surf");
  const ask = () => {
    wait(400);
    expect(game.a).toBe("Choose");
    game.pressA();
    const { top } = game;
    if (top?.kind !== "list") throw new Error("no list");
    expect(top.rows.map(({ label }) => label)).toEqual(["Fish", "Surf"]);
    for (const { label, help } of top.rows) {
      expect(9 + measure(label)).toBeLessThanOrEqual(top.frame.area[2]);
      expect(canWrite(label + help)).toBe(true);
      expect(wrap(help, top.frame.help![2] - 20).length).toBeLessThanOrEqual(2);
    }
    wait(400);
  };
  ask();
  game.pressB();
  wait(400);
  expect([game.free, where()]).toEqual([true, "fold1,5,15"]);
  ask();
  game.pressA();
  wait(1000);
  expect(lines()).not.toBeNull();
  game.pressA();
  game.pressA();
  ask();
  game.hold("down");
  game.pressA();
  wait(2000);
  // The held direction was meant for the list.
  expect([where(), game.surfing]).toEqual(["fold1,5,16", true]);
  expect(game.a).toBe("");
});

test("a trainer who sees the hero during a cast comes before the fish", () => {
  toShore();
  put("fold1", 56, 15, "down");
  roll = 0;
  game.pressA();
  wait(500);
  const { pip } = ZONES.fold1.people;
  const one = game.world.people.fold1.find(({ id }) => id === "pip")!;
  Object.assign(one, { at: [56, 13], dir: "down" });
  expect(pip.trainer).toBeDefined();
  wait(600);
  expect([game.cutscene !== null, fighting()]).toEqual([true, false]);
});

/** Due after this many steps. */
const eggDue = (steps: number): Creature => {
  const [a, b] = (["female", "male"] as const).map((gender) => ({
    ...create("minnet", 20, () => 0.5),
    gender,
  }));
  return { ...layEgg(a, b, () => 0.5), egg: steps };
};
const hatching = () => game.screens[0]?.kind === "battle" && game.screens[0].music === "Shimmer";
/** Presses through the scene, up to the dip after it. */
const watchHatching = () => {
  listen("Something is stirring in the egg!");
  game.pressA();
  listen("Minnet hatched from the egg!");
  game.pressA();
};
/** Types a name, or none, and closes the screen. */
const giveName = (name: string) => {
  const { top } = game;
  if (top?.kind !== "name") throw new Error(`${top?.kind} is open`);
  if (!name) return top.type("Escape");
  top.type(name);
  top.type("Enter");
  game.pressA();
};

test.each([false, true])(
  "eggs hatch one a step, in place of anything wild, and can be named, calm: %s",
  (calm) => {
    game = newGame(calm);
    game.party = [eggDue(1), strong(), eggDue(1)];
    const [first, , second] = game.party;
    put("valley", 1, 12, "right");
    stepInto("right");
    // All of it is done before anything is shown.
    expect([where(), hatching(), game.caught.has("minnet")]).toEqual(["valley,2,12", true, true]);
    expect(game.party).toEqual([hatched(first), strong(), { ...second, egg: 0 }]);
    expect(game.party[0]).toMatchObject({ level: 1, hp: healed(game.party[0]).hp });
    expect(game.party[0].hp).toBeGreaterThan(0);
    const after = loaded();
    watchHatching();
    expect(loaded()).toEqual(after);
    wait(600);
    expect([kinds(), loaded()]).toEqual([["name"], after]);
    game.party = [...game.party];
    giveName("M");
    expect([kinds(), game.party[0].name, game.party.length]).toEqual([[], "M", 3]);
    expect(loaded().party.map(({ name }) => name)).toEqual(["M", undefined, undefined]);

    wait(400);
    stepInto("right");
    expect([where(), hatching()]).toEqual(["valley,3,12", true]);
    watchHatching();
    wait(600);
    giveName("");
    expect(loaded().party).toEqual([{ ...hatched(first), name: "M" }, strong(), hatched(second)]);

    wait(400);
    stepInto("right");
    expect([where(), fighting(), hatching()]).toEqual(["valley,4,12", true, false]);
  },
);

test("an egg that comes due as a scene starts waits for a later step", () => {
  game.party = [strong(), eggDue(1)];
  put("valley", 4, 8, "left");
  stepInto("left");
  expect([where(), game.party[1].egg]).toEqual(["valley,3,8", 0]);
  for (let t = 0; !game.free || t < 100; t += 10) {
    if (t > 60_000) throw new Error("the scene never ends");
    game.tick(10);
    expect(hatching()).toBe(false);
    if (game.top?.kind === "say") game.pressA();
  }
  expect([game.world.flags.has("gentleman-parcel"), game.party[1].egg]).toEqual([true, 0]);
  walk("right", 300);
  expect([hatching(), game.party[1].egg]).toEqual([true, undefined]);
});

test("an egg that comes due in a trainer’s view, or on a door, waits for a later step", () => {
  withPair(() => {
    game.party = [strong(), eggDue(1)];
    put("west", 4, 6, "right");
    stepInto("right");
    wait(3000);
    expect([game.cutscene !== null, hatching(), game.party[1].egg]).toEqual([true, false, 0]);
    // As if beaten.
    game.world.flags.add("east-guard");
    game.cutscene = null;
    game.screens = [];
    walk("left", 300);
    expect([hatching(), game.party[1].egg]).toEqual([true, undefined]);
  });

  game.restart();
  game.party = [strong(), eggDue(1)];
  put("valley", 12, 9, "up");
  walk("up", 200);
  expect([where(), game.screens, game.party[1].egg]).toEqual(["room,4,7", [], 0]);
  walk("up", 200);
  expect([where(), hatching(), game.party[1].egg]).toEqual(["room,4,6", true, undefined]);
});

test.each(["scene", "dip", "naming"])(
  "leaving a hatching in the middle, at the %s, keeps the creature once",
  (point) => {
    const stop = () => {
      game.restart();
      game.party = [strong(), eggDue(1)];
      put("valley", 1, 12, "right");
      stepInto("right");
      if (point === "scene") return listen("Something is stirring in the egg!");
      watchHatching();
      wait(point === "dip" ? 50 : 400);
      expect([game.darkness > 0, kinds()]).toEqual(
        point === "dip" ? [true, ["battle"]] : [false, ["name"]],
      );
    };
    stop();
    const state = loaded();
    const party = [strong(), hatched(eggDue(1))];
    game.load(state);
    wait(1000);
    expect([game.free, game.party, game.kept]).toEqual([true, party, []]);

    stop();
    game.restart();
    const fresh = toSave(game);
    wait(1000);
    expect([game.free, toSave(game)]).toEqual([true, fresh]);
    expect(game.party.map(({ species }) => species)).toEqual(["oakub"]);
  },
);

test("a battle opens once the map is covered, or at once when calm", () => {
  for (const calm of [false, true]) {
    game = new Game(calm, undefined, undefined, undefined, undefined, undefined, () => 0);
    game.party = [strong()];
    put("valley", 1, 12, "right");
    game.wildSteps = 14;
    game.hold("right");
    game.tick(300);
    game.hold(null);
    if (!calm) {
      expect([game.top, game.wipe?.shape, game.free]).toEqual([undefined, "iris", false]);
      while (game.wipe) game.tick(10);
      expect(game.darkness).toBeGreaterThan(0.9);
    }
    expect([game.top?.kind, game.wipe]).toEqual(["battle", null]);
  }
});
