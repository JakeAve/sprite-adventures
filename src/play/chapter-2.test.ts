import { expect, test } from "vite-plus/test";
import { healed } from "../creatures/creature";
import { ahead, keyOf, type Ability, type Dir } from "../map/rules";
import { type Flag } from "../map/story";
import { ABILITIES } from "./game";
import { read, toSave } from "./save";
import {
  SLOW,
  dirs,
  place,
  HUT,
  PROFESSOR,
  ANGLER,
  TOP,
  JOTTERBY,
  WON,
  LOST,
  reach,
  game,
  FIGHTER,
  EGG,
  walk,
  stepOn,
  play,
  trainerOf,
  steady,
  losing,
  saving,
  forcing,
} from "./walkthrough";

/*
 * Chapter 2: the packet, from the errand until it is delivered.
 */

const HOME_EDGE = place("fold1", 62, 8);
test.each<[string, Flag[], boolean]>([
  ["after a win", WON, true],
  ["after a loss", LOST, true],
  ["an old save from before the story", [], false],
  ["with the packet", [...WON, "packet-got"], false],
  ["once more", [...WON, "rival-catching"], false],
])("Tam says how to catch on the way into Fold 1, %s: %s", (_, flags, says) => {
  const one = game(flags, { at: place("fold1", 63, 8), dir: "left" });
  stepOn(one, "left");
  one.tick(20);
  expect([keyOf(one.at), one.cutscene !== null]).toEqual([keyOf(HOME_EDGE), says]);
  play(one, true);
  expect(one.world.flags.has("rival-catching")).toBe(says || flags.includes("rival-catching"));
  expect(one.world.people.fold1.map(({ id }) => id)).not.toContain("rival");
  one.tick(400);
  walk(one, place("fold1", 53, 5));
  expect(one.at.x).toBe(53);
});

test.each([
  { bush: place("fold1", 25, 12), from: { at: place("fold1", 25, 11), dir: "down" as Dir } },
  { bush: place("fold2", 19, 34), from: { at: place("fold2", 18, 34), dir: "right" as Dir } },
])("the item behind the bush at $bush.zone needs Cut", ({ bush, from }) => {
  const item = ahead(bush, from.dir);
  const beside = (can: Ability[]) =>
    dirs.some((dir) => reach(WON, "day", can).places.has(keyOf(ahead(item, dir))));
  expect([beside([]), beside(ABILITIES.filter((one) => one !== "cut"))]).toEqual([false, false]);
  const one = game(WON, from);
  one.pressA();
  expect(one.top).toBeUndefined();
  one.abilities.add("cut");
  one.pressA();
  stepOn(one, from.dir);
  one.tick(400);
  one.pressA();
  play(one, true);
  expect(one.world.taken).toContain(keyOf(item));
});

test.each([
  { from: TOP, to: HUT },
  { from: place("fold1", 40, 9), to: { at: JOTTERBY, dir: "up" as Dir } },
])(
  "a fainted creature and an egg get to $to.at.zone, and go on",
  ({ from, to }) => {
    for (const eggFirst of [false, true]) {
      const fainted = { ...FIGHTER, hp: 0 };
      const one = game(WON, { at: from, dir: "down" });
      one.party = eggFirst ? [EGG, fainted] : [fainted, EGG];
      // Past trainers, who let you by.
      walk(one, to.at);
      expect([keyOf(one.at), one.cutscene]).toEqual([keyOf(to.at), null]);
      one.dir = to.dir;
      one.pressA();
      play(one, true);
      expect(steady(one.party)).toEqual(eggFirst ? [EGG, healed(FIGHTER)] : [healed(FIGHTER), EGG]);
      expect(keyOf(one.safe)).toBe(keyOf(to.at));
      expect(read(toSave(one)).repairs).toEqual([]);
      const next = to === HUT ? "fold2-otis" : "fold2-poppy";
      if (to !== HUT) one.world.flags.add("fold2-bram");
      walk(one, trainerOf(next).seen[0]);
      play(one, true);
      expect(one.world.flags).toContain(next);
    }
  },
  SLOW,
);

losing(2);
forcing(2);
saving([
  { name: "the angler’s rod", flags: WON, from: ANGLER, done: ["rod"] },
  { name: "the papermaker’s packet", flags: WON, from: HUT, done: ["packet-got"] },
  {
    name: "giving the packet",
    flags: [...WON, "packet-got"],
    from: PROFESSOR,
    done: ["packet-given"],
  },
]);
