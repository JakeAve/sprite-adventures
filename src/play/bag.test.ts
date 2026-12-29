import { beforeEach, expect, test } from "vite-plus/test";
import { newBattle, type Choice } from "../battle/state";
import { create, statsOf, type Creature } from "../creatures/creature";
import { evolved } from "../creatures/growth";
import { MOVES, type MoveId } from "../creatures/moves";
import { SPECIES } from "../creatures/species";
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
    ["Herbal Tea Bag", "× 1", "Cures any status."],
  ]);
  pick("Herbal Tea Bag");
  expect([labels(), top().rows[0].help]).toEqual([["Moss", "Bo"], "Use Herbal Tea Bag on Moss."]);
  game.pressB();
  expect(picked()).toBe("Herbal Tea Bag");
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
  pick("Herbal Tea Bag", "Moss");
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

test("bread is shared at once by all it can help, and costs one", () => {
  const well = create("oakub", 20, () => 0.5);
  const full = statsOf(well).hp;
  const hurt = { ...well, hp: full - 30 };
  const nearly = { ...well, hp: full - 5 };
  const fainted = { ...well, hp: 0 };
  const ill: Creature = { ...well, status: { kind: "burn" } };
  const egg: Creature = { ...fainted, egg: 100 };
  game.party = [hurt, nearly, well, fainted, ill, egg];
  game.kept = [hurt];
  give({ bread: 2 });
  openFromMenu();
  pick("Healing", "Loaf of Bread");
  expect(said()).toBe("Your team shared the Loaf of Bread.");
  expect([game.party, game.kept, counts()]).toEqual([
    [{ ...well, hp: full - 10 }, well, well, fainted, ill, egg],
    [hurt],
    { bread: 1 },
  ]);
  game.pressA();
  expect([picked(), top().rows[0].value!()]).toEqual(["Loaf of Bread", "× 1"]);
});

test.each([["nobody to help"], ["an empty team"]])("bread is kept with %s", (team) => {
  const [, bo] = game.party;
  game.party = team === "an empty team" ? [] : [bo, { ...bo, hp: 0 }];
  give({ bread: 1 });
  const before = toSave(game);
  openFromMenu();
  pick("Healing", "Loaf of Bread");
  expect(said()).toBe("It would do nothing for your team.");
  game.pressA();
  expect([picked(), toSave(game)]).toEqual(["Loaf of Bread", before]);
});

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

