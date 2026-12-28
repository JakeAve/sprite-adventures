import { beforeEach, expect, test } from "vite-plus/test";
import { create, type Creature } from "../creatures/creature";
import { MOVES, type MoveId } from "../creatures/moves";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { Game } from "./game";
import { learn } from "./learn";
import { canWrite, LINE_HEIGHT, measure, wrap } from "./lettering";
import { rowBox } from "./panel";

const IDS = Object.keys(MOVES) as MoveId[];
const [A, B, C, D, NEW] = IDS;
const knows = (...ids: MoveId[]): Creature => ({
  ...create("oakub", 5, () => 0.5),
  moves: ids.map((id) => ({ id, uses: 1 })),
});
const FULL = { id: NEW, uses: MOVES[NEW].uses };

let game: Game;
let kept: Creature["moves"][];
beforeEach(() => {
  game = new Game(true);
  kept = [];
});

const teach = (creature: Creature, move = NEW) =>
  learn(game, creature, move, (moves) => kept.push(moves));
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
/** Every message until something else is open. */
function read(next: () => void) {
  const said: string[] = [];
  while (game.top?.kind === "say") {
    said.push(game.top.lines().join(" "));
    next();
  }
  game.tick(300);
  return said;
}
const WAYS = [
  { way: "keys", pick: byKeys, next: () => game.pressA() },
  { way: "taps", pick: tapRow, next: () => void game.tap(80, 120) },
];

test("a known move is kept as it is, without a word", () => {
  const creature = knows(A, NEW);
  teach(creature);
  expect([kept, game.screens]).toEqual([[creature.moves], []]);
});

test.each(WAYS)("by $way: with room, it is added with full uses", ({ next }) => {
  const creature = knows(A, B);
  const before = structuredClone(creature);
  teach(creature);
  expect(kept).toEqual([]);
  expect(read(next)).toEqual([`Oakub learned ${MOVES[NEW].name}!`]);
  expect(kept).toEqual([[...before.moves, FULL]]);
  expect(creature).toEqual(before);
});

test.each(WAYS)("by $way: it takes the place of the one given up", ({ pick, next }) => {
  const creature = knows(A, B, C, D);
  const before = structuredClone(creature);
  teach(creature);
  read(next);
  expect(labels()).toEqual([A, B, C, D, NEW].map((id) => MOVES[id].name));
  expect(top().rows.map(({ value }) => value?.())).toEqual([...Array(4).fill(undefined), "New"]);
  pick(1);
  game.tick(300);
  expect(labels()).toEqual(["Go back", `Forget ${MOVES[B].name}`]);
  pick(0);
  expect([labels().length, top().at()]).toEqual([5, 1]);
  game.tick(300);
  pick(2);
  game.tick(300);
  pick(1);
  expect(read(next)).toEqual([
    `Oakub forgot ${MOVES[C].name}.`,
    `Oakub learned ${MOVES[NEW].name}!`,
  ]);
  expect(kept).toEqual([before.moves.with(2, FULL)]);
  expect([creature, game.screens]).toEqual([before, []]);
});

test.each(WAYS)("by $way: the new one can be turned down", ({ way, pick, next }) => {
  const creature = knows(A, B, C, D);
  teach(creature);
  read(next);
  if (way === "keys") game.pressB();
  else pick(4);
  game.tick(300);
  expect(labels()).toEqual(["Go back", "Don’t learn it"]);
  pick(1);
  expect(read(next)).toEqual([`Oakub didn’t learn ${MOVES[NEW].name}.`]);
  expect([kept, game.screens]).toEqual([[creature.moves], []]);
});

test("a list ignores a pick until it can be read", () => {
  teach(knows(A, B, C, D));
  game.pressA();
  game.pressA();
  game.tick(299);
  game.pressA();
  expect(labels().length).toBe(5);
  game.tick(1);
  game.pressA();
  byKeys(1);
  expect([labels().length, kept]).toEqual([2, []]);
});

test("a double tap on any move changes nothing", () => {
  for (const at of [0, 1, 2, 3, 4]) {
    game.screens = [];
    teach(knows(A, B, C, D));
    read(() => game.pressA());
    const [x, y, w, h] = rowBox(top().frame, 5, 0, at)!;
    // Quick, and slow enough for the answers to be live.
    for (const gap of [100, 310]) {
      game.tap(x + w / 2, y + h / 2);
      game.tick(gap);
    }
    expect([labels()[0], kept]).toEqual(["Go back", []]);
  }
});

test.each([0, 50, 100, 310])("20 presses of A or of B, %i ms apart, change nothing", (gap) => {
  for (const press of [() => game.pressA(), () => game.pressB()]) {
    game.screens = [];
    teach(knows(A, B, C, D));
    for (let i = 0; i < 20; i++) {
      press();
      game.tick(gap);
    }
    expect([top().kind, kept]).toEqual(["list", []]);
  }
});

test("a direction still held doesn't move the cursor", () => {
  game.hold("down");
  teach(knows(A, B, C, D));
  read(() => game.pressA());
  for (let i = 0; i < 20; i++) game.tick(100);
  expect(top().at()).toBe(0);
});

test("every move fits in both lists", () => {
  const fits = () => {
    const { frame, rows } = top();
    for (const { label, help, value } of rows) {
      expect(canWrite(label + help), label).toBe(true);
      const wide = 9 + measure(label) + (value ? 6 + measure(value()) : 0);
      expect(wide, label).toBeLessThanOrEqual(frame.area[2]);
      const [, , w, h] = frame.help!;
      const lines = wrap(help, w - 20).length;
      expect((lines - 1) * 11 + LINE_HEIGHT, help).toBeLessThanOrEqual(h - 2);
    }
  };
  for (const id of IDS) {
    // Once as the new one, once as an old one.
    for (const [old, fresh] of [
      [IDS.find((other) => other !== id)!, id],
      [id, IDS.find((other) => other !== id)!],
    ]) {
      game.screens = [];
      const rest = IDS.filter((other) => other !== old && other !== fresh).slice(0, 3);
      teach(knows(old, ...rest), fresh);
      read(() => game.pressA());
      fits();
      game.pressA();
      fits();
      game.pressB();
      game.pressB();
      fits();
    }
  }
});

test("every message fits on two lines, for every creature and move", () => {
  const seen = new Set<string>();
  const heard = {
    clock: 0,
    screens: [] as Game["screens"],
    say(pages: string[][], then: () => void) {
      for (const lines of pages) {
        seen.add(lines.join(" "));
        expect(lines.length, lines.join(" ")).toBeLessThanOrEqual(2);
        for (const line of lines) {
          expect(canWrite(line), line).toBe(true);
          expect(measure(line), line).toBeLessThan(140);
        }
      }
      then();
    },
    open(screen: Game["screens"][number]) {
      this.screens.push(screen);
    },
    close() {},
  };
  const pick = (at: number) => {
    heard.clock += 300;
    const screen = heard.screens.at(-1);
    if (screen?.kind === "list") screen.rows[at].go();
  };
  for (const species of Object.keys(SPECIES) as SpeciesId[])
    IDS.forEach((id, i) => {
      const others = [1, 2, 3, 4].map((by) => IDS[(i + by) % IDS.length]);
      const say = (known: MoveId[]) =>
        learn(heard as unknown as Game, { ...knows(...known), species }, id, () => {});
      say([]);
      for (const at of [0, 4]) {
        say(others);
        pick(at);
        pick(1);
      }
    });
  // Four for each creature and move, and one that is always the same.
  expect(seen.size).toBe(4 * Object.keys(SPECIES).length * 120 + 1);
});
