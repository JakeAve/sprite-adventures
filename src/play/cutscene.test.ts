import { afterEach, expect, test } from "vite-plus/test";
import { create, healed, type Creature } from "../creatures/creature";
import { expAt } from "../creatures/rules";
import { GOODS, type ItemId } from "../items/items";
import { DIRS, isLoose, keyOf, type Dir } from "../map/rules";
import type { Facts, Flag, Scene, Step } from "../map/story";
import type { Trainer } from "../map/trainers";
import { build, ZONES, type Person, type ZoneFile } from "../map/zones";
import { talkTo } from "./cutscene";
import { Game } from "./game";
import { canWrite, measure } from "./lettering";
import { read, toSave } from "./save";

const dirs = Object.keys(DIRS) as Dir[];
const person = (x: number, y: number, more: Partial<Person> = {}): Person => ({
  at: [x, y],
  who: "elder",
  dir: "down",
  says: [["Hello."]],
  ...more,
});
const trainer: Trainer = {
  id: "street-al",
  name: "Al",
  skill: "new",
  says: [["Stop."]],
  team: [{ who: "nibbin", level: 5 }],
};
const say = (text: string): Step => ({ do: "say", says: [[text]] });

afterEach(() => {
  delete ZONES.street;
  delete ZONES.lane;
  delete ZONES["cardstoke-test"];
});
/** A game in a zone called `street`, with the hero on a tile of it. */
function start(
  zone: Partial<ZoneFile> & { grid: string },
  [x, y]: [number, number],
  {
    calm = false,
    others = {} as Record<string, ZoneFile>,
    heard = [] as string[],
    random = Math.random,
  } = {},
) {
  Object.assign(ZONES, build({ street: { name: "", kind: "outside", ...zone }, ...others }));
  const hear = (name: string) => heard.push(name);
  const game = new Game(calm, undefined, hear, undefined, undefined, hear, random);
  game.at = { zone: "street", x, y };
  return game;
}
const wait = (game: Game, ms: number) => {
  for (let t = 0; t < ms; t += 10) game.tick(10);
};
/** Tick until the scene is over, turning pages. Says what was said. */
function finish(game: Game, press: (game: Game) => void = () => {}) {
  const said: string[] = [];
  let last = game.top;
  for (let t = 0; game.cutscene; t++) {
    if (t > 6000) throw new Error("the scene hangs");
    press(game);
    if (t % 20 === 0) game.pressA();
    game.tick(10);
    if (game.top !== last && game.top?.kind === "say") said.push(keyed(game.top));
    last = game.top;
  }
  return said;
}
/** The whole first page, typed out or not. */
const keyed = (screen: NonNullable<Game["top"]>) => {
  if (screen.kind !== "say") return "";
  if (!screen.full()) screen.ok();
  return screen.lines().join(" ");
};
const spots = (game: Game) =>
  Object.fromEntries(game.world.people.street.map(({ id, at, dir }) => [id, [...at, dir]]));
const end = (game: Game) => ({
  at: keyOf(game.at),
  dir: game.dir,
  running: game.running,
  biking: game.biking,
  people: spots(game),
  flags: [...game.world.flags],
  taken: [...game.world.taken],
  bag: Object.fromEntries(game.bag),
});

test("the first talk that holds wins, and `says` is the fallback", () => {
  const one = person(0, 0, {
    talks: [
      { if: { has: ["gentleman-parcel"] }, says: [["Parcel."]] },
      { if: { time: ["night"] }, do: [{ do: "wait", ms: 1 }] },
      { if: { not: ["neighbour-met"] }, sets: "neighbour-met", says: [["First."]] },
    ],
  });
  const at = (when: Facts["when"], ...flags: string[]) =>
    talkTo(one, { flags: new Set(flags), when }, "one");
  expect(at("night", "gentleman-parcel")).toEqual([say("Parcel.")]);
  expect(at("night")).toEqual([{ do: "wait", ms: 1 }]);
  expect(at("day")).toEqual([{ do: "set", flag: "neighbour-met" }, say("First.")]);
  expect(at("day", "neighbour-met")).toEqual([say("Hello.")]);
});

test("a sign's talk plays like a person's, and nobody turns", () => {
  const game = start(
    {
      grid: "S.\n..",
      signs: [
        {
          at: [0, 0],
          says: [["Done."]],
          talks: [
            { if: { not: ["neighbour-met"] }, sets: "neighbour-met", says: [["First."]] },
            { if: { not: ["gentleman-parcel"] }, sets: "gentleman-parcel", says: [["Next."]] },
          ],
        },
      ],
    },
    [0, 1],
  );
  game.dir = "up";
  for (const words of ["First.", "Next.", "Done."]) {
    game.pressA();
    expect(finish(game)).toEqual([words]);
    expect(game.dir).toBe("up");
  }
  expect([...game.world.flags]).toEqual(["neighbour-met", "gentleman-parcel"]);
});

test("they turn to the hero, across a counter too, and back if at home", () => {
  for (const calm of [false, true]) {
    const game = start({ grid: "...\n.c.\n...", people: { a: person(1, 0) } }, [1, 2], { calm });
    const [a] = game.world.people.street;
    a.dir = "left";
    game.dir = "up";
    expect(game.a).toBe("Talk");
    game.pressA();
    expect([game.a, game.b, game.free]).toEqual(["", "", false]);
    wait(game, 20);
    expect([game.top?.kind, a.dir]).toEqual(["say", "down"]);
    finish(game);
    expect([a.dir, game.free]).toEqual(["left", true]);

    // Away from home they stay as they are.
    a.at = [0, 2];
    game.dir = "left";
    game.pressA();
    finish(game);
    expect(a.dir).toBe("right");
  }
});

