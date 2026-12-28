import { beforeEach, expect, test } from "vite-plus/test";
import { newBattle, type Side } from "../battle/state";
import { turn } from "../battle/turn";
import { EGG_STEPS } from "../creatures/breeding";
import { create, statsOf, type Creature } from "../creatures/creature";
import { MOVES, type MoveId } from "../creatures/moves";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { STATUSES } from "../creatures/types";
import { GOODS } from "../items/items";
import { TAGS } from "./battle";
import { Game } from "./game";
import { canWrite, isName, measure, wrap } from "./lettering";
import { rowBox } from "./panel";
import { read, toSave } from "./save";
import { eggHelp, openTeam, pickOne } from "./team";

let game: Game;
let sent: number[];
beforeEach(() => {
  game = new Game(true);
  sent = [];
  game.party = (["oakub", "wickling", "stillet"] as const).map((species) =>
    create(species, 5, () => 0.5),
  );
});

const wait = () => game.tick(300);
/** The list on top. */
function top() {
  const { top } = game;
  if (top?.kind !== "list") throw new Error(`${top?.kind} is open`);
  return top;
}
const labels = () => top().rows.map(({ label }) => label);
const picked = () => labels()[top().at()];
const said = () => (game.top?.kind === "say" ? game.top.lines().join(" ") : null);
const down = (times = 1) => {
  for (; times; times--) {
    game.hold("down");
    game.hold(null);
  }
};
const byKeys = (label: string) => {
  down((labels().indexOf(label) - top().at() + labels().length) % labels().length);
  game.pressA();
};
const tapOn = (label: string) => {
  const { frame, rows, at } = top();
  const [x, y, w, h] = rowBox(frame, rows.length, at(), labels().indexOf(label))!;
  return game.tap(x + w / 2, y + h / 2);
};
const byTaps = (label: string) => {
  wait();
  tapOn(label);
};
const order = () => game.party.map(({ species }) => species);
const fromMenu = () => {
  game.pressMenu();
  game.pressA();
};
function inBattle(must = false, team = game.party): Side {
  const side = newBattle(team, [create("nibbin", 3, () => 0.5)]).sides.you;
  openTeam(game, team, { side, must, send: (at) => sent.push(at) });
  return side;
}

test.each([
  ["keys", byKeys],
  ["taps", byTaps],
])("two swap places by %s, and the save keeps it", (_, pick) => {
  const { party } = game;
  const all = [...party];
  fromMenu();
  expect(labels()).toEqual(["Oakub", "Wickling", "Stillet"]);
  pick("Oakub");
  expect(labels()).toEqual(["Moves", "Details", "Swap places"]);
  pick("Swap places");
  expect([picked(), game.a, top().rows[2].help]).toEqual(["Oakub", "Swap", "Swap with Oakub."]);
  pick("Stillet");
  expect([labels(), picked()]).toEqual([["Stillet", "Wickling", "Oakub"], "Oakub"]);
  expect(game.party).toBe(party);
  expect(party).toEqual([all[2], all[1], all[0]]);
  expect(read(toSave(game)).state.party).toEqual(party);
  game.pressB();
  expect([game.top?.kind, game.screens.length]).toEqual(["menu", 1]);
});

test("a swap can be left, or made with itself, and changes nothing", () => {
  const before = order();
  for (const leave of [() => game.pressB(), () => game.pressA()]) {
    openTeam(game, game.party);
    byKeys("Wickling");
    byKeys("Swap places");
    leave();
    expect([picked(), game.a, order()]).toEqual(["Wickling", "Pick", before]);
    game.pressB();
    expect(game.screens).toEqual([]);
  }
});

