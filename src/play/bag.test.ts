import { beforeEach, expect, test } from "vite-plus/test";
import { newBattle, type Choice } from "../battle/state";
import { create, statsOf, type Creature } from "../creatures/creature";
import { STATUSES } from "../creatures/types";
import { GOODS, type ItemId } from "../items/items";
import { useOn } from "../items/use";
import { openBattleBag } from "./bag";
import { TAGS } from "./battle";
import type { Fight } from "./fight";
import { PLAY } from "./fight-events";
import { Game } from "./game";
import { canWrite, measure, wrap } from "./lettering";
import { rowBox } from "./panel";
import { read, toSave } from "./save";

let game: Game;
beforeEach(() => {
  game = new Game(true);
  const [moss, bo] = ["Moss", "Bo"].map((name) => ({ ...create("oakub", 20, () => 0.5), name }));
  game.party = [{ ...moss, hp: 1 }, bo];
  give({ capsule: 5, bandage: 2, "tea-bag": 1 });
});

const give = (bag: Record<string, number>) => (game.bag = new Map(Object.entries(bag)));
/** The list on top. */
function top() {
  const { top } = game;
  if (top?.kind !== "list") throw new Error(`${top?.kind} is open`);
  return top;
}
const labels = () => top().rows.map(({ label }) => label);
const picked = () => labels()[top().at()];
const said = () => (game.top?.kind === "say" ? game.top.lines().join(" ") : null);
const pick = (...rows: string[]) => {
  for (const label of rows) {
    game.tick(300);
    while (picked() !== label) {
      if (!labels().includes(label)) throw new Error(`no ${label}`);
      game.hold("down");
      game.hold(null);
    }
    game.pressA();
  }
};
const openFromMenu = () => {
  game.pressMenu();
  if (game.top?.kind !== "menu") throw new Error("no menu");
  game.top.rows.find(({ label }) => label === "Bag")!.go();
};
const counts = () => Object.fromEntries(game.bag);

test("kinds, then items with their counts, then who, and B goes back one at a time", () => {
  openFromMenu();
  expect(labels()).toEqual(["Capsules", "Healing"]);
  pick("Healing");
  expect(top().rows.map(({ label, value, help }) => [label, value!(), help])).toEqual([
    ["Bandage", "× 2", "Heals 20 health."],
    ["Tea Bag", "× 1", "Cures any status."],
  ]);
  pick("Tea Bag");
  expect([labels(), top().rows[0].help]).toEqual([["Moss", "Bo"], "Use Tea Bag on Moss."]);
  game.pressB();
  expect(picked()).toBe("Tea Bag");
  game.pressB();
  expect(picked()).toBe("Healing");
  game.pressB();
  expect(game.screens.map(({ kind }) => kind)).toEqual(["menu"]);
});

test.each([
  ["Healing", "Bandage"],
  ["To hold", "Whetstone"],
])("with nobody in the team, %s says so and the item is kept", (kind, item) => {
  game.party = [];
  give({ bandage: 2, whetstone: 1 });
  openFromMenu();
  pick(kind, item);
  expect(said()).toBe("You have no creatures yet.");
  game.pressA();
  expect([picked(), counts()]).toEqual([item, { bandage: 2, whetstone: 1 }]);
});

test("a use takes one and heals together, and the list stays right as things run out", () => {
  game.party[0].status = { kind: "burn" };
  openFromMenu();
  pick("Healing", "Bandage", "Moss");
  expect(said()).toBe("You used Bandage on Moss.");
  expect([game.party[0].hp, counts()]).toEqual([21, { capsule: 5, bandage: 1, "tea-bag": 1 }]);
  expect(read(toSave(game)).state.party).toEqual(game.party);
  game.pressA();
  expect([picked(), top().rows[0].value!()]).toEqual(["Bandage", "× 1"]);

  // The last on the last row: the one above is nearest.
  pick("Tea Bag", "Moss");
  game.pressA();
  expect([labels(), picked()]).toEqual([["Bandage"], "Bandage"]);
  expect(game.party[0].status).toBeNull();

  // The last of its kind.
  pick("Bandage", "Moss");
  game.pressA();
  expect([labels(), counts()]).toEqual([["Capsules"], { capsule: 5 }]);
  game.pressB();
  expect(game.top?.kind).toBe("menu");
});

