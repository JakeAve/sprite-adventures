import { beforeEach, expect, test } from "vite-plus/test";
import { create, healed } from "../creatures/creature";
import { MOVES } from "../creatures/moves";
import { SPECIES } from "../creatures/species";
import { effectiveness, type Random } from "../creatures/types";
import { wayOut } from "../map/roam";
import { act, canStand, DIRS, gather, keyOf, newWorld, type Dir } from "../map/rules";
import type { Flag } from "../map/story";
import { HOME, START, ZONES, type Place } from "../map/zones";
import { STARTERS } from "./battle";
import { facing, talkTo } from "./cutscene";
import { Game, NAME } from "./game";
import { BATTLE_TUNES } from "./music";
import { canWrite, LINE_HEIGHT, measure, wrap } from "./lettering";
import { BEATS, SKIP } from "./intro";
import { cellBox } from "./naming";
import { askWho } from "./opening";
import { rowBox } from "./panel";
import { read, toSave } from "./save";

const WIDEST = "MMMMMMMMa";

let game: Game;
beforeEach(() => {
  game = new Game(true);
});

const wait = (ms: number) => {
  for (let t = 0; t < ms; t += 10) game.tick(10);
};
function rows() {
  const { top } = game;
  if (top?.kind !== "list") throw new Error(`${top?.kind} is open`);
  return top;
}
const labels = () => rows().rows.map(({ label }) => label);
function type(name: string) {
  const { top } = game;
  if (top?.kind !== "name") throw new Error(`${top?.kind} is open`);
  for (const key of name.split("")) top.type(key);
}
const byKeys = (at: number) => {
  while (rows().at() !== at) {
    game.hold("down");
    game.hold(null);
  }
  game.pressA();
};
const tapRow = (at: number) => {
  const { frame, rows: all, at: now } = rows();
  const [x, y, w, h] = rowBox(frame, all.length, now(), at)!;
  game.tap(x + w / 2, y + h / 2);
};
const tapDone = () => {
  const [x, y, w, h] = cellBox(31);
  game.tap(x + w / 2, y + h / 2);
};
const WAYS = [
  { way: "keys", pick: byKeys, done: () => game.pressA(), next: () => game.pressA() },
  { way: "taps", pick: tapRow, done: tapDone, next: () => void game.tap(80, 120) },
].flatMap((way) => [
  { ...way, calm: true },
  { ...way, calm: false },
]);

/** From the title to boy or girl. */
function start() {
  game.openTitle();
  game.pressA();
  wait(3000);
  game.pressA();
  wait(300);
  game.pressA();
  wait(500);
}
/** Past the story, to boy or girl. */
function skip() {
  wait(50);
  game.pressB();
  wait(500);
}
/** Every page until the last is closed. */
function listen(next: () => void) {
  const said: string[] = [];
  wait(50);
  while (game.top?.kind === "say" || game.fade) {
    wait(3000);
    // A dip can end with nothing to say yet.
    if (game.top?.kind !== "say") continue;
    said.push(game.top.lines().join(" "));
    next();
  }
  wait(300);
  return said;
}
const wakes = (name: string) => [
  `${name}, come by my lab. I’ve got something for you.`,
  `${name}! Are you up? Come downstairs!`,
];
const momSays = (name: string) => [
  `There you are, ${name}!`,
  "Professor Linen is asking for you. It’s about a creature.",
  "Look for the blue roof, east of here.",
];

test.each(WAYS)("by $way, calm: $calm: who you are, then home", ({ calm, pick, done, next }) => {
  for (const [at, hero] of (["boy", "girl"] as const).entries()) {
    game = new Game(calm);
    start();
    skip();
    expect([labels(), game.b]).toEqual([["Boy", "Girl"], ""]);
    game.pressB();
    expect(labels()).toEqual(["Boy", "Girl"]);
    pick(at);
    wait(300);
    type("Robin-Jo");
    done();
    wait(300);
    expect(labels()).toEqual(["That’s me", "Change"]);
    expect(rows().rows[0].help).toBe("You’re Robin-Jo.");
    expect([game.hero, game.name]).toEqual(["boy", NAME]);
    pick(0);
    expect([game.hero, game.name]).toEqual([hero, "Robin-Jo"]);
    expect(listen(next)).toEqual(wakes("Robin-Jo"));
    expect([game.free, keyOf(game.at), game.safe, game.party]).toEqual([
      true,
      keyOf(HOME),
      HOME,
      [],
    ]);
    const saved = toSave(game);
    const { state, repairs } = read(JSON.parse(JSON.stringify(saved)));
    expect(repairs).toEqual([]);
    expect(toSave(state)).toEqual(saved);
    // Down the stairs, where mom speaks up, once.
    // Held all the way, which must not carry them back up.
    game.hold("left");
    wait(6000);
    game.hold(null);
    expect(listen(next)).toEqual(momSays("Robin-Jo"));
    expect([game.free, game.at.zone]).toEqual([true, "flyleaf-home"]);
  }
});

