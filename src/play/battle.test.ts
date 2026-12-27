import { expect, test } from "vite-plus/test";
import { create } from "../creatures/creature";
import { MOVES } from "../creatures/moves";
import { expAt } from "../creatures/rules";
import { SPECIES } from "../creatures/species";
import { STATUSES, TYPES } from "../creatures/types";
import {
  arrange,
  backdropAt,
  barWidth,
  battle,
  choiceBox,
  CHOICES,
  FRAME,
  sample,
  show,
  TAG_ROW,
  tagOf,
  TAGS,
  type BattleState,
  type Room,
} from "./battle";
import { canWrite, measure } from "./lettering";
import { rowBox, type Box } from "./panel";

/** The least there is, then two phones, each upright and sideways. With the height of a move. */
const ROOMS: [Room, rowH: number][] = [
  [FRAME, 11],
  [{ w: 168, h: 362, x: 4, y: 160, right: 0 }, 19],
  [{ w: 317, h: 147, x: 78, y: 3, right: 73 }, 11],
  [{ w: 160, h: 284, x: 0, y: 84, right: 0 }, 19],
  [{ w: 284, h: 160, x: 62, y: 16, right: 80 }, 12],
];

function* sweep(): Generator<Room> {
  for (let w = 160; w <= 400; w += 3)
    for (let h = 144; h <= 420; h += 3)
      for (const y of new Set([0, Math.floor((h - 144) / 2), h - 144]))
        for (const right of new Set([0, 40, 73, 80, w - 160]))
          yield { w, h, x: Math.floor((w - 160) / 2), y, right };
}

/** How many pixels two boxes share, across and down. */
const shared = (a: Box, b: Box) =>
  [0, 1].map((i) => Math.min(a[i] + a[i + 2], b[i] + b[i + 2]) - Math.max(a[i], b[i]));

/**
 * Pairs that may overlap. The moves and their info replace what the bottom panel says. Four rows
 * need a panel 10px taller than the lowest, so until it is, the moves rise over your creature's waist.
 */
const over = (room: Room): Record<string, number> => ({
  "bottom moves": Infinity,
  "bottom info": Infinity,
  "moves mate": Math.max(0, 10 - room.y),
});

function faults(room: Room) {
  const { moves, ...rest } = arrange(room);
  const { bottom, info, mate, matePanel, foe, foePanel } = rest;
  const boxes = Object.entries({
    bottom,
    moves: moves.panel,
    info,
    mate,
    matePanel,
    foe,
    foePanel,
  });
  const found: string[] = [];
  boxes.forEach(([name, box], i) => {
    const [x, y, w, h] = box;
    if (x < -room.x || y < -room.y || x + w > room.w - room.x || y + h > room.h - room.y)
      found.push(`${name} is off the canvas`);
    for (const [other, its] of boxes.slice(i + 1)) {
      const [across, down] = shared(box, its);
      if (across > 0 && down > (over(room)[`${name} ${other}`] ?? 0))
        found.push(`${name} on ${other}`);
    }
  });
  // On a nearly square screen there is no room to clear A and B.
  if (room.right <= room.w - 160 && bottom[0] + bottom[2] > room.w - room.x - room.right)
    found.push("bottom is under A and B");
  return found.map((fault) => `${fault}: ${JSON.stringify(room)}`);
}

test.each(ROOMS)("everything has its place in %o", (room, rowH) => {
  expect(faults(room)).toEqual([]);
  expect(arrange(room).moves.rowH).toBe(rowH);
});

test("everything has its place at any size", () => {
  const found: string[] = [];
  for (const room of sweep()) found.push(...faults(room));
  expect(found.slice(0, 5)).toEqual([]);
});

test("all four moves and choices are inside their panels, and apart", () => {
  for (const [room] of ROOMS) {
    const layout = arrange(room);
    const { moves, bottom } = layout;
    const rows = [0, 1, 2, 3].map((i) => rowBox(moves, 4, 0, i)!);
    // Two moves take the first two places.
    expect([0, 1].map((i) => rowBox(moves, 2, 1, i))).toEqual(rows.slice(0, 2));
    const choices = CHOICES.map((_, i) => choiceBox(layout, i));
    for (const [boxes, [x, y, w, h]] of [
      [rows, moves.panel],
      [choices, bottom],
    ] as const)
      boxes.forEach((box, i) => {
        expect(box[0]).toBeGreaterThanOrEqual(x + 3);
        expect(box[1]).toBeGreaterThan(y);
        // Not on the panel's shadow.
        expect(box[0] + box[2]).toBeLessThanOrEqual(x + w - 2);
        expect(box[1] + box[3]).toBeLessThan(y + h - 2);
        for (const other of boxes.slice(i + 1))
          expect(Math.min(...shared(box, other))).toBeLessThanOrEqual(0);
      });
  }
});

/** What a panel has inside: 6 on the left with its edge, 4 on the right with its shadow. */
const inside = ([, , w]: Box) => w - 10;
/** A label starts this far into its row, after the cursor. */
const CURSOR = 9;

