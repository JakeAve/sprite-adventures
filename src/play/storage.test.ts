import { beforeEach, describe, expect, test } from "vite-plus/test";
import { EGG_STEPS } from "../creatures/breeding";
import { create, statsOf, type Creature } from "../creatures/creature";
import type { SpeciesId } from "../creatures/species";
import { ZONES } from "../map/zones";
import { BOX } from "./boxes";
import { Game } from "./game";
import { canWrite, measure, wrap } from "./lettering";
import { cellBox } from "./naming";
import { rowBox } from "./panel";
import { read, toSave } from "./save";
import { openBoxes } from "./storage";
import { eggHelp } from "./team";

const NO = "Someone in your team must be able to fight.";

let game: Game;
let all: Creature[];
const make = (species: SpeciesId, name: string, hp?: number): Creature => {
  const creature = { ...create(species, 5, () => 0.5), name };
  return hp === undefined ? creature : { ...creature, hp };
};
function start(party: Creature[], kept: Creature[]) {
  game = new Game(true);
  Object.assign(game, { party, kept });
  all = [...party, ...kept];
  openBoxes(game);
}
const many = (count: number, letter: string) =>
  Array.from({ length: count }, (_, i) => make("nibbin", `${letter}${i}`));

const wait = () => game.tick(300);
function top() {
  const { top } = game;
  if (top?.kind !== "list") throw new Error(`${top?.kind} is open`);
  return top;
}
const rows = () => top().rows.map(({ label, value }) => (value ? `${label} ${value()}` : label));
const labels = () => top().rows.map(({ label }) => label);
const picked = () => labels()[top().at()];
/** Closes a message, and gives what it said. */
const said = () => {
  if (game.top?.kind !== "say") throw new Error(`${game.top?.kind} is open`);
  const lines = game.top.lines();
  expect(lines.length).toBeLessThanOrEqual(2);
  for (const line of lines) expect([canWrite(line), measure(line) <= 139]).toEqual([true, true]);
  game.pressA();
  return lines.join(" ");
};
const names = (list: Creature[]) => list.map(({ name }) => name);

/** The same creatures, each once, and a save that opens with nothing to put right. */
function whole(gone: Creature[] = []) {
  const now = [...game.party, ...game.kept];
  expect(now.length).toBe(all.length - gone.length);
  expect(new Set(now)).toEqual(new Set(all.filter((one) => !gone.includes(one))));
  for (const one of now) expect(all.includes(one)).toBe(true);
  const { state, repairs } = read(JSON.parse(JSON.stringify(toSave(game))));
  expect(repairs).toEqual([]);
  expect([state.party, state.kept, state.boxes]).toEqual([game.party, game.kept, game.boxes]);
}

const steer = (label: string) => {
  const to = labels().indexOf(label);
  if (to < 0) throw new Error(`no ${label} in ${labels().join()}`);
  while (top().at() !== to) {
    game.hold("down");
    game.hold(null);
  }
};
const byKeys = (label: string) => {
  wait();
  steer(label);
  game.pressA();
};
const byTaps = (label: string) => {
  wait();
  const { frame, at } = top();
  const i = labels().indexOf(label);
  // One out of view is scrolled to first.
  if (!rowBox(frame, labels().length, at(), i)) steer(label);
  const [x, y, w, h] = rowBox(frame, labels().length, at(), i)!;
  expect(game.tap(x + w / 2, y + h / 2)).toBe(true);
};