const openFromMenuAgain = () => {
  game.screens = [];
  openFromMenu();
};

test("the last of everything leaves the menu", () => {
  give({ bandage: 1 });
  openFromMenu();
  pick("Healing", "Bandage", "Moss");
  game.pressA();
  expect([said(), counts()]).toEqual(["Your bag is empty.", {}]);
  game.pressA();
  expect(game.top?.kind).toBe("menu");
  give({ "new-thing": 2 });
  openFromMenuAgain();
  expect(said()).toBe("Your bag is empty.");
});

test("a refused item is kept, and its list stays", () => {
  const before = toSave(game);
  openFromMenu();
  pick("Healing", "Bandage", "Bo");
  expect(said()).toBe("It would do nothing for Bo.");
  game.pressA();
  expect(picked()).toBe("Bo");
  game.pressB();
  game.pressB();
  pick("Capsules", "Capsule");
  expect(said()).toBe("It only works in a wild battle.");
  game.pressA();
  expect([picked(), toSave(game)]).toEqual(["Capsule", before]);
});

test("a second press at once spends nothing", () => {
  const before = toSave(game);
  openFromMenu();
  pick("Healing");
  game.tick(200);
  game.pressA();
  expect(picked()).toBe("Bandage");
  pick("Bandage");
  game.tick(200);
  game.pressA();
  expect([labels(), toSave(game)]).toEqual([["Moss", "Bo"], before]);
});

test("a save opened over a list, or over what was said, is left alone", () => {
  const { state } = read({ ...toSave(game), bag: { "tea-bag": 7 } });
  for (const last of [[], ["Moss"]]) {
    openFromMenuAgain();
    pick("Healing", "Bandage", ...last);
    game.load(state);
    const loaded = toSave(game);
    game.pressA();
    game.tick(1000);
    expect([game.screens, toSave(game), counts()]).toEqual([[], loaded, { "tea-bag": 7 }]);
    give({ bandage: 2 });
    game.party[0] = { ...game.party[0], hp: 1 };
  }
});

test("giving takes one from the bag, and a swap puts the old one back", () => {
  give({ whetstone: 1, "crumb-tin": 2 });
  const [moss, bo] = game.party;
  openFromMenu();
  expect(labels()).toEqual(["To hold"]);
  pick("To hold", "Whetstone");
  expect(top().rows[0].help).toBe("Give Whetstone to Moss.");
  pick("Moss");
  expect(said()).toBe("You gave Whetstone to Moss.");
  expect([game.party, counts()]).toEqual([
    [{ ...moss, held: "whetstone" }, bo],
    { "crumb-tin": 2 },
  ]);
  game.pressA();
  expect(labels()).toEqual(["Crumb Tin"]);
  pick("Crumb Tin");
  expect(top().rows[0].help).toBe("Swap Whetstone for Crumb Tin.");
  pick("Moss");
  expect(said()).toBe("You gave Crumb Tin to Moss.");
  expect([game.party[0].held, counts()]).toEqual(["crumb-tin", { whetstone: 1, "crumb-tin": 1 }]);
  const { state, repairs } = read(toSave(game));
  expect([state.party, state.bag, repairs]).toEqual([game.party, game.bag, []]);
  game.pressA();
  expect(said()).toBe("You took back Whetstone.");
  game.pressA();

  const before = toSave(game);
  pick("Crumb Tin", "Moss");
  expect([said(), toSave(game)]).toEqual(["Moss already holds one.", before]);
});

test("an unknown item comes back in a swap, unless the bag is full of them", () => {
  game.party[0].held = "new-thing";
  give({ whetstone: 1, "new-thing": 999 });
  const before = toSave(game);
  openFromMenu();
  pick("To hold", "Whetstone", "Moss");
  expect([said(), toSave(game)]).toEqual(["Your bag has no room for something new.", before]);
  game.pressA();
  give({ whetstone: 1, "new-thing": 998 });
  pick("Moss");
  game.pressA();
  expect(said()).toBe("You took back something new.");
  expect([game.party[0].held, counts()]).toEqual(["whetstone", { "new-thing": 999 }]);
});

