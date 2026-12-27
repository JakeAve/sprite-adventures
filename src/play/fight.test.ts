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

function open(you: Creature, foe: Creature, canRun = true): BattleState {
  const driver = fight(
    game,
    newBattle([you], [foe], canRun),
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
  expect(rest()).toEqual(["Oakub used Button Bop!", "The wild Wickling fainted!", "You won!"]);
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

test("every message can be written and fits on two lines", () => {
  const seen = new Set<string>();
  // Collected and checked once: there are too many messages for an `expect` each.
  const wrong: string[] = [];
  const made = new Map(
    (Object.keys(SPECIES) as SpeciesId[]).map((id) => [id, show(create(id, 5, () => 0.5))]),
  );
  const as = (species: SpeciesId) => ({ ...made.get(species)! });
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
        say([lines]: string[][]) {
          seen.add(lines.join(" "));
          const fits = lines.every((line) => canWrite(line) && measure(line) < 140);
          if (lines.length > 2 || !fits) wrong.push(lines.join(" / "));
        },
        jingle() {},
      },
      state: { canRun },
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
  for (const how of ["won", "lost", "ran"] as const) play("oakub", { kind: "over", how });

  expect(wrong).toEqual([]);
  expect(seen).toContain(`The wild Oakub used ${LAST_STRAW.name}!`);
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
