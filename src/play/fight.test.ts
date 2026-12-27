import { beforeEach, expect, test } from "vite-plus/test";
import { LAST_RESORT, LAST_STRAW } from "../battle/move";
import { newBattle, type Event, type SideId, type State } from "../battle/state";
import { create, type Creature } from "../creatures/creature";
import { MOVES, type MoveId } from "../creatures/moves";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { STATUSES, type StageStat } from "../creatures/types";
import { choiceBox, arrange, FRAME, show, type BattleState } from "./battle";
import { fight, type Fight } from "./fight";
import { PLAY, type Play } from "./fight-events";
import { Game } from "./game";
import { canWrite, measure } from "./lettering";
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
});

function open(you: Creature, foe: Creature | Creature[], canRun = true): BattleState {
  const driver = fight(
    game,
    newBattle([you], [foe].flat(), canRun),
    LOOK,
    () => 0.5,
    (state) => {
      ended = state;
      game.screens = [];
    },
  );
  game.openBattle(driver);
  return driver.state;
}
const wait = (ms: number) => {
  for (let t = 0; t < ms; t += 10) game.tick(10);
};
/** The message on screen, whole. */
const said = () => {
  wait(3000);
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
  game.pressA();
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
  game.tick(10);
  expect([game.top?.kind, shown.foe]).toEqual(["say", null]);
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
  const all = rest();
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

test("Team and Bag aren’t built", () => {
  const shown = open(knows("button-bop", 5), knows("button-bop", 5));
  rest();
  keys("right");
  expect(rest()).toEqual(["Not built yet."]);
  expect(shown.ask).toEqual({ kind: "choices", at: 1 });
  game.hold("left");
  game.hold("down");
  game.hold(null);
  game.pressA();
  expect(rest()).toEqual(["Not built yet."]);
  expect(shown.ask).toEqual({ kind: "choices", at: 2 });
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

test("every message can be written and fits on two lines", () => {
  const seen = new Set<string>();
  const as = (species: SpeciesId) => show(create(species, 5, () => 0.5));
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
  const play = (species: SpeciesId, event: Event, canRun = true) => {
    const it = {
      game: {
        calm: true,
        say(pages: string[][]) {
          for (const lines of pages) {
            seen.add(lines.join(" "));
            expect(lines.length, lines.join(" ")).toBeLessThanOrEqual(2);
            for (const line of lines) {
              expect(canWrite(line), line).toBe(true);
              expect(measure(line), line).toBeLessThan(140);
            }
          }
        },
        jingle() {},
      },
      state: { canRun, sides: { you: { team: [{ species, moves: [] }] } } },
      shown: { mate: as(species), foe: as(species) },
    } as unknown as Fight;
    (PLAY[event.kind] as Play<Event>)(it, event);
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

  expect(seen).toContain(`The wild Oakub used ${LAST_STRAW.name}!`);
  expect(seen).toContain("Oakub gained 99999 experience!");
  expect(seen).toContain("Oakub grew to level 100!");
  expect(seen).toContain("Oakub learned Button Bop!");
  expect(seen).toContain("Oakub’s special attack went up a lot.");
  expect(seen).toContain("The wild Oakub’s speed went down a little.");
  expect(seen).toContain("The wild Oakub takes double damage!");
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