test.each(WAYS)("by $way, calm: $calm: the whole story, then boy or girl", ({ calm, next }) => {
  game = new Game(calm);
  start();
  const said = listen(next);
  expect(said).toEqual(BEATS.flatMap(([, pages]) => pages.map((lines) => lines.join(" "))));
  expect([labels(), game.stage?.scene]).toEqual([["Boy", "Girl"], "you"]);
});

test("a tap on Skip leaves the story", () => {
  game.openTitle();
  game.pressA();
  wait(3000);
  game.pressA();
  wait(300);
  game.pressA();
  wait(500);
  const [x, y, w, h] = SKIP;
  game.tap(x + w / 2, y + h / 2);
  expect(labels()).toEqual(["Boy", "Girl"]);
});

test("every line of the story fits its panel", () => {
  for (const line of BEATS.flatMap(([, pages]) => pages.flat()))
    expect(measure(line), line).toBeLessThanOrEqual(139);
});

test.each(WAYS)("by $way, calm: $calm: Change starts over", ({ calm, pick, done, next }) => {
  game = new Game(calm);
  start();
  skip();
  pick(1);
  wait(300);
  type("Al");
  done();
  wait(300);
  pick(1);
  wait(300);
  expect(labels()).toEqual(["Boy", "Girl"]);
  pick(0);
  wait(300);
  // No name this time.
  game.pressB();
  wait(300);
  expect(rows().rows[0].help).toBe(`You’re ${NAME}.`);
  game.pressB();
  wait(300);
  expect(labels()).toEqual(["Boy", "Girl"]);
  pick(1);
  wait(300);
  game.pressB();
  wait(300);
  pick(0);
  expect(listen(next)).toEqual(wakes(NAME));
  expect([game.hero, game.name]).toEqual(["girl", NAME]);
});

test.each([true, false])("a double press or a held direction picks nothing, calm: %s", (calm) => {
  game = new Game(calm);
  game.openTitle();
  game.pressA();
  wait(3000);
  game.pressA();
  wait(300);
  game.pressA();
  wait(200);
  game.pressA();
  skip();
  expect(labels()).toEqual(["Boy", "Girl"]);
  wait(300);
  game.pressA();
  game.pressA();
  expect(game.top?.kind === "name" && game.top.name()).toBe("");
  game.hold("down");
  wait(300);
  game.pressB();
  game.pressB();
  game.pressA();
  wait(1000);
  expect([labels(), rows().at()]).toEqual([["That’s me", "Change"], 0]);
  game.pressA();
  listen(() => game.pressA());
  // Still held, but it was never meant for the map.
  wait(1000);
  expect([game.free, keyOf(game.at)]).toEqual([true, keyOf(HOME)]);
});

test("a new game keeps nothing of the one before", () => {
  const play = () => {
    game.newGame();
    skip();
    byKeys(0);
    wait(300);
    game.pressB();
    wait(300);
    byKeys(0);
    listen(() => game.pressA());
    return toSave(game);
  };
  const fresh = play();
  expect(fresh.bag).toEqual({ capsule: 5 });
  Object.assign(game, {
    at: START,
    safe: START,
    dir: "left",
    hero: "girl",
    name: "Al",
    abilities: new Set(),
    running: true,
    biking: true,
    lamp: true,
    party: [create("oakub", 50, () => 0.5)],
    kept: [create("oakub", 9, () => 0.5)],
    money: 7,
    bag: new Map([["bandage", 3]]),
    boxes: ["Mine"],
    seen: new Set(["nibbin"]),
    caught: new Set(["nibbin"]),
  });
  game.world.flags.add("chose-oakub").add("neighbour-met");
  game.world.taken.add("valley,1,1");
  expect(play()).toEqual(fresh);
});

