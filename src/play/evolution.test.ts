import { beforeEach, expect, test } from "vite-plus/test";
import { create, type Creature } from "../creatures/creature";
import { evolved } from "../creatures/growth";
import { MOVES } from "../creatures/moves";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { arrange, FRAME, type BattleState } from "./battle";
import { drawBattle } from "./battle-view";
import { evolution, ready } from "./evolution";
import { Game } from "./game";
import { canWrite, isName, LINE_HEIGHT, measure, wrap, type Pen } from "./lettering";
import { rowBox } from "./panel";
import { read, toSave } from "./save";

const make = (species: SpeciesId, level: number, more: Partial<Creature> = {}): Creature => ({
  ...create(species, level, () => 0.5),
  ...more,
});

let game: Game;
let heard: string[];
const newGame = (calm = false) => {
  heard = [];
  const jingle = (name: string) => heard.push(name);
  game = new Game(calm, undefined, undefined, undefined, undefined, jingle);
};
beforeEach(() => newGame());

const wait = (ms: number) => {
  for (let t = 0; t < ms; t += 10) game.tick(10);
};
const changing = () => {
  const [screen] = game.screens;
  return screen?.kind === "battle" ? screen.state().changing : undefined;
};
/** The list on top. */
function top() {
  const { top } = game;
  if (top?.kind !== "list") throw new Error(`${top?.kind} is open`);
  return top;
}
const labels = () => top().rows.map(({ label }) => label);
const byKeys = (at: number) => {
  while (top().at() !== at) {
    game.hold("down");
    game.hold(null);
  }
  game.pressA();
};
const tapRow = (at: number) => {
  const [x, y, w, h] = rowBox(top().frame, top().rows.length, top().at(), at)!;
  game.tap(x + w / 2, y + h / 2);
};
/** Every message until something else is wanted. */
function listen(next = () => game.pressA()) {
  const said: string[] = [];
  for (wait(4000); game.top?.kind === "say"; wait(4000)) {
    said.push(game.top.lines().join(" "));
    next();
  }
  return said;
}
/** The party after a save and a load, which must find nothing to repair. */
function saved() {
  const { state, repairs } = read(JSON.parse(JSON.stringify(toSave(game))));
  expect(repairs).toEqual([]);
  return state.party;
}
const WAYS = [
  { way: "keys", pick: byKeys, next: () => game.pressA() },
  { way: "taps", pick: tapRow, next: () => void game.tap(80, 120) },
];

test("ready: a level gained or none left to gain, and never the one just caught", () => {
  const before = [make("oakub", 15), make("oakub", 16), make("oakub", 100), make("inchlet", 6)];
  const after = [make("oakub", 16), before[1], before[2], make("inchlet", 11)];
  expect(ready(before, [...after, make("inchlet", 100)])).toEqual([0, 2, 3]);
});

test.each(WAYS)("by $way: it changes, and all of it is saved at once", ({ pick, next }) => {
  const oakub = make("oakub", 16, { hp: 9, name: "Moss", status: { kind: "burn" } });
  const others = [make("minnet", 9), make("nibbin", 9)];
  game.party = [others[0], oakub, others[1]];
  const before = toSave(game);
  game.evolve([1]);
  expect(game.scene.music).toBe("Shimmer");
  expect(listen(next)).toEqual(["Moss is changing shape!"]);
  expect([labels(), game.b]).toEqual([["Let it change", "Stop it"], "Stop"]);
  pick(0);
  wait(3100);
  expect([heard, toSave(game)]).toEqual([[], before]);
  wait(2000);
  expect(changing()).toMatchObject({ species: "bruinut", dark: false });
  expect([heard, toSave(game)]).toEqual([["evolved"], before]);
  expect(listen(next)).toEqual(["Moss became Bruinut!"]);
  expect(game.free).toBe(true);
  expect(game.party).toEqual([others[0], evolved(oakub, "bruinut"), others[1]]);
  expect(game.party[1].hp).toBeGreaterThan(9);
  expect(saved()).toEqual(game.party);
});

test.each([...WAYS, { way: "B", pick: () => game.pressB(), next: () => game.pressB() }])(
  "by $way: it can be stopped, and is asked again",
  ({ pick, next }) => {
    game.party = [make("oakub", 16)];
    const before = toSave(game);
    for (let i = 0; i < 2; i++) {
      game.evolve([0]);
      listen(next);
      pick(1);
      wait(400);
      expect([game.free, heard, toSave(game)]).toEqual([true, [], before]);
    }
  },
);