test("an item is taken back, and a swap of places after it is kept", () => {
  const { party } = game;
  const [oakub, wickling, stillet] = party;
  wickling.held = "whetstone";
  fromMenu();
  byKeys("Oakub");
  expect(labels()).not.toContain("Take item");
  game.pressB();
  byKeys("Wickling");
  expect(labels()).toEqual(["Moves", "Details", "Swap places", "Take item"]);
  expect(top().rows[3].help).toBe("Take back Whetstone.");
  byKeys("Take item");
  expect(said()).toBe("You took back Whetstone from Wickling.");
  const { held, ...bare } = wickling;
  expect(held).toBe("whetstone");
  // Together, before the message is closed.
  expect(game.party).toStrictEqual([oakub, bare, stillet]);
  expect(game.bag.get("whetstone")).toBe(1);
  game.pressA();
  expect(picked()).toBe("Wickling");
  byKeys("Wickling");
  expect(labels()).not.toContain("Take item");
  byKeys("Swap places");
  byKeys("Oakub");
  expect(game.party).toBe(party);
  expect(game.party).toStrictEqual([bare, oakub, stillet]);
  game.pressB();
  game.pressA();
  expect(labels()).toEqual(["Wickling", "Oakub", "Stillet"]);
  expect(read(toSave(game)).state.party).toStrictEqual(game.party);
});

test("taking back works past 99 and with an unknown item, and is refused at 999", () => {
  game.party.length = 1;
  for (const [held, name, count, after] of [
    ["whetstone", "Whetstone", 99, 100],
    ["new-thing", "something new", 0, 1],
    ["new-thing", "something new", 999, 999],
  ] as const) {
    game.party[0].held = held;
    game.bag = new Map([[held, count]]);
    const before = toSave(game);
    openTeam(game, game.party);
    game.pressA();
    byKeys("Take item");
    expect(game.bag.get(held)).toBe(after);
    if (count === 999) {
      expect(said()).toBe(`Your bag has no room for ${name}.`);
      expect(toSave(game)).toEqual(before);
    } else
      expect([said(), "held" in game.party[0]]).toEqual([
        `You took back ${name} from Oakub.`,
        false,
      ]);
    game.screens = [];
  }
});

test("one alone has nobody to swap with", () => {
  game.party.length = 1;
  fromMenu();
  game.pressA();
  expect(labels()).toEqual(["Moves", "Details"]);
});

test("going back leaves each cursor where it was", () => {
  fromMenu();
  byKeys("Stillet");
  for (const label of ["Moves", "Details"]) {
    byKeys(label);
    expect(game.a).toBe("");
    down();
    game.pressA();
    game.pressB();
    expect(picked()).toBe(label);
  }
  game.pressB();
  expect(picked()).toBe("Stillet");
});

test("the list says how each one is", () => {
  const [first, second, third] = game.party;
  first.hp = 0;
  second.status = { kind: "sleep", turns: 2 };
  third.name = "Tess";
  third.hp = 7;
  openTeam(game, game.party);
  const max = game.party.map((creature) => statsOf(creature).hp);
  expect(top().rows.map(({ label, value, help }) => [label, value!(), help])).toEqual([
    ["Oakub", `L5 0/${max[0]}`, "Fainted."],
    ["Wickling", `Zzz L5 ${max[1]}/${max[1]}`, "Asleep. Fire."],
    ["Tess", `L5 7/${max[2]}`, "Water."],
  ]);
  byKeys("Tess");
  byKeys("Details");
  expect(top().rows[0].value!()).toBe("Stillet");
});

test("in a battle one is sent in, and nobody swaps or gives anything back", () => {
  game.party[2].held = "whetstone";
  inBattle();
  expect(top().rows[0].help).toBe("In battle now.");
  byKeys("Stillet");
  expect(labels()).toEqual(["Send in", "Moves", "Details"]);
  byKeys("Send in");
  expect([sent, game.screens]).toEqual([[2], []]);
});

test("the fainted and the active one stay out, and the lists stay open", () => {
  game.party[1].hp = 0;
  inBattle();
  for (const [name, why] of [
    ["Oakub", "Oakub is already in battle."],
    ["Wickling", "Wickling has fainted."],
  ]) {
    byKeys(name);
    byKeys("Send in");
    expect(said()).toBe(why);
    game.pressA();
    expect(picked()).toBe("Send in");
    game.pressB();
    expect(picked()).toBe(name);
  }
  expect(sent).toEqual([]);
  game.pressB();
  expect(game.screens).toEqual([]);
});

