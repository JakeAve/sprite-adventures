import { beforeEach, describe, expect, test } from "vite-plus/test";
import { EGG_STEPS } from "../creatures/breeding";
import { create, type Creature } from "../creatures/creature";
import { expAt } from "../creatures/rules";
import { SPECIES } from "../creatures/species";
import {
  countStep,
  leave,
  noDayCare,
  priceOf,
  readDayCare,
  takeBack,
  takeEgg,
  turnDown,
} from "./day-care";
import { Game } from "./game";
import { canWrite, measure, wrap } from "./lettering";
import { BadSave, MONEY, read, toSave } from "./save";

const one = (level: number): Creature => create("minnet", level, () => 0.5);
const egg = (steps = 9): Creature => ({ ...one(1), hp: 0, egg: steps });
const [a, b, c] = [one(5), one(6), one(7)];
const at = (creature: unknown, steps: unknown = 3) => ({ creature, steps });

test("each empty day care is its own", () => {
  noDayCare().left.push({ creature: a, steps: 0 });
  expect(noDayCare()).toEqual({ left: [], egg: null });
});

test.each<[string, object, object, Creature[], number]>([
  ["two and an egg", { left: [at(a), at(b)], egg: egg() }, {}, [], 0],
  ["nobody", { left: [], egg: null }, {}, [], 0],
  ["no egg field", { left: [at(a)] }, { egg: null }, [], 0],
  ["a third", { left: [at(a), at(b), at(c)], egg: null }, { left: [at(a), at(b)] }, [c], 1],
  [
    "an egg among those left",
    { left: [at(egg()), at(a), at(b)], egg: null },
    { left: [at(a), at(b)] },
    [egg()],
    1,
  ],
  ["an egg that isn’t one", { left: [at(a)], egg: b }, { egg: null }, [b], 1],
  [
    "all of these at once",
    { left: [at(a), at(egg()), at(b), at(c)], egg: one(8) },
    { left: [at(a), at(b)], egg: null },
    [egg(), c, one(8)],
    1,
  ],
  [
    "damaged creatures",
    { left: [at({ ...a, hp: 5000 })], egg: { ...egg(), egg: "x", hp: 4 } },
    { left: [at(a)], egg: egg(EGG_STEPS) },
    [],
    3,
  ],
])("reads %s", (_, raw, change, extra, right) => {
  const repairs: string[] = [];
  const read = readDayCare(raw, repairs);
  expect(read).toStrictEqual({ dayCare: { ...raw, ...change }, extra });
  expect(repairs).toHaveLength(right);
  const again: string[] = [];
  expect(readDayCare(JSON.parse(JSON.stringify(read.dayCare)), again).dayCare).toEqual(
    read.dayCare,
  );
  expect(again).toEqual([]);
});

test.each<[unknown, number]>([
  [undefined, 0],
  [null, 0],
  ["5", 0],
  [NaN, 0],
  [-1, 0],
  [2.6, 3],
  [Infinity, Number.MAX_SAFE_INTEGER],
])("steps of %j become %d", (steps, right) => {
  const repairs: string[] = [];
  const { left } = readDayCare({ left: [{ creature: a, steps }] }, repairs).dayCare;
  expect([left, repairs]).toEqual([[at(a, right)], ["steps of minnet"]]);
});

test.each<[string, unknown, boolean]>([
  ["null", null, false],
  ["a list", [], false],
  ["no list of who is left", { egg: null }, false],
  ["nobody in a place", { left: [null] }, false],
  ["a place with no creature", { left: [{ steps: 1 }] }, false],
  ["an egg that isn’t a creature", { left: [], egg: 5 }, false],
  ["an unknown field", { left: [], egg: null, price: 1 }, true],
  ["an unknown field of a place", { left: [{ ...at(a), since: 1 }] }, true],
  ["an unknown species", { left: [at({ ...a, species: "moonling" })] }, true],
])("refuses %s", (_, raw, newer) => {
  let error: unknown;
  try {
    readDayCare(raw, []);
  } catch (e) {
    error = e;
  }
  expect(error).toBeInstanceOf(BadSave);
  expect(error).toMatchObject({ newer });
});