test("every name fits", () => {
  const layout = arrange(FRAME);
  for (const { name } of Object.values(SPECIES)) {
    for (const panel of [layout.matePanel, layout.foePanel])
      expect(measure(`${name} L100`), name).toBeLessThanOrEqual(inside(panel));
    // The words start 10 into the panel, as in dialog.
    const end = layout.bottom[0] + 10 + measure(`${name} do?`);
    expect(end, name).toBeLessThanOrEqual(choiceBox(layout, 0)[0]);
  }
  for (const { name } of Object.values(MOVES))
    expect(CURSOR + measure(name), name).toBeLessThanOrEqual(layout.moves.area[2]);
  for (const type of TYPES) {
    const name = type[0].toUpperCase() + type.slice(1);
    expect(measure(name), name).toBeLessThanOrEqual(inside(layout.info));
  }
  CHOICES.forEach((name, i) =>
    expect(CURSOR + measure(name), name).toBeLessThanOrEqual(choiceBox(layout, i)[2]),
  );
});

test("every tag clears the health numbers", () => {
  // From the left of the row to where the widest numbers start.
  const free = arrange(FRAME).matePanel[2] - 18 - measure("714/714");
  for (const status of [undefined, ...STATUSES])
    for (const confused of [false, true]) {
      const tag = tagOf({ status, confused });
      expect(canWrite(tag), tag).toBe(true);
      expect(measure(tag), tag).toBeLessThan(free);
    }
  expect(tagOf({ status: "paralysis", confused: true })).toBe(`${TAGS.paralysis} ?`);
  expect(tagOf({ confused: true })).toBe("?");
});

test("the foe’s panel with a tag stays off your creature", () => {
  for (const room of [...ROOMS.map(([room]) => room), ...sweep()]) {
    const { foePanel, mate } = arrange(room);
    expect(foePanel[1] + foePanel[3] + TAG_ROW).toBeLessThanOrEqual(mate[1]);
  }
});

test("the background suits the place", () => {
  expect(backdropAt("valley", false)).toBe("field");
  expect(backdropAt("valley", true)).toBe("water");
  expect(backdropAt("cave", false)).toBe("cave");
  expect(backdropAt("cave", true)).toBe("water");
  expect(backdropAt("room", false)).toBe("indoors");
  expect(backdropAt("fold1", false)).toBe("field");
});

test("a creature as its panel shows it", () => {
  const oakub = create("oakub", 5, () => 0.5);
  const max = oakub.hp;
  oakub.hp = 7;
  expect(show(oakub)).toEqual({
    species: "oakub",
    name: "Oakub",
    level: 5,
    gender: "male",
    hp: 7,
    max,
    exp: 0,
  });

  oakub.status = { kind: "sleep", turns: 2 };
  expect(show(oakub).status).toBe("sleep");

  const { curve } = SPECIES.oakub;
  oakub.exp = (expAt(curve, 5) + expAt(curve, 6)) / 2;
  expect(show(oakub).exp).toBe(0.5);
  expect(show(create("oakub", 100, () => 0.5)).exp).toBe(1);
});

test("a bar shows any health at all, and looks full only when it is", () => {
  expect(barWidth(0, 714, 48)).toBe(0);
  expect(barWidth(0.2, 714, 48)).toBe(1);
  expect(barWidth(1, 714, 48)).toBe(1);
  expect(barWidth(357, 714, 48)).toBe(24);
  expect(barWidth(713, 714, 48)).toBe(47);
  expect(barWidth(714, 714, 48)).toBe(48);
});

const NOW = { hero: "girl", place: "field", when: "day" } as const;

function open(room = FRAME) {
  const state: BattleState = {
    ...NOW,
    mate: show(create("oakub", 5, () => 0.5)),
    foe: show(create("wickling", 5, () => 0.5)),
    ask: { kind: "choices", at: 0 },
  };
  const heard: (number | "back")[] = [];
  const screen = battle(
    { state, pick: (at) => heard.push(at), back: () => heard.push("back") },
    () => room,
    () => 0,
  );
  const askMoves = (count: number) => {
    const move = { id: create("oakub", 5, () => 0.5).moves[0].id, uses: 3 };
    state.ask = { kind: "moves", moves: Array.from({ length: count }, () => move), at: 0 };
  };
  return { state, heard, screen, askMoves };
}

test("the arrows move in the choices and go round the moves", () => {
  const { state, screen, askMoves } = open();
  const go = (...dirs: Parameters<NonNullable<typeof screen.move>>[0][]) =>
    dirs.map((dir) => {
      screen.move!(dir);
      return state.ask!.at;
    });
  expect(go("right", "down", "left", "up")).toEqual([1, 3, 2, 0]);
  // Holding a direction repeats it, so it must stay put at the edge.
  expect(go("left", "up", "down", "down", "right", "right")).toEqual([0, 0, 2, 2, 3, 3]);
  askMoves(3);
  expect(go("down", "right", "left", "down", "down", "up")).toEqual([1, 1, 1, 2, 0, 2]);
  askMoves(1);
  expect(go("down", "up")).toEqual([0, 0]);
});