test("someone stepping up is waited for, and someone leaving can't be talked to", () => {
  const game = start({ grid: ".....", people: { a: person(2, 0) } }, [0, 0]);
  const [a] = game.world.people.street;
  game.dir = "right";
  game.crowd.step(game.world, "street", "a", "left", []);
  game.tick(10);
  expect(game.a).toBe("Talk");
  game.pressA();
  wait(game, 100);
  expect([game.top, a.dir]).toEqual([undefined, "left"]);
  wait(game, 300);
  expect([game.top?.kind, a.from, a.dir]).toEqual(["say", undefined, "left"]);
  finish(game);
  game.crowd.step(game.world, "street", "a", "right", []);
  expect(game.a).toBe("");
  game.pressA();
  expect(game.cutscene).toBeNull();
});

const EVERYTHING: Step[] = [
  { do: "come", who: "guest", at: [6, 3] },
  { do: "turn", who: "hero", to: "guest" },
  { do: "walk", who: "guest", to: "hero" },
  { do: "say", says: [["One."], ["Two.", "Three."]] },
  { do: "give", item: "big-bandage", flag: "gentleman-parcel" },
  { do: "give", item: "big-bandage", flag: "gentleman-parcel" },
  { do: "walk", who: "hero", to: [5, 1] },
  { do: "wait", ms: 300 },
  { do: "turn", who: "hero", to: "left" },
  { do: "set", flag: "neighbour-met" },
  { do: "walk", who: "a", to: [2, 3] },
  { do: "turn", who: "a", to: "hero" },
  { do: "leave", who: "guest" },
  say("Bye."),
];
const YARD = {
  grid: `
TTTTTTTTT
T.wwww..T
T.....C.T
T..i..~~T
TTTTTTTTT`,
  people: {
    a: person(1, 1),
    guest: person(1, 3, { if: { time: ["night"] } }),
    trainer: person(7, 1, { dir: "left", trainer }),
  },
  scenes: { all: { if: { not: ["gentleman-parcel"] }, at: [[3, 2]], do: EVERYTHING } },
} satisfies Partial<ZoneFile> & { grid: string };

test("no press, hold or tap changes how a scene with every kind of step ends", () => {
  const ends = new Set<string>();
  for (const calm of [false, true])
    for (let seed = 0; seed <= 15; seed++) {
      const heard: string[] = [];
      const game = start(YARD, [2, 2], { calm, heard });
      let n = seed + 1;
      const roll = (below: number) => (n = (n * 16807) % 2147483647) % below;
      const press = () => {
        if (!seed) return;
        const at = [roll(160), roll(144)] as const;
        const tries = [
          () => game.hold(dirs[roll(4)]),
          () => game.hold(null),
          () => game.pressA(),
          () => game.pressB(),
          () => game.pressMenu(),
          () => game.pressQuick(roll(2)),
          () => game.tap(...at),
          () => game.drag(...at, true),
        ];
        for (let i = roll(4); i > 0; i--) tries[roll(tries.length)]();
      };
      // Still held when the scene starts.
      game.hold("right");
      while (!game.motion || game.motion.how === "turn") game.tick(10);
      if (!seed) game.hold(null);
      while (game.motion) game.tick(10);
      press();
      wait(game, 10);
      expect(game.cutscene).not.toBeNull();
      const said = finish(game, press);
      if (!seed) expect(said).toEqual(["One.", "You got a Big Bandage.", "Bye."]);
      ends.add(JSON.stringify(end(game)));
      expect(heard).not.toContain("spotted");
      expect(heard).not.toContain("grass");
      expect(heard.filter((name) => name === "found")).toHaveLength(1);
    }
  expect([...ends].map((one) => JSON.parse(one) as object)).toEqual([
    {
      at: "street,5,1",
      dir: "left",
      running: false,
      biking: false,
      people: { a: [2, 3, "right"], trainer: [7, 1, "left"] },
      flags: ["gentleman-parcel", "neighbour-met"],
      taken: [],
      bag: { capsule: 5, "big-bandage": 1 },
    },
  ]);
});

test("a scene goes on only once a creature is chosen and named, and offers it once", () => {
  for (const calm of [false, true]) {
    const game = start({ grid: "..." }, [0, 0], { calm });
    game.party = [];
    game.world.flags.add("new-game");
    const steps: Step[] = [{ do: "choose" }, { do: "set", flag: "neighbour-met" }];
    game.play(steps);
    const next = (press: () => void) => {
      wait(game, 400);
      expect(game.world.flags.has("neighbour-met")).toBe(false);
      press();
    };
    const second = () => {
      game.hold("down");
      game.hold(null);
      game.pressA();
    };
    next(() => game.pressA());
    next(second);
    next(second);
    expect(game.top?.kind).toBe("name");
    next(() => game.pressB());
    finish(game);
    expect([...game.world.flags]).toEqual(["new-game", "chose-oakub", "neighbour-met"]);

    game.play(steps);
    wait(game, 100);
    expect([game.cutscene, game.top, game.party.length]).toEqual([null, undefined, 1]);
  }
});