describe.each([
  ["keys", byKeys],
  ["taps", byTaps],
])("by %s", (how, pick) => {
  beforeEach(() =>
    start([make("oakub", "Moss"), make("wickling", "Ash")], [make("stillet", "Tess")]),
  );

  test("with nobody in the team, it says so and stays where it was", () => {
    start([], []);
    pick("Your team");
    expect(said()).toBe("You have no creatures yet.");
    expect([rows(), picked()]).toEqual([["Your team 0/6", "Box 1 0/20"], "Your team"]);
  });

  test("one is put away, and goes to the last box", () => {
    expect(rows()).toEqual(["Your team 2/6", "Box 1 1/20"]);
    pick("Your team");
    expect(rows()).toEqual(["Moss L5", "Ash L5"]);
    pick("Moss");
    expect(labels()).toEqual(["Put in a box", "Moves", "Details", "Release"]);
    pick("Put in a box");
    expect(said()).toBe("Moss went to Box 1.");
    expect([labels(), names(game.kept)]).toEqual([["Ash"], ["Tess", "Moss"]]);
    whole();
    game.pressB();
    expect([rows(), picked()]).toEqual([["Your team 1/6", "Box 1 2/20"], "Your team"]);
    game.pressB();
    expect(game.screens).toEqual([]);
  });

  test("one is taken out", () => {
    pick("Box 1");
    pick("Tess");
    expect(labels()).toEqual(["Take with you", "Moves", "Details", "Release"]);
    pick("Take with you");
    expect(said()).toBe("Tess joined your team.");
    expect([labels(), names(game.party)]).toEqual([["Name this box"], ["Moss", "Ash", "Tess"]]);
    whole();
  });

  test("with a full team two trade places, also from the second box", () => {
    start(many(6, "a"), many(43, "k"));
    expect(rows()).toEqual(["Your team 6/6", "Box 1 20/20", "Box 2 20/20", "Box 3 3/20"]);
    pick("Box 2");
    expect([labels().length, labels()[0]]).toEqual([21, "k20"]);
    pick("k37");
    pick("Swap");
    expect([labels(), game.a]).toEqual([names(game.party), "Swap"]);
    expect(top().rows[2].help).toBe("Swap with k37.");
    game.pressB();
    expect([picked(), game.party[2]]).toEqual(["Swap", all[2]]);
    pick("Swap");
    pick("a2");
    expect(said()).toBe("k37 joined your team.");
    expect([game.party[2], game.kept[37]]).toEqual([all[6 + 37], all[2]]);
    expect(picked()).toBe("a2");
    whole();
  });

  test("the last who can fight stays, whatever is tried", () => {
    start([make("oakub", "Moss"), make("wickling", "Ash", 0)], [make("stillet", "Tess", 0)]);
    pick("Your team");
    expect(top().rows.map(({ help }) => help)).toEqual(["Grass.", "Fainted."]);
    pick("Moss");
    for (const row of ["Put in a box", "Release"]) {
      pick(row);
      expect(said()).toBe(NO);
      expect(picked()).toBe(row);
      whole();
    }
    expect(names(game.party)).toEqual(["Moss", "Ash"]);

    start(
      [make("oakub", "Moss"), ...many(5, "a").map((one) => ({ ...one, hp: 0 }))],
      [make("stillet", "Tess", 0)],
    );
    pick("Box 1");
    pick("Tess");
    pick("Swap");
    pick("Moss");
    expect(said()).toBe(NO);
    expect([game.a, picked()]).toEqual(["Swap", "Moss"]);
    pick("a0");
    expect(said()).toBe("Tess joined your team.");
    whole();
  });

  test.each(["Your team", "Box 1"])("one in %s is released only after a yes", (place) => {
    const one = place === "Box 1" ? "Tess" : "Moss";
    const gone = all.find(({ name }) => name === one)!;
    pick(place);
    pick(one);
    pick("Release");
    expect(labels()).toEqual(["Go back", `Release ${one}`]);
    expect(picked()).toBe("Go back");
    game.pressB();
    expect(picked()).toBe("Release");
    whole();
    pick("Release");
    pick("Go back");
    expect(picked()).toBe("Release");
    whole();
    pick("Release");
    // Too soon to have been read.
    steer(`Release ${one}`);
    game.pressA();
    whole();
    pick(`Release ${one}`);
    expect(said()).toBe(`You released ${one}.`);
    expect(labels()).not.toContain(one);
    whole([gone]);
    expect(toSave(game).caught).toContain(gone.species);
    game.pressB();
    game.pressB();
    expect(game.screens).toEqual([]);
  });

  test("what a released one holds goes back in the bag, if there is room", () => {
    start([make("oakub", "Moss"), { ...make("wickling", "Ash"), held: "dried-plum" }], []);
    game.bag = new Map([["dried-plum", 999]]);
    pick("Your team");
    pick("Ash");
    pick("Release");
    expect(said()).toBe("Your bag has no room for Dried Plum.");
    whole();
    game.bag = new Map();
    pick("Release");
    pick("Go back");
    expect(game.bag.size).toBe(0);
    pick("Release");
    pick("Release Ash");
    expect(said()).toBe("You took back Dried Plum.");
    expect(said()).toBe("You released Ash.");
    expect([names(game.party), game.bag]).toEqual([["Moss"], new Map([["dried-plum", 1]])]);
  });

  test("a box is named, and skipping keeps the name", () => {
    /** The cells of the naming screen: H, i, then Done. */
    const enter = (cell: number) => {
      wait();
      const { top } = game;
      if (top?.kind !== "name") throw new Error("not naming");
      if (how === "taps") {
        const [x, y] = cellBox(cell);
        game.tap(x + 9, y + 9);
        return;
      }
      for (; cell === 31 ? top.at() !== cell : top.at() >> 3 !== cell >> 3;) top.move!("down");
      for (; top.at() !== cell;) top.move!("right");
      game.pressA();
    };
    pick("Box 1");
    pick("Name this box");
    for (const cell of [7, 8, 31]) enter(cell);
    expect([game.boxes, picked()]).toEqual([["Hi"], "Name this box"]);
    whole();
    pick("Name this box");
    expect(game.top?.kind === "name" && game.top.ask).toBe("Name Hi?");
    wait();
    game.pressB();
    expect([game.boxes, picked()]).toEqual([["Hi"], "Name this box"]);
    game.pressB();
    expect([rows(), picked()]).toEqual([["Your team 2/6", "Hi 1/20"], "Hi"]);
    pick("Your team");
    pick("Moss");
    pick("Put in a box");
    expect(said()).toBe("Moss went to Hi.");
  });
});