test("every row and help line fits, with the widest name", () => {
  const fits = () => {
    const { frame, rows: all } = rows();
    for (const { label, help } of all) {
      expect(canWrite(label + help), label).toBe(true);
      expect(9 + measure(label), label).toBeLessThanOrEqual(frame.area[2]);
      const [, , w, h] = frame.help!;
      const lines = wrap(help, w - 20).length;
      expect((lines - 1) * 11 + LINE_HEIGHT, help).toBeLessThanOrEqual(h - 2);
    }
  };
  askWho(game, () => {});
  fits();
  wait(300);
  byKeys(0);
  wait(300);
  type(WIDEST);
  game.pressA();
  wait(300);
  expect(rows().rows[0].help).toBe(`You’re ${WIDEST}.`);
  fits();
});

const LAB = "flyleaf-lab";
const lab = (x: number, y: number): Place => ({ zone: LAB, x, y });
/** The same numbers every time, from 0 up to 1. */
function seeded(seed: number): Random {
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
}
const isAttack = ({ id }: { id: keyof typeof MOVES }) => MOVES[id].kind !== "support";
const rivalOf = (yours: string) => ZONES[LAB].people[`rival-${yours}`].trainer!;

/** Every tile the professor can be talked to from, with the way to face. */
const TALKS = (() => {
  const world = newWorld({ flags: new Set(["new-game"]), when: "day" });
  return ZONES[LAB].rows.flatMap((row, y) =>
    row.split("").flatMap((_, x) =>
      (Object.keys(DIRS) as Dir[]).flatMap((dir) => {
        const offer = canStand(world, lab(x, y)) && act(world, lab(x, y), dir, () => false);
        const talks = offer && offer.does === "talk" && keyOf(offer.at) === keyOf(lab(6, 2));
        return talks ? [{ at: lab(x, y), dir }] : [];
      }),
    ),
  );
})();

/** From the title to standing in front of the professor. */
function toProfessor(random: Random, { at, dir }: { at: Place; dir: Dir }, calm = true) {
  game = new Game(calm, undefined, undefined, undefined, undefined, undefined, random);
  start();
  skip();
  byKeys(0);
  wait(300);
  type("Posy");
  game.pressA();
  wait(300);
  byKeys(0);
  listen(() => game.pressA());
  Object.assign(game, { at, dir });
  game.pressA();
}
/** Presses on until the game is free: takes `yours`, then battles to win or to lose. */
function playOn(yours: number, win: boolean, each: () => void) {
  const said: string[] = [];
  const tunes = new Set<unknown>();
  for (let t = 0; t < 400_000; t += 50) {
    game.tick(50);
    each();
    const { top } = game;
    if (!top && game.free) return { said, tunes };
    if (top?.kind === "say") {
      // A page still being typed is filled first.
      if (top.full()) said.push(top.lines().join(" "));
      game.pressA();
    } else if (top?.kind === "name") game.pressB();
    // Not before the list takes a press.
    else if (top?.kind === "list" && t % 400 === 0)
      byKeys(top.rows.length === STARTERS.length ? yours : 1);
    else if (top?.kind === "battle") {
      const { ask } = top.state();
      if (ask) tunes.add(top.music);
      if (ask?.kind === "choices") game.pressA();
      if (ask?.kind === "moves") {
        const want = ask.moves.findIndex((move) => isAttack(move) === win);
        while (ask.at !== want) top.move!("down");
        game.pressA();
      }
    }
    each();
  }
  throw new Error("It never ended");
}
/** What someone in the zone says now, with no battle. */
function talk(at: Place, dir: Dir) {
  Object.assign(game, { at, dir });
  game.pressA();
  const said = listen(() => game.pressA());
  expect(game.free).toBe(true);
  return said;
}
function reopen() {
  const saved = toSave(game);
  const { state, repairs } = read(JSON.parse(JSON.stringify(saved)));
  expect(repairs).toEqual([]);
  expect(toSave(state)).toEqual(saved);
}

const AGAIN = "No packet yet? My papermaker is keeping it for you.";
const ASK = "Now, a small favor. My papermaker is past Jotterby.";
const LOST = "Everyone loses some. You two will grow together.";
const NEXT = "Gusset has a gym, up past Fold 2. Mind the dark.";

