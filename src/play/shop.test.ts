import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { BAG } from "../items/bag";
import { GOODS, priced, type ItemId } from "../items/items";
import { Game } from "./game";
import { canWrite, measure, wrap } from "./lettering";
import { MONEY, read, toSave } from "./save";
import { buy, sell, sellPrice, type Purse } from "./shop";

const PRICES = Object.fromEntries(Object.entries(GOODS).map(([id, { price }]) => [id, price]));
const ALL = Object.keys(GOODS) as ItemId[];
afterEach(() => {
  for (const id of ALL) GOODS[id].price = PRICES[id];
});

const purse = (money: number, bag: Record<string, number> = {}): Purse => ({
  money,
  bag: new Map(Object.entries(bag)),
});

test("buying takes the exact money, up to 99 of each", () => {
  expect(buy(purse(1000), "bandage", 10)).toEqual(purse(0, { bandage: 10 }));
  expect(buy(purse(999), "bandage", 10)).toBe("poor");
  expect(buy(purse(500, { bandage: 98 }), "bandage", 1)).toEqual(purse(400, { bandage: 99 }));
  for (const [held, count] of [
    [95, 10],
    [99, 1],
    [101, 1],
    [BAG.most, 1],
  ])
    expect(buy(purse(5000, { bandage: held }), "bandage", count)).toBe("full");
});

test("selling takes what you have, up to the most money", () => {
  expect(sell(purse(0, { bandage: 101 }), "bandage", 10)).toEqual(purse(500, { bandage: 91 }));
  expect(sell(purse(0, { bandage: 1, capsule: 2 }), "bandage", 1)).toEqual(
    purse(50, { capsule: 2 }),
  );
  expect(sell(purse(0, { bandage: 4 }), "bandage", 5)).toBe("few");
  expect(sell(purse(0), "bandage", 1)).toBe("few");
  expect(sell(purse(MONEY.most - 50, { bandage: 1 }), "bandage", 1)).toEqual(purse(MONEY.most));
  expect(sell(purse(MONEY.most - 49, { bandage: 1 }), "bandage", 1)).toBe("rich");
});

test("an odd price is halved to whole money, and no price is no deal", () => {
  GOODS.bandage.price = 25;
  expect(sell(purse(0, { bandage: 1 }), "bandage", 1)).toEqual(purse(12));
  GOODS.bandage.price = 0;
  expect(sell(purse(0, { bandage: 1 }), "bandage", 1)).toBe("unwanted");
  expect(() => buy(purse(100), "bandage", 1)).toThrow(RangeError);
});

test.each([0, -1, 0.5, NaN, Infinity])("a count of %d throws", (count) => {
  const one = purse(5000, { bandage: 5 });
  expect(() => buy(one, "bandage", count)).toThrow(RangeError);
  expect(() => sell(one, "bandage", count)).toThrow(RangeError);
});

test("buying then selling never leaves more money, and a deal changes only a copy", () => {
  for (const item of priced())
    for (const count of [1, 5, 10, 99]) {
      const before = purse(MONEY.most);
      const bought = buy(before, item, count) as Purse;
      const after = sell(bought, item, count) as Purse;
      expect(after.money).toBeLessThan(MONEY.most);
      expect([after.bag.size, before]).toEqual([0, purse(MONEY.most)]);
      expect(after.money).toBe(MONEY.most - count * (GOODS[item].price - sellPrice(item)));
    }
});