test("a badge comes with what it allows, once", () => {
  for (const calm of [false, true]) {
    const heard: string[] = [];
    const game = start({ grid: "..." }, [0, 0], { calm, heard });
    game.abilities.clear();
    const badge: Step = { do: "badge", flag: "badge-1" };
    game.play([badge, badge]);
    game.tick(10);
    expect(game.top?.kind).toBe("say");
    expect([game.gyms, [...game.world.flags], [...game.abilities]]).toEqual([
      1,
      ["badge-1"],
      ["light"],
    ]);
    expect(keyed(game.top!)).toBe("You got the Jarlight Badge!");
    expect(finish(game)).toEqual([]);
    game.play([badge]);
    expect(finish(game)).toEqual([]);
    expect([game.gyms, heard.filter((name) => name === "badge")]).toEqual([1, ["badge"]]);
  }
});

test("a scene goes on only once the player is done at the day care", () => {
  for (const calm of [false, true]) {
    const talks = [{ do: [{ do: "dayCare" }, { do: "set", flag: "neighbour-met" }] as Step[] }];
    const game = start({ grid: "..", people: { a: person(1, 0, { talks }) } }, [0, 0], { calm });
    game.party = [create("oakub", 5, () => 0.5), create("minnet", 5, () => 0.5)];
    game.dir = "right";
    game.pressA();
    const next = (press: () => void) => {
      wait(game, 1500);
      expect(game.top).toBeDefined();
      expect(game.world.flags.has("neighbour-met")).toBe(false);
      press();
    };
    // Leave the first, close the words, then the list.
    for (let i = 0; i < 3; i++) next(() => game.pressA());
    expect([game.party.length, game.dayCare.left.length]).toEqual([1, 1]);
    next(() => game.pressB());
    wait(game, 100);
    expect([game.world.flags.has("neighbour-met"), game.free]).toEqual([true, true]);
  }
});

test("being walked about by a scene counts no steps at the day care", () => {
  const game = start({ grid: "...." }, [0, 0]);
  game.dayCare.left = [{ creature: create("minnet", 5, () => 0.5), steps: 0 }];
  game.play([{ do: "walk", who: "hero", to: [2, 0] }]);
  finish(game);
  expect([game.at.x, game.dayCare.left[0].steps]).toEqual([2, 0]);
  game.hold("right");
  wait(game, 400);
  expect([game.at.x, game.dayCare.left[0].steps]).toEqual([3, 1]);
});

test.each(Object.keys(GOODS) as ItemId[])("%s fits when it is found or given", (item) => {
  const game = start({ grid: "..", items: { shell: [1, 0, item] } }, [0, 0]);
  game.dir = "right";
  const name = ["egg-carrier", "tea-bag"].includes(item)
    ? `an ${GOODS[item].name}`
    : `a ${GOODS[item].name}`;
  const give: Step = { do: "give", item, flag: "gentleman-parcel" };
  for (const [act, words] of [
    [() => game.pressA(), `You found ${name}.`],
    [() => game.play([give]), `You got ${name}.`],
  ] as const) {
    act();
    game.tick(10);
    const { top } = game;
    expect(keyed(top!)).toBe(words);
    const lines = top?.kind === "say" ? top.lines() : [];
    expect(lines.length).toBeLessThanOrEqual(2);
    for (const line of lines) expect([canWrite(line), measure(line) <= 139]).toEqual([true, true]);
    game.pressA();
    game.tick(10);
  }
});

test("a give with a count gives that many, once", () => {
  const game = start({ grid: ".." }, [0, 0]);
  const give: Step = { do: "give", item: "bread", count: 3, flag: "gentleman-parcel" };
  game.play([give]);
  expect(finish(game)).toEqual(["You got Loaf of Bread × 3."]);
  game.play([give]);
  expect(finish(game)).toEqual([]);
  expect(game.bag.get("bread")).toBe(3);
});

test("a walk with no way through ends all the same", () => {
  const people = { a: person(0, 0), b: person(2, 0) };
  const scene = (steps: Step[], hero: [number, number] = [4, 0]): Record<string, unknown> => {
    const game = start({ grid: "....._.\nTTTTTTT\n.......", people }, hero);
    game.play(steps);
    finish(game);
    return { hero: keyOf(game.at), ...spots(game) };
  };
  // Past a person, onto a person, past the hero, and over a wall.
  expect(scene([{ do: "walk", who: "a", to: [3, 0] }]).a).toEqual([3, 0, "down"]);
  expect(scene([{ do: "walk", who: "a", to: [2, 0] }]).a).toEqual([1, 0, "right"]);
  expect(scene([{ do: "walk", who: "a", to: [3, 0] }], [1, 0]).a).toEqual([3, 0, "down"]);
  expect(scene([{ do: "walk", who: "b", to: [5, 2] }]).b).toEqual([5, 2, "down"]);
  expect(scene([{ do: "walk", who: "a", to: "hero" }]).a).toEqual([3, 0, "down"]);
  expect(scene([{ do: "walk", who: "hero", to: [1, 0] }]).hero).toBe("street,1,0");
  expect(scene([{ do: "walk", who: "hero", to: [2, 0] }]).hero).toBe("street,3,0");
  // Nobody can stop on the hero's tile, and one already there stays.
  expect(scene([{ do: "walk", who: "b", to: [4, 0] }]).b).toEqual([3, 0, "right"]);
  expect(scene([{ do: "walk", who: "b", to: "hero" }], [3, 0]).b).toEqual([2, 0, "down"]);
});