test("in a battle, what is only for holding isn't listed", () => {
  give({ whetstone: 1, bandage: 1 });
  const state = newBattle(game.party, [create("nibbin", 3, () => 0.5)]);
  openBattleBag({ game, state } as Fight);
  expect(labels()).toEqual(["Bandage"]);
  game.screens = [];
  give({ whetstone: 1 });
  openBattleBag({ game, state } as Fight);
  expect(said()).toBe("Your bag is empty.");
});

const NAME = "Mmmaaaaaaa";
/** Every row and help line of the open list. */
function fits() {
  const { frame, rows } = top();
  const room = frame.area[2] - (rows.length * frame.rowH > frame.area[3] ? 10 : 0);
  for (const { label, value, help } of rows) {
    const shown = value?.() ?? "";
    expect(9 + measure(label) + 3 + measure(shown), label).toBeLessThanOrEqual(room);
    expect(canWrite(label + shown + help), help).toBe(true);
    expect(wrap(help, 136).length, help).toBeLessThanOrEqual(2);
  }
  expect(rowBox(frame, rows.length, top().at(), top().at())).not.toBeNull();
}
/** What is said fits, and is closed. */
function saidFits() {
  if (game.top?.kind !== "say") throw new Error("nothing said");
  const lines = game.top.lines();
  expect(lines.length).toBeLessThanOrEqual(2);
  for (const line of lines) expect([canWrite(line), measure(line) <= 139]).toEqual([true, true]);
  game.pressA();
}

test("everything in GOODS works or is refused, and fits, on the map and in battle", () => {
  const all = Object.keys(GOODS) as ItemId[];
  const kind = STATUSES.toSorted((a, b) => measure(TAGS[b]) - measure(TAGS[a]))[0];
  const training = Object.fromEntries(
    Object.keys(game.party[0].training).map((stat) => [stat, 252]),
  ) as Creature["training"];
  const whole = { ...create("oakub", 100, () => 0.999), training, name: NAME };
  whole.hp = statsOf(whole).hp;
  const ill = { ...whole, hp: whole.hp - 100, status: { kind } as Creature["status"] };
  const swaps = { ...whole, held: "new-thing" };
  const team = [whole, ill, { ...whole, hp: 0 }, swaps];

  const found = new Set<string>();
  game.party = team;
  give(Object.fromEntries(all.map((id) => [id, 999])));
  openFromMenu();
  fits();
  for (const group of labels()) {
    pick(group);
    game.tick(300);
    fits();
    for (const label of labels()) {
      const id = all.find((one) => GOODS[one].name === label)!;
      found.add(id);
      pick(label);
      if (said()) {
        saidFits();
        continue;
      }
      for (const [at, creature] of team.entries()) {
        if (at) pick(label);
        game.tick(300);
        fits();
        for (let i = 0; i < at; i++) {
          game.hold("down");
          game.hold(null);
        }
        game.pressA();
        saidFits();
        if (said()) saidFits();
        const used = GOODS[id].kind === "held" || useOn(id, creature);
        expect(game.bag.get(id), `${id} on ${at}`).toBe(used ? 998 : 999);
        if (!used) game.pressB();
        game.party = team;
        game.bag = new Map(game.bag).set(id, 999);
      }
    }
    game.pressB();
  }
  expect([...found].toSorted()).toEqual(all.toSorted());

  for (const canRun of [true, false]) {
    const acts: Choice[] = [];
    const state = newBattle(team, [whole], canRun);
    const act = (choice: Choice) => void acts.push(choice);
    const fight = { game, state, act } as Fight;
    game.screens = [];
    openBattleBag(fight);
    fits();
    for (const label of labels()) {
      game.screens = [];
      openBattleBag(fight);
      pick(label);
      if (said()) saidFits();
      else if (game.top) {
        fits();
        pick(NAME);
        if (said()) saidFits();
      }
    }
    expect(acts.length > 0).toBe(canRun);
    expect(game.bag.get("capsule")).toBe(999);
  }
  for (const item of all) {
    PLAY.item({ game } as Fight, { kind: "item", side: "you", item, creature: whole });
    saidFits();
  }
});
