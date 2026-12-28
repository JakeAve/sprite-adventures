import { expect, test } from "vite-plus/test";
import { create } from "../creatures/creature";
import { wayOut } from "../map/roam";
import { canStand, keyOf, newWorld, type Dir } from "../map/rules";
import type { Flag } from "../map/story";
import { ZONES, type Place, type ZoneId } from "../map/zones";
import { talkTo } from "./cutscene";
import { Game } from "./game";
import { read, toSave } from "./save";

const HOUSE = "flyleaf-home";
const house = (x: number, y: number): Place => ({ zone: HOUSE, x, y });
const GIVEN: Flag[] = ["new-game", "chose-oakub", "rival-1-fought", "packet-got", "packet-given"];
const DONE: Flag[] = [...GIVEN, "night-band", "home-map"];

/** Jake's words, as the boxes show them. */
const VISIT = [
  "There you are, Posy!",
  "Look who’s home! Come / say hello.",
  "Is that one with you? / It already trusts you.",
  "I wanted to keep this life / from you, but it seems",
  "Professor Linen sees the / same potential in you",
  "that she saw in me.",
  "I love my creatures. But / they cost me a lot of",
  "time away from you and / your mother.",
  "Still. You’re going after / the badges, aren’t you?",
  "Then take my old Night Band. / It got me home safe.",
  "You got a Night Band.",
  "Go see everything and / win those badges!",
  "I’ll miss you the whole / time.",
  "Take this so you / never get lost",
  "and can find home.",
  "You got a Map.",
  "I’ll be at the far end of / the road. Don’t hurry.",
];

/** By id, since the towns get redrawn. What they say during the visit, then what they always said. */
const HINTS: [ZoneId, string, string[], string[]][] = [
  [
    "flyleaf",
    "elder",
    ["Going far? Say goodbye at / home first."],
    ["This cove opens onto / the sea.", "I could watch it all day."],
  ],
  [
    "jotterby",
    "sailor",
    ["A map saved me once. It / showed me the way home."],
    [
      "This jetty was going to / cross the whole bay.",
      "We ran out of planks here, / so we called it finished.",
    ],
  ],
  [
    "jotterby",
    "child",
    ["My dad works nights. I / save him my best stories.", "Visit home when you can."],
    ["Nothing here is straight. / The builder chased a gull."],
  ],
  [
    "gusset",
    "child",
    ["No map? How will you find / your way back home?"],
    ["I counted the lights last / night. I got to eleventy."],
  ],
];

/** A game opened from a save, which must need no repairs. */
function open(flags: Flag[], at: Place, dir: Dir = "up") {
  const game = new Game(true);
  Object.assign(game, { at, dir, name: "Posy", party: [create("oakub", 9, () => 0.5)] });
  if (flags.includes("badge-1")) game.abilities.add("light");
  if (flags.includes("badge-2")) game.abilities.add("cut");
  game.world = newWorld({ flags: new Set(flags), when: game.when });
  reopen(game);
  return game;
}
function reopen(game: Game) {
  const { state, repairs } = read(JSON.parse(JSON.stringify(toSave(game))));
  expect(repairs).toEqual([]);
  game.load(state);
}
/** Turns every page until nothing is left to happen. */
function listen(game: Game) {
  const said: string[] = [];
  for (let quiet = 0, t = 0; quiet < 500; t += 10) {
    if (t > 120_000) throw new Error("It never ended");
    game.tick(10);
    quiet = game.free && !game.top ? quiet + 10 : 0;
    if (game.top?.kind !== "say") continue;
    said.push(game.top.lines().join(" / "));
    game.pressA();
  }
  return said;
}
/** Goes one way until in another zone, then plays whatever starts there. */
function go(game: Game, dir: Dir, to: ZoneId) {
  game.hold(dir);
  for (let t = 0; game.at.zone !== to; t += 10) {
    if (t > 10_000) throw new Error(`Stopped at ${keyOf(game.at)}`);
    game.tick(10);
  }
  game.hold(null);
  return listen(game);
}
function talk(game: Game, at: Place, dir: Dir) {
  Object.assign(game, { at, dir });
  game.pressA();
  return listen(game);
}
const homes = (game: Game) =>
  Object.fromEntries(game.world.people[HOUSE].map(({ id, at }) => [id, at]));