test("a walk with two behind ends in a line on the leader's trail, in the leader's time", () => {
  const people = { a: person(2, 0), b: person(1, 0), c: person(0, 0), d: person(0, 2) };
  const run = (behind?: string[]) => {
    const game = start({ grid: ".....\n.....\n.....", people }, [4, 0]);
    game.play([{ do: "walk", who: "a", to: [3, 2], behind }]);
    const from = game.clock;
    finish(game);
    return { people: spots(game), time: game.clock - from };
  };
  const line = run(["b", "c"]);
  // The leader goes down twice, then right.
  expect(line.people).toMatchObject({
    a: [3, 2, "right"],
    b: [2, 2, "down"],
    c: [2, 1, "down"],
  });
  expect(line.time).toBe(run().time);
  // Nobody who isn't in the line is pulled along.
  expect(run(["d"]).people.d).toEqual([0, 2, "down"]);
});

test("steps for someone who isn't here do nothing, and `come` moves someone who is", () => {
  const people = { a: person(0, 0), owl: person(2, 0, { if: { time: ["night"] } }) };
  const game = start({ grid: "......", people }, [5, 0]);
  game.play([
    { do: "leave", who: "owl" },
    { do: "walk", who: "owl", to: "hero" },
    { do: "turn", who: "owl", to: "hero" },
    { do: "turn", who: "a", to: "owl" },
    { do: "come", who: "a", at: [3, 0] },
    { do: "come", who: "owl", at: [3, 0] },
    { do: "say", says: [] },
  ]);
  finish(game);
  expect(spots(game)).toEqual({ a: [3, 0, "down"], owl: [2, 0, "down"] });
  // Back at home, but not there when the hero went past.
  expect(isLoose("street", game.world.people.street[1])).toBe(true);
});

test("doors and landings: people go by and stop beside them, and only the hero may stand there", () => {
  const files = {
    grid: "TTDTT\n.....\nTTTTT",
    ways: { door: { at: [2, 0], to: "street/door" } },
    people: { a: person(0, 1) },
  } satisfies Partial<ZoneFile> & { grid: string };
  let game = start(files, [2, 1]);
  game.play([{ do: "walk", who: "a", to: "hero" }]);
  finish(game);
  expect(spots(game).a).toEqual([1, 1, "right"]);

  game = start(files, [4, 1]);
  game.play([{ do: "walk", who: "a", to: "hero" }]);
  wait(game, 350);
  // On foot, not put there.
  expect(game.world.people.street[0].from).toBeDefined();
  finish(game);
  expect(spots(game).a).toEqual([3, 1, "right"]);

  game = start(files, [4, 1]);
  game.play([{ do: "walk", who: "hero", to: [2, 1] }]);
  finish(game);
  expect([keyOf(game.at), game.dir, game.fade]).toEqual(["street,2,1", "left", null]);
});

test("a scene works for a hero who is mid-step, surfing or on a bike", () => {
  const steps: Step[] = [{ do: "walk", who: "hero", to: [0, 0] }];
  const water = start({ grid: ".~~~" }, [2, 0]);
  water.dir = "right";
  water.hold("right");
  expect(water.motion).not.toBeNull();
  water.play(steps);
  water.tick(10);
  expect(water.motion?.by).toEqual([1, 0]);
  finish(water);
  expect([keyOf(water.at), water.surfing]).toEqual(["street,0,0", false]);

  const bike = start({ grid: "...." }, [3, 0]);
  bike.world.flags.add("bike");
  bike.biking = true;
  bike.play(steps);
  finish(bike, () => bike.pressQuick(0));
  expect([keyOf(bike.at), bike.biking]).toEqual(["street,0,0", true]);

  // Through a door: the step is finished, and the scene plays on the other side.
  const ways: ZoneFile["ways"] = {
    door: { at: [1, 0], to: "street/out" },
    out: { at: [3, 2], front: [3, 1] },
  };
  const door = start({ grid: "TDTT\n....\nTTTT", ways }, [1, 1]);
  door.dir = "up";
  door.hold("up");
  door.play([{ do: "walk", who: "hero", to: [2, 1] }]);
  finish(door);
  expect(keyOf(door.at)).toBe("street,2,1");
});

/** On foot in Cardstoke, joined on its left to a zone that isn't part of it. */
function inCardstoke(flags: Flag[] = []) {
  const others: Record<string, ZoneFile> = {
    "cardstoke-test": {
      name: "",
      kind: "outside",
      grid: "....\n....",
      people: { al: person(3, 1, { who: "netter", trainer }) },
      joins: [{ side: "left", to: "street", by: 0 }],
    },
  };
  const joins: ZoneFile["joins"] = [{ side: "right", to: "cardstoke-test", by: 0 }];
  const game = start({ grid: "....\n....", joins }, [3, 0], { others, random: () => 0.5 });
  game.at = { zone: "cardstoke-test", x: 0, y: 0 };
  for (const flag of flags) game.world.flags.add(flag);
  return game;
}
const set = (game: Game, flag: Flag) => {
  game.play([{ do: "set", flag }]);
  expect(finish(game)).toEqual([]);
};
/** Presses the quick slot. Says what was said, and whether the hero is riding. */
const pressBike = (game: Game) => {
  game.pressQuick(0);
  const said = game.top ? keyed(game.top) : "";
  if (game.top) game.pressA();
  return [said, game.biking];
};
const NO_BIKE = ["You have no bike of your own yet.", false];

test("with no bike the quick slot says so, and with one it rides anywhere outdoors", () => {
  const game = inCardstoke();
  expect(pressBike(game)).toEqual(NO_BIKE);
  set(game, "bike");
  expect(game.biking).toBe(false);
  expect(pressBike(game)).toEqual(["", true]);
  game.moveTo({ zone: "street", x: 3, y: 0 });
  expect([game.rides, game.biking]).toEqual([true, true]);
});