test("the professor can only be talked to from in front", () => {
  expect(TALKS.map(({ at }) => keyOf(at))).toEqual(["flyleaf-lab,6,3"]);
});

/** Attacking wins the first battle with this, for each starter. Tam often wins with others. */
const LUCKY = 1;
const PATCH = "Hold still, you two. I’ll patch up both your teams.";
const BYE = "Good as new! I’m going west. Try to keep up!";
const WEST = "Fold 1 is west of town, when you’re ready to go.";
const PACKET = "She lives on Fold 2, and has a packet for me. Please get it.";
const OUTCOMES = {
  won: [
    "You won? Well, it was only our first battle.",
    "Well battled, Posy! Tam, you made it close.",
  ],
  lost: ["I won! See? I knew I chose right. You were close, too.", LOST],
};

const FIRSTS = STARTERS.flatMap((yours, i) =>
  TALKS.flatMap((from) => [true, false].map((win) => ({ yours, i, from, win }))),
);
test.each(FIRSTS)("$yours, won: $win", ({ yours, i, from, win }) => {
  // With fades for one starter, to see both.
  toProfessor(seeded(LUCKY), from, i > 0);
  const { flags } = game.world;
  const id = `rival-1-${yours}`;
  /** All that a battle changes, and then the healing. */
  const sides = new Set<string>();
  const { said, tunes } = playOn(i, win, () => {
    if (flags.has("rival-1-won")) expect(flags.has("rival-1-fought")).toBe(true);
    if (!win) expect(flags.has("rival-1-won")).toBe(false);
    if (game.at.zone === LAB) {
      const all = [game.at, ...game.world.people[LAB].map(({ at }) => lab(...at))].map(keyOf);
      expect(new Set(all).size).toBe(all.length);
    }
    if (!flags.has(`chose-${yours}`)) return;
    const { party, money, seen, caught, at, safe } = toSave(game);
    sides.add(JSON.stringify([party, money, seen, caught, at, safe, flags.has(id)]));
  });
  expect(flags.has(id), "won").toBe(win);
  expect(sides.size).toBe(3);
  expect([...tunes]).toEqual([BATTLE_TUNES.rival]);
  expect(said).toContain("Rival Tam wants to battle!");

  const mine = [...flags].filter((flag) => /^(chose|rival)-/.test(flag));
  const wins = win ? [id, "rival-1-won"] : [];
  expect(mine).toEqual([`chose-${yours}`, "rival-1-fought", ...wins, "rival-1-professor"]);
  expect(game.party.map(({ species }) => species)).toEqual([yours]);
  expect(game.party).toEqual(game.party.map(healed));
  const prize = 16 * rivalOf(yours).team[0].level;
  expect(game.money).toBe(win ? 3000 + prize : 3000);
  const [heard, others] = win ? [OUTCOMES.won, OUTCOMES.lost] : [OUTCOMES.lost, OUTCOMES.won];
  expect(said.slice(-7)).toEqual([...heard, PATCH, BYE, WEST, ASK, PACKET]);
  for (const line of others) expect(said).not.toContain(line);
  expect(said.filter((line) => line === ASK)).toHaveLength(1);
  expect([keyOf(game.at), keyOf(game.safe)]).toEqual([keyOf(from.at), keyOf(lab(6, 3))]);
  expect(wayOut(game.world, game.at, () => false)).toBe(true);
  reopen();

  expect(game.world.people[LAB].map((who) => who.id)).toEqual(["professor"]);
  // Where Tam would see you.
  Object.assign(game, { at: lab(8, 3), dir: "right" });
  wait(1000);
  expect([game.free, game.a]).toEqual([true, ""]);
  const professor = () => talk(from.at, from.dir)[0];
  expect([professor(), professor()]).toEqual([AGAIN, AGAIN]);
  const mom = () => talk({ zone: "flyleaf-home", x: 2, y: 3 }, "left")[0];
  expect([mom(), mom()]).toEqual([
    win
      ? "You and Tam battled already? That was quick."
      : "Tam won this one? You were brave to try, Posy.",
    "Take care, Posy.",
  ]);
  Object.assign(game, { at: { zone: "flyleaf", x: 1, y: 15 }, dir: "left" });
  game.hold("left");
  wait(800);
  expect(game.at.zone).toBe("fold1");
});