test("filling a box adds one, and emptying it takes that away", () => {
  start(many(2, "a"), many(BOX - 1, "k"));
  byKeys("Your team");
  byKeys("a0");
  byKeys("Put in a box");
  expect(said()).toBe("a0 went to Box 1.");
  game.pressB();
  expect(rows()).toEqual(["Your team 1/6", "Box 1 20/20", "Box 2 0/20"]);
  byKeys("Box 2");
  expect(labels()).toEqual(["Name this box"]);
  game.pressB();
  byKeys("Box 1");
  byKeys("a0");
  byKeys("Take with you");
  said();
  expect(picked()).toBe("Name this box");
  game.pressB();
  expect(rows()).toEqual(["Your team 2/6", "Box 1 19/20"]);
  whole();
});

test("Moves and Details open and close again", () => {
  start(many(1, "a"), []);
  byKeys("Your team");
  byKeys("a0");
  for (const row of ["Moves", "Details"]) {
    byKeys(row);
    expect(game.a).toBe("");
    game.pressB();
    expect(picked()).toBe(row);
  }
});

test("the screen in the healing house opens the boxes", () => {
  game = new Game(true);
  const [x, y] = ZONES["flyleaf-healing"].signs.find(({ opens }) => opens === "boxes")!.at;
  game.at = { zone: "flyleaf-healing", x, y: y + 1 };
  game.dir = "up";
  expect(game.a).toBe("Read");
  game.pressA();
  expect(said()).toBe("A computer. It looks after creatures you leave here.");
  expect(labels()).toEqual(["Your team", "Box 1"]);
});