/** Told apart by name, so each can be counted. */
const named = (name: string, more: Partial<Creature> = {}): Creature => ({
  ...create("minnet", 5, () => 0.5),
  name,
  ...more,
});
const she = (more: Partial<Creature> = {}) => named("She", { gender: "female", ...more });
const he = (more: Partial<Creature> = {}) => named("He", { gender: "male", ...more });
const stay = (creature: Creature, steps = 3) => ({ creature, steps });
const theEgg = () => named("Egg", { ...egg(EGG_STEPS), name: "Egg" });
const { curve } = SPECIES.minnet;
/** Steps from the start of level 5 to the start of another. */
const stepsTo = (level: number) => expAt(curve, level) - expAt(curve, 5);

let game: Game;
beforeEach(() => {
  game = new Game(true, undefined, undefined, undefined, undefined, undefined, () => 0);
  game.party = [named("A"), named("B")];
});
const names = (list: Creature[]) => list.map(({ name }) => name);
const places = () => ({
  party: names(game.party),
  left: names(game.dayCare.left.map(({ creature }) => creature)),
  egg: game.dayCare.egg !== null,
});
const everyone = () =>
  [
    ...game.party,
    ...game.kept,
    ...game.dayCare.left.map(({ creature }) => creature),
    ...(game.dayCare.egg ? [game.dayCare.egg] : []),
  ]
    .map(({ name }) => String(name))
    .sort((one, two) => one.localeCompare(two));
const copy = () => structuredClone(toSave(game));

test("leaving puts them at the end with no steps, and marks them as caught", () => {
  game.party.push(named("C"));
  expect(leave(game, 1)).toBeNull();
  game.dayCare.left[0].steps = 40;
  expect(leave(game, 0)).toBeNull();
  expect(places()).toEqual({ party: ["C"], left: ["B", "A"], egg: false });
  expect(game.dayCare.left.map(({ steps }) => steps)).toEqual([40, 0]);
  expect(game.caught.has("minnet")).toBe(true);
});

test.each<[string, () => void, () => unknown, string]>([
  ["no such place", () => {}, () => leave(game, 2), "nobody"],
  ["a third", () => (game.dayCare.left = [stay(a), stay(b)]), () => leave(game, 0), "places"],
  ["an egg", () => game.party.push(theEgg()), () => leave(game, 2), "egg"],
  [
    "the last with health",
    () => (game.party = [named("A"), named("B", { hp: 0 }), theEgg()]),
    () => leave(game, 0),
    "last",
  ],
  ["nobody to take back", () => {}, () => takeBack(game, 0), "nobody"],
  [
    "a full team",
    () => {
      game.dayCare.left = [stay(a)];
      game.party = Array.from({ length: 6 }, () => a);
    },
    () => takeBack(game, 0),
    "team",
  ],
  [
    "too little money",
    () => {
      game.dayCare.left = [stay(she(), stepsTo(7))];
      game.money = 299;
    },
    () => takeBack(game, 0),
    "poor",
  ],
  ["no egg to take", () => {}, () => takeEgg(game), "nobody"],
  ["no egg to turn down", () => {}, () => turnDown(game), "nobody"],
])("refuses %s, and changes nothing", (_, prepare, go, why) => {
  prepare();
  const before = copy();
  expect(go()).toBe(why);
  expect([copy(), game.caught.size]).toEqual([before, 0]);
});

test("the fainted can be left while someone else can fight", () => {
  game.party[0].hp = 0;
  expect([leave(game, 0), places().left]).toEqual([null, ["A"]]);
});

test("the price is 100, and 100 more for each level gained", () => {
  expect(priceOf(stay(she(), 0))).toBe(100);
  expect(priceOf(stay(she(), stepsTo(6) - 1))).toBe(100);
  expect(priceOf(stay(she(), stepsTo(6)))).toBe(200);
  expect(priceOf(stay(she(), stepsTo(100) * 2))).toBe(9600);
});

test("taking the first back moves the second up, with its own steps", () => {
  game.dayCare.left = [
    { creature: she(), steps: stepsTo(7) },
    { creature: he(), steps: 200 },
  ];
  game.money = 300;
  expect(takeBack(game, 0)).toBeNull();
  expect(places()).toEqual({ party: ["A", "B", "She"], left: ["He"], egg: false });
  expect([game.party[2].level, game.money, game.dayCare.left[0].steps]).toEqual([7, 0, 200]);
});

