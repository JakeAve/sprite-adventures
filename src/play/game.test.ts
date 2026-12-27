import { beforeEach, expect, test } from "vite-plus/test";
import { ahead, DIRS, keyOf, move, tileAt, type Dir } from "../map/rules";
import { SPOTS, WAYS, type ZoneId } from "../map/staging";
import { sample } from "./battle";
import { BAD_LINKS, Game, LINES } from "./game";
import source from "./game.ts?raw";
import { canWrite, LINE_HEIGHT, measure, wrap } from "./lettering";
import { read, toSave } from "./save";
import { SAVE_TEXT, SLIDER } from "./screens";
import { camera } from "./view";

let game: Game;
beforeEach(() => (game = new Game()));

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
    const g = new Game();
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

test("bikes stay out of the house and off the water", () => {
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
  game = new Game(false, undefined, (name) => heard.push(name));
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
  game.biking = true;
  game.hold("right");
  game.tick(100);
  expect(game.biking).toBe(false);
  const painted = game.changes;
  game.jump(0);
  expect(game.changes).toBeGreaterThan(painted);
});

test("the trainer stops you once, as you step into view", () => {
  put("valley", 10, 12, "down");
  walk("down", 100);
  expect(game.top?.kind).toBe("say");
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
  for (const line of [...Object.values(LINES), ...Object.values(BAD_LINKS), said].flat(2)) {
    expect(canWrite(line), line).toBe(true);
    expect(measure(line), line).toBeLessThan(140);
  }
});

test("every choice, value and help line can be written and fits", () => {
  const seen: string[] = [];
  const check = () => {
    const { top } = game;
    if (!top || top.kind === "say" || top.kind === "battle") throw new Error("no rows");
    seen.push(top.kind);
    const [, , w] = top.frame.area;
    const right = top.kind === "options" ? SLIDER[0] - top.frame.area[0] : w;
    for (const { label, help, value } of top.rows) {
      expect(canWrite(label + help + (value?.() ?? "")), label).toBe(true);
      expect(9 + measure(label), label).toBeLessThanOrEqual(right);
      if (value) expect(measure(value()), label).toBeLessThanOrEqual(SLIDER[2]);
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
});

test("every door, stair, hole, panel and edge leads where it should", () => {
  for (const [key, to] of Object.entries(WAYS)) {
    const [zone, x, y] = key.split(",");
    const way = { zone: zone as ZoneId, x: Number(x), y: Number(y) };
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
  game = new Game(false, undefined, (name) => heard.push(name));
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

test("cutting plays out on the tile, unless calm", () => {
  put("valley", 3, 16, "up");
  game.pressA();
  expect(game.effects).toMatchObject([{ kind: "cut", at: { x: 3, y: 15 } }]);
  game = new Game(true);
  put("valley", 3, 16, "up");
  game.pressA();
  expect([game.effects, tileAt(game.world, { zone: "valley", x: 3, y: 15 })]).toEqual([[], "."]);
});

test("the title: skip the intro, open the choices, start a new game", () => {
  game.openTitle();
  const top = game.top;
  if (top?.kind !== "title") throw new Error("no title");
  game.pressA();
  // Still a real number, or the prompt, clouds and twinkling stop.
  expect([top.open(), Number.isFinite(top.age())]).toEqual([false, true]);
  game.pressA();
  expect([top.open(), top.rows.map((row) => row.label)]).toEqual([true, ["New game", "Load file"]]);
  game.pressA();
  wait(600);
  expect([game.top, game.free]).toEqual([undefined, true]);
});

test("Continue loads the recent game behind the fade", () => {
  const state = read({ version: 1, at: { zone: "cave", x: 1, y: 2 } }).state;
  game.openTitle(state);
  game.pressA();
  game.pressA();
  game.pressA();
  wait(200);
  expect([where(), game.top, game.darkness > 0]).toEqual(["cave,1,2", undefined, true]);
  wait(600);
  expect(game.free).toBe(true);
});

test("a double tap on the title only opens the choices", () => {
  game.openTitle();
  wait(3000);
  game.tap(80, 70);
  game.tap(80, 70);
  wait(600);
  expect(game.top?.kind).toBe("title");
  game.tap(80, 70);
  wait(600);
  expect(game.top).toBeUndefined();
});

test("a battle opens over the map, takes input, and changes nothing", () => {
  const before = toSave(game);
  game.pressMenu();
  game.openSample(sample("oakub", { hero: "boy", place: "field", when: "day" })!);
  const ask = () => (game.screens[0]?.kind === "battle" ? game.screens[0].state().ask : null);
  game.pressA();
  expect([ask()?.kind, game.b]).toEqual(["moves", "Back"]);
  game.pressA();
  expect(game.top?.kind).toBe("say");
  wait(1000);
  game.pressA();
  expect([game.top?.kind, ask()?.kind]).toEqual(["battle", "moves"]);
  game.pressB();
  expect(ask()).toEqual({ kind: "choices", at: 0 });
  game.hold("down");
  game.hold("right");
  game.hold(null);
  expect(ask()?.at).toBe(3);
  game.pressA();
  expect(game.free).toBe(true);
  expect(toSave(game)).toEqual(before);
});

test("before a creature is out, only Run does anything", () => {
  game.openSample(sample("girl", { hero: "boy", place: "field", when: "day" })!);
  game.pressA();
  expect(game.top?.kind).toBe("say");
  wait(1000);
  game.pressA();
  game.hold("down");
  game.hold("right");
  game.pressA();
  expect(game.free).toBe(true);
});

test("a double tap on a message over a battle only closes it", () => {
  game.openSample(sample("oakub", { hero: "boy", place: "field", when: "day" })!);
  game.pressA();
  game.pressA();
  wait(1000);
  const row = () => game.tap(20, 100);
  row();
  row();
  expect(game.top?.kind).toBe("battle");
  wait(300);
  row();
  expect(game.top?.kind).toBe("say");
});
