import { beforeEach, expect, test } from "vite-plus/test";
import { create } from "../creatures/creature";
import { keyOf } from "../map/rules";
import { HOME, START } from "../map/zones";
import { Game, NAME } from "./game";
import { canWrite, LINE_HEIGHT, measure, wrap } from "./lettering";
import { cellBox } from "./naming";
import { askWho } from "./opening";
import { rowBox } from "./panel";
import { read, toSave } from "./save";

const WIDEST = "MMMMMMMMa";

let game: Game;
beforeEach(() => {
  game = new Game(true);
});

const wait = (ms: number) => {
  for (let t = 0; t < ms; t += 10) game.tick(10);
};
function rows() {
  const { top } = game;
  if (top?.kind !== "list") throw new Error(`${top?.kind} is open`);
  return top;
}
const labels = () => rows().rows.map(({ label }) => label);
function type(name: string) {
  const { top } = game;
  if (top?.kind !== "name") throw new Error(`${top?.kind} is open`);
  for (const key of name.split("")) top.type(key);
}
const byKeys = (at: number) => {
  while (rows().at() !== at) {
    game.hold("down");
    game.hold(null);
  }
  game.pressA();
};
const tapRow = (at: number) => {
  const { frame, rows: all, at: now } = rows();
  const [x, y, w, h] = rowBox(frame, all.length, now(), at)!;
  game.tap(x + w / 2, y + h / 2);
};
const tapDone = () => {
  const [x, y, w, h] = cellBox(31);
  game.tap(x + w / 2, y + h / 2);
};
const WAYS = [
  { way: "keys", pick: byKeys, done: () => game.pressA(), next: () => game.pressA() },
  { way: "taps", pick: tapRow, done: tapDone, next: () => void game.tap(80, 120) },
].flatMap((way) => [
  { ...way, calm: true },
  { ...way, calm: false },
]);

/** From the title to boy or girl. */
function start() {
  game.openTitle();
  wait(3000);
  game.pressA();
  wait(300);
  game.pressA();
  wait(500);
}
/** Every page until the last is closed. */
function listen(next: () => void) {
  const said: string[] = [];
  wait(50);
  while (game.top?.kind === "say") {
    wait(3000);
    said.push(game.top.lines().join(" "));
    next();
  }
  wait(300);
  return said;
}
const momSays = (name: string) => [
  `There you are, ${name}!`,
  "The professor is asking for you. It’s about a creature.",
  "Look for the blue roof, east of here.",
];

test.each(WAYS)("by $way, calm: $calm: who you are, then home", ({ calm, pick, done, next }) => {
  for (const [at, hero] of (["boy", "girl"] as const).entries()) {
    game = new Game(calm);
    start();
    expect([labels(), game.b]).toEqual([["Boy", "Girl"], ""]);
    game.pressB();
    expect(labels()).toEqual(["Boy", "Girl"]);
    pick(at);
    wait(300);
    type("Ash-Lee");
    done();
    wait(300);
    expect(labels()).toEqual(["That’s me", "Change"]);
    expect(rows().rows[0].help).toBe("You’re Ash-Lee.");
    expect([game.hero, game.name]).toEqual(["boy", NAME]);
    pick(0);
    expect([game.hero, game.name]).toEqual([hero, "Ash-Lee"]);
    expect(listen(next)).toEqual(momSays("Ash-Lee"));
    expect([game.free, keyOf(game.at), game.safe, game.party]).toEqual([
      true,
      keyOf(HOME),
      HOME,
      [],
    ]);
    const saved = toSave(game);
    const { state, repairs } = read(JSON.parse(JSON.stringify(saved)));
    expect(repairs).toEqual([]);
    expect(toSave(state)).toEqual(saved);
  }
});

test.each(WAYS)("by $way, calm: $calm: Change starts over", ({ calm, pick, done, next }) => {
  game = new Game(calm);
  start();
  pick(1);
  wait(300);
  type("Al");
  done();
  wait(300);
  pick(1);
  wait(300);
  expect(labels()).toEqual(["Boy", "Girl"]);
  pick(0);
  wait(300);
  // No name this time.
  game.pressB();
  wait(300);
  expect(rows().rows[0].help).toBe(`You’re ${NAME}.`);
  game.pressB();
  wait(300);
  expect(labels()).toEqual(["Boy", "Girl"]);
  pick(1);
  wait(300);
  game.pressB();
  wait(300);
  pick(0);
  expect(listen(next)).toEqual(momSays(NAME));
  expect([game.hero, game.name]).toEqual(["girl", NAME]);
});

test.each([true, false])("a double press or a held direction picks nothing, calm: %s", (calm) => {
  game = new Game(calm);
  game.openTitle();
  wait(3000);
  game.pressA();
  wait(300);
  game.pressA();
  wait(200);
  game.pressA();
  expect(labels()).toEqual(["Boy", "Girl"]);
  wait(300);
  game.pressA();
  game.pressA();
  expect(game.top?.kind === "name" && game.top.name()).toBe("");
  game.hold("down");
  wait(300);
  game.pressB();
  game.pressB();
  game.pressA();
  wait(1000);
  expect([labels(), rows().at()]).toEqual([["That’s me", "Change"], 0]);
  game.pressA();
  listen(() => game.pressA());
  // Still held, but it was never meant for the map.
  wait(1000);
  expect([game.free, keyOf(game.at)]).toEqual([true, keyOf(HOME)]);
});

test("a new game keeps nothing of the one before", () => {
  const play = () => {
    game.newGame();
    wait(300);
    byKeys(0);
    wait(300);
    game.pressB();
    wait(300);
    byKeys(0);
    listen(() => game.pressA());
    return toSave(game);
  };
  const fresh = play();
  Object.assign(game, {
    at: START,
    safe: START,
    dir: "left",
    hero: "girl",
    name: "Al",
    abilities: new Set(),
    running: true,
    biking: true,
    lamp: true,
    party: [create("oakub", 50, () => 0.5)],
    kept: [create("oakub", 9, () => 0.5)],
    money: 7,
    boxes: ["Mine"],
    seen: new Set(["nibbin"]),
    caught: new Set(["nibbin"]),
  });
  game.world.flags.add("chose-oakub").add("neighbour-met");
  game.world.taken.add("valley,1,1");
  expect(play()).toEqual(fresh);
});

test("every row and help line fits, with the widest name", () => {
  const fits = () => {
    const { frame, rows: all } = rows();
    for (const { label, help } of all) {
      expect(canWrite(label + help), label).toBe(true);
      expect(9 + measure(label), label).toBeLessThanOrEqual(frame.area[2]);
      const [, , w, h] = frame.help!;
      const lines = wrap(help, w - 20).length;
      expect((lines - 1) * 11 + LINE_HEIGHT, help).toBeLessThanOrEqual(h - 2);
    }
  };
  askWho(game, () => {});
  fits();
  wait(300);
  byKeys(0);
  wait(300);
  type(WIDEST);
  game.pressA();
  wait(300);
  expect(rows().rows[0].help).toBe(`You’re ${WIDEST}.`);
  fits();
});