test("quick presses, double taps and a held direction answer nothing", () => {
  for (const press of [
    () => game.pressA(),
    () => game.pressB(),
    () => tapRow(0),
    () => tapRow(1),
  ]) {
    game.screens = [];
    game.party = [make("oakub", 16)];
    game.hold("down");
    game.evolve([0]);
    wait(3000);
    game.pressA();
    for (let t = 0; t < 290; t += 10) {
      press();
      game.tick(10);
    }
    expect([labels().length, top().at(), changing()?.dark]).toEqual([2, 0, false]);
    wait(2000);
    expect(top().at()).toBe(0);
    game.hold(null);
  }
});

test.each([7, 16, 33, 100])("the shapes take turns slowly enough, at %i ms a frame", (frame) => {
  game.party = [make("oakub", 16)];
  game.evolve([0]);
  listen();
  game.pressA();
  const seen: { at: number; key: string }[] = [];
  let spent = 0;
  for (; game.top?.kind === "battle"; spent += frame) {
    const { species, dark } = changing()!;
    const key = `${species} ${dark}`;
    if (seen.at(-1)?.key !== key) seen.push({ at: spent, key });
    game.tick(frame);
  }
  const turns = ["oakub true", "bruinut true"];
  expect(seen.map(({ key }) => key)).toEqual([
    "oakub false",
    ...turns,
    ...turns,
    ...turns,
    ...turns,
  ]);
  expect(seen[1].at).toBeGreaterThanOrEqual(800);
  // A frame can show a turn late, so give or take one.
  const gaps = seen.slice(1).map(({ at }, i) => at - seen[i].at);
  expect(Math.min(...gaps)).toBeGreaterThan(Math.min(250, 300 - frame));
  expect(Math.abs(spent - 3200)).toBeLessThanOrEqual(frame);
});

test("calm: it swaps once, with no flashing", () => {
  newGame(true);
  game.party = [make("oakub", 16)];
  game.evolve([0]);
  listen();
  game.pressA();
  const seen = new Set<string>();
  while (game.top?.kind === "battle") {
    seen.add(JSON.stringify(changing()));
    game.tick(10);
  }
  expect([...seen]).toEqual([JSON.stringify({ species: "oakub", next: "bruinut", dark: false })]);
  expect(changing()).toMatchObject({ species: "bruinut", dark: false });
  listen();
  expect([game.free, saved()[0].species]).toEqual([true, "bruinut"]);
});

test("many levels at once can change it twice, with the move of each form", () => {
  game.party = [make("inchlet", 11)];
  game.evolve(ready([make("inchlet", 6)], game.party));
  listen();
  game.pressA();
  expect(listen()).toEqual([
    "Inchlet became Cocoil!",
    "Cocoil learned Soft Blanket!",
    "Cocoil is changing shape!",
  ]);
  expect(saved()[0].species).toBe("cocoil");
  game.pressA();
  expect(listen()).toEqual(["Cocoil became Quiltwing!"]);
  expect(game.free).toBe(true);
  expect(saved()[0].species).toBe("quiltwing");
  expect(saved()[0].moves.map(({ id }) => id)).toContain("soft-blanket");
});

test("two that are ready are asked in turn, and one stopped doesn't stop the next", () => {
  game.party = [make("oakub", 16), make("minnet", 9), make("inchlet", 7)];
  game.evolve([0, 1, 2]);
  listen();
  game.pressB();
  expect(listen()).toEqual(["Inchlet is changing shape!"]);
  game.pressA();
  listen();
  expect(game.free).toBe(true);
  expect(saved().map(({ species }) => species)).toEqual(["oakub", "minnet", "cocoil"]);
});

test("Zapkin and Cobblet are never asked while there are no gyms", () => {
  game.party = [make("zapkin", 30), make("cobblet", 100)];
  game.evolve([0, 1]);
  expect([game.gyms, game.screens]).toEqual([0, []]);
});

test("Linenshade picks a move to give up on changing", () => {
  const old = make("linenshade", 38);
  expect(old.moves.length).toBe(4);
  game.party = [old];
  game.evolve([0]);
  listen();
  game.pressA();
  expect(listen().slice(0, 2)).toEqual([
    "Linenshade became Galleghast!",
    "Galleghast can learn Tack and Veer.",
  ]);
  game.pressA();
  wait(300);
  byKeys(1);
  expect(saved()).toEqual([old]);
  listen();
  expect(game.free).toBe(true);
  const { uses } = MOVES["tack-and-veer"];
  const moves = old.moves.with(0, { id: "tack-and-veer", uses });
  expect(saved()).toEqual([{ ...evolved(old, "galleghast"), moves }]);
});

