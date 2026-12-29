import { expect, test } from "vite-plus/test";
import { keyOf, type Dir } from "../map/rules";
import { isLaterAt, signAt, ZONES, type Place } from "../map/zones";
import type { Game } from "./game";
import { read, toSave } from "./save";
import { ALL_TRAINERS, edging, game, place, play, SLOW, stepOn, walk, WON } from "./walkthrough";

/*
 * Chapter 5: Cardstoke and the top of its wall.
 */

edging([
  {
    zone: "cardstoke",
    side: "up",
    to: [
      "cardstoke-bakery",
      "cardstoke-bikes",
      "cardstoke-healing",
      "cardstoke-museum",
      "cardstoke-shop",
      "cardstoke-wall",
      "fold4",
    ],
    hows: ["biking", "surfing", "walking"],
  },
]);

const TWO = [...WON, "badge-1", "badge-2", ...ALL_TRAINERS.map(({ id }) => id)];
const GATEHOUSE = place("fold4", 54, 7);
const town = (x: number, y: number) => place("cardstoke", x, y);
const wall = (x: number, y: number) => place("cardstoke-wall", x, y);
const isHere = (one: Game, id: string) => one.world.people.cardstoke.some((who) => who.id === id);

/** Presses A this way, and gives every page said. */
function ask(one: Game, dir: Dir): string[] {
  const said: string[] = [];
  one.dir = dir;
  one.tick(400);
  one.pressA();
  play(one, true, () => {
    const page = one.top?.kind === "say" ? one.top.lines().join(" ") : "";
    if (page && page !== said.at(-1)) said.push(page);
  });
  return said;
}

test("Tam rides up once, as you first come in from Fold 4", () => {
  const one = game(TWO, { at: GATEHOUSE, dir: "up" });
  expect(isHere(one, "rival")).toBe(true);
  walk(one, town(23, 44));
  one.tick(20);
  expect([keyOf(one.at), one.cutscene === null]).toEqual(["cardstoke,23,44", false]);
  const said = new Set<string>();
  const from = one.clock;
  play(one, true, () => {
    if (one.top?.kind === "say") said.add(one.top.lines().join(" "));
  });
  expect([...said]).toEqual([
    "Look what I’ve got! The very last one.",
    "You’re walking? Aw. That’s cute.",
  ]);
  expect([one.world.flags.has("rival-bike"), isHere(one, "rival")]).toEqual([true, false]);
  // Nobody stands in the way, or Tam goes all round the shop.
  expect(one.clock - from).toBeLessThan(12_000);

  walk(one, GATEHOUSE);
  walk(one, town(23, 44));
  one.tick(400);
  stepOn(one, "right");
  one.tick(400);
  expect([keyOf(one.at), one.cutscene, isHere(one, "rival")]).toEqual([
    "cardstoke,24,44",
    null,
    false,
  ]);
});

test(
  "on foot you get all over Cardstoke and round its wall, rest, and go back, and can save anywhere",
  () => {
    const one = game([...TWO, "rival-bike"], { at: GATEHOUSE, dir: "up" });
    one.party = one.party.map((who) => ({ ...who, hp: 1 }));
    const go = (to: Place) => {
      walk(one, to);
      expect([keyOf(one.at), one.cutscene]).toEqual([keyOf(to), null]);
      expect(read(toSave(one)).repairs).toEqual([]);
    };
    go(town(23, 44));
    // Up the south steps, once round, and down the north ones.
    for (const at of [wall(27, 46), wall(1, 46), wall(1, 1), wall(46, 1), wall(46, 46)]) go(at);
    go(wall(28, 46));
    go(town(28, 44));
    go(town(19, 4));
    go(wall(19, 1));
    go(town(20, 4));
    // The museum's door, beside the lock, and past the brass tube.
    for (const at of [town(9, 14), town(32, 20), town(43, 5)]) go(at);
    go(place("cardstoke-shop", 3, 7));
    go(place("cardstoke-healing", 4, 5));
    expect(ask(one, "up")).toContain("All better. Take the steps slowly today.");
    expect(one.party[0].hp).toBeGreaterThan(1);
    expect(keyOf(one.safe)).toBe("cardstoke-healing,4,5");
    go(GATEHOUSE);
  },
  SLOW,
);

test.each([
  ["the wrestling hall", 23, 14],
  ["the north gate", 23, 3],
  ["the north gate", 24, 3],
  ["the house above another", 41, 38],
])("%s is shut, and says so, at %d,%d", (_, x, y) => {
  const one = game([...TWO, "rival-bike"], { at: town(23, 44), dir: "up" });
  walk(one, town(x, y + 1));
  expect(ask(one, "up")).toEqual(signAt(town(x, y))!.says.map((page) => page.join(" ")));
  expect(keyOf(one.at)).toBe(keyOf(town(x, y + 1)));
});

test("the ground changes only where the picture does", () => {
  for (const { after, tiles = [] } of ZONES.cardstoke.later) {
    const isLater = isLaterAt(ZONES.cardstoke, new Set([after]));
    for (const [, x, y, w, h] of tiles)
      for (let i = 0; i < w * h; i++) {
        const at = [x + (i % w), y + Math.floor(i / w)] as const;
        expect(isLater(...at), at.join()).toBe(true);
      }
  }
});

test("with the rod, the canal can be fished", () => {
  // On the west bank of the canal.
  const from = town(7, 32);
  expect(ZONES.cardstoke.rows[from.y][from.x + 1]).toBe("~");
  const one = game([...TWO, "rival-bike"], { at: from, dir: "right" });
  one.tick(10);
  expect(one.a).toBe("");
  one.world.flags.add("rod");
  one.tick(10);
  expect(one.a).toBe("Fish");
});