describe("steps", () => {
  let draws: number;
  const count = (steps: number, roll = 0) => {
    for (let i = 0; i < steps; i++)
      countStep(game, () => {
        draws++;
        return roll;
      });
  };
  const pair = (first = 0, second = 0, a = she(), b = he()) => {
    game.dayCare = {
      left: [
        { creature: a, steps: first },
        { creature: b, steps: second },
      ],
      egg: null,
    };
  };
  beforeEach(() => {
    draws = 0;
  });

  test("an egg is checked for when the second one’s steps reach 255, then every 256", () => {
    pair(100, 0);
    count(254, 0.99);
    expect(draws).toBe(0);
    count(1, 0.99);
    expect([draws, game.dayCare.left.map(({ steps }) => steps)]).toEqual([1, [355, 255]]);
    count(255, 0.99);
    expect(draws).toBe(1);
    count(1, 0.5);
    expect([draws, game.dayCare.egg]).toEqual([2, null]);
    count(256, 0.49);
    expect(game.dayCare.egg).toMatchObject({ species: "minnet", egg: EGG_STEPS, hp: 0 });
  });

  test("nothing is drawn with one there, an egg waiting or a pair that can’t breed", () => {
    game.dayCare.left = [{ creature: she(), steps: 0 }];
    count(600);
    pair();
    game.dayCare.egg = theEgg();
    count(600);
    pair(0, 0, she(), she());
    count(600);
    expect([draws, game.dayCare.egg]).toEqual([0, null]);
  });

  test("a pair that was turned down lays again", () => {
    pair(0, 254);
    count(1);
    expect([turnDown(game), places().egg]).toEqual([null, false]);
    count(255);
    expect(places().egg).toBe(false);
    count(1);
    expect(places()).toEqual({ party: ["A", "B"], left: ["She", "He"], egg: true });
  });

  test("an egg waits after both parents leave", () => {
    pair(0, 254);
    count(1);
    expect([takeBack(game, 0), takeBack(game, 0)]).toEqual([null, null]);
    count(600);
    expect(places()).toEqual({ party: ["A", "B", "She", "He"], left: [], egg: true });
    expect(game.dayCare.egg!.egg).toBe(EGG_STEPS);
  });

  test("only eggs in the team count down, and stop at 0", () => {
    game.party.push({ ...theEgg(), egg: 1 }, { ...theEgg(), egg: 9 });
    game.kept = [theEgg()];
    game.dayCare.egg = theEgg();
    count(3);
    expect([...game.party, ...game.kept, game.dayCare.egg].map((one) => one.egg)).toEqual([
      undefined,
      undefined,
      0,
      6,
      EGG_STEPS,
      EGG_STEPS,
    ]);
  });
});

