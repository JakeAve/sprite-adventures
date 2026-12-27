import { expect, test } from "vite-plus/test";
import { LAST_STRAW } from "../battle/move";
import { MOVES } from "../creatures/moves";
import { TYPES } from "../creatures/types";
import { arrange, FRAME, type Room } from "./battle";
import type { Box } from "./panel";
import { drawLook, lasts, lookOf, LOOKS, type Look } from "./move-looks";

const PHONE: Room = { w: 168, h: 362, x: 4, y: 160, right: 0 };
const NAMED = LOOKS.map((look) => [`${look.type} ${look.way}`, look] as const);

/** The canvas with only the look on it, and how many of its pixels that covers. */
function paint(look: Look, room: Room, atFoe: boolean, ms: number, calm: boolean) {
  const { mate, foe } = arrange(room);
  const picture = new Uint32Array(room.w * room.h);
  let size = 0;
  let sound = true;
  const pen = {
    fillStyle: "",
    fillRect(...[x, y, w, h]: Box) {
      sound &&= [x, y, w, h].every(Number.isInteger) && /^#[0-9a-f]{6}$/.test(pen.fillStyle);
      const colour = parseInt(pen.fillStyle.slice(1), 16) + 1;
      const [left, top] = [x + room.x, y + room.y];
      for (let j = Math.max(0, top); j < Math.min(room.h, top + h); j++)
        for (let i = Math.max(0, left); i < Math.min(room.w, left + w); i++) {
          if (!picture[j * room.w + i]) size++;
          picture[j * room.w + i] = colour;
        }
    },
  };
  drawLook(pen, look, atFoe ? mate : foe, atFoe ? foe : mate, ms, calm);
  expect(sound).toBe(true);
  return { picture, size };
}

test("every move has a look, and they use every type and every way", () => {
  for (const move of [...Object.values(MOVES), LAST_STRAW])
    expect(LOOKS).toContainEqual(lookOf(move));
  expect(new Set(LOOKS.map(({ type }) => type))).toEqual(new Set(TYPES));
  expect(new Set(LOOKS.map(({ way }) => way)).size).toBe(6);
});

test.each([
  ["button-bop", "hit"],
  ["squeezebox", "send"],
  ["soft-blanket", "settle"],
  ["candle-drip", "settle"],
  ["tucked-hem", "rise"],
  ["borrowed-shape", "rise"],
  ["storm-shutters", "shield"],
  ["broth-bowl", "heal"],
] as const)("%s: %s", (move, way) => {
  expect(lookOf(MOVES[move]).way).toBe(way);
});

test.each(NAMED)("%s plays both ways, ends and never flashes", (_, look) => {
  for (const room of [FRAME, PHONE])
    for (const atFoe of [true, false]) {
      const ends = lasts(look, false);
      expect(ends).toBeLessThanOrEqual(700);
      expect(paint(look, room, atFoe, ends / 2, false).size).toBeGreaterThan(100);
      expect(paint(look, room, atFoe, ends, false).size).toBe(0);

      // A change of a third of its largest size counts. Back and forth more than twice is a flash.
      const sizes: number[] = [];
      for (let ms = 0; ms <= ends; ms += 10) sizes.push(paint(look, room, atFoe, ms, false).size);
      const most = Math.max(...sizes);
      expect(most).toBeLessThan((160 * 144) / 4);
      let [turns, up, edge] = [0, true, 0];
      for (const size of sizes) {
        if (up ? size > edge : size < edge) edge = size;
        else if (Math.abs(size - edge) > most / 3) [turns, up, edge] = [turns + 1, !up, size];
      }
      expect(turns).toBeLessThanOrEqual(2);
    }
});

test.each(NAMED)("%s holds still when calm", (_, look) => {
  const first = paint(look, FRAME, true, 0, true);
  const ends = lasts(look, true);
  expect(ends).toBeLessThanOrEqual(700);
  expect(first.size).toBeGreaterThan(100);
  expect(paint(look, FRAME, true, ends - 1, true).picture).toEqual(first.picture);
  expect(paint(look, FRAME, true, ends, true).size).toBe(0);
});