test("when someone must go in, there is no other way out", () => {
  game.party[0].hp = 0;
  const side = inBattle(true);
  side.active = 0;
  expect(game.b).toBe("");
  game.pressB();
  expect(said()).toBe("Someone has to go in.");
  game.pressA();
  game.pressMenu();
  wait();
  expect(game.tap(80, 130)).toBe(false);
  expect(labels()).toEqual(["Oakub", "Wickling", "Stillet"]);
  byTaps("Wickling");
  expect(game.b).toBe("Back");
  game.pressB();
  expect(game.b).toBe("");
  byTaps("Wickling");
  byTaps("Send in");
  expect([sent, game.screens]).toEqual([[1], []]);
});

test("the second of a double tap picks nothing", () => {
  inBattle();
  tapOn("Stillet");
  expect(labels()).toContain("Oakub");
  wait();
  tapOn("Stillet");
  tapOn("Send in");
  expect([labels()[0], sent]).toEqual(["Send in", []]);
  byKeys("Send in");
  expect(sent).toEqual([2]);

  // Nor does one on a message pick what is under it.
  inBattle();
  byTaps("Oakub");
  byTaps("Send in");
  expect(said()).toBe("Oakub is already in battle.");
  game.pressA();
  wait();
  tapOn("Send in");
  wait();
  game.tap(120, 100);
  game.tap(120, 100);
  expect(picked()).toBe("Send in");
});

/** Every row of the open list fits its panel, with a gap between its two parts. */
function fits() {
  const { frame, rows } = top();
  const bad = rows.flatMap(({ label, value, help }) => {
    const across = 9 + measure(label) + (value ? 3 + measure(value()) : 0);
    const room = frame.area[2] - (rows.length * frame.rowH > frame.area[3] ? 10 : 0);
    const lines = help ? wrap(help, 136) : [];
    const ok =
      across <= room &&
      (!help || frame.help) &&
      lines.length <= 2 &&
      canWrite(label + (value?.() ?? "") + help);
    return ok ? [] : [`${label} ${value?.()} ${help}`];
  });
  expect(bad).toEqual([]);
}
const saidFits = () => {
  if (game.top?.kind !== "say") throw new Error("nothing said");
  const lines = game.top.lines();
  expect(lines.length).toBeLessThanOrEqual(2);
  for (const line of lines) expect([canWrite(line), measure(line) <= 139]).toEqual([true, true]);
  game.pressA();
};

test("everything fits, for every species at level 100 with the longest name", () => {
  const name = "Mmmaaaaaaa";
  expect([isName(name), name.length, measure(name)]).toEqual([true, 10, 52]);
  const kind = STATUSES.toSorted((a, b) => measure(TAGS[b]) - measure(TAGS[a]))[0];
  const training = {
    hp: 252,
    attack: 252,
    defense: 252,
    spAttack: 252,
    spDefense: 252,
    speed: 252,
  };
  const all = (Object.keys(SPECIES) as SpeciesId[]).map((species): Creature => {
    const creature = { ...create(species, 100, () => 0.999), training, name };
    return { ...creature, hp: statsOf(creature).hp, status: { kind } as Creature["status"] };
  });
  expect(all.length).toBe(Object.keys(SPECIES).length);
  for (const creature of all) {
    for (const level of [99, 100]) {
      openTeam(game, [{ ...creature, level }, creature]);
      fits();
      game.pressA();
      fits();
      byKeys("Details");
      fits();
      game.pressB();
      byKeys("Swap places");
      down();
      fits();
      game.screens = [];
    }
    inBattle(true, [creature, { ...creature, hp: 0 }]);
    fits();
    game.pressB();
    saidFits();
    game.pressA();
    fits();
    game.pressA();
    saidFits();
    game.pressB();
    down();
    game.pressA();
    game.pressA();
    saidFits();
    game.screens = [];
  }
});

test("everything about taking an item back fits", () => {
  for (const held of [...Object.keys(GOODS), "new-thing"])
    for (const count of [0, 999]) {
      game.party = [{ ...game.party[0], name: "Mmmaaaaaaa", held }, game.party[0]];
      game.bag = new Map([[held, count]]);
      openTeam(game, game.party);
      game.pressA();
      fits();
      byKeys("Take item");
      saidFits();
      game.screens = [];
    }
});

test("every move fits", () => {
  const moves = (Object.keys(MOVES) as MoveId[]).map((id) => ({ id, uses: MOVES[id].uses }));
  for (let i = 0; i < moves.length; i += 4) {
    openTeam(game, [{ ...game.party[0], moves: moves.slice(i, i + 4) }]);
    game.pressA();
    game.pressA();
    fits();
    game.screens = [];
  }
});