test("a loaned bike rides until it goes back, and is not lent again", () => {
  const game = inCardstoke();
  set(game, "bike-lent");
  expect(pressBike(game)).toEqual(["", true]);
  set(game, "bike-back");
  expect(game.biking).toBe(false);
  expect(pressBike(game)).toEqual(NO_BIKE);
  set(game, "bike-lent");
  expect(pressBike(game)).toEqual(NO_BIKE);
});

test("a loaned bike is still being ridden after a save and load", () => {
  const game = inCardstoke(["bike-lent"]);
  pressBike(game);
  const { state, repairs } = read(JSON.parse(JSON.stringify(toSave(game))));
  expect(repairs).toEqual([]);
  game.load(state);
  expect([game.at.zone, game.rides, game.biking]).toEqual(["cardstoke-test", true, true]);
});

test("a loaned bike stops at the edge of Cardstoke, and works again on return", () => {
  const game = inCardstoke(["bike-lent"]);
  pressBike(game);
  const ride = (dir: Dir, zone: string) => {
    game.hold(dir);
    for (let t = 0; game.at.zone !== zone; t++) {
      if (t > 1000) throw new Error("never there");
      game.tick(10);
    }
    game.hold(null);
    wait(game, 400);
  };
  ride("left", "street");
  expect(game.biking).toBe(false);
  expect(pressBike(game)).toEqual(NO_BIKE);
  ride("right", "cardstoke-test");
  expect(game.biking).toBe(false);
  expect(pressBike(game)).toEqual(["", true]);
});

test("losing a battle gets you off a loaned bike, which is still on loan", () => {
  const game = inCardstoke(["bike-lent"]);
  game.safe = { ...game.at };
  game.party = [{ ...create("minnet", 1, () => 0.5), hp: 1 }];
  game.party[0].moves = [{ id: "raise-bunting", uses: 5 }];
  pressBike(game);
  game.play([{ do: "battle", who: "al" }]);
  // The scene ends with the loss, and what is said after it is still up.
  finish(game);
  for (let t = 0; !game.free; t++) {
    if (t > 1000) throw new Error("never free");
    if (t % 20 === 0) game.pressA();
    game.tick(10);
  }
  expect([keyOf(game.at), game.biking]).toEqual(["cardstoke-test,0,0", false]);
  wait(game, 400);
  expect(pressBike(game)).toEqual(["", true]);
});

test("a bike given during the loan stays when the loaned one goes back", () => {
  const game = inCardstoke(["bike-lent"]);
  pressBike(game);
  set(game, "bike");
  set(game, "bike-back");
  expect(game.biking).toBe(true);
  game.moveTo({ zone: "street", x: 3, y: 0 });
  expect([game.rides, game.biking]).toEqual([true, true]);
});

test("a talk over a joined edge moves the people on the far side", () => {
  const lane: ZoneFile = {
    name: "",
    kind: "outside",
    grid: "...",
    joins: [{ side: "left", to: "street", by: 0 }],
    people: {
      a: person(0, 0, {
        talks: [
          {
            do: [
              { do: "walk", who: "a", to: [2, 0] },
              { do: "walk", who: "hero", to: [1, 0] },
              { do: "turn", who: "a", to: "hero" },
            ],
          },
        ],
      }),
    },
  };
  const joins: ZoneFile["joins"] = [{ side: "right", to: "lane", by: 0 }];
  const game = start({ grid: "...", joins }, [2, 0], { others: { lane } });
  game.dir = "right";
  game.pressA();
  finish(game);
  expect([keyOf(game.at), game.world.people.lane[0]]).toMatchObject([
    "lane,1,0",
    { at: [2, 0], dir: "left" },
  ]);
});

const scene = (more: Partial<Scene>): Scene => ({ if: {}, do: [say("Hi.")], ...more });

test("a scene on a spot plays once for each time the hero arrives", () => {
  const scenes = {
    stop: scene({ at: [[1, 0]], do: [say("Stop."), { do: "walk", who: "hero", to: [2, 0] }] }),
    back: scene({ at: [[2, 0]], do: [say("Back."), { do: "walk", who: "hero", to: [1, 0] }] }),
  };
  const game = start({ grid: "....", scenes }, [0, 0]);
  game.dir = "right";
  const arrive = (dir: Dir) => {
    game.hold(dir);
    while (game.motion?.how !== "walk") game.tick(10);
    game.hold(null);
    const said: string[] = [];
    for (let i = 0; i < 3; i++) {
      wait(game, 400);
      said.push(...(game.top ? [keyed(game.top)] : []), ...finish(game));
    }
    return said;
  };
  // Each walks the hero onto the other's spot, and that is the end of it.
  expect(arrive("right")).toEqual(["Stop.", "Back."]);
  expect(keyOf(game.at)).toBe("street,1,0");
  arrive("left");
  expect(arrive("right")).toEqual(["Stop.", "Back."]);
});