test("the healer is no trouble with nobody, and the lab is the safe place after a loss", () => {
  const counter: Place = { zone: "flyleaf-healing", x: 4, y: 5 };
  toProfessor(seeded(7), { at: counter, dir: "up" });
  listen(() => game.pressA());
  // While it goes dark.
  wait(2000);
  expect(listen(() => game.pressA()).at(-1)).toBe("All better. Take care out there.");
  expect([game.free, game.party, game.safe]).toEqual([true, [], counter]);
  reopen();

  Object.assign(game, TALKS[0]);
  game.pressA();
  playOn(1, false, () => {});
  expect(game.world.flags.has("rival-1-won")).toBe(false);
  expect([keyOf(game.at), keyOf(game.safe)]).toEqual([keyOf(TALKS[0].at), keyOf(lab(6, 3))]);
  expect(game.party).toEqual(game.party.map(healed));
  reopen();
});

test("before the choice, Tam waits and doesn't battle", () => {
  toProfessor(seeded(7), TALKS[0]);
  game.screens = [];
  game.cutscene = null;
  expect(talk(lab(8, 3), "right")).toEqual(["After you, Posy. I can wait. Just this once."]);
});

test("a game from before the opening finds only the professor, with no scene", () => {
  Object.assign(game, { at: lab(6, 3), dir: "up" });
  wait(1000);
  expect(game.world.people[LAB].map((who) => who.id)).toEqual(["professor"]);
  expect(talk(lab(6, 3), "up")).toEqual([
    ASK,
    "She lives on Fold 2, and has a packet for me. Please get it.",
  ]);
  expect(talk(lab(6, 3), "up")).toEqual([
    AGAIN,
    "Her hut is on Fold 2, north of Jotterby. Go west first.",
  ]);
  // The papermaker's part, by hand, and then the way back in.
  game.world.flags.add("packet-got");
  gather(game.world, game.when, game.at);
  expect(inLab()).toEqual(["professor", "glim"]);
  expect(deliver()).toEqual(delivery(NAME, "Oakub"));
  expect([talk(lab(6, 3), "up"), talk(lab(6, 3), "up")]).toEqual([[NEXT], [NEXT]]);
  expect([game.bag.get("crumb-tin"), game.world.flags.has("packet-given")]).toEqual([1, true]);
  reopen();
});

const inLab = () => game.world.people[LAB].map(({ id }) => id);
/** Everything said on giving the packet. */
const delivery = (name: string, creature: string, badge = false) => [
  `My paper, ${name}! And it’s not even bent.`,
  "Take this Crumb Tin. One of your team can hold it.",
  "You got a Crumb Tin.",
  `Wow, it looks like your ${creature} has already`,
  "gained some experience.",
  ...(badge
    ? []
    : [
        "You should try the gym in Gusset. You’re ready for it.",
        "That’s my gym! I was only here to see my old friend.",
        `I’ll go and unlock it. Come and find me, ${name}!`,
      ]),
  "Say goodbye to your mom before you go.",
];
/** Gives the packet, to the end of the talk. Nobody shares a tile, and they face each other. */
function deliver() {
  // A press right after a battle is not heard.
  wait(300);
  Object.assign(game, TALKS[0]);
  game.pressA();
  const { said } = playOn(0, true, () => {
    const { top, at } = game;
    const people = game.world.people[LAB];
    const all = [at, ...people.map((who) => lab(...who.at))].map(keyOf);
    expect(new Set(all).size).toBe(all.length);
    if (top?.kind !== "say" || !top.lines().join(" ").startsWith("That’s my gym!")) return;
    const glim = people.find(({ id }) => id === "glim")!;
    const [x, y] = glim.at;
    expect([game.dir, glim.dir]).toEqual([facing(at, lab(x, y)), facing(lab(x, y), at)]);
  });
  expect([game.free, game.dir, keyOf(game.at)]).toEqual([true, "up", keyOf(lab(6, 3))]);
  expect([game.bag.get("crumb-tin"), game.world.flags.has("packet-given")]).toEqual([1, true]);
  expect(inLab()).toEqual(["professor"]);
  reopen();
  return said;
}
/** Opens a save with these flags. */
function open(flags: Flag[], at: Place, party = [create("oakub", 5, () => 0.5)]) {
  game = new Game(true, undefined, undefined, undefined, undefined, undefined, seeded(LUCKY));
  for (const flag of flags) game.world.flags.add(flag);
  const { state, repairs } = read({ ...toSave(game), at, party, safe: lab(6, 3), dir: "up" });
  expect(repairs).toEqual([]);
  game.load(state);
}

