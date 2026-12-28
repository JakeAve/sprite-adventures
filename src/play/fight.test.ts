import { beforeEach, expect, test } from "vite-plus/test";
import { LAST_RESORT, LAST_STRAW } from "../battle/move";
import { newBattle, type Event, type SideId, type State } from "../battle/state";
import { pickMove, SKILLS, viewOf, type SkillId } from "../battle/trainer";
import { turn } from "../battle/turn";
import { create, type Creature } from "../creatures/creature";
import { MOVES, type MoveId } from "../creatures/moves";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { STATUSES, type StageStat } from "../creatures/types";
import { GOODS, type ItemId } from "../items/items";
import { titleOf } from "../map/trainers";
import { ZONES } from "../map/zones";
import { choiceBox, arrange, FRAME, show, type BattleState } from "./battle";
import { fight, type Fight, type Opponent } from "./fight";
import { PLAY, type Play } from "./fight-events";
import { Game } from "./game";
import { canWrite, isName, measure } from "./lettering";
import { BATTLE_TUNES } from "./music";
import { rowBox } from "./panel";

const LOOK = { place: "field", when: "day", hero: "boy" } as const;
const knows = (move: MoveId, level: number, species: SpeciesId = "oakub"): Creature => ({
  ...create(species, level, () => 0.5),
  moves: [{ id: move, uses: 5 }],
});

let game: Game;
let ended: State | null;
beforeEach(() => {
  game = new Game();
  ended = null;
  roll = 0.5;
});

/** Every draw is this, and it can change on the way. */
let roll: number;
function open(
  you: Creature | Creature[],
  foe: Creature | Creature[],
  canRun = true,
  trainer?: Opponent,
): BattleState {
  const driver = fight(
    game,
    newBattle([you].flat(), [foe].flat(), canRun),
    LOOK,
    () => roll,
    (state) => {
      ended = state;
      game.screens = [];
    },
    trainer,
  );
  game.openBattle(driver);
  return driver.state;
}
const wait = (ms: number) => {
  for (let t = 0; t < ms; t += 10) game.tick(10);
};
/** The message on screen, whole. */
const said = () => {
  // Longer than a throw.
  wait(4500);
  return game.top?.kind === "say" ? game.top.lines().join(" ") : null;
};
/** Everything said until you can choose again, or it ends. */
function rest(next = () => game.pressA()) {
  const all: string[] = [];
  for (let line = said(); line !== null; line = said()) {
    all.push(line);
    next();
  }
  return all;
}
const keys = (...dirs: ("down" | "right")[]) => {
  for (const dir of dirs) {
    game.hold(dir);
    game.hold(null);
  }
  game.pressA();
};
const tapOn = ([x, y, w, h]: number[]) => game.tap(x + w / 2, y + h / 2);
const LAYOUT = arrange(FRAME);

test("won, by keys", () => {
  const shown = open(knows("button-bop", 30), knows("button-bop", 3, "wickling"));
  expect([shown.mate, shown.foe?.species]).toEqual([null, "wickling"]);
  expect(said()).toBe("A wild Wickling appeared!");
  expect(shown.mate).toBeNull();
  game.pressA();
  expect(said()).toBe("Oakub, you’re up!");
  expect(shown.mate?.species).toBe("oakub");
  expect(rest()).toEqual(["Oakub, you’re up!"]);
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
  keys();
  expect(shown.ask?.kind).toBe("moves");
  keys();
  expect(rest()).toEqual([
    "Oakub used Button Bop!",
    "The wild Wickling fainted!",
    "Oakub gained 4 experience!",
    "You won!",
  ]);
  expect(shown.foe).toBeNull();
  expect(ended?.over).toBe("won");
  expect(ended?.sides.you.team[0].moves[0].uses).toBe(4);
});

test("lost, by taps", () => {
  const shown = open(knows("button-bop", 3), knows("button-bop", 30, "wickling"));
  const tap = () => {
    game.tap(80, 120);
    wait(310);
  };
  expect(rest(tap)).toEqual(["A wild Wickling appeared!", "Oakub, you’re up!"]);
  tapOn(choiceBox(LAYOUT, 0));
  wait(310);
  tapOn(rowBox(LAYOUT.moves, 1, 0, 0)!);
  expect(rest(tap)).toEqual([
    "The wild Wickling used Button Bop!",
    "Oakub fainted!",
    "You lost the battle.",
  ]);
  expect(shown.mate).toBeNull();
  expect(ended?.over).toBe("lost");
});

test("run from, and stuck", () => {
  open(knows("button-bop", 30), knows("button-bop", 3));
  rest();
  keys("down", "right");
  expect(rest()).toEqual(["You got away."]);
  expect(ended?.over).toBe("ran");

  ended = null;
  const shown = open(knows("button-bop", 30), knows("raise-bunting", 3), false);
  rest();
  keys("down", "right");
  expect(rest()[0]).toBe("You can’t run from this battle.");
  expect([ended, shown.ask]).toEqual([null, { kind: "choices", at: 0 }]);
});