test("the rod is listed, but not used, held or shown in battle", () => {
  give({ "fishing-rod": 1 });
  openFromMenu();
  expect(labels()).toEqual(["To keep"]);
  pick("To keep", "Fishing Rod");
  expect(said()).toBe("You don’t use this from your bag.");
  game.pressA();
  expect([picked(), counts()]).toEqual(["Fishing Rod", { "fishing-rod": 1 }]);
  game.screens = [];
  openBattleBag({ game, state: newBattle(game.party, [game.party[1]]) } as Fight);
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

const DISCS = { "broom-swat-disc": 1, "geode-gleam-disc": 1 };
const moves = (at = 0) => game.party[at].moves.map(({ id, uses }) => [id, uses]);
const listen = () => {
  const words: string[] = [];
  for (; said(); game.pressA()) words.push(said()!);
  return words;
};
/** A Cobblet, which can learn both, with these moves and uses left. */
const learner = (...known: [MoveId, number][]) => {
  const moves = known.map(([id, uses]) => ({ id, uses }));
  game.party = [{ ...create("cobblet", 20, () => 0.5), name: "Moss", moves }];
};

test("a disc teaches with all its uses if there is room, and stays", () => {
  learner(["skipped-stone", 0], ["sift-dust", 0], ["mortar-up", 0]);
  give(DISCS);
  openFromMenu();
  pick("Discs", "Broom Swat Disc");
  expect(top().rows[0].help).toBe("Moss can learn Broom Swat.");
  pick("Moss");
  expect(game.screens.map(({ kind }) => kind)).toEqual(["menu", "list", "say"]);
  expect(listen()).toEqual(["Moss learned Broom Swat!"]);
  expect(moves().at(-1)).toEqual(["broom-swat", MOVES["broom-swat"].uses]);
  expect([picked(), counts(), game.screens.length]).toEqual(["Broom Swat Disc", DISCS, 2]);
  expect(read(toSave(game))).toMatchObject({ repairs: [], state: { party: game.party } });
});

test("a move in place of another gets no more uses than that one had left", () => {
  learner(["skipped-stone", 2], ["sift-dust", 30], ["mortar-up", 0], ["cobble-clout", 5]);
  give(DISCS);
  openFromMenu();
  const swap = (disc: string, old: string) => {
    pick(`${disc} Disc`, "Moss");
    listen();
    pick(old, `Forget ${old}`);
    expect(listen()).toEqual([`Moss forgot ${old}.`, `Moss learned ${disc}!`]);
  };
  pick("Discs");
  swap("Broom Swat", "Skipped Stone");
  expect(moves()[0]).toEqual(["broom-swat", 2]);
  swap("Geode Gleam", "Broom Swat");
  expect(moves()[0]).toEqual(["geode-gleam", 2]);
  swap("Broom Swat", "Geode Gleam");
  expect(moves()[0]).toEqual(["broom-swat", 2]);
  swap("Geode Gleam", MOVES["sift-dust"].name);
  expect(moves()[1]).toEqual(["geode-gleam", MOVES["geode-gleam"].uses]);
  expect(moves().slice(2)).toEqual([
    ["mortar-up", 0],
    ["cobble-clout", 5],
  ]);
  expect([picked(), counts()]).toEqual(["Geode Gleam Disc", DISCS]);
});

test("a disc is refused in words, and turning its move down changes nothing", () => {
  const [oakub] = game.party;
  game.party = [oakub, { ...oakub, name: "Bo", moves: [{ id: "broom-swat", uses: 1 }] }];
  give(DISCS);
  const before = toSave(game);
  openFromMenu();
  pick("Discs");
  for (const [disc, who, words] of [
    ["Geode Gleam Disc", "Moss", "Moss can’t learn Geode Gleam."],
    ["Broom Swat Disc", "Bo", "Bo already knows Broom Swat."],
  ]) {
    pick(disc, who);
    expect([helpBelow(), said()]).toEqual([words, words]);
    game.pressA();
    expect(picked()).toBe(who);
    game.pressB();
  }
  expect(oakub.moves).toHaveLength(4);
  pick("Broom Swat Disc", "Moss");
  listen();
  pick("Broom Swat", "Don’t learn it");
  expect(listen()).toEqual(["Moss didn’t learn Broom Swat."]);
  expect([picked(), toSave(game)]).toEqual(["Broom Swat Disc", before]);
});

/** The help of the row picked in the last list, even under a message. */
function helpBelow() {
  const last = game.screens.findLast(({ kind }) => kind === "list") as ReturnType<typeof top>;
  return last.rows[last.at()].help;
}

/** Turns pages and picks these rows, a press each 400 ms, and gives what was held at every tick. */
function play(rows: string[], presses = Infinity) {
  const held = [toSave(game)];
  const words: string[] = [];
  for (let t = 0; t < 40_000 && presses > 0 && !game.free; t += 10) {
    game.tick(10);
    held.push(toSave(game));
    if (t % 400 || game.fade) continue;
    if (game.top?.kind === "say") {
      const all = said()!;
      game.pressA();
      if (said() !== all) words.push(all);
      presses--;
    } else if (game.top?.kind === "list") {
      if (!rows.length) break;
      pick(rows.shift()!);
      presses--;
    }
    held.push(toSave(game));
  }
  const states = new Set(held.map(({ party, bag }) => JSON.stringify([party, bag])));
  return { words, states: [...states].map((state) => JSON.parse(state)) };
}
const ringcap = (level = 60): Creature => ({
  ...create("ringcap", level, () => 0.5),
  name: "Moss",
  held: "whetstone",
});
const useLump = () => {
  give({ "moss-lump": 2 });
  game.screens = [];
  openFromMenu();
  pick("For changing", "Moss Lump", "Moss");
  // Nothing is left under it.
  expect(game.screens[0].kind).toBe("battle");
};

test("an item goes as its creature changes, and never without", () => {
  game = new Game(false);
  const old = ringcap();
  expect(old.moves).toHaveLength(4);
  const [first] = old.moves;
  game.party = [create("oakub", 5, () => 0.5), old];
  useLump();
  const forget = MOVES[first.id].name;
  const { words, states } = play(["Let it change", forget, `Forget ${forget}`]);
  expect(words).toContain("Moss became Morelisk!");
  expect(words.at(-1)).toBe("Moss learned Inkblot Vision!");
  const now = evolved(old, "morelisk");
  const learned = { id: "inkblot-vision", uses: MOVES["inkblot-vision"].uses } as const;
  const after = { ...now, moves: old.moves.with(0, learned) };
  expect(states).toEqual([
    [[game.party[0], old], { "moss-lump": 2 }],
    [[game.party[0], after], { "moss-lump": 1 }],
  ]);
  expect([game.free, game.caught.has("ringcap"), after.held]).toEqual([true, true, "whetstone"]);
});

test("the fainted change too, and stay fainted", () => {
  game.party = [{ ...ringcap(30), hp: 0 }];
  useLump();
  play(["Let it change"]);
  expect(game.party[0]).toMatchObject({ species: "morelisk", hp: 0 });
  expect(counts()).toEqual({ "moss-lump": 1 });
});

test("stopping keeps the item", () => {
  game.party = [ringcap()];
  useLump();
  const before = toSave(game);
  play(["Stop it"]);
  expect([game.free, toSave(game)]).toEqual([true, before]);
});

test("the new form may be ready by level, which takes no item", () => {
  const { morelisk } = SPECIES;
  morelisk.evolves = { to: "ringcap", level: 20 };
  try {
    game.party = [ringcap(30)];
    useLump();
    const { words } = play(["Let it change", "Let it change"]);
    expect([game.party[0].species, counts()]).toEqual(["ringcap", { "moss-lump": 1 }]);
    expect(words.filter((said) => said.includes("became"))).toEqual([
      "Moss became Morelisk!",
      "Moss became Ringcap!",
    ]);
  } finally {
    delete morelisk.evolves;
  }
});

test("clearing the screens at any step of either leaves the party and bag", () => {
  for (const start of ["disc", "lump"]) {
    let changed = false;
    for (let presses = 0; !changed; presses++) {
      game = new Game(true);
      game.party = [
        start === "lump" ? ringcap() : { ...create("oakub", 30, () => 0.5), name: "Moss" },
      ];
      const name = MOVES[game.party[0].moves[0].id].name;
      const rows = [name, `Forget ${name}`];
      if (start === "lump") {
        useLump();
        rows.unshift("Let it change");
      } else {
        give(DISCS);
        openFromMenu();
        pick("Discs", "Broom Swat Disc", "Moss");
      }
      const before = toSave(game);
      const { states } = play(rows, presses);
      changed = states.length > 1;
      if (changed) {
        // Messages, the move to give up, and being sure.
        expect(presses, start).toBeGreaterThan(4);
        break;
      }
      game.jump(0);
      game.tick(1000);
      expect([toSave(game).party, toSave(game).bag], `${start} ${presses}`).toEqual([
        before.party,
        before.bag,
      ]);
    }
  }
});

test("in a battle, only capsules and healing are listed", () => {
  give({ whetstone: 1, bandage: 1, bread: 1, "moss-lump": 1, ...DISCS });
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
  const status = STATUSES.toSorted((a, b) => measure(TAGS[b]) - measure(TAGS[a]))[0];
  const training = Object.fromEntries(
    Object.keys(game.party[0].training).map((stat) => [stat, 252]),
  ) as Creature["training"];
  const whole = { ...create("oakub", 100, () => 0.999), training, name: NAME };
  whole.hp = statsOf(whole).hp;
  const ill = { ...whole, hp: whole.hp - 100, status: { kind: status } as Creature["status"] };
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
        game.party = team;
        continue;
      }
      const { kind, teaches } = GOODS[id];
      if (teaches || kind === "change") {
        const others: Creature[] = teaches
          ? [whole, { ...whole, moves: [{ id: teaches, uses: 1 }] }]
          : [whole];
        for (const species of ["zapquill", "ringcap"] as const)
          others.push({ ...create(species, 100, () => 0.999), name: NAME });
        for (const at of others.keys()) {
          game.screens = [];
          game.party = others;
          openFromMenu();
          pick(group, label);
          game.tick(300);
          fits();
          for (let i = 0; i < at; i++) {
            game.hold("down");
            game.hold(null);
          }
          game.pressA();
          game.tick(10);
          saidFits();
        }
        expect(game.bag.get(id)).toBe(999);
        game.screens = [];
        game.party = team;
        openFromMenu();
        pick(group);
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
        const used = kind === "held" || useOn(id, creature);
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

test.each([
  ["cobblet", "broom-swat-disc", "Discs"],
  ["ringcap", "moss-lump", "For changing"],
  ["oakub", "whetstone", "To hold"],
  ["oakub", "bandage", "Healing"],
  ["oakub", "wake-up-bell", "Healing"],
] as const)("an egg of %s gets no %s, and nothing is spent", (species, item, kind) => {
  const egg: Creature = { ...create(species, 1, () => 0.5), hp: 0, egg: 100 };
  game.party.push(egg);
  give({ [item]: 2 });
  const team = [...game.party];
  openFromMenu();
  pick(kind, GOODS[item].name);
  fits();
  pick("Egg");
  expect([helpBelow(), said()]).toEqual(["It’s still an egg.", "It’s still an egg."]);
  saidFits();
  expect([picked(), game.party, counts()]).toEqual(["Egg", team, { [item]: 2 }]);

  if (kind !== "Healing") return;
  game.screens = [];
  const acts: Choice[] = [];
  const state = newBattle(team, [create("nibbin", 3, () => 0.5)]);
  openBattleBag({ game, state, act: (choice: Choice) => void acts.push(choice) } as Fight);
  pick(GOODS[item].name, "Egg");
  expect([said(), acts]).toEqual(["It’s still an egg.", []]);
});
