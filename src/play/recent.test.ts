import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { create, healed } from "../creatures/creature";
import { expAt } from "../creatures/rules";
import { SPECIES } from "../creatures/species";
import type { Dir } from "../map/rules";
import { ZONES, type ZoneId } from "../map/zones";
import { Game } from "./game";
import { Autosave, keep, recent } from "./recent";
import { read, toSave, type Save } from "./save";

const KEY = "sprite-adventures:recent";
const stored = new Map<string, string>();
/** Called on every write. */
let onWrite = () => {};
beforeEach(() => {
  stored.clear();
  onWrite = () => {};
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => {
      stored.set(key, value);
      onWrite();
    },
  });
});

test("Continue comes back from the last copy kept", () => {
  expect(recent()).toBeNull();
  const game = new Game();
  game.at = { zone: "valley", x: 9, y: 9 };
  keep(toSave(game));
  expect(recent()?.at).toEqual(game.at);
});

test("Continue is at the time given", () => {
  keep({ ...toSave(new Game()), when: "night" });
  expect(recent()?.when).toBe("night");
  expect(recent("day")?.when).toBe("day");
});

test("a bad copy, or no storage, just means no Continue", () => {
  stored.set("sprite-adventures:recent", "{nonsense");
  expect(recent()).toBeNull();
  vi.stubGlobal("localStorage", undefined);
  expect(recent()).toBeNull();
  expect(() => keep(toSave(new Game()))).not.toThrow();
});