test("a bar drains, and holds the next event until it is done", () => {
  const shown = open(knows("button-bop", 30), knows("button-bop", 3));
  rest();
  keys();
  keys();
  said();
  const full = shown.foe!.hp;
  expect(shown.look).toBeUndefined();
  game.pressA();
  wait(490);
  expect(shown.look).toMatchObject({ look: { type: "normal", way: "hit" }, by: "you" });
  expect(shown.foe!.hp).toBe(full);
  wait(10);
  expect(shown.look).toBeUndefined();
  wait(200);
  expect(game.top?.kind).toBe("battle");
  expect(shown.foe!.hp).toBeLessThan(full);
  expect(shown.foe!.hp).toBeGreaterThan(0);
  wait(550);
  expect(game.top?.kind).toBe("battle");
  wait(60);
  expect(game.top?.kind).toBe("say");
});

test("calm: a bar moves at once", () => {
  game = new Game(true);
  const shown = open(knows("button-bop", 30), knows("button-bop", 5));
  rest();
  keys();
  keys();
  game.tick(10);
  game.pressA();
  wait(440);
  expect(shown.look?.calm).toBe(true);
  wait(10);
  expect(shown.look).toBeUndefined();
  expect([game.top?.kind, shown.foe]).toEqual(["say", null]);
});

test("a move that does nothing shows no look", () => {
  const shown = open(knows("button-bop", 30), knows("raise-bunting", 3, "boo-let"));
  rest();
  keys();
  keys();
  expect(said()).toBe("Oakub used Button Bop!");
  game.pressA();
  game.tick(10);
  expect(shown.look).toBeUndefined();
  expect(said()).toMatch(/^It has no effect on/);
});

test.each(["missed", "noEffect", "blocked", "nothing"] as const)("no look before %s", (kind) => {
  const shown = open(knows("button-bop", 30), knows("button-bop", 30));
  const now = { game, shown } as Fight;
  const used = { kind: "used", side: "you", move: "button-bop", uses: 4 } as const;
  rest();
  expect(PLAY.used(now, used, { kind, side: "foe" })).toBeUndefined();
  expect(PLAY.used(now, used, { kind: "health", side: "foe", hp: 1 })).toBeTypeOf("function");
});

test("a move with no uses says so and stays; with none at all the last resort is used", () => {
  const you = knows("button-bop", 30);
  you.moves = [
    { id: "button-bop", uses: 1 },
    { id: "raise-bunting", uses: 0 },
  ];
  const shown = open(you, knows("raise-bunting", 30));
  rest();
  keys();
  keys("down");
  expect(rest()).toEqual(["No uses left for that move."]);
  expect(shown.ask).toMatchObject({ kind: "moves", at: 1 });
  game.pressB();
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
  keys();
  keys();
  rest();
  expect(shown.ask?.kind).toBe("choices");
  keys();
  expect(rest()).toContain("Oakub used Last Straw!");
});

test("the list shows the uses that are left", () => {
  const shown = open(knows("raise-bunting", 30), knows("raise-bunting", 30));
  rest();
  keys();
  keys();
  rest();
  keys();
  expect(shown.ask).toMatchObject({ moves: [{ id: "raise-bunting", uses: 4 }] });
});

test("tags follow the messages, and last as long as what they say", () => {
  const shown = open(knows("carpet-shuffle", 30), knows("wrong-turning", 20, "wickling"));
  rest();
  keys();
  keys();
  rest();
  expect(shown.foe).toMatchObject({ status: "paralysis" });
  expect(shown.mate?.confused).toBe(true);
  expect(shown.mate?.status).toBeUndefined();
  // Every draw is a half, so it is confused for 4 tries and never hits itself.
  for (let i = 0; i < 4; i++) {
    expect(shown.mate?.confused).toBe(true);
    // Fight, then the only move.
    keys();
    keys();
    rest();
  }
  expect(shown.foe?.status).toBe("paralysis");
});

test("a creature that must rest isn’t asked, and is asked again after", () => {
  const shown = open(knows("last-firework", 5), knows("sleeves-up", 60, "wickling"));
  rest();
  keys();
  keys();
  const asked: unknown[] = [];
  const all = rest(() => {
    asked.push(shown.ask);
    game.pressA();
  });
  // So the Bag can't be opened either.
  expect(new Set(asked)).toEqual(new Set([null]));
  expect(all).toContain("Oakub must rest this turn.");
  expect(all.filter((line) => line === "The wild Wickling used Sleeves Up!")).toHaveLength(2);
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
});

test("a copy keeps its name and shows the foe’s look and moves", () => {
  const shown = open(knows("borrowed-shape", 30, "prismite"), knows("raise-bunting", 20));
  rest();
  keys();
  keys();
  expect(rest()).toContain("Prismite now looks like Oakub!");
  expect(shown.mate).toMatchObject({ species: "prismite", looks: "oakub" });
  keys();
  expect(shown.ask).toMatchObject({ moves: [{ id: "raise-bunting", uses: 5 }] });
});