test("a jump from any step leaves the old one, and it is asked again", () => {
  const old = make("linenshade", 38);
  const steps: [string, () => void][] = [
    ["the first message", () => wait(2000)],
    ["the question", () => void listen()],
    ["the change", () => (game.pressA(), wait(1500))],
    ["the news", () => wait(3000)],
    ["the move to give up", () => void listen()],
    ["being sure", () => (game.pressA(), wait(400))],
    ["what it learned", () => (byKeys(1), wait(2000))],
  ];
  steps.forEach(([name], last) => {
    game.party = [old];
    game.evolve([0]);
    for (const [, go] of steps.slice(0, last + 1)) go();
    expect(game.screens.length, name).toBeGreaterThan(0);
    // As the Testing panel does.
    game.jump(0);
    wait(5000);
    expect([game.screens, saved()], name).toEqual([[], [old]]);
    game.evolve(ready([old], [make("linenshade", 39)]));
    expect(listen(), name).toEqual(["Linenshade is changing shape!"]);
    game.screens = [];
  });
});

test("a jump as it fades out keeps the change", () => {
  game.party = [make("oakub", 16)];
  game.evolve([0]);
  listen();
  game.pressA();
  wait(5000);
  game.pressA();
  wait(50);
  expect(game.darkness).toBeGreaterThan(0);
  game.jump(0);
  wait(1000);
  expect([game.screens, saved()[0].species]).toEqual([[], "bruinut"]);
});

test("the shape is drawn where a foe stands, and the next one out of sight", () => {
  const drawn: unknown[][] = [];
  const state: BattleState = {
    place: "field",
    when: "day",
    hero: "boy",
    mate: null,
    foe: null,
    ask: null,
    changing: { species: "oakub", next: "bruinut", dark: true },
  };
  const pen = { fillStyle: "", fillRect() {} } as unknown as Pen;
  drawBattle(pen, state, FRAME, (...stamp) => drawn.push(stamp));
  const [x, y] = arrange(FRAME).foe;
  expect(drawn).toEqual([
    ["oakub", "front", x, y, true],
    ["bruinut", "front", -1000, -1000],
  ]);
  // The question must not cover it.
  game.party = [make("oakub", 16)];
  game.evolve([0]);
  listen();
  expect(top().frame.panel[1]).toBeGreaterThanOrEqual(y + arrange(FRAME).foe[3]);
});

test("every word can be written and fits", () => {
  const name = "Mmmmmmmma";
  expect([isName(name), measure(name)]).toEqual([true, 52]);
  const wrong: string[] = [];
  for (const species of Object.keys(SPECIES) as SpeciesId[]) {
    const to = SPECIES[species].evolves?.to as SpeciesId | undefined;
    if (!to) continue;
    for (const creature of [make(species, 50), make(species, 50, { name })]) {
      const said: string[] = [];
      let pick = () => {};
      const it = {
        calm: true,
        clock: 0,
        jingle() {},
        close() {},
        open(screen: Game["screens"][number]) {
          if (screen.kind !== "list") return;
          pick = screen.ok;
          for (const { label, help } of screen.rows) {
            const { area, help: box } = screen.frame;
            const lines = wrap(help, box![2] - 20).length;
            const fits = (lines - 1) * 11 + LINE_HEIGHT <= box![3] - 2;
            if (!fits || !canWrite(label + help) || 9 + measure(label) > area[2]) wrong.push(label);
          }
        },
        say(pages: string[][], then = () => {}) {
          for (const lines of pages) {
            said.push(lines.join(" "));
            const fits = lines.every((line) => canWrite(line) && measure(line) < 140);
            if (lines.length > 2 || !fits) wrong.push(lines.join(" / "));
          }
          // The moves are checked in learn.test.ts.
          if (said.length < 2) then();
        },
      };
      const look = { place: "field", when: "day", hero: "boy" } as const;
      const driver = evolution(it as unknown as Game, creature, to, look, () => {});
      driver.tick!(0);
      it.clock = 300;
      pick();
      driver.tick!(10_000);
      expect(said).toHaveLength(2);
    }
  }
  expect(wrong).toEqual([]);
});