describe("Autosave", () => {
  let game: Game;
  let autosave: Autosave;
  /** What every random draw gives: 0.99 meets nothing wild. */
  let roll: number;
  let writes: number;
  /** Writes made while something was playing out. Kept, because `keep` swallows what is thrown in it. */
  let wrong: string[];

  /** Not from `settled`, which is what is being tested. */
  const playing = () => {
    const { screens, cutscene, fade, stage, party } = game;
    const open = screens
      .map(({ kind }) => kind)
      .filter((k) => !["menu", "options", "map"].includes(k));
    if (open.length) return open.join();
    if (cutscene) return "scene";
    if (fade) return "fade";
    if (stage) return "stage";
    return party.some(({ hp }) => hp > 0) ? "" : "nobody can fight";
  };
  const start = (calm = false, testing = false) => {
    game = new Game(calm, undefined, undefined, undefined, undefined, undefined, () => roll);
    autosave = new Autosave(game, testing);
  };
  beforeEach(() => {
    roll = 0.99;
    writes = 0;
    wrong = [];
    onWrite = () => {
      writes++;
      const why = playing();
      if (why) wrong.push(why);
      const { repairs } = read(JSON.parse(stored.get(KEY)!));
      if (repairs.length) wrong.push(...repairs);
    };
    start();
  });
  afterEach(() => expect(wrong).toEqual([]));

  const put = (zone: ZoneId, x: number, y: number, dir: Dir) => {
    game.at = { zone, x, y };
    game.dir = dir;
  };
  /** As the page does each frame. With `hides`, it is also put out of sight on every one. */
  const wait = (ms: number, hides = false) => {
    for (let t = 0; t < ms; t += 10) {
      game.tick(10);
      autosave.check();
      if (hides) autosave.hide();
    }
  };
  const walk = (dir: Dir, ms: number) => {
    game.hold(dir);
    wait(ms);
    game.hold(null);
    wait(600);
  };
  const text = () => stored.get(KEY);
  const saved = () => JSON.parse(text()!) as Save;
  /** An older game behind Continue. */
  const older = () => {
    stored.set(KEY, JSON.stringify({ ...toSave(new Game()), name: "Old" }));
    return text();
  };
  /** Meets something wild in the valley's grass, on the next step. */
  const meet = () => {
    put("valley", 1, 12, "right");
    roll = 0;
    game.wildSteps = 14;
    game.hold("right");
    wait(300);
    game.hold(null);
    // Past the intro to the battle.
    wait(900);
    roll = 0.5;
    expect(game.screens[0]?.kind).toBe("battle");
  };
  const strong = () => create("oakub", 50, () => 0.5);
  /** Faints from its own last resort. */
  const doomed = () => {
    const you = create("oakub", 5, () => 0.5);
    return { ...you, hp: 1, moves: you.moves.map(({ id }) => ({ id, uses: 0 })) };
  };
  /** From the title to the first row, once the fade has begun. */
  const pickFirst = () => {
    wait(10);
    game.pressA();
    wait(3000);
    game.pressA();
    wait(400);
    game.pressA();
  };

  test.each([false, true])("the title leaves Continue as it was, calm: %s", (calm) => {
    const was = older();
    start(calm);
    game.openTitle(recent());
    autosave.hide();
    pickFirst();
    if (!calm) wait(100, true);
    expect([text() === was || calm, saved().name]).toEqual([true, "Old"]);
    expect(writes).toBe(0);
  });

  test.each([false, true])(
    "a new game replaces Continue only once a creature is picked, calm: %s",
    (calm) => {
      const was = older();
      start(calm);
      game.openTitle();
      pickFirst();
      const seen = new Set<string>();
      for (let i = 0; (game.top || game.stage || game.fade) && i < 500; i++) {
        seen.add(game.top?.kind ?? "none");
        if (game.top?.kind === "name") game.pressB();
        else if (game.top) game.pressA();
        wait(100, true);
      }
      expect([...seen]).toEqual(expect.arrayContaining(["say", "list", "name"]));
      expect([game.top, game.at.zone, game.party]).toEqual([undefined, "flyleaf-bedroom", []]);
      wait(1000, true);
      game.pressMenu();
      wait(100, true);
      game.pressB();
      expect(text()).toBe(was);

      put("flyleaf-lab", 5, 5, "up");
      game.play([{ do: "choose" }, { do: "wait", ms: 500 }]);
      wait(400, true);
      for (let i = 0; !game.party.length && i < 20; i++) {
        // Down is "Take" on each page after the first list.
        if (i) {
          game.hold("down");
          game.hold(null);
        }
        game.pressA();
        wait(400, true);
      }
      expect([game.party.length, text()]).toEqual([1, was]);
      while (game.top) {
        game.pressB();
        wait(100, true);
      }
      expect([game.cutscene !== null, text()]).toEqual([true, was]);
      // What comes next in the lab is another matter.
      put("flyleaf", 6, 8, "down");
      wait(600);
      expect(saved()).toMatchObject({ name: game.name, party: [{ level: 5 }] });
      expect(writes).toBe(1);
    },
  );

  test("won: nothing is kept in the battle, its fade, naming or evolution, then once after", () => {
    wait(10);
    const level = 15;
    const exp = expAt(SPECIES.oakub.curve, level + 1) - 1;
    const moves = [{ id: "button-bop" as const, uses: 5 }];
    game.party = [{ ...create("oakub", level, () => 0.5), exp, moves }];
    meet();
    const was = text();
    writes = 0;
    for (let i = 0; playing() && i < 500; i++) {
      if (game.top) game.pressA();
      wait(100, true);
      if (playing()) expect(text()).toBe(was);
    }
    expect(saved().party[0]).toMatchObject({ species: "bruinut", level: 16 });
    writes = 0;
    wait(1000);
    expect(writes).toBe(0);
  });

  test("a battle won or lost is kept once it is over, with no need to hide", () => {
    for (const party of [[strong()], [doomed()]]) {
      start();
      autosave.kept();
      game.party = party;
      wait(10);
      meet();
      writes = 0;
      for (let i = 0; playing() && i < 500; i++) {
        if (game.top) game.pressA();
        wait(100);
      }
      expect(writes).toBe(1);
      expect(saved()).toEqual(JSON.parse(JSON.stringify(toSave(game))));
    }
    // Lost: healed, and in the safe place.
    expect([saved().at, saved().party]).toEqual([game.safe, [healed(doomed())]]);
  });

  test("a caught one is kept once it has been named", () => {
    game.party = [strong()];
    wait(10);
    const was = text();
    writes = 0;
    game.keep(
      create("minnet", 3, () => 0.5),
      () => {},
    );
    expect([game.top?.kind, game.party.length]).toEqual(["name", 2]);
    wait(500, true);
    expect([writes, text()]).toEqual([0, was]);
    game.pressB();
    wait(10);
    expect([writes, saved().party.length]).toEqual([1, 2]);
  });

  test("hidden with the region map open, the walk so far is kept", () => {
    wait(10);
    game.world.flags.add("home-map");
    game.pressMenu();
    if (game.top?.kind !== "menu") throw new Error("no menu");
    game.top.rows.find(({ label }) => label === "Map")!.go();
    expect(game.top?.kind).toBe("map");
    game.money = 7;
    autosave.hide();
    expect(saved().money).toBe(7);
  });

  test("a message is over before anything is kept", () => {
    wait(10);
    writes = 0;
    game.say([["Hello."]]);
    game.money = 7;
    wait(1000, true);
    expect(writes).toBe(0);
    game.pressA();
    wait(10);
    expect([writes, saved().money]).toEqual([1, 7]);
  });

  test("a scene or a trainer about to start already counts", () => {
    wait(10);
    writes = 0;
    game.world.flags.add("chose-oakub");
    const { at = [[5, 5]] } = ZONES["flyleaf-lab"].scenes.oakub;
    put("flyleaf-lab", at[0][0], at[0][1], "up");
    expect([game.cutscene, game.screens]).toEqual([null, []]);
    autosave.hide();
    autosave.check();
    expect(writes).toBe(0);

    start();
    wait(10);
    writes = 0;
    put("valley", 11, 13, "down");
    expect([game.cutscene, game.screens]).toEqual([null, []]);
    autosave.hide();
    autosave.check();
    expect(writes).toBe(0);
    game.tick(10);
    expect(game.cutscene).not.toBeNull();
  });

  test.each([false, true])("between a loss and the healing nothing is kept, calm: %s", (calm) => {
    start(calm);
    game.party = [strong()];
    wait(10);
    const was = text();
    writes = 0;
    game.party = [{ ...strong(), hp: 0 }];
    game.play([
      { do: "say", says: [["You lost."]] },
      { do: "wait", ms: 500 },
      { do: "heal", at: [8, 9] },
      { do: "say", says: [["All better."]] },
    ]);
    autosave.hide();
    autosave.check();
    for (let i = 0; game.cutscene && i < 100; i++) {
      wait(100, true);
      if (game.cutscene) expect(text()).toBe(was);
      if (game.top) game.pressA();
      autosave.hide();
    }
    wait(10);
    expect([game.cutscene, saved().party]).toEqual([null, [strong()]]);
  });

  test("a lost battle whose scene goes on is kept only once the team is healed", () => {
    game.party = [doomed()];
    game.world.flags.add("chose-oakub");
    put("flyleaf-lab", 5, 6, "up");
    writes = 0;
    wait(10, true);
    let fainted = false;
    for (let i = 0; (game.cutscene || game.screens.length) && i < 1000; i++) {
      if (game.top) game.pressA();
      wait(100, true);
      fainted ||= !game.party.some(({ hp }) => hp > 0);
      if (game.cutscene) expect(writes).toBe(0);
    }
    wait(10);
    expect([fainted, game.cutscene, saved().party]).toEqual([true, null, [healed(doomed())]]);
  });

  test("a door is kept after its fade, and a joined edge at once", () => {
    put("valley", 12, 9, "up");
    wait(10);
    const was = text();
    writes = 0;
    game.hold("up");
    for (let i = 0; !game.fade && i < 100; i++) wait(10);
    game.hold(null);
    while (game.fade) {
      expect(text()).toBe(was);
      wait(10, true);
    }
    expect([saved().at.zone, writes > 0]).toEqual(["room", true]);

    put("flyleaf", 8, 14, "left");
    wait(10);
    writes = 0;
    game.hold("left");
    for (let i = 0; game.at.zone === "flyleaf" && i < 1000; i++) wait(10);
    expect([saved().at.zone, writes]).toEqual(["fold1", 1]);
  });

  test("walking about in one zone is kept only when the page is hidden", () => {
    put("fold1", 60, 8, "left");
    game.world.flags.add("new-game");
    wait(10);
    const was = text();
    writes = 0;
    let steps = 0;
    for (let last = game.at.x, i = 0; steps < 10 && i < 2000; i++) {
      game.hold(steps % 4 < 2 ? "left" : "right");
      wait(10);
      if (game.at.x !== last) steps++;
      last = game.at.x;
    }
    expect([steps, game.at.zone, writes, text()]).toEqual([10, "fold1", 0, was]);
    autosave.hide();
    expect([writes, saved().at]).toEqual([1, game.at]);
  });

  test("hidden mid-step, mid-push, and with the menu or Options open, it is kept whole", () => {
    put("valley", 8, 9, "right");
    wait(10);
    game.hold("right");
    wait(100);
    game.hold(null);
    expect(game.motion?.how).toBe("walk");
    writes = 0;
    autosave.hide();
    expect([writes, saved().at]).toEqual([1, { zone: "valley", x: 8, y: 9 }]);

    start();
    put("valley", 17, 17, "right");
    game.hold("right");
    wait(200);
    game.hold(null);
    expect(game.motion?.how).toBe("push");
    writes = 0;
    autosave.hide();
    expect([writes, saved().at.x]).toEqual([1, 17]);
    wait(600);

    game.pressMenu();
    game.money = 5;
    autosave.hide();
    expect([writes, saved().money]).toEqual([2, 5]);
    const { top } = game;
    if (top?.kind !== "menu") throw new Error("no menu");
    top.rows.find(({ label }) => label === "Options")!.go();
    expect(game.top?.kind).toBe("options");
    game.money = 6;
    autosave.hide();
    expect([writes, saved().money]).toEqual([3, 6]);
    game.pressB();
    top.rows.find(({ label }) => label === "Bag")!.go();
    game.money = 7;
    autosave.hide();
    expect(writes).toBe(3);
  });

  test("a testing session keeps nothing until it is saved", () => {
    const was = older();
    start(false, true);
    wait(10, true);
    put("valley", 12, 9, "up");
    walk("up", 200);
    autosave.hide();
    expect([game.at.zone, text()]).toEqual(["room", was]);
    autosave.testing = false;
    autosave.hide();
    expect(saved().at.zone).toBe("room");
    autosave.testing = true;
    walk("down", 200);
    expect([game.at.zone, saved().at.zone]).toEqual(["valley", "room"]);
    keep(toSave(game));
    autosave.kept();
    expect(autosave.testing).toBe(false);
    put("valley", 12, 9, "up");
    walk("up", 200);
    expect(saved().at.zone).toBe("room");
  });

  test("a tab left open doesn't write over a newer game, until it is saved", () => {
    wait(10);
    const other = new Game();
    other.name = "Newer";
    const others = new Autosave(other, false);
    other.money = 1;
    others.hide();
    const was = text();
    expect([autosave.stopped, others.stopped]).toEqual([true, false]);
    game.money = 2;
    autosave.hide();
    put("valley", 12, 9, "up");
    walk("up", 200);
    expect([game.at.zone, text()]).toEqual(["room", was]);

    keep(toSave(game));
    autosave.kept();
    expect([autosave.stopped, others.stopped]).toEqual([false, true]);
    game.money = 3;
    autosave.hide();
    expect(saved().money).toBe(3);
    others.hide();
    expect(saved().money).toBe(3);
  });

  test.each([false, true])("Continue is what is stored when it is chosen, calm: %s", (calm) => {
    older();
    start(calm);
    game.openTitle(recent(), undefined, () => recent());
    wait(100);
    stored.set(KEY, JSON.stringify({ ...toSave(new Game()), name: "Newer" }));
    pickFirst();
    // Hidden before the next frame.
    autosave.hide();
    wait(600);
    expect([game.name, autosave.stopped, saved().name]).toEqual(["Newer", false, "Newer"]);
    game.money = 4;
    autosave.hide();
    expect(saved().money).toBe(4);
  });

  test("with nothing stored by then, Continue is what it was", () => {
    older();
    start(true);
    game.openTitle(recent(), undefined, () => recent());
    stored.clear();
    pickFirst();
    wait(10);
    expect([game.name, saved().name]).toEqual(["Old", "Old"]);
  });

  test("a new game may replace what was stored while the title was up", () => {
    start(true);
    game.openTitle();
    wait(10);
    older();
    pickFirst();
    wait(10);
    expect(autosave.stopped).toBe(false);
    // Past the story.
    game.stage = null;
    game.screens = [];
    game.party = [strong()];
    game.name = "New";
    wait(10);
    expect(saved().name).toBe("New");
  });

  test("a copy from a newer version is left alone until the game is saved", () => {
    const newer = JSON.stringify({ ...toSave(new Game()), version: 999 });
    stored.set(KEY, newer);
    start(true);
    game.openTitle(recent());
    pickFirst();
    wait(10);
    game.stage = null;
    game.screens = [];
    game.party = [strong()];
    wait(100, true);
    expect([game.settled, text() === newer, autosave.stopped]).toEqual([true, true, true]);
    keep(toSave(game));
    autosave.kept();
    game.money = 8;
    autosave.hide();
    expect([saved().money, autosave.stopped]).toEqual([8, false]);
  });

  test("a damaged copy is replaced, and full or missing storage is harmless", () => {
    stored.set(KEY, "{nonsense");
    start();
    wait(10);
    expect(saved().name).toBe(game.name);

    const was = text();
    const full = () => {
      throw new Error("full");
    };
    vi.stubGlobal("localStorage", { getItem: () => was, setItem: full });
    autosave.hide();
    expect(autosave.stopped).toBe(false);

    vi.stubGlobal("localStorage", undefined);
    start();
    wait(100, true);
    expect(autosave.stopped).toBe(false);
  });
});