/** The list on top. */
const top = () => {
  const { top } = game;
  if (top?.kind !== "list") throw new Error(`${top?.kind} is open`);
  return top;
};
const labels = () => top().rows.map(({ label }) => label);
const rowOf = (label: string) => {
  const { frame, rows, at } = top();
  return rowBox(frame, rows.length, at(), labels().indexOf(label))!;
};
const [TEAM, BAG] = [1, 2];
/** Two ways to choose Team or Bag from the first choice, then rows of the lists that open. */
const byKeys = (choice: number, ...rows: string[]) => {
  keys(choice === TEAM ? "right" : "down");
  for (const label of rows) {
    wait(310);
    keys(...Array<"down">(labels().indexOf(label) - top().at()).fill("down"));
  }
};
const byTaps = (choice: number, ...rows: string[]) => {
  wait(310);
  tapOn(choiceBox(LAYOUT, choice));
  for (const label of rows) {
    wait(310);
    tapOn(rowOf(label));
  }
};
const WAYS = [
  ["keys", byKeys],
  ["taps", byTaps],
] as const;

test.each(WAYS)("switch by %s: the foe hits the newcomer, and messages follow", (_, pick) => {
  const strong = knows("button-bop", 30);
  const team = [
    { ...strong, name: "tess" },
    { ...strong, name: "Bo" },
  ];
  const shown = open(team, knows("button-bop", 5, "wickling"));
  expect(rest()).toEqual(["A wild Wickling appeared!", "tess, you’re up!"]);
  pick(TEAM, "Bo", "Send in");
  expect(rest().slice(0, 2)).toEqual([
    "tess, come back! Bo, you’re up!",
    "The wild Wickling used Button Bop!",
  ]);
  expect(shown.mate).toMatchObject({ name: "Bo" });
  expect(shown.mate!.hp).toBeLessThan(shown.mate!.max);
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
  keys();
  keys();
  expect(rest()[0]).toBe("Bo used Button Bop!");
});

test.each(WAYS)("throw by %s: it gets out and the foe acts, then it is caught", (_, pick) => {
  const jingles: string[] = [];
  game = new Game(false, undefined, undefined, undefined, undefined, (name) => jingles.push(name));
  game.bag = new Map([
    ["capsule", 1],
    ["grand-capsule", 1],
  ]);
  const foe = knows("raise-bunting", 5, "wickling");
  const shown = open(knows("button-bop", 5), foe);
  rest();
  roll = 0.999;
  pick(BAG, "Capsule");
  expect(rest().slice(0, 3)).toEqual([
    "You threw a capsule!",
    "It slipped straight out.",
    "The wild Wickling used Raise Bunting!",
  ]);
  expect(shown.foe?.species).toBe("wickling");
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
  roll = 0;
  pick(BAG);
  // The only capsule is spent, though the game still holds it.
  expect([labels(), game.bag.get("capsule")]).toEqual([["Grand Capsule"], 1]);
  game.pressB();
  pick(BAG, "Grand Capsule");
  expect(rest()).toEqual([
    "You threw a capsule!",
    "Wickling is caught!",
    expect.stringMatching(/^Oakub gained \d+ experience!$/),
    "Oakub grew to level 6!",
    "Oakub learned Burr Toss!",
  ]);
  expect([shown.foe, ended?.over, jingles]).toEqual([null, "caught", ["caught", "levelUp"]]);
  expect(ended?.sides.foe.team[0]).toMatchObject({ species: "wickling", hp: foe.hp });
});

test("the capsule is shown between its messages, and a caught one stays", () => {
  const shown = open(knows("button-bop", 5), knows("raise-bunting", 5));
  rest();
  for (const [draw, last] of [
    [0.999, undefined],
    [0, { shakes: 3, caught: true, calm: false }],
  ] as const) {
    roll = draw;
    byKeys(BAG, "Capsule");
    expect([said(), shown.capsule]).toEqual(["You threw a capsule!", undefined]);
    game.pressA();
    wait(1000);
    expect([game.top?.kind, shown.capsule?.shakes]).toEqual(["battle", last?.shakes ?? 0]);
    expect(shown.foe).not.toBeNull();
    // A catch takes the longest: 3800.
    wait(3000);
    expect(game.top?.kind).toBe("say");
    if (last) expect(shown.capsule).toMatchObject(last);
    else expect(shown.capsule).toBeUndefined();
    rest();
  }
});

test("a battle closed in the middle of a throw just stops", () => {
  const shown = open(knows("button-bop", 5), knows("raise-bunting", 5));
  rest();
  byKeys(BAG, "Capsule");
  said();
  game.pressA();
  wait(600);
  expect(shown.capsule).toBeDefined();
  game.restart();
  wait(5000);
  expect([game.top, ended]).toEqual([undefined, null]);
});

test("a double tap on Team or Bag opens it and picks nothing", () => {
  const shown = open([knows("button-bop", 5), knows("button-bop", 5)], knows("button-bop", 5));
  rest();
  for (const choice of [TEAM, BAG]) {
    wait(310);
    tapOn(choiceBox(LAYOUT, choice));
    const opened = top();
    wait(100);
    for (const label of labels()) tapOn(rowOf(label));
    expect(game.top).toBe(opened);
    game.pressB();
    expect(shown.ask).toEqual({ kind: "choices", at: choice });
  }
});