let game: Game;
beforeEach(() => enter());
/** In front of the shopkeeper, with the list of Buy and Sell open. */
function enter(money = 3000, bag: Record<string, number> = { capsule: 5 }) {
  game = new Game(true);
  Object.assign(game, purse(money, bag));
  game.at = { zone: "room", x: 5, y: 1 };
  game.dir = "right";
  expect(game.a).toBe("Talk");
  game.pressA();
  game.tick(10);
  expect(said()).toBe("Good, you can hear me across the counter.");
  a();
  expect(labels()).toEqual(["Buy", "Sell"]);
}
const said = () => (game.top?.kind === "say" ? game.top.lines().join(" ") : null);
function top() {
  const { top } = game;
  if (top?.kind !== "list") throw new Error(`${top?.kind} is open: ${said()}`);
  return top;
}
const labels = () => top().rows.map(({ label }) => label);
const picked = () => labels()[top().at()];
/** Time passes after every press, so a scene that could go on would. */
const pause = () => {
  game.tick(10);
  game.tick(300);
};
const a = () => {
  game.pressA();
  pause();
};
const b = () => {
  game.pressB();
  pause();
};
const pick = (...rows: string[]) => {
  for (const label of rows) {
    if (!labels().includes(label)) throw new Error(`no ${label}`);
    while (picked() !== label) {
      game.hold("down");
      game.hold(null);
    }
    a();
  }
};
const has = () => [game.money, Object.fromEntries(game.bag)];
/** The shop has closed: the last words, once, and then the hero is free. */
function leaves() {
  expect([said(), game.screens.length]).toEqual(["Come again!", 1]);
  a();
  expect([game.screens, game.cutscene, game.free]).toEqual([[], null, true]);
}

test("a deal is done before the words, and the list opens again on its row", () => {
  pick("Buy", "Bandage");
  expect(top().rows.map(({ label, value }) => [label, value!()])).toEqual([
    ["× 1", "¤100"],
    ["× 5", "¤500"],
    ["× 10", "¤1,000"],
  ]);
  expect(top().rows[0].help).toBe("You have ¤3,000, and none of these.");
  pick("× 5");
  expect(said()).toBe("You paid ¤500 for Bandage × 5.");
  expect(has()).toEqual([2500, { capsule: 5, bandage: 5 }]);
  expect(read(toSave(game)).repairs).toEqual([]);
  a();
  expect(picked()).toBe("Bandage");
  a();
  expect(top().rows[0].help).toBe("You have ¤2,500, and 5 of these.");
  b();
  expect(picked()).toBe("Bandage");
  b();
  expect(picked()).toBe("Buy");
  pick("Sell", "Bandage", "× 1");
  expect(said()).toBe("You got ¤50 for Bandage × 1.");
  expect(has()).toEqual([2550, { capsule: 5, bandage: 4 }]);
  a();
  b();
  expect(picked()).toBe("Sell");
  b();
  leaves();
});

test("bread is bought at 300 and sold at 150", () => {
  pick("Buy", "Loaf of Bread", "× 1");
  expect(has()).toEqual([2700, { capsule: 5, bread: 1 }]);
  a();
  b();
  pick("Sell", "Loaf of Bread", "× 1");
  expect(has()).toEqual([2850, { capsule: 5 }]);
});

test("the shop sells everything with a price, and buys only that", () => {
  pick("Buy");
  expect(labels()).toEqual(priced().map((id) => GOODS[id].name));
  GOODS.whetstone.price = 0;
  enter(0, { "new-thing": 3, whetstone: 1, bandage: 1 });
  pick("Sell");
  expect(labels()).toEqual(["Bandage"]);
  enter(0, { "new-thing": 3, whetstone: 1 });
  pick("Sell");
  expect(said()).toBe("You have nothing the shop buys.");
  a();
  expect(picked()).toBe("Sell");
  b();
  leaves();
});

test("the rod can’t be bought or sold", () => {
  const purse = { money: MONEY.most, bag: new Map([["fishing-rod", 1]]) };
  expect(priced()).not.toContain("fishing-rod");
  expect(sell(purse, "fishing-rod", 1)).toBe("unwanted");
  expect(() => buy(purse, "fishing-rod", 1)).toThrow(RangeError);
});

test("selling the last of one goes to the nearest row, and of everything to Buy or Sell", () => {
  enter(0, { capsule: 1, bandage: 1, "tea-bag": 1 });
  for (const [item, next] of [
    ["Bandage", "Herbal Tea Bag"],
    ["Herbal Tea Bag", "Capsule"],
  ]) {
    pick(...(labels().includes("Sell") ? ["Sell"] : []), item, "× 1");
    a();
    expect(picked()).toBe(next);
  }
  pick("Capsule", "× 1");
  expect(said()).toBe("You got ¤75 for Capsule × 1.");
  a();
  expect([labels(), picked(), has()]).toEqual([["Buy", "Sell"], "Sell", [200, {}]]);
  b();
  leaves();
});