const gifts = ({ bag, world: { flags } }: Game) => [
  bag.get("night-band"),
  bag.get("map"),
  flags.has("night-band"),
  flags.has("home-map"),
];
const NONE = [undefined, undefined, false, false];
const BOTH = [1, 1, true, true];
/** What each of the four says, by day. */
const hints = (flags: Flag[]) =>
  HINTS.map(([zone, id]) =>
    talkTo(ZONES[zone].people[id], { flags: new Set(flags), when: "day" }, id).flatMap((step) =>
      step.do === "say" ? step.says.map((lines) => lines.join(" / ")) : [],
    ),
  );
const HINTING = HINTS.map(([, , during]) => during);
const USUAL = HINTS.map(([, , , usual]) => usual);

const DOORS: [string, Place, Dir][] = [
  ["the door", { zone: "flyleaf", x: 6, y: 7 }, "up"],
  ["the stairs", { zone: "flyleaf-bedroom", x: 2, y: 3 }, "left"],
];
test.each(DOORS)("by %s: the visit plays once and gives both gifts", (_, from, dir) => {
  const game = open(GIVEN, from, dir);
  expect(go(game, dir, HOUSE)).toEqual(VISIT);
  expect(gifts(game)).toEqual(BOTH);
  expect([keyOf(game.at), game.dir]).toEqual([keyOf(house(5, 4)), "right"]);
  expect(homes(game)).toEqual({ mom: [4, 4], dad: [6, 4] });
  reopen(game);

  Object.assign(game, { at: house(5, 7) });
  expect(go(game, "down", "flyleaf")).toEqual([]);
  expect(go(game, "up", HOUSE)).toEqual([]);
  expect(gifts(game)).toEqual(BOTH);
});

test("skipped until both badges, nothing is given, the four still hint, and it then plays", () => {
  const late: Flag[] = [...GIVEN, "badge-1", "badge-2"];
  const game = open(late, { zone: "flyleaf", x: 6, y: 7 });
  expect(listen(game)).toEqual([]);
  expect(gifts(game)).toEqual(NONE);
  expect(hints(late)).toEqual(HINTING);
  expect(go(game, "up", HOUSE)).toEqual(VISIT);
  expect(gifts(game)).toEqual(BOTH);
});

test("before the packet is given: no Dad, no scene and no hints", () => {
  const before = GIVEN.filter((flag) => flag !== "packet-given");
  const game = open(before, { zone: "flyleaf", x: 6, y: 7 });
  expect(go(game, "up", HOUSE)).toEqual([]);
  expect(homes(game)).toEqual({ mom: [1, 3] });
  expect(gifts(game)).toEqual(NONE);
  expect(hints(before)).toEqual(USUAL);
});

test("afterwards Mom and Dad have more to say, and the four say what they used to", () => {
  const game = open(DONE, house(5, 4), "right");
  expect(talk(game, house(5, 4), "right")).toEqual([
    "Wear the band on whoever / goes first.",
    "Eight badges first. Then / we’ll see about your old man.",
  ]);
  expect(talk(game, house(2, 3), "left")).toEqual([
    "Eat something warm out / there, Posy.",
    "If you find something nice / out there, bring it home.",
  ]);
  expect(hints(DONE)).toEqual(USUAL);
});

const TILES = ZONES[HOUSE].rows.flatMap((row, y) =>
  row
    .split("")
    .map((_, x) => house(x, y))
    // Before Dad is there, so his tile is one of them. Mom's is not.
    .filter((at) => canStand(newWorld(), at)),
);
test("a save can be on Dad's tile", () => {
  expect(TILES.map(keyOf)).toContain(keyOf(house(6, 4)));
});
test.each(TILES.map((at) => [keyOf(at), at] as const))(
  "a save at %s opens, plays the visit and has a way out",
  (_, at) => {
    const game = open(GIVEN, at);
    expect(keyOf(game.at)).toBe(keyOf(at));
    expect(listen(game)).toEqual(VISIT);
    expect(gifts(game)).toEqual(BOTH);
    const all = [game.at, ...game.world.people[HOUSE].map((who) => house(...who.at))].map(keyOf);
    expect(new Set(all).size).toBe(3);
    expect(wayOut(game.world, game.at, () => false)).toBe(true);
    reopen(game);
  },
);