test.each(WAYS)(
  "against a trainer, by %s: a capsule is refused for free, a bandage works",
  (_, pick) => {
    game.bag = new Map([
      ["capsule", 1],
      ["bandage", 1],
    ]);
    const you = { ...knows("button-bop", 30), hp: 1 };
    const shown = duel([you, knows("button-bop", 5)], knows("raise-bunting", 5));
    rest();
    pick(BAG, "Capsule");
    expect(rest()).toEqual(["You can’t catch another trainer’s creature."]);
    expect(labels()).toEqual(["Capsule", "Bandage"]);
    game.pressB();
    expect(shown.ask).toEqual({ kind: "choices", at: BAG });
    pick(BAG, "Bandage", "Oakub");
    expect(rest().slice(0, 2)).toEqual([
      "You used Bandage on Oakub.",
      "Their Oakub used Raise Bunting!",
    ]);
    expect(shown.mate?.hp).toBe(21);
    // It was the last one.
    pick(BAG);
    expect(labels()).toEqual(["Capsule"]);
  },
);

test("an item that would do nothing costs no turn, and B goes back one list at a time", () => {
  game.bag = new Map([["bandage", 1]]);
  const shown = open(knows("button-bop", 5), knows("button-bop", 5));
  rest();
  byKeys(BAG, "Bandage", "Oakub");
  expect(rest()).toEqual(["It would do nothing for Oakub."]);
  expect(labels()).toEqual(["Oakub"]);
  game.pressB();
  expect(labels()).toEqual(["Bandage"]);
  game.pressB();
  expect(shown.ask).toEqual({ kind: "choices", at: BAG });
});

test("in battle too, a second press at once uses and throws nothing", () => {
  game.bag = new Map([
    ["capsule", 1],
    ["bandage", 1],
  ]);
  const shown = open({ ...knows("button-bop", 5), hp: 1 }, knows("button-bop", 5));
  rest();
  byKeys(BAG);
  wait(200);
  game.pressA();
  expect(labels()).toEqual(["Capsule", "Bandage"]);
  wait(110);
  keys("down");
  wait(200);
  game.pressA();
  expect([labels(), shown.mate?.hp]).toEqual([["Oakub"], 1]);
});

test("with nothing in it, the bag says so and the choices stay", () => {
  game.bag = new Map([["new-thing", 3]]);
  const shown = open(knows("button-bop", 5), knows("button-bop", 5));
  rest();
  byKeys(BAG);
  expect(rest()).toEqual(["Your bag is empty."]);
  expect(shown.ask).toEqual({ kind: "choices", at: BAG });
});

/** Someone has to go in: B is no way out, then the second one goes. Gives what is said. */
function sendSecond() {
  expect([top().b, labels().length]).toEqual(["", 2]);
  game.pressB();
  expect(rest()).toEqual(["Someone has to go in."]);
  keys("down");
  keys();
  return rest();
}

test("after a faint you choose who goes in, and the foe hasn’t moved", () => {
  const team = [knows("button-bop", 3), { ...knows("button-bop", 30), name: "Bo" }];
  const shown = open(team, knows("button-bop", 30, "wickling"));
  rest();
  keys();
  keys();
  expect(rest().at(-1)).toBe("Oakub fainted!");
  expect([shown.mate, shown.ask]).toEqual([null, null]);
  expect(sendSecond()).toEqual(["Bo, you’re up!"]);
  expect(shown.mate).toMatchObject({ name: "Bo", hp: shown.mate!.max });
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
});

test("a faint from poison at the end of a turn asks too", () => {
  const you: Creature = { ...knows("raise-bunting", 30), hp: 1, status: { kind: "poison" } };
  open([you, knows("button-bop", 30)], knows("raise-bunting", 30));
  rest();
  keys();
  keys();
  expect(rest().slice(-2)).toEqual(["Oakub is hurt by the poison!", "Oakub fainted!"]);
  expect(sendSecond()).toEqual(["Oakub, you’re up!"]);
});

test("one that faints as it rests doesn’t act for the next one", () => {
  // The burn takes one health after the attack, and the last one after the rest.
  const you: Creature = { ...knows("last-firework", 5), hp: 2, status: { kind: "burn" } };
  const shown = open([you, knows("button-bop", 30)], knows("sleeves-up", 60, "wickling"));
  rest();
  keys();
  keys();
  const asked: unknown[] = [];
  const all = rest(() => {
    asked.push(shown.ask);
    game.pressA();
  });
  // So the Bag can't be opened either.
  expect(new Set(asked)).toEqual(new Set([null]));
  expect(all).toContain("Oakub must rest this turn.");
  expect(all.at(-1)).toBe("Oakub fainted!");
  expect(sendSecond()).toEqual(["Oakub, you’re up!"]);
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
});

test("both faint: it is won, or with more foes someone still has to go in", () => {
  const last = { ...knows("button-bop", 30), hp: 1, moves: [{ id: "button-bop", uses: 0 }] };
  const team = [last as Creature, knows("button-bop", 30)];
  open(team, knows("raise-bunting", 3));
  rest();
  keys();
  expect(rest().slice(-4)).toEqual([
    "The wild Oakub fainted!",
    "The rest of your team gained some too!",
    "Oakub fainted!",
    "You won!",
  ]);
  expect(ended?.over).toBe("won");

  ended = null;
  open(team, [knows("raise-bunting", 3), knows("raise-bunting", 3)]);
  rest();
  keys();
  expect(rest().at(-1)).toBe("Oakub fainted!");
  expect(sendSecond()).toEqual(["Oakub, you’re up!"]);
  expect(ended).toBeNull();
});