describe("the keeper", () => {
  /** Opened as a zone file does it, with a line after to show when the keeper is done. */
  const enter = () => {
    // Nobody walks about in here, which a scene would wait for.
    game.at = { zone: "room", x: 5, y: 1 };
    game.play([{ do: "dayCare" }, { do: "say", says: [["Bye."]] }]);
    pause();
  };
  const said = () => (game.top?.kind === "say" ? game.top.lines().join(" ") : null);
  function top() {
    const { top } = game;
    if (top?.kind !== "list") throw new Error(`${top?.kind} is open: ${said()}`);
    return top;
  }
  const labels = () => top().rows.map(({ label }) => label);
  /** What is on screen fits. */
  function fits() {
    if (game.top?.kind === "say") {
      const lines = game.top.lines();
      expect(lines.length, lines.join(" ")).toBeLessThanOrEqual(2);
      for (const line of lines)
        expect([line, canWrite(line), measure(line) <= 139]).toEqual([line, true, true]);
      return;
    }
    if (game.top?.kind !== "list") return;
    const { frame, rows } = top();
    expect(rows.length * frame.rowH).toBeLessThanOrEqual(frame.area[3]);
    for (const { label, value, help } of rows) {
      const shown = value?.() ?? "";
      const wide = 9 + measure(label) + (shown ? 3 + measure(shown) : 0);
      expect(wide, label + shown).toBeLessThanOrEqual(frame.area[2]);
      expect(canWrite(label + shown + help), help).toBe(true);
      expect(wrap(help, 136).length, help).toBeLessThanOrEqual(2);
    }
  }
  /** Time passes after every press, so a scene that could go on would. */
  const pause = () => {
    game.tick(10);
    game.tick(300);
    fits();
    const { state, repairs } = read(JSON.parse(JSON.stringify(toSave(game))));
    expect(repairs).toEqual([]);
    expect([state.party, state.kept, state.dayCare]).toEqual([game.party, game.kept, game.dayCare]);
  };
  const a = () => {
    game.pressA();
    pause();
  };
  const b = () => {
    game.pressB();
    pause();
  };
  const point = (label: string) => {
    if (!labels().includes(label)) throw new Error(`no ${label} in ${labels().join()}`);
    while (labels()[top().at()] !== label) {
      game.hold("down");
      game.hold(null);
    }
  };
  const pick = (...rows: string[]) => {
    for (const label of rows) {
      point(label);
      a();
    }
  };
  /** The keeper is done: the next line of the scene, once, then the hero is free. */
  const leaves = () => {
    expect([said(), game.screens.length]).toEqual(["Bye.", 1]);
    a();
    expect([game.screens, game.cutscene, game.free]).toEqual([[], null, true]);
  };

  test("leaving two, asking after them and taking one back", () => {
    game.party.push(named("C"));
    const all = everyone();
    enter();
    expect(labels()).toEqual(["Leave one"]);
    pick("Leave one", "A");
    expect(said()).toBe("I’ll take good care of A.");
    a();
    expect(labels()).toEqual(["Leave one", "Take back A"]);
    pick("Leave one");
    b();
    expect(labels()).toEqual(["Leave one", "Take back A"]);
    pick("Leave one", "B");
    a();
    expect(labels()).toEqual(["Take back A", "Take back B", "Do they get along?"]);
    pick("Do they get along?");
    expect(said()).toContain("polite");
    a();
    pick("Take back A");
    expect([said(), game.money]).toEqual(["A is happy to see you!", MONEY.start - 100]);
    a();
    expect(said()).toBe("You paid ¤100.");
    a();
    expect(places()).toEqual({ party: ["C", "A"], left: ["B"], egg: false });
    expect(everyone()).toEqual(all);
    b();
    leaves();
  });

  test("refusals change nothing, and the list stays", () => {
    game.party = [named("A"), theEgg()];
    game.dayCare.left = [{ creature: she(), steps: stepsTo(8) }];
    game.money = 399;
    enter();
    const before = copy();
    expect(top().rows[1]).toMatchObject({ help: "It has grown 3 levels, and is at level 8." });
    expect(top().rows[1].value!()).toBe("¤400");
    pick("Take back She");
    expect(said()).toBe("You don’t have enough money.");
    a();
    pick("Leave one", "A");
    expect(said()).toBe("Someone in your team must be able to fight.");
    a();
    pick("Egg");
    expect(said()).toBe("It’s still an egg.");
    a();
    b();
    b();
    leaves();
    expect(copy()).toEqual(before);
  });

  test("with a full team, nobody comes back", () => {
    game.party = "ABCDEF".split("").map((name) => named(name));
    game.dayCare.left = [{ creature: she(), steps: 0 }];
    enter();
    pick("Take back She");
    expect(said()).toBe("Your team is full. Make room first.");
    a();
    b();
    leaves();
    expect([places().left, game.money]).toEqual([["She"], MONEY.start]);
  });

  test("the egg comes first, and goes to the team or a box that is named", () => {
    game.dayCare.egg = theEgg();
    enter();
    expect(said()).toContain("An egg!");
    a();
    expect(labels()).toEqual(["Take the egg", "Turn it down"]);
    pick("Take the egg");
    expect([said(), places()]).toEqual([
      "You took the egg. Keep it close!",
      { party: ["A", "B", "Egg"], left: [], egg: false },
    ]);
    a();
    expect(labels()).toEqual(["Leave one"]);
    b();
    leaves();

    game.party = "ABCDEF".split("").map((name) => named(name));
    game.kept = Array.from({ length: 20 }, () => named("K"));
    game.boxes = ["", "Nursery"];
    game.dayCare.egg = theEgg();
    enter();
    a();
    pick("Take the egg");
    expect([said(), game.kept.length]).toEqual(["Your team is full.", 21]);
    a();
    expect(said()).toBe("The egg went to Nursery.");
    a();
    b();
    leaves();
  });

  test("turning an egg down asks again, and backing out keeps it waiting", () => {
    game.dayCare = { left: [stay(she()), stay(he())], egg: theEgg() };
    enter();
    a();
    for (const back of [() => a(), b]) {
      pick("Turn it down");
      expect(labels()).toEqual(["Go back", "Give it up"]);
      for (const { help } of top().rows) expect(help).toContain("won’t be kept");
      back();
      expect([labels()[0], places().egg]).toEqual(["Take the egg", true]);
    }
    b();
    expect([said(), places().egg]).toEqual(["I’ll keep the egg warm for you.", true]);
    a();
    expect(labels()).toContain("Do they get along?");
    b();
    leaves();

    enter();
    a();
    pick("Turn it down", "Give it up");
    expect([said(), places()]).toEqual([
      "All right. The egg is gone now.",
      { party: ["A", "B"], left: ["She", "He"], egg: false },
    ]);
    a();
    b();
    leaves();
  });

  test("a second press at once never does anything twice", () => {
    const twice = (label: string) => {
      point(label);
      for (let i = 0; i < 4; i++) game.pressA();
      pause();
    };
    game.party = "ABC".split("").map((name) => named(name));
    enter();
    twice("Leave one");
    expect(places().left).toEqual([]);
    twice("A");
    expect(places()).toEqual({ party: ["B", "C"], left: ["A"], egg: false });

    game.restart();
    game.party = [named("A")];
    game.dayCare.left = [stay(she(), 0), stay(he(), 0)];
    game.dayCare.egg = theEgg();
    enter();
    a();
    twice("Take the egg");
    expect(places()).toEqual({ party: ["A", "Egg"], left: ["She", "He"], egg: false });
    twice("Take back She");
    expect(places()).toEqual({ party: ["A", "Egg", "She"], left: ["He"], egg: false });
    expect(game.money).toBe(MONEY.start - 100);

    game.restart();
    game.dayCare.egg = theEgg();
    enter();
    a();
    twice("Turn it down");
    expect(places().egg).toBe(true);
    twice("Give it up");
    expect([places().egg, labels()]).toEqual([false, ["Leave one"]]);
  });

  test("with an empty team there is nobody to leave", () => {
    game.party = [];
    game.world.flags.add("new-game");
    enter();
    expect(said()).toBe("You have no creatures yet.");
    a();
    leaves();
  });

  test("it all fits with the widest names and the highest price", () => {
    const wide = "MMMMMMMMa";
    const old = () => named(wide, { level: 1, exp: 0, hp: 1 });
    const pairs: [Creature, Creature][] = [
      [old(), old()],
      [
        { ...old(), gender: "male" },
        { ...old(), gender: "female" },
      ],
      [
        { ...old(), gender: "male" },
        { ...create("prismite", 1, () => 0.5), name: wide },
      ],
    ];
    for (const [one, two] of pairs) {
      game.party = [old(), old(), old()];
      game.kept = [];
      game.money = MONEY.most;
      game.dayCare = noDayCare();
      enter();
      pick("Leave one", wide);
      a();
      b();
      leaves();
      game.dayCare.left = [
        { creature: one, steps: 2_000_000 },
        { creature: two, steps: 2_000_000 },
      ];
      enter();
      expect(top().rows[0].value!()).toBe("¤10,000");
      pick("Do they get along?");
      a();
      pick(`Take back ${wide}`);
      a();
      a();
      b();
      leaves();
    }
    game.party = Array.from({ length: 6 }, old);
    game.boxes = [wide];
    game.dayCare.egg = theEgg();
    enter();
    a();
    pick("Take the egg");
    a();
    expect(said()).toBe(`The egg went to ${wide}.`);
  });

  test.each(["load", "restart"] as const)(
    "%s with the keeper open leaves that game alone",
    (how) => {
      const { state } = read({ version: 1, money: 7 });
      for (const rows of [[], ["Leave one"], ["Leave one", "A"]]) {
        game.restart();
        game.party = [named("A"), named("B")];
        enter();
        pick(...rows);
        if (how === "load") game.load(state);
        else game.restart();
        const after = copy();
        for (let i = 0; i < 5; i++) game.tick(300);
        expect([game.screens, game.cutscene, copy()]).toEqual([[], null, after]);
        expect(game.dayCare).toEqual(noDayCare());
      }
    },
  );
});

test("the Egg Carrier halves the steps, and never goes below none", () => {
  const party = [egg(5), egg(2), egg(0)];
  const bag = new Map([["egg-carrier", 1]]);
  countStep({ party, dayCare: noDayCare(), bag }, () => 0);
  expect(party.map((one) => one.egg)).toEqual([3, 0, 0]);
  countStep({ party, dayCare: noDayCare(), bag }, () => 0);
  countStep({ party, dayCare: noDayCare(), bag }, () => 0);
  expect(party.map((one) => one.egg)).toEqual([0, 0, 0]);
});
