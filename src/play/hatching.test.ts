import { expect, test } from "vite-plus/test";
import { layEgg, hatched } from "../creatures/breeding";
import { create } from "../creatures/creature";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { arrange, FRAME, type BattleState, type Room } from "./battle";
import { drawBattle, leanAt } from "./battle-view";
import { Game } from "./game";
import { hatching } from "./hatching";
import { canWrite, measure, type Pen } from "./lettering";
import { toSave } from "./save";

const LOOK = { place: "field", when: "night", hero: "girl" } as const;
const parent = (gender: "female" | "male") => ({ ...create("oakub", 20, () => 0.5), gender });

function open(calm = false) {
  const heard: string[] = [];
  const game = new Game(calm, undefined, undefined, undefined, undefined, (name) =>
    heard.push(name),
  );
  const creature = hatched(layEgg(parent("female"), parent("male"), () => 0.5));
  game.party = [creature];
  let done = 0;
  const driver = hatching(game, creature, LOOK, () => done++);
  game.openBattle(driver);
  return { game, heard, driver, done: () => done };
}
/** Waits for a message to come and finish, and gives it. */
function hear(game: Game) {
  for (let t = 0; t < 4000; t += 10) game.tick(10);
  if (game.top?.kind !== "say") throw new Error(`${game.top?.kind} is open`);
  return game.top.lines().join(" ");
}
const shown = ({ egg, changing }: BattleState) =>
  egg ? `${egg.frame} ${egg.by}` : `${changing!.species} ${changing!.dark}`;

/** Each thing seen from the first message to the last, and for how long. */
function watch({ game, driver }: ReturnType<typeof open>, frame: number) {
  const seen: { key: string; ms: number }[] = [];
  while (game.top?.kind === "battle") {
    game.tick(frame);
    const key = shown(driver.state);
    if (seen.at(-1)?.key !== key) seen.push({ key, ms: 0 });
    seen.at(-1)!.ms += frame;
  }
  return seen;
}

test.each([
  { way: "A", next: (game: Game) => game.pressA() },
  { way: "B", next: (game: Game) => game.pressB() },
  { way: "taps", next: (game: Game) => void game.tap(80, 120) },
])("by $way: it hatches, changes nothing, and is done once", ({ next }) => {
  const scene = open();
  const { game, heard, driver, done } = scene;
  const before = toSave(game);
  expect(game.scene.music).toBe("Shimmer");
  expect(shown(driver.state)).toBe("0 0");
  expect(hear(game)).toBe("Something is stirring in the egg!");
  next(game);
  // Nothing pressed while it hatches cuts it short.
  for (let t = 0; t < 3000; t += 50) {
    next(game);
    game.tick(50);
  }
  expect([heard, driver.state.changing]).toEqual([[], undefined]);
  expect(hear(game)).toBe("Oakub hatched from the egg!");
  expect(driver.state).toEqual({
    ...LOOK,
    mate: null,
    foe: null,
    ask: null,
    changing: { species: "oakub", next: "oakub", dark: false },
  });
  expect([heard, done()]).toEqual([["evolved"], 0]);
  next(game);
  expect(done()).toBe(1);
  next(game);
  for (let t = 0; t < 2000; t += 10) game.tick(10);
  expect([heard, done(), toSave(game)]).toEqual([["evolved"], 1, before]);
});

// Game.svelte never ticks more than 50 at once.
test.each([7, 16, 33, 40, 50])("each step is seen long enough, at %i ms a frame", (frame) => {
  const scene = open();
  hear(scene.game);
  scene.game.pressA();
  const seen = watch(scene, frame);
  const rock = ["0 0", "0 -3", "0 3"];
  expect(seen.map(({ key }) => key)).toEqual([
    ...rock,
    ...rock,
    "0 0",
    "1 0",
    "2 0",
    "oakub false",
  ]);
  expect(Math.min(...seen.slice(0, -1).map(({ ms }) => ms))).toBeGreaterThanOrEqual(150);
  const total = seen.reduce((sum, { ms }) => sum + ms, 0);
  expect(Math.abs(total - 3800)).toBeLessThanOrEqual(frame);
});

test("calm: whole, cracked, open, then the creature, with no leaning", () => {
  const scene = open(true);
  hear(scene.game);
  scene.game.pressA();
  expect(watch(scene, 10).map(({ key }) => key)).toEqual(["0 0", "1 0", "2 0", "oakub false"]);
});

test("one very long tick still ends with the creature", () => {
  const { game, driver, heard } = open();
  hear(game);
  game.pressA();
  driver.tick!(10_000);
  driver.tick!(10_000);
  expect([shown(driver.state), heard, game.screens.length]).toEqual([
    "oakub false",
    ["evolved"],
    2,
  ]);
});

test("the egg stands where the creature will, on any screen, and the creature waits out of sight", () => {
  const rooms: Room[] = [
    FRAME,
    { w: 168, h: 362, x: 4, y: 160, right: 0 },
    { w: 317, h: 147, x: 78, y: 3, right: 73 },
  ];
  const pen = { fillStyle: "", fillRect() {} } as unknown as Pen;
  for (const room of rooms) {
    const drawn: unknown[][] = [];
    const egg = { frame: 1, by: 3, species: "oakub" } as const;
    drawBattle(
      pen,
      { ...LOOK, mate: null, foe: null, ask: null, egg },
      room,
      (...stamp) => drawn.push(stamp),
      () => {},
      undefined,
      (...at) => drawn.push(at),
    );
    const { foe, bottom } = arrange(room);
    const [x, y] = [foe[0] + 13, foe[1] + 24];
    expect(drawn).toEqual([
      ["oakub", "front", -1000, -1000],
      [1, x, y, 3],
    ]);
    // With its lean and its shadow, on the canvas and above the message.
    expect(x + 32 + 6).toBeLessThanOrEqual(room.w - room.x);
    expect(y + 32).toBeLessThanOrEqual(bottom[1]);
  }
});

test("it leans as in the approved picture: the base stays, and the top goes furthest", () => {
  const rows = Array.from({ length: 29 }, (_, i) => leanAt(3, i + 3));
  const want = [3, 2, 1, 0].flatMap((by, i) => Array<number>([3, 10, 10, 6][i]).fill(by));
  expect(rows).toEqual(want);
  expect(rows.map((by) => by + 0)).toEqual(
    Array.from({ length: 29 }, (_, i) => 0 - leanAt(-3, i + 3)),
  );
});

test("every word can be written and fits", () => {
  const wrong = (Object.keys(SPECIES) as SpeciesId[]).filter((species) => {
    const said: string[][] = [];
    const it = {
      calm: true,
      jingle() {},
      say(pages: string[][], then: () => void) {
        said.push(...pages);
        then();
      },
    };
    const driver = hatching(
      it as unknown as Game,
      create(species, 1, () => 0.5),
      LOOK,
      () => {},
    );
    driver.tick!(0);
    driver.tick!(10_000);
    const fits = said.every(
      (lines) => lines.length <= 2 && lines.every((line) => canWrite(line) && measure(line) < 140),
    );
    return said.length !== 2 || !fits;
  });
  expect(wrong).toEqual([]);
});