test("when the last one faints it is over, with nothing to choose", () => {
  open([knows("button-bop", 3), { ...knows("button-bop", 3), hp: 0 }], knows("button-bop", 30));
  rest();
  keys();
  keys();
  expect(rest().slice(-2)).toEqual(["Oakub fainted!", "You lost the battle."]);
  expect(ended?.over).toBe("lost");
});

test("a direction held under a message doesn’t move the cursor when the choices come", () => {
  const shown = open(knows("raise-bunting", 30), knows("raise-bunting", 30));
  said();
  game.hold("down");
  rest();
  wait(1000);
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
  game.hold(null);
  game.hold("down");
  expect(shown.ask?.at).toBe(2);
});

test("a direction held while a bar drains doesn’t move the cursor when the choices come", () => {
  const shown = open(knows("button-bop", 30), knows("raise-bunting", 20));
  rest();
  keys();
  keys();
  expect(said()).toBe("Oakub used Button Bop!");
  game.pressA();
  game.tick(10);
  expect([game.top?.kind, shown.ask]).toEqual(["battle", null]);
  game.hold("down");
  rest();
  wait(1000);
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
});

/** Throws if anything in it is changed. */
const frozen = <T extends object>(thing: T): T => {
  for (const part of Object.values(thing)) if (part && typeof part === "object") frozen(part);
  return Object.freeze(thing);
};
const four = (level: number): Creature => ({
  ...knows("button-bop", level),
  moves: (["button-bop", "sleeves-up", "tied-laces", "raise-bunting"] as const).map((id) => ({
    id,
    uses: 5,
  })),
});
const weak = (level: number): Creature => ({ ...knows("sleeves-up", level, "wickling"), hp: 1 });

test.each(["keys", "taps"])("by %s: a move choice holds the battle, and is kept", (way) => {
  const heard: string[] = [];
  game = new Game(false, undefined, undefined, undefined, undefined, (name) => heard.push(name));
  const you = frozen({ ...four(5), status: { kind: "burn" } as const });
  // Nobody is sent in for the first, so the battle goes on.
  const shown = open(you, [frozen(weak(16)), frozen(weak(16))]);
  const next = way === "keys" ? () => game.pressA() : () => void game.tap(80, 120);
  const pick = (at: number) => {
    const { top } = game;
    if (top?.kind !== "list") throw new Error(`${top?.kind} is open`);
    if (way === "keys") return keys(...Array<"down">(at).fill("down"));
    tapOn(rowBox(top.frame, top.rows.length, top.at(), at)!);
  };
  /** Reads on until a list is open or you can choose, and counts how often the bar starts again. */
  let fills = 0;
  const read = () => {
    const all: string[] = [];
    let exp = shown.mate!.exp;
    for (let t = 0; t < 60000 && !shown.ask && game.top?.kind !== "list"; t += 10) {
      game.tick(10);
      if (shown.mate!.exp < exp) fills++;
      exp = shown.mate!.exp;
      if (game.top?.kind !== "say" || !game.top.full()) continue;
      all.push(game.top.lines().join(" "));
      next();
    }
    return all;
  };
  /** The battle stands still under a list, whatever is pressed on it. */
  const holds = () => {
    const { top } = game;
    const before = structuredClone(shown);
    for (let i = 0; i < 20; i++) {
      if (way === "keys") {
        game.hold(i % 2 ? "up" : "down");
        game.hold(null);
      } else game.tap(80, 130);
      wait(200);
    }
    expect(game.top).toBe(top);
    expect(shown).toEqual(before);
  };

  rest();
  keys();
  keys();
  // The foe goes first.
  expect(read().slice(2)).toEqual([
    "Oakub used Button Bop!",
    "The wild Wickling fainted!",
    expect.stringMatching(/^Oakub gained \d+ experience!$/),
    "Oakub grew to level 6!",
    "Oakub can learn Burr Toss.",
    "It can only know four moves. Pick one to give up.",
  ]);
  expect(shown.mate).toMatchObject({ level: 6, exp: 0, status: "burn" });
  holds();
  pick(1);
  wait(310);
  holds();
  pick(1);
  const said = read();
  expect(said.slice(0, 3)).toEqual([
    "Oakub forgot Sleeves Up.",
    "Oakub learned Burr Toss!",
    "Oakub grew to level 7!",
  ]);
  expect(said.slice(-3)[0]).toBe("Oakub grew to level 10!");
  expect(said.at(-2)).toBe("Oakub can learn Soft Blanket.");
  wait(310);
  pick(4);
  wait(310);
  pick(1);
  expect(read()[0]).toBe("Oakub didn’t learn Soft Blanket.");

  expect(fills).toBe(shown.mate!.level - 5);
  expect(heard).toEqual(Array(fills).fill("levelUp"));
  expect(shown.mate!.exp).toBeGreaterThan(0);
  expect(shown.mate!.max).toBeGreaterThan(show(you).max);
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
  keys();
  expect(shown.ask).toMatchObject({
    moves: [
      { id: "button-bop", uses: 4 },
      { id: "burr-toss", uses: MOVES["burr-toss"].uses },
      { id: "tied-laces", uses: 5 },
      { id: "raise-bunting", uses: 5 },
    ],
  });
  game.pressB();
  for (let i = 0; i < 10 && !ended; i++) {
    keys("down", "right");
    rest();
  }
  expect(ended?.sides.you.team[0].moves[1].id).toBe("burr-toss");
});

