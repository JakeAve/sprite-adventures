import { expect, test } from "vite-plus/test";
import { SPECIES } from "../creatures/species";
import { FLAGS } from "../map/story";
import { STARTERS } from "./battle";
import { Game } from "./game";
import { canWrite, measure, wrap } from "./lettering";
import { rowBox } from "./panel";
import { toSave } from "./save";
import { openStarters } from "./starters";

/** With a scene that would go on for long, as in the lab. */
function start(calm = true) {
  const game = new Game(calm);
  game.party = [];
  game.world.flags.add("new-game");
  game.play([{ do: "choose" }, { do: "wait", ms: 1e9 }]);
  game.tick(10);
  game.tick(300);
  return game;
}
function top(game: Game) {
  const { top } = game;
  if (top?.kind !== "list") throw new Error(`${top?.kind} is open`);
  return top;
}
const labels = (game: Game) => top(game).rows.map(({ label }) => label);
const names = STARTERS.map((id) => SPECIES[id].name);
const pointOf = (game: Game, at: number) => {
  const { frame, rows } = top(game);
  const [x, y, w, h] = rowBox(frame, rows.length, 0, at)!;
  return [x + w / 2, y + h / 2] as const;
};
/** Nothing, or one creature at level 5 and its own flag. True if there is one. */
function whole(game: Game) {
  const { flags, party, kept } = toSave(game);
  const chosen = flags.filter((flag) => flag.startsWith("chose-"));
  expect(chosen).toEqual((party ?? []).map(({ species }) => `chose-${species}`));
  expect(party?.every(({ level }) => level === 5)).toBe(true);
  expect([chosen.length < 2, kept?.length ?? 0]).toEqual([true, 0]);
  return chosen.length === 1;
}

const byKeys = (game: Game, at: number) => {
  while (top(game).at() !== at) {
    game.hold("down");
    game.hold(null);
  }
  game.pressA();
};
const byTaps = (game: Game, at: number) => void game.tap(...pointOf(game, at));
const WAYS = [true, false].flatMap((calm) => [
  { way: "keys", calm, pick: byKeys },
  { way: "taps", calm, pick: byTaps },
]);

test("each starter has its flag", () => {
  for (const id of STARTERS) expect(FLAGS).toContain(`chose-${id}`);
});

test.each(WAYS)("by $way, calm $calm: look at all three, go back, take each", ({ calm, pick }) => {
  STARTERS.forEach((id, i) => {
    const game = start(calm);
    const go = (at: number) => {
      pick(game, at);
      const has = whole(game);
      game.tick(300);
      expect(whole(game)).toBe(has);
      return has;
    };
    STARTERS.forEach((other, at) => {
      go(at);
      expect(top(game).page).toMatchObject({ species: other });
      expect(top(game).page?.facts.length).toBeGreaterThan(1);
      go(1);
      expect(labels(game)).toEqual(["Go back", `Take ${names[at]}`]);
      go(0);
      expect(top(game).page?.species).toBe(other);
      go(0);
      expect(labels(game)).toEqual(names);
    });
    go(i);
    go(1);
    expect(go(1)).toBe(true);
    // Yours before it is named.
    expect([game.screens.length, game.top?.kind]).toEqual([1, "name"]);
    expect(game.party.map(({ species }) => species)).toEqual([id]);
    game.pressB();
    expect([game.screens, whole(game)]).toEqual([[], true]);

    openStarters(game);
    expect(game.screens).toEqual([]);
  });
});

test("B leaves a page or the last question, never the list", () => {
  const game = start();
  expect(top(game).b).toBe("");
  game.pressB();
  expect(labels(game)).toEqual(names);
  byKeys(game, 1);
  game.tick(300);
  byKeys(game, 1);
  game.pressB();
  expect(top(game).page?.species).toBe("wickling");
  game.pressB();
  expect([labels(game), top(game).at(), whole(game)]).toEqual([names, 1, false]);
});

test.each([0, 50, 100, 310])("20 presses of A or of B, %i ms apart, take nothing", (gap) => {
  for (const press of ["pressA", "pressB"] as const) {
    const game = start();
    for (let i = 0; i < 20; i++) {
      game[press]();
      game.tick(gap);
      expect(whole(game)).toBe(false);
    }
  }
});

test.each([0, 100, 310])("a double tap anywhere, %i ms apart, takes nothing", (gap) => {
  for (let opened = 0; opened < 2; opened++)
    for (let y = 2; y < 144; y += 3) {
      const game = start();
      if (opened) {
        byTaps(game, 0);
        game.tick(300);
      }
      game.tap(80, y);
      game.tick(gap);
      game.tap(80, y);
      expect(whole(game)).toBe(false);
    }
});

test("holding a direction moves nothing until it is pressed again", () => {
  const game = new Game(true);
  game.party = [];
  game.hold("down");
  openStarters(game);
  for (let i = 0; i < 20; i++) game.tick(100);
  expect(top(game).at()).toBe(0);
});

test("ending the scene on any screen gives nothing, or all of it", () => {
  for (let depth = 0; depth <= 3; depth++)
    for (const leave of [(game: Game) => void (game.screens = []), (game: Game) => game.jump(0)]) {
      const game = start();
      for (let i = 0; i < depth; i++) {
        byKeys(game, i ? 1 : 0);
        game.tick(300);
      }
      leave(game);
      game.tick(1000);
      expect([whole(game), game.screens]).toEqual([depth === 3, []]);
    }
});

test("everything fits", () => {
  const fits = (game: Game) => {
    const { frame, rows, page } = top(game);
    for (const { label, help } of rows) {
      expect(canWrite(label + help), label + help).toBe(true);
      expect(9 + measure(label), label).toBeLessThanOrEqual(frame.area[2]);
      // Without a panel for it, help has no place here.
      if (frame.help) expect(wrap(help, frame.help[2] - 20), help).toHaveLength(1);
      else expect(help).toBe("");
    }
    expect(rows.length * frame.rowH).toBeLessThanOrEqual(frame.area[3]);
    if (page) {
      expect(wrap(page.about, 140).length, page.about).toBeLessThanOrEqual(2);
      for (const fact of page.facts) expect(measure(fact), fact).toBeLessThanOrEqual(80);
    }
  };
  STARTERS.forEach((_, i) => {
    const game = start();
    fits(game);
    for (const at of [i, 1]) {
      byKeys(game, at);
      game.tick(300);
      fits(game);
    }
  });
});