test("a flag set in a scene starts the next one when it ends, never inside it", () => {
  const scenes = {
    first: scene({
      if: { not: ["neighbour-met"] },
      do: [{ do: "set", flag: "neighbour-met" }, { do: "wait", ms: 50 }, say("One."), say("Two.")],
    }),
    second: scene({
      if: { has: ["neighbour-met"], not: ["gentleman-parcel"] },
      do: [{ do: "give", item: "big-bandage", flag: "gentleman-parcel" }],
    }),
  };
  const game = start({ grid: "...", scenes }, [0, 0]);
  // Due already, so nothing can get in first.
  game.pressMenu();
  game.pressB();
  game.pressQuick(0);
  expect([game.top, game.running, game.biking]).toEqual([undefined, false, false]);
  game.tick(10);
  expect(finish(game)).toEqual(["One.", "Two."]);
  expect(game.free).toBe(false);
  game.tick(10);
  expect(finish(game)).toEqual(["You got a Big Bandage."]);
  wait(game, 100);
  expect([game.cutscene, game.free]).toEqual([null, true]);
});

test("loading, jumping and starting again end a scene half way", () => {
  const steps: Step[] = [say("One."), { do: "set", flag: "neighbour-met" }];
  for (const leave of [
    (game: Game) => game.load(read({ version: 1 }).state),
    (game: Game) => game.jump(0),
    (game: Game) => game.restart(),
  ])
    for (const half of [0, 100, 300]) {
      const game = start({ grid: "....", people: { a: person(3, 0) } }, [0, 0]);
      game.play([{ do: "walk", who: "a", to: [2, 0] }, ...steps]);
      wait(game, half);
      expect(game.cutscene).not.toBeNull();
      leave(game);
      expect([game.cutscene, game.top, game.motion, game.free]).toEqual([
        null,
        undefined,
        null,
        true,
      ]);
      wait(game, 1000);
      expect(toSave(game).flags).toEqual([]);
      expect(game.at.zone).not.toBe("street");
    }
});

test("nobody else sets off while a scene plays", () => {
  const people = { a: person(0, 0, { moves: { path: [[5, 0]] } }) };
  const game = start({ grid: "......\n......", people }, [0, 1]);
  game.play([{ do: "wait", ms: 10_000 }]);
  wait(game, 9000);
  expect(spots(game).a).toEqual([0, 0, "down"]);
  finish(game);
  wait(game, 4000);
  expect(spots(game).a).not.toEqual([0, 0, "down"]);
});

/** Tall grass where every step on foot meets something. */
const GRASS = {
  grid: "wwww",
  wild: { grass: [{ who: "nibbin", levels: [2, 2], chance: 100 }] },
} satisfies Partial<ZoneFile> & { grid: string };

test("being walked through tall grass by a scene never starts a battle", () => {
  const game = start(GRASS, [0, 0], { random: () => 0 });
  game.play([{ do: "walk", who: "hero", to: [2, 0] }]);
  expect(finish(game)).toEqual([]);
  wait(game, 100);
  expect([game.at.x, game.screens]).toEqual([2, []]);

  expect(game.wildSteps).toBe(0);
  game.wildSteps = 14;
  game.hold("right");
  wait(game, 1200);
  expect([game.at.x, game.screens[0]?.kind]).toEqual([3, "battle"]);
});

test("a step to where a scene is due plays the scene, not a battle", () => {
  const scenes: Record<string, Scene> = {
    wait: { if: { not: ["neighbour-met"] }, at: [[1, 0]], do: [say("Wait!")] },
  };
  const game = start({ ...GRASS, scenes }, [0, 0], { random: () => 0 });
  const step = (dir: Dir) => {
    game.wildSteps = 14;
    game.hold(dir);
    wait(game, 1200);
    game.hold(null);
  };
  step("right");
  expect([game.at.x, game.screens.map(({ kind }) => kind)]).toEqual([1, ["say"]]);
  finish(game);
  wait(game, 100);
  expect(game.screens).toEqual([]);

  // With nothing due, the same tile can meet something.
  game.at = { zone: "street", x: 0, y: 0 };
  game.world.flags.add("neighbour-met");
  step("right");
  expect([game.at.x, game.screens[0]?.kind]).toEqual([1, "battle"]);
});

const guard = (x: number, y: number, more: Partial<Person> = {}) =>
  person(x, y, { who: "netter", dir: "right", trainer, ...more });
/** Beats anyone here with its first move. */
const strong = () => create("oakub", 50, () => 0.5);
/** A game with someone strong, and everything heard in it. */
const ready = (zone: Partial<ZoneFile> & { grid: string }, at: [number, number], more = {}) => {
  const heard: string[] = [];
  const game = start(zone, at, { heard, random: () => 0.5, ...more });
  game.party = [strong()];
  return { game, times: () => heard.filter((name) => name === "spotted").length };
};