test("everything fits, with the longest names", () => {
  const name = "Mmmaaaaaaa";
  const long = (): Creature => {
    const one = { ...create("oakub", 100, () => 0.999), name };
    return { ...one, hp: statsOf(one).hp, status: { kind: "sleep", turns: 2 } };
  };
  const fits = () => {
    const { frame, rows } = top();
    const room = frame.area[2] - (rows.length * frame.rowH > frame.area[3] ? 10 : 0);
    for (const { label, value, help } of rows) {
      const across = 9 + measure(label) + (value ? 3 + measure(value()) : 0);
      expect(across, label).toBeLessThanOrEqual(room);
      expect(wrap(help, 136).length, help).toBeLessThanOrEqual(2);
      expect(canWrite(label + (value?.() ?? "") + help), label).toBe(true);
    }
  };
  const go = (at: number) => {
    wait();
    fits();
    byKeys(labels()[at]);
  };
  for (const team of [5, 6]) {
    start(Array.from({ length: team }, long), Array.from({ length: 21 }, long));
    game.boxes = [name, name];
    game.pressB();
    openBoxes(game);
    go(1);
    go(0);
    go(0);
    if (team === 6) go(0);
    said();
    go(0);
    go(3);
    go(1);
    said();
    game.pressB();
    go(0);
    go(0);
    go(0);
    said();
    fits();
  }
});

describe("an egg", () => {
  // These differ in all they could give away, and must look the same.
  const eggs = (["oakub", "wickling"] as const).map((species, i): Creature => ({
    ...create(species, 1 + i * 30, () => 0.1 + i * 0.8),
    hp: 0,
    egg: EGG_STEPS,
    ...(i ? { name: "Tess", held: "whetstone" } : {}),
  }));
  const shown = () => top().rows.map(({ label, value, help }) => [label, value?.(), help]);

  test("only moves between the team and the boxes, and gives nothing away", () => {
    const seen = eggs.map((egg) => {
      const all: unknown[] = [];
      const look = () => all.push(shown());
      start([make("oakub", "Moss"), egg], []);
      const [moss] = game.party;
      byKeys("Your team");
      look();
      byKeys("Egg");
      look();
      expect(labels()).toEqual(["Put in a box"]);
      byKeys("Put in a box");
      expect(said()).toBe("The egg went to Box 1.");
      expect([game.party, game.kept]).toEqual([[moss], [egg]]);
      game.pressB();
      byKeys("Box 1");
      look();
      byKeys("Egg");
      look();
      expect(labels()).toEqual(["Take with you"]);
      byKeys("Take with you");
      expect(said()).toBe("The egg joined your team.");
      expect([game.party, game.kept]).toEqual([[moss, egg], []]);

      const team = many(6, "a");
      start(team, [egg]);
      byKeys("Box 1");
      byKeys("Egg");
      look();
      expect(labels()).toEqual(["Swap"]);
      byKeys("Swap");
      look();
      expect(top().rows[2].help).toBe("Swap with the egg.");
      byKeys("a2");
      expect(said()).toBe("The egg joined your team.");
      expect([game.party, game.kept]).toEqual([team.with(2, egg), [team[2]]]);
      return all;
    });
    expect(seen[0]).toEqual(seen[1]);
    expect((seen[0][0] as unknown[])[1]).toEqual(["Egg", undefined, eggHelp(eggs[0])]);
  });

  test("changes places with one in a box", () => {
    const team = [...many(5, "a"), eggs[0]];
    const tess = make("stillet", "Tess");
    start(team, [tess]);
    byKeys("Box 1");
    byKeys("Tess");
    byKeys("Swap");
    expect(shown()[5]).toEqual(["Egg", undefined, "Swap with Tess."]);
    byKeys("Egg");
    expect(said()).toBe("Tess joined your team.");
    expect([game.party, game.kept]).toEqual([team.with(5, tess), [eggs[0]]]);
  });

  test("doesn’t count as someone who can fight", () => {
    start([make("oakub", "Moss"), eggs[0]], []);
    byKeys("Your team");
    byKeys("Moss");
    for (const row of ["Put in a box", "Release"]) {
      byKeys(row);
      expect(said()).toBe(NO);
    }
    expect([game.party, game.kept]).toEqual([all, []]);

    const down = many(4, "a").map((one) => ({ ...one, hp: 0 }));
    start([make("oakub", "Moss"), ...down, down[0]], [eggs[0]]);
    byKeys("Box 1");
    byKeys("Egg");
    byKeys("Swap");
    byKeys("Moss");
    expect(said()).toBe(NO);
    expect([...game.party, ...game.kept]).toEqual(all);
  });
});