/** Two that differ in all they could give away, and must look the same. */
const eggs = (egg: number): Creature[] => [
  { ...create("oakub", 1, () => 0.1), hp: 0, egg },
  { ...create("wickling", 40, () => 0.9), hp: 0, egg, name: "Tess", held: "whetstone" },
];
const rowsShown = () => top().rows.map(({ label, value, help }) => [label, value?.(), help]);

test("an egg says how near it is to hatching, in three steps", () => {
  const help = (egg: number) => eggHelp({ ...game.party[0], hp: 0, egg });
  const steps = [EGG_STEPS, EGG_STEPS / 2, EGG_STEPS / 8];
  expect(new Set(steps.map(help)).size).toBe(3);
  expect([help(EGG_STEPS / 2 + 1), help(EGG_STEPS / 8 + 1), help(0)]).toEqual(steps.map(help));
});

test.each([EGG_STEPS, EGG_STEPS / 2, 0])(
  "with %i steps left, an egg gives nothing away",
  (left) => {
    const [oakub, wickling] = game.party;
    const seen = eggs(left).map((egg) => {
      const all: unknown[] = [];
      const look = () => {
        fits();
        all.push(rowsShown());
      };
      game.party = [oakub, egg, wickling];
      openTeam(game, game.party);
      look();
      byKeys("Egg");
      look();
      expect(labels()).toEqual(["Swap places"]);
      byKeys("Swap places");
      look();
      byKeys("Wickling");
      expect(game.party).toEqual([oakub, wickling, egg]);
      game.screens = [];

      inBattle();
      look();
      byKeys("Egg");
      look();
      game.screens = [];
      return all;
    });
    expect(seen[0]).toEqual(seen[1]);
    const [team, , swap] = seen[0] as string[][][];
    expect(team[1]).toEqual(["Egg", undefined, eggHelp(eggs(left)[0])]);
    expect(swap[0][2]).toBe("Swap with the egg.");
  },
);

test("one egg alone opens no empty list", () => {
  openTeam(game, eggs(1).slice(0, 1));
  game.pressA();
  expect(said()).toBe("It’s still an egg.");
  saidFits();
  expect(labels()).toEqual(["Egg"]);
});

test.each([false, true])("an egg isn’t sent in, also when someone must be: %s", (must) => {
  game.party[1] = eggs(1)[0];
  if (must) game.party[0].hp = 0;
  inBattle(must).active = 0;
  byKeys("Egg");
  expect(labels()).toEqual(["Send in"]);
  byKeys("Send in");
  expect(said()).toBe("An egg can’t battle.");
  saidFits();
  expect([picked(), sent]).toEqual(["Send in", []]);
  game.pressB();
  byKeys("Stillet");
  byKeys("Send in");
  expect([sent, game.screens]).toEqual([[2], []]);
});

test("with only an egg and the fainted left, a battle is lost", () => {
  const hit = (level: number): Creature => ({
    ...create("oakub", level, () => 0.5),
    moves: [{ id: "button-bop", uses: 5 }],
  });
  const state = newBattle([{ ...hit(3), hp: 0 }, eggs(1)[0], hit(3)], [hit(50)]);
  expect(state.sides.you.active).toBe(2);
  const move = { kind: "move", at: 0 } as const;
  expect(turn(state, { you: move, foe: move }, () => 0.5).state.over).toBe("lost");
});

test("an egg is never picked, and the one who asks isn’t told of it", () => {
  const [egg] = eggs(1);
  const asked: Creature[] = [];
  const picks: number[] = [];
  const help = (creature: Creature) => {
    asked.push(creature);
    return "Pick me.";
  };
  pickOne(game, [egg, game.party[0]], help, (at) => picks.push(at));
  fits();
  expect(rowsShown()[0]).toEqual(["Egg", undefined, "It’s still an egg."]);
  wait();
  byKeys("Egg");
  expect(said()).toBe("It’s still an egg.");
  saidFits();
  byKeys("Oakub");
  expect([asked, picks]).toEqual([[game.party[0]], [1]]);
});