const CHOSE: Flag[] = ["new-game", "chose-oakub", "rival-1-fought"];
const STAGES: [string, Flag[], string][] = [
  ["before the choice", ["new-game"], "Come in, {name}! Your bag has five capsules in it."],
  ["won", [...CHOSE, "rival-1-won"], AGAIN],
  ["lost, not talked to", CHOSE, LOST],
  ["lost, talked to", [...CHOSE, "rival-1-professor"], AGAIN],
  ["an old save", [], ASK],
  ["an old save, asked", ["rival-1-professor"], AGAIN],
  ["no new-game or choice, won", ["rival-1-fought", "rival-1-won"], AGAIN],
  ["no new-game or choice, lost", ["rival-1-fought"], LOST],
];
test.each(STAGES)("the professor’s errand: %s", (_, flags, first) => {
  const opens = (more: Flag[]) => {
    const facts = { flags: new Set([...flags, ...more]), when: "day" as const };
    const [step] = talkTo(ZONES[LAB].people.professor, facts, "professor").filter(
      ({ do: does }) => does === "say",
    );
    return step.do === "say" && step.says[0].join(" ");
  };
  const waiting = first.startsWith("Come in");
  expect(opens([])).toBe(first);
  expect(opens(["packet-got"])).toBe(waiting ? first : "My paper, {name}! And it’s not even bent.");
  expect(opens(["packet-got", "packet-given"])).toBe(waiting ? first : NEXT);
  // A badge changes nothing until the errand is done. Then nobody is sent to a gym they have beaten.
  const badges: Flag[][] = [["badge-1"], ["badge-1", "badge-2"]];
  for (const had of badges) {
    for (const errand of [[], ["packet-got"]] as Flag[][])
      expect(opens([...errand, ...had])).toBe(opens(errand));
    expect(opens(["packet-got", "packet-given", ...had])).toBe(
      waiting ? first : "A badge looks good on you. I tell everyone we’ve met.",
    );
  }
});

const EDITED: [string, Place][] = [
  ["entering", { zone: "flyleaf", x: 15, y: 7 }],
  ["on the mat", lab(4, 8)],
  ["where Tam goes", lab(4, 7)],
  ["on Tam's tile", lab(9, 3)],
];
test.each(EDITED)("chosen but not fought, with no health, %s: healed, then the battle", (_, at) => {
  const random = seeded(LUCKY);
  game = new Game(true, undefined, undefined, undefined, undefined, undefined, random);
  game.world.flags.add("new-game").add("chose-oakub");
  game.party = [{ ...create("oakub", 5, random), hp: 0 }];
  const { state, repairs } = read({ ...toSave(game), at, dir: "up" });
  expect(repairs).toEqual(["healed the party"]);
  game.load(state);
  if (at.zone !== LAB) {
    game.hold("up");
    wait(400);
    game.hold(null);
  }
  const { said } = playOn(0, true, () => {});
  expect(said).toContain("Rival Tam wants to battle!");
  expect([game.at.zone, game.world.flags.has("rival-1-won")]).toEqual([LAB, true]);
  expect(game.world.people[LAB].map((who) => who.id)).toEqual(["professor"]);
  reopen();
});

test.each(STARTERS)("%s: the rival has the better type", (yours) => {
  const [{ who }] = rivalOf(yours).team;
  expect(effectiveness(SPECIES[who].types[0], SPECIES[yours].types)).toBe(2);
});