test.each<[string, number, Record<string, number>, string[], string]>([
  ["poor", 99, {}, ["Buy", "Bandage", "× 1"], "You don’t have enough money."],
  ["full", 3000, { bandage: 95 }, ["Buy", "Bandage", "× 5"], "That would give you more than 99."],
  ["few", 0, { bandage: 4 }, ["Sell", "Bandage", "× 5"], "You don’t have that many."],
  [
    "rich",
    MONEY.most,
    { bandage: 4 },
    ["Sell", "Bandage", "× 1"],
    "That would give you more than ¤999,999.",
  ],
])("refused as %s, nothing changes and the list stays", (_, money, bag, rows, words) => {
  enter(money, bag);
  pick(...rows);
  expect([said(), has()]).toEqual([words, [money, bag]]);
  a();
  expect(picked()).toBe(rows[2]);
  b();
  expect(picked()).toBe("Bandage");
  b();
  expect(picked()).toBe(rows[0]);
  b();
  leaves();
});

test("a second press at once picks nothing", () => {
  const before = toSave(game);
  for (const [label, rows] of [
    ["Buy", priced().map((id) => GOODS[id].name)],
    ["Capsule", ["× 1", "× 5", "× 10"]],
  ] as const) {
    expect(picked()).toBe(label);
    game.pressA();
    game.tick(200);
    game.pressA();
    game.tick(10);
    expect([labels(), toSave(game)]).toEqual([rows, before]);
    pause();
  }
  // The same after a deal: once for the words, once too soon.
  a();
  game.pressA();
  game.pressA();
  expect([picked(), game.money]).toEqual(["Capsule", 2850]);
});

test.each(["load", "restart"] as const)("%s with the shop open leaves that game alone", (how) => {
  const { state } = read({ version: 1, money: 7, bag: { "tea-bag": 7 } });
  // Over each list, then over the words after a deal.
  for (const rows of [[], ["Buy"], ["Buy", "Bandage"], ["Buy", "Bandage", "× 1"]]) {
    enter();
    pick(...rows);
    if (how === "load") game.load(state);
    else game.restart();
    const after = toSave(game);
    for (let i = 0; i < 5; i++) game.tick(300);
    expect([game.screens, game.cutscene, toSave(game)]).toEqual([[], null, after]);
    expect(has()).toEqual(how === "load" ? [7, { "tea-bag": 7 }] : [3000, { capsule: 5 }]);
  }
});

/** Every row and help line of the open list. */
function fits() {
  const { frame, rows } = top();
  const room = frame.area[2] - (rows.length * frame.rowH > frame.area[3] ? 10 : 0);
  for (const { label, value, help } of rows) {
    const shown = value?.() ?? "";
    expect(9 + measure(label) + 3 + measure(shown), label + shown).toBeLessThanOrEqual(room);
    expect(canWrite(label + shown + help), help).toBe(true);
    expect(wrap(help, 136).length, help).toBeLessThanOrEqual(2);
  }
}
function saidFits() {
  const { top } = game;
  if (top?.kind !== "say") throw new Error("nothing said");
  expect(top.lines().length).toBeLessThanOrEqual(2);
  for (const line of top.lines())
    expect([line, canWrite(line), measure(line) <= 139]).toEqual([line, true, true]);
}

test("every list, deal and refusal fits, with the largest numbers", () => {
  const full = Object.fromEntries(ALL.map((id) => [id, BAG.most]));
  for (const [side, money, bag] of [
    ["Buy", MONEY.most, {}],
    ["Buy", MONEY.most, full],
    ["Buy", 0, {}],
    ["Sell", MONEY.most - 100_000, full],
    ["Sell", MONEY.most, full],
    ["Sell", MONEY.most, Object.fromEntries(ALL.map((id) => [id, 1]))],
  ] as const)
    for (const item of priced())
      for (const count of ["× 1", "× 5", "× 10"]) {
        enter(money, bag);
        fits();
        pick(side);
        fits();
        pick(GOODS[item].name);
        fits();
        pick(count);
        saidFits();
      }
  enter(0, {});
  pick("Sell");
  saidFits();
});
