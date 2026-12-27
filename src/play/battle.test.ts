import { expect, test } from "vite-plus/test";
import { create } from "../creatures/creature";
import { MOVES } from "../creatures/moves";
import { expAt } from "../creatures/rules";
import { SPECIES } from "../creatures/species";
import { TYPES } from "../creatures/types";
import {
  arrange,
  backdropAt,
  barWidth,
  choiceBox,
  CHOICES,
  FRAME,
  show,
  type Room,
} from "./battle";
import { measure } from "./lettering";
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

test("the background suits the place", () => {
  expect(backdropAt("valley", false)).toBe("field");
  expect(backdropAt("valley", true)).toBe("water");
  expect(backdropAt("cave", false)).toBe("cave");
  expect(backdropAt("room", false)).toBe("indoors");
});

test("a creature as its panel shows it", () => {
  const oakub = create("oakub", 5, () => 0.5);
  const max = oakub.hp;
  oakub.hp = 7;
  expect(show(oakub)).toEqual({ species: "oakub", level: 5, gender: "male", hp: 7, max, exp: 0 });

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