const FOUGHT: Flag[] = [...CHOSE, "rival-1-won"];
const ASKED: Flag[] = [...FOUGHT, "rival-1-professor"];
/** Each row of who is where, and whether Glim is in the lab. */
const VISITS: [string, Flag[], boolean][] = [
  ["not asked yet", FOUGHT, false],
  ["asked", ASKED, true],
  ["with the packet", [...ASKED, "packet-got"], true],
  ["with only the packet", ["packet-got"], true],
  ["packet given", [...ASKED, "packet-got", "packet-given"], false],
  ["badge 1", [...ASKED, "badge-1"], false],
  ["badge 1, with the packet", [...ASKED, "packet-got", "badge-1"], false],
  ["badge 1, packet given", [...ASKED, "packet-got", "packet-given", "badge-1"], false],
];
/** From outside the lab's door. */
function walkIn() {
  Object.assign(game, { at: { zone: "flyleaf", x: 15, y: 7 }, dir: "up" });
  game.hold("up");
  wait(400);
  game.hold(null);
  wait(400);
  expect([game.at.zone, game.free]).toEqual([LAB, true]);
}

test.each(VISITS)("Glim in the lab, %s", (_, flags, there) => {
  open(flags, { zone: "flyleaf", x: 15, y: 7 });
  walkIn();
  expect(inLab()).toEqual(there ? ["professor", "glim"] : ["professor"]);
  if (!there) return;
  expect(game.world.people[LAB][1]).toMatchObject({ at: [4, 3], dir: "right" });
  expect(talk(lab(5, 3), "left")).toEqual([
    "I’m Glim. Professor Linen and I go back a long way.",
    "My gym in Gusset is locked until I’m done visiting.",
  ]);
});

test.each([
  ...STARTERS.map((yours) => ({ yours, name: undefined })),
  { yours: STARTERS[0], name: "Bo" },
])("giving the packet with $yours, called $name", ({ yours, name }) => {
  const party = [{ ...create(yours, 6, () => 0.5), ...(name && { name }) }];
  const flags = ASKED.map((flag) => (flag === "chose-oakub" ? (`chose-${yours}` as Flag) : flag));
  open([...flags, "packet-got"], lab(6, 3), party);
  expect(deliver()).toEqual(delivery(NAME, name ?? SPECIES[yours].name));
  expect(talk(lab(6, 3), "up")).toEqual([NEXT]);
  // Out by the mat, and back.
  Object.assign(game, { at: lab(4, 8), dir: "down" });
  game.hold("down");
  wait(400);
  game.hold(null);
  wait(400);
  expect(game.at.zone).toBe("flyleaf");
  walkIn();
  expect(inLab()).toEqual(["professor"]);
});

test("giving the packet with badge 1 already, nobody speaks of the gym", () => {
  open([...ASKED, "badge-1", "packet-got"], lab(6, 3));
  expect(deliver()).toEqual(delivery(NAME, "Oakub", true));
});

test("an old save with only the packet hears it all", () => {
  open(["packet-got"], lab(6, 3));
  expect(deliver()).toEqual(delivery(NAME, "Oakub"));
});

test("a save where Glim stands opens, with a way out", () => {
  for (const flags of [ASKED, [...ASKED, "packet-got"]] as Flag[][]) {
    open(flags, lab(4, 3));
    expect(inLab()).toEqual(["professor", "glim"]);
    expect(game.world.people[LAB][1].at).not.toEqual([4, 3]);
    expect([game.free, wayOut(game.world, game.at, () => false)]).toEqual([true, true]);
    if (flags.includes("packet-got")) expect(deliver()).toEqual(delivery(NAME, "Oakub"));
  }
});

test.each(VISITS)("losing anywhere in the lab, %s, wakes you where you can go on", (_, flags) => {
  const empty = { ...newWorld(), people: {} };
  const tiles = ZONES[LAB].rows.flatMap((row, y) => row.split("").map((_, x) => lab(x, y)));
  const spots = tiles.filter((at) => canStand(empty, at) && keyOf(at) !== keyOf(lab(6, 2)));
  expect(spots.length).toBeGreaterThan(20);
  for (const at of spots) {
    open(flags, at, [{ ...create("oakub", 5, () => 0.5), hp: 1 }]);
    game["startBattle"]([create("oakub", 50, () => 0.5)], () => {});
    const { said } = playOn(0, false, () => {});
    expect(said).toContain("You hurry back to safety.");
    expect([game.free, keyOf(game.at)]).toEqual([true, keyOf(lab(6, 3))]);
    expect(wayOut(game.world, game.at, () => false)).toBe(true);
    if (flags.includes("packet-got") && !flags.includes("packet-given"))
      expect(deliver()).toEqual(delivery(NAME, "Oakub", flags.includes("badge-1")));
    else reopen();
  }
});