test("calm: a level comes at once, and keeps the borrowed look and the confusion", () => {
  game = new Game(true);
  const shown = open(knows("button-bop", 5), [weak(5), weak(5)]);
  rest();
  Object.assign(shown.mate!, { looks: "wickling", confused: true });
  keys();
  keys();
  expect(rest()).toContain("Oakub grew to level 6!");
  expect(shown.mate).toMatchObject({ level: 6, looks: "wickling", confused: true });
});

test("at level 100 the bar is full and nothing is said", () => {
  const shown = open(knows("button-bop", 100), weak(90));
  rest();
  expect(shown.mate?.exp).toBe(1);
  keys();
  keys();
  expect(rest()).toEqual(["Oakub used Button Bop!", "The wild Wickling fainted!", "You won!"]);
  expect(shown.mate?.exp).toBe(1);
});

const JUNO: Opponent = { name: "Netter Juno", skill: "sharp" };
const TRAINERS = Object.values(ZONES).flatMap(({ people }) =>
  Object.values(people).flatMap((person): Opponent[] =>
    person.trainer ? [{ name: titleOf(person), skill: person.trainer.skill }] : [],
  ),
);
const duel = (you: Creature | Creature[], foe: Creature | Creature[]) =>
  open(you, foe, false, JUNO);
/** One that faints from its own last resort, after the hit. */
const spent = (): Creature => ({
  ...knows("button-bop", 30),
  hp: 1,
  moves: [{ id: "button-bop", uses: 0 }],
});
const music = () => (game.top?.kind === "battle" ? game.top.music : undefined);

test("a trainer opens, sends in the next and is beaten in their own words and tunes", () => {
  const heard: string[] = [];
  game = new Game(false, undefined, undefined, undefined, undefined, (name) => heard.push(name));
  const shown = duel(knows("button-bop", 100), [weak(3), knows("button-bop", 3)]);
  expect([shown.foe, music()]).toEqual([null, BATTLE_TUNES.trainer]);
  expect(said()).toBe("Netter Juno wants to battle!");
  expect(shown.foe).toBeNull();
  game.pressA();
  expect(said()).toBe("Netter Juno sent in Wickling!");
  expect([shown.foe?.species, shown.mate]).toEqual(["wickling", null]);
  game.pressA();
  expect(rest()).toEqual(["Oakub, you’re up!"]);
  keys();
  keys();
  expect(rest()).toEqual([
    "Oakub used Button Bop!",
    "Their Wickling fainted!",
    "Netter Juno sent in Oakub!",
  ]);
  expect(shown.foe?.species).toBe("oakub");
  expect([shown.ask, music()]).toEqual([{ kind: "choices", at: 0 }, BATTLE_TUNES.trainer]);
  keys();
  keys();
  expect(rest()).toEqual([
    "Oakub used Button Bop!",
    "Their Oakub fainted!",
    "You beat Netter Juno!",
  ]);
  expect([ended?.over, heard]).toEqual(["won", ["wonTrainer"]]);
});

test("a trainer has the tune of their kind, or else the usual one", () => {
  open(weak(5), weak(5), false, { ...JUNO, tune: "rival" });
  expect(music()).toBe(BATTLE_TUNES.rival);
  game.screens = [];
  duel(weak(5), weak(5));
  expect(music()).toBe(BATTLE_TUNES.trainer);
});

test.each([
  ["leader", "wonLeader"],
  ["villain", "wonTrainer"],
] as const)("beating a %s plays %s", (tune, jingle) => {
  const heard: string[] = [];
  game = new Game(false, undefined, undefined, undefined, undefined, (name) => heard.push(name));
  open(knows("button-bop", 100), weak(3), false, { ...JUNO, tune });
  rest();
  keys();
  keys();
  expect(rest()).toContain("You beat Netter Juno!");
  expect(heard).toEqual([jingle]);
});

test("a trainer picks by skill", () => {
  // Poison can't touch steel, and a wild creature would use it on this draw.
  const foe = {
    ...knows("pigswill-pail", 20),
    moves: (["pigswill-pail", "plow-through"] as const).map((id) => ({ id, uses: 5 })),
  };
  roll = 0;
  duel(knows("raise-bunting", 40, "tinpan"), foe);
  rest();
  keys();
  keys();
  expect(rest()).toContain("Their Oakub used Plow Through!");
});

test("refusing to run says one line and uses no turn", () => {
  const shown = duel(knows("button-bop", 30), knows("button-bop", 30));
  rest();
  const { hp } = shown.mate!;
  for (let i = 0; i < 2; i++) {
    keys("down", "right");
    expect(rest()).toEqual(["You can’t run from this battle."]);
    expect([shown.ask, shown.mate!.hp]).toEqual([{ kind: "choices", at: 0 }, hp]);
  }
});