test.each<[string, Parameters<typeof start>[0], (game: Game) => void]>([
  [
    "a step",
    { grid: ".....\nTTTT.", people: { al: guard(0, 0) } },
    (game) => {
      game.at.y = 1;
      game.hold("up");
    },
  ],
  [
    "a turn while standing still",
    { grid: ".....", people: { al: guard(0, 0, { moves: { turn: ["up", "right"] }, dir: "up" }) } },
    () => {},
  ],
  [
    "a bike",
    { grid: ".........", people: { al: guard(0, 0) } },
    (game) => {
      game.at.x = 8;
      game.biking = true;
      game.hold("left");
    },
  ],
  [
    "a slope",
    { grid: "TTTTs\nTTTTs\n.....\nTTTT.", people: { al: guard(0, 2) } },
    (game) => {
      game.biking = true;
    },
  ],
  [
    "a door",
    {
      grid: "TTTTD\n.....\nTTTTT\nTTTTD\nTTTT.",
      people: { al: guard(0, 1) },
      ways: { in: { at: [4, 0], to: "street/out" }, out: { at: [4, 3], to: "street/in" } },
    },
    (game) => {
      game.at.y = 4;
      game.hold("up");
    },
  ],
  [
    "a loaded save",
    { grid: ".....", people: { al: guard(0, 0) }, joins: [{ side: "right", to: "lane", by: 0 }] },
    (game) => {
      const { state, repairs } = read(JSON.parse(JSON.stringify(toSave(game))));
      expect(repairs).toEqual([]);
      game.load(state);
    },
  ],
])("%s into view is seen once, and never again after a win", (_, zone, act) => {
  const lane: ZoneFile = {
    name: "",
    kind: "outside",
    grid: "...",
    joins: [{ side: "left", to: "street", by: 0 }],
  };
  const { game, times } = ready(zone, [4, 0], { others: { lane } });
  act(game);
  for (let t = 0; !game.cutscene; t++) {
    if (t > 1000) throw new Error("never seen");
    game.tick(10);
  }
  game.hold(null);
  const said = finish(game);
  expect(said[0]).toBe("Stop.");
  expect(said).toContain("Netter Al wants to battle!");
  expect(said.at(-1)).toBe("You got ¤60 for winning.");
  expect([times(), [...game.world.flags]]).toEqual([1, ["street-al"]]);

  // Along the whole line, past the trainer.
  const { y } = game.at;
  for (const dir of ["right", "left"] as const) {
    game.biking = false;
    game.hold(null);
    game.hold(dir);
    wait(game, 5000);
  }
  expect([game.at.y, game.at.x < 2, times(), game.screens]).toEqual([y, true, 1, []]);
});

test.each([1, 2, 3, 4])("seen from %d tiles away, they walk up and never jump", (far) => {
  const { game } = ready({ grid: ".....", people: { al: guard(0, 0) } }, [far, 0]);
  const [al] = game.world.people.street;
  let last = game.crowd.look(al).x;
  for (let t = 0; !game.top; t++) {
    if (t > 1000) throw new Error("no words");
    game.tick(10);
    const { x } = game.crowd.look(al);
    // 10 ms at 220 ms a tile.
    expect(Math.abs(x - last)).toBeLessThan(0.05);
    if (t < 39) expect(x).toBe(0);
    last = x;
  }
  expect([al.at, al.dir, al.moved, game.dir]).toEqual([
    [far - 1, 0],
    "right",
    far > 1 || undefined,
    "left",
  ]);
});

test("nobody is seen by someone who can't walk up to them", () => {
  const sees = (
    grid: string,
    more: Partial<ZoneFile> = {},
    change: (game: Game) => void = () => {},
  ) => {
    const { people, ...rest } = more;
    const { game, times } = ready(
      { grid, people: { al: guard(0, 0), ...people }, ...rest },
      [3, 0],
    );
    change(game);
    wait(game, 1000);
    expect(game.cutscene !== null).toBe(times() === 1);
    return times() === 1;
  };
  expect(sees("....")).toBe(true);
  expect(sees(".~~.")).toBe(false);
  expect(sees("..>.")).toBe(false);
  expect(sees(".>..")).toBe(false);
  expect(sees("._..")).toBe(false);
  expect(sees(".O..")).toBe(false);
  expect(sees("....", { people: { bo: person(1, 0) } })).toBe(false);
  // Nobody can stop where a bush was, but they can walk over it.
  const cut = (game: Game) => {
    for (const x of [1, 2]) game.world.cleared.add(`street,${x},0`);
  };
  expect(sees("..C.", {}, cut)).toBe(false);
  expect(sees(".C..", {}, cut)).toBe(true);

  expect(sees("....", {}, (game) => (game.party = [{ ...strong(), hp: 0 }]))).toBe(false);
  expect(sees("....", {}, (game) => (game.party = []))).toBe(false);
  expect(sees("....", {}, (game) => game.world.flags.add("street-al"))).toBe(false);
  expect(sees("....", {}, (game) => (game.world.people = {}))).toBe(false);
});

test("two who both see you battle one after the other, after any scene that is due", () => {
  const bo = { ...trainer, id: "street-bo", name: "Bo" };
  const people = { al: guard(0, 0), bo: guard(6, 0, { dir: "left", trainer: bo }) };
  const scenes = { due: scene({ at: [[3, 0]] }) };
  const { game, times } = ready({ grid: ".......", people, scenes }, [3, 0]);
  const said: string[] = [];
  for (let i = 0; i < 4; i++) {
    game.tick(10);
    said.push(...finish(game));
  }
  expect(said.filter((words) => /^Hi|wants/.test(words))).toEqual([
    "Hi.",
    "Netter Al wants to battle!",
    "Netter Bo wants to battle!",
  ]);
  expect([times(), game.free]).toEqual([2, true]);
});

test("talking to a trainer starts the battle once, over a joined edge too", () => {
  for (const [healthy, expected] of [
    [true, ["Stop.", "Netter Al wants to battle!"]],
    [false, ["Hello."]],
  ] as const) {
    const lane: ZoneFile = {
      name: "",
      kind: "outside",
      grid: "...",
      joins: [{ side: "left", to: "street", by: 0 }],
      people: { al: guard(0, 0) },
    };
    const joins: ZoneFile["joins"] = [{ side: "right", to: "lane", by: 0 }];
    const { game, times } = ready({ grid: "...", joins }, [2, 0], { others: { lane } });
    if (!healthy) game.party[0].hp = 0;
    game.dir = "right";
    game.pressA();
    expect(finish(game).slice(0, expected.length)).toEqual(expected);
    expect([...game.world.flags]).toEqual(healthy ? ["street-al"] : []);
    wait(game, 400);
    expect(game.free).toBe(true);
    game.pressA();
    expect(finish(game)).toEqual(["Hello."]);
    expect([times(), game.free]).toEqual([0, true]);
  }
});