test.each(ROOMS)("a tap in each box picks that one in %o", (room) => {
  const { state, heard, screen, askMoves } = open(room);
  const tapAll = (boxes: Box[]) => {
    heard.length = 0;
    for (const [x, y, w, h] of boxes)
      for (const [px, py] of [
        [x, y],
        [x + w - 1, y + h - 1],
      ])
        screen
          .taps()
          .find(([[l, t, r, b]]) => px >= l && px < l + r && py >= t && py < t + b)![1]();
    expect(heard).toEqual(boxes.flatMap((_, i) => [i, i]));
    expect(state.ask!.at).toBe(boxes.length - 1);
  };
  const layout = arrange(room);
  tapAll(CHOICES.map((_, i) => choiceBox(layout, i)));
  askMoves(4);
  tapAll([0, 1, 2, 3].map((i) => rowBox(layout.moves, 4, 0, i)!));
});

test("a double tap on Fight doesn’t pick a move, but the A button can", () => {
  let now = 0;
  const { state, askMoves } = open();
  const picked: string[] = [];
  const screen = battle(
    {
      state,
      pick: (at) => {
        picked.push(`${state.ask!.kind} ${at}`);
        if (state.ask!.kind === "choices") askMoves(4);
      },
      back: () => {},
    },
    () => FRAME,
    () => now,
  );
  const tap = () => screen.taps()[0][1]();
  tap();
  now = 299;
  tap();
  expect(picked).toEqual(["choices 0"]);
  screen.ok();
  expect(picked).toEqual(["choices 0", "moves 0"]);
  now = 300;
  tap();
  expect(picked).toEqual(["choices 0", "moves 0", "moves 0"]);
});

test("back works from the moves only, and nothing does while a turn plays", () => {
  const { state, heard, screen, askMoves } = open();
  screen.back();
  expect([screen.a, screen.b, heard]).toEqual(["Pick", "", []]);
  askMoves(1);
  screen.back();
  expect([screen.a, screen.b, heard]).toEqual(["Pick", "Back", ["back"]]);
  state.ask = null;
  screen.ok();
  screen.back();
  expect([screen.a, screen.b, screen.move, screen.taps(), heard.length]).toEqual([
    "",
    "",
    undefined,
    [],
    1,
  ]);
  expect(screen.kind === "battle" && screen.spoken()).toBeNull();
});

test("a battle is read out", () => {
  const { state, screen, askMoves } = open();
  const spoken = () => screen.kind === "battle" && screen.spoken();
  state.mate = { ...state.mate!, hp: 6.2, max: 20 };
  state.foe = { ...state.foe!, hp: 9, max: 19 };
  const both = "Your Oakub, level 5, 7 of 20 health. Opposing Wickling, level 5, 9 of 19 health.";
  expect(spoken()).toBe(`${both} Fight.`);
  askMoves(2);
  const { name, type, uses } = MOVES[create("oakub", 5, () => 0.5).moves[0].id];
  expect(spoken()).toBe(`${both} ${name}, ${type}, 3 of ${uses} uses.`);
});

test("a creature with a name is called by it, even while it looks like another", () => {
  const { state, screen } = open();
  const moss = { ...create("oakub", 5, () => 0.5), name: "Moss" };
  state.mate = { ...show(moss), looks: "wickling" };
  expect(state.mate.name).toBe("Moss");
  expect(screen.kind === "battle" && screen.spoken()).toMatch(/^Your Moss, .* Opposing Wickling, /);
});

test("ailments are read out", () => {
  const { state, screen } = open();
  state.mate = { ...state.mate!, hp: 7, max: 20, status: "paralysis", confused: true };
  state.foe = { ...state.foe!, hp: 9, max: 19, status: "sleep" };
  expect(screen.kind === "battle" && screen.spoken()).toBe(
    "Your Oakub, level 5, 7 of 20 health, numb, confused. Opposing Wickling, level 5, 9 of 19 health, asleep. Fight.",
  );
});

test("a battle from a link", () => {
  const seen = (name: string) => {
    const found = sample(name, NOW);
    return found && [found.you.species, found.foe.species, ...Object.values(found.look)];
  };
  expect(seen("oakub")).toEqual(["oakub", "wickling", "field", "day", "girl"]);
  expect(seen("wickling")).toEqual(["wickling", "stillet", "field", "day", "girl"]);
  expect(seen("stillet")).toEqual(["stillet", "oakub", "field", "day", "girl"]);
  expect(seen("bruinut.stillet.cave.night")).toEqual([
    "bruinut",
    "stillet",
    "cave",
    "night",
    "girl",
  ]);
  expect(seen("boy")).toEqual(["oakub", "wickling", "field", "day", "boy"]);
  for (const bad of ["nobody", "constructor", "oakub.nobody", "oakub.boy", "oakub.oakub.moon"])
    expect(seen(bad), bad).toBeNull();
  expect(seen("oakub.oakub.field.noon")).toBeNull();
});

test("every creature can be on either side of a linked battle, at full health", () => {
  for (const id of Object.keys(SPECIES)) {
    const { you, foe } = sample(`${id}.${id}`, NOW)!;
    for (const { species, level, hp } of [you, foe].map(show))
      expect([species, level, hp]).toEqual([id, 5, show(you).max]);
  }
});