test("both faint: theirs goes in first, then you choose, and B changes nothing", () => {
  const shown = duel(
    [spent(), knows("button-bop", 30)],
    [weak(3), { ...weak(3), hp: 0 }, knows("raise-bunting", 3)],
  );
  rest();
  keys();
  const all = rest(() => {
    game.pressB();
    game.pressB();
  });
  expect(all.slice(-2)).toEqual(["Oakub fainted!", "Netter Juno sent in Oakub!"]);
  expect([shown.mate, shown.foe?.species, shown.ask]).toEqual([null, "oakub", null]);
  expect(sendSecond()).toEqual(["Oakub, you’re up!"]);
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
  keys();
  expect(shown.ask?.kind).toBe("moves");
  game.pressB();
  expect(rest()).toEqual([]);
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
});

test("the last on both sides faint: lost", () => {
  duel(spent(), weak(3));
  rest();
  keys();
  expect(rest().slice(-3)).toEqual([
    "Their Wickling fainted!",
    "Oakub fainted!",
    "You lost the battle.",
  ]);
  expect(ended?.over).toBe("lost");
});

test("experience, levels and a new move finish before the next is sent in", () => {
  const shown = duel(four(5), [weak(16), weak(16)]);
  rest();
  keys();
  keys();
  const all: string[] = [];
  for (let i = 0; i < 10 && !shown.ask; i++) {
    all.push(...rest());
    expect(shown.foe === null).toBe(!shown.ask);
    if (shown.ask) break;
    // Gives up the second move for the first new one, and doesn't learn the rest.
    const at = all.includes("Oakub learned Burr Toss!") ? 4 : 1;
    keys(...Array<"down">(at).fill("down"));
    wait(310);
    keys("down");
  }
  expect(all).toContain("Oakub learned Burr Toss!");
  expect(all).toContain("Oakub didn’t learn Soft Blanket.");
  expect(all.filter((line) => line.includes("sent in"))).toHaveLength(1);
  expect(all.at(-1)).toBe("Netter Juno sent in Wickling!");
  expect(shown.ask).toEqual({ kind: "choices", at: 0 });
  keys();
  expect(shown.ask).toMatchObject({ moves: [{ uses: 4 }, { id: "burr-toss" }, {}, {}] });
});

test("a trainer battle is over only when a whole team has fainted, yours checked first", () => {
  const straw = { you: { kind: "move", at: 0 }, foe: { kind: "move", at: 0 } } as const;
  const over = (you: Creature[], foe: Creature[]) =>
    turn(newBattle(you, foe, false), straw, () => 0.5).state.over;
  const well = knows("raise-bunting", 3);
  expect(over([spent(), well], [weak(3), well])).toBeNull();
  expect(over([spent()], [weak(3), well])).toBe("lost");
  expect(over([spent(), well], [weak(3)])).toBe("won");
  expect(over([spent()], [weak(3)])).toBe("lost");
});

test.each(Object.keys(SKILLS) as SkillId[])("%s: resting or with no uses left", (skill) => {
  const after = (foe: Creature, uses: number) => {
    foe.moves[0].uses = uses;
    let state = newBattle([knows("raise-bunting", 60)], [foe], false);
    const events: Event[] = [];
    for (let i = 0; i < 2; i++) {
      const theirs = pickMove(viewOf(state), skill, () => 0.5);
      const next = turn(state, { you: { kind: "move", at: 0 }, foe: theirs }, () => 0.5);
      state = next.state;
      events.push(...next.events);
    }
    return events;
  };
  const rests = { kind: "held", side: "foe", by: "recharge" };
  for (const uses of [1, 5]) expect(after(knows("last-firework", 5), uses)).toContainEqual(rests);
  expect(after(knows("button-bop", 30), 0)).toContainEqual(
    expect.objectContaining({ kind: "used", side: "foe", move: LAST_RESORT }),
  );
});