/** Facing the side of someone who has steps for a win, where they don’t see you. */
const withWins = (wins: Step[], more: Parameters<typeof ready>[2] = {}) => {
  const people = { al: guard(0, 0, { trainer: { ...trainer, wins } }) };
  const { game } = ready({ grid: ".....\n.....", people }, [0, 1], more);
  game.dir = "up";
  return game;
};

test.each(["sight", "talk"])("steps after a win by %s run once, of every kind", (how) => {
  const game = withWins([
    say("You win."),
    { do: "badge", flag: "badge-1" },
    { do: "give", item: "bandage", flag: "gentleman-parcel" },
    { do: "heal", at: [2, 1] },
    { do: "walk", who: "al", to: [4, 1] },
    { do: "leave", who: "al" },
  ]);
  game.abilities.clear();
  game.party[0].hp--;
  if (how === "talk") game.pressA();
  else {
    game.at = { zone: "street", x: 3, y: 0 };
    game.tick(10);
  }
  const said = finish(game);
  expect(said.slice(said.indexOf("You got ¤60 for winning."))).toEqual([
    "You got ¤60 for winning.",
    "You win.",
    "You got the Jarlight Badge!",
    "You got a Bandage.",
  ]);
  expect([...game.world.flags]).toEqual(["street-al", "badge-1", "gentleman-parcel"]);
  expect([...game.abilities]).toEqual(["light"]);
  expect(game.party[0].hp).toBe(healed(game.party[0]).hp);
  expect([keyOf(game.safe), spots(game)]).toEqual(["street,2,1", {}]);
  wait(game, 1000);
  expect(game.free).toBe(true);
});

test("steps after a win wait for a win, and don't run again", () => {
  const game = withWins([say("You win.")]);
  const talk = () => {
    game.at = { zone: "street", x: 0, y: 1 };
    game.dir = "up";
    game.pressA();
    return finish(game);
  };
  game.safe = { zone: "street", x: 4, y: 1 };
  game.party = [{ ...create("minnet", 1, () => 0.5), hp: 1 }];
  game.party[0].moves = [{ id: "raise-bunting", uses: 5 }];
  expect(talk()).not.toContain("You win.");
  expect([keyOf(game.at), [...game.world.flags]]).toEqual(["street,4,1", []]);
  while (!game.free) {
    game.pressA();
    game.tick(10);
  }
  wait(game, 400);
  game.party = [strong()];
  expect(talk().slice(-2)).toEqual(["You got ¤60 for winning.", "You win."]);
  wait(game, 400);
  expect(talk()).toEqual(["Hello."]);
});

test.each([true, false])("after a loss, with steps for one: %s", (has) => {
  const game = withWins([say("You win.")]);
  const { al } = ZONES.street.people;
  if (has) al.trainer!.loses = [say("You lose."), { do: "heal", at: [2, 1] }];
  game.safe = { zone: "street", x: 4, y: 1 };
  game.party = [{ ...create("minnet", 1, () => 0.5), hp: 1 }];
  game.party[0].moves = [{ id: "raise-bunting", uses: 5 }];
  const { money } = game;
  game.play([{ do: "battle", who: "al" }, say("After.")]);
  const said = finish(game);
  expect(said).not.toContain("You win.");
  expect(said.includes("After.")).toBe(has);
  if (has) expect(said.slice(-2)).toEqual(["You lose.", "After."]);
  expect(game.money).toBe(has ? money : money - Math.floor(money / 10));
  expect([keyOf(game.at), keyOf(game.safe)]).toEqual(
    has ? ["street,0,1", "street,2,1"] : ["street,4,1", "street,4,1"],
  );
  expect([...game.world.flags]).toEqual([]);
  expect(game.party).toEqual(game.party.map(healed));
});

test("steps after a win don't run when the battle is skipped", () => {
  for (const [hp, flags] of [
    [0, []],
    [1, ["street-al"]],
  ] as const) {
    const game = withWins([say("You win.")]);
    game.party[0].hp = hp;
    for (const flag of flags) game.world.flags.add(flag);
    game.play([{ do: "battle", who: "al" }, say("After.")]);
    expect(finish(game)).toEqual(["After."]);
    expect([...game.world.flags]).toEqual(flags);
  }
});

test.each([false, true])("steps after a win wait for an evolution, calm: %s", (calm) => {
  const game = withWins([{ do: "set", flag: "badge-1" }, say("You win.")], { calm });
  // One short of the level it changes at.
  const exp = expAt("mediumSlow", 16) - 1;
  const moves: Creature["moves"] = [{ id: "button-bop", uses: 9 }];
  game.party = [{ ...create("oakub", 15, () => 0.5), moves, exp }];
  game.pressA();
  let evolving = 0;
  const said = finish(game, ({ screens: [screen], party, world }) => {
    const inBattle = screen?.kind === "battle";
    if (inBattle && screen.state().changing) evolving++;
    if (party[0].species === "oakub" || inBattle) expect(world.flags.has("badge-1")).toBe(false);
  });
  expect(evolving).toBeGreaterThan(0);
  expect(game.party[0].species).toBe("bruinut");
  expect(said.at(-1)).toBe("You win.");
});