test.each([
  ["wild", undefined, "The wild"],
  ["trainer", JUNO, "Their"],
] as const)("%s: every message can be written and fits on two lines", (_, trainer, their) => {
  const seen = new Set<string>();
  // Collected and checked once: there are too many messages for an `expect` each.
  const wrong: string[] = [];
  const made = new Map(
    (Object.keys(SPECIES) as SpeciesId[]).map((id) => [id, show(create(id, 5, () => 0.5))]),
  );
  const as = (species: SpeciesId, name?: string) => {
    const shown = made.get(species)!;
    return { ...shown, name: name ?? shown.name };
  };
  const stats: StageStat[] = [
    "attack",
    "defense",
    "spAttack",
    "spDefense",
    "speed",
    "accuracy",
    "evasion",
  ];
  const moves = [...(Object.keys(MOVES) as MoveId[]), LAST_RESORT] as const;
  const play = (species: SpeciesId, event: Event, canRun = true, name?: string, by = trainer) => {
    const it = {
      game: {
        calm: true,
        say([lines]: string[][]) {
          seen.add(lines.join(" "));
          const fits = lines.every((line) => canWrite(line) && measure(line) < 140);
          if (lines.length > 2 || !fits) wrong.push(lines.join(" / "));
        },
        jingle() {},
      },
      state: { canRun, sides: { you: { team: [{ species, moves: [] }] } } },
      shown: { mate: as(species, name), foe: as(species, name) },
      trainer: by,
    } as unknown as Fight;
    (PLAY[event.kind] as Play<Event>)(it, event)?.(10_000);
  };
  for (const species of Object.keys(SPECIES) as SpeciesId[])
    for (const side of ["you", "foe"] as SideId[]) {
      for (const move of moves) play(species, { kind: "used", side, move, uses: 0 });
      for (const kind of ["missed", "noEffect", "critical", "cost", "nothing", "fainted"] as const)
        play(species, { kind, side });
      for (const times of [0.25, 0.5, 2, 4]) play(species, { kind: "effective", side, times });
      for (const stat of stats)
        for (const by of [-2, -1, 1, 2])
          play(species, { kind: "stage", side, stat, by, stages: by });
      for (const canRun of [true, false]) play(species, { kind: "stuck", side }, canRun);
      for (const status of STATUSES)
        for (const kind of ["status", "cured"] as const) play(species, { kind, side, status });
      for (const by of ["sleep", "freeze", "paralysis", "flinch", "recharge"] as const)
        play(species, { kind: "held", side, by });
      for (const now of ["starts", "goesOn", "hitsSelf", "ends"] as const)
        play(species, { kind: "confusion", side, now });
      for (const by of ["burn", "poison", "recoil"] as const)
        play(species, { kind: "hurt", side, by });
      for (const by of ["drain", "heal"] as const) play(species, { kind: "healed", side, by });
      for (const item of ["dried-plum", "crumb-tin"] as const)
        play(species, { kind: "eats", side, item });
      for (const kind of ["protected", "blocked"] as const) play(species, { kind, side });
      play(species, { kind: "hits", side, count: 5 });
      for (const copied of Object.keys(SPECIES) as SpeciesId[])
        play(species, { kind: "copied", side, species: copied });
    }
  play("oakub", { kind: "restGained" });
  for (const species of Object.keys(SPECIES) as SpeciesId[]) {
    const creature = create(species, 100, () => 0.5);
    play(species, { kind: "gained", creature, amount: 99999 });
    for (const out of [true, false]) play(species, { kind: "exp", creature, out, up: true });
    for (const move of Object.keys(MOVES) as MoveId[])
      play(species, { kind: "learns", at: 0, move });
  }
  for (const how of ["won", "lost", "ran"] as const) play("oakub", { kind: "over", how });

  // The widest a name can be.
  const name = "Mmmmmmmma";
  expect([isName(name), measure(name)]).toEqual([true, 52]);
  const creature = { ...create("oakub", 5, () => 0.5), name };
  for (const side of ["you", "foe"] as SideId[]) {
    for (const shakes of [0, 1, 2, 3])
      play("oakub", { kind: "capsule", side: "you", shakes, caught: false }, true, name);
    play("oakub", { kind: "capsule", side: "you", shakes: 3, caught: true }, true, name);
    play("oakub", { kind: "sent", side, creature }, true, name);
    for (const item of Object.keys(GOODS) as ItemId[])
      play("oakub", { kind: "item", side, item, creature });
    play("oakub", { kind: "fainted", side }, true, name);
    for (const item of ["dried-plum", "crumb-tin"] as const)
      play("oakub", { kind: "eats", side, item }, true, name);
    play("oakub", { kind: "copied", side, species: "orchardrake" }, true, name);
  }

  for (const one of trainer ? TRAINERS : []) {
    play("oakub", { kind: "over", how: "won" }, false, undefined, one);
    for (const species of Object.keys(SPECIES) as SpeciesId[]) {
      const creature = create(species, 5, () => 0.5);
      play(species, { kind: "sent", side: "foe", creature }, false, undefined, one);
    }
  }

  expect(wrong).toEqual([]);

  expect(seen).toContain(`${their} Oakub used ${LAST_STRAW.name}!`);
  expect(seen).toContain("Oakub gained 99999 experience!");
  expect(seen).toContain("Oakub grew to level 100!");
  expect(seen).toContain("Oakub learned Button Bop!");
  expect(seen).toContain(`You used Bandage on ${name}.`);
  expect(seen).toContain("Oakub’s special attack went up a lot.");
  expect(seen).toContain(`${their} Oakub’s speed went down a little.`);
  expect(seen).toContain(`${their} Oakub takes double damage!`);
});

test("the opening fits for every creature", () => {
  for (const species of Object.keys(SPECIES) as SpeciesId[]) {
    game.screens = [];
    open(
      create(species, 5, () => 0.5),
      create(species, 5, () => 0.5),
    );
    for (const line of [0, 1]) {
      wait(2000);
      const { top } = game;
      if (top?.kind !== "say") throw new Error(`no message ${line} for ${species}`);
      expect(top.lines().length).toBeLessThanOrEqual(2);
      for (const text of top.lines()) {
        expect(canWrite(text), text).toBe(true);
        expect(measure(text), text).toBeLessThan(140);
      }
      game.pressA();
    }
  }
});

test("every trainer’s opening fits", () => {
  expect(TRAINERS.length).toBeGreaterThan(0);
  for (const trainer of TRAINERS) {
    game.screens = [];
    open(knows("button-bop", 5), knows("button-bop", 5), false, trainer);
    expect(said()).toBe(`${trainer.name} wants to battle!`);
    const { top } = game;
    if (top?.kind !== "say") throw new Error("no message");
    expect(top.lines().length).toBeLessThanOrEqual(2);
    for (const text of top.lines()) {
      expect(canWrite(text), text).toBe(true);
      expect(measure(text), text).toBeLessThan(140);
    }
  }
});
