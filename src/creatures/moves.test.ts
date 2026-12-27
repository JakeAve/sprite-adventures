import { expect, test } from "vite-plus/test";
import { canWrite } from "../play/lettering";
import { MOVES, type MoveId } from "./moves";
import { MOVES_A } from "./moves-a";
import { MOVES_B } from "./moves-b";
import { TYPES, type BattleMove, type Type } from "./types";

const moves = Object.entries<BattleMove>(MOVES);

test("120 moves, none lost in the join", () => {
  const halves = [...Object.keys(MOVES_A), ...Object.keys(MOVES_B)];
  expect(new Set(halves).size).toBe(halves.length);
  expect(Object.keys(MOVES)).toEqual(halves);
  expect(halves).toHaveLength(120);
  expect(new Set(moves.map(([, move]) => move.name)).size).toBe(120);
});

test("a move's extras can be read by its id", () => {
  const ids = Object.keys(MOVES) as MoveId[];
  const first = ids.filter((id) => MOVES[id].first).map((id) => MOVES[id].type);
  expect(first.sort()).toEqual(["dark", "electric", "fighting", "normal", "normal"]);
});

test("each type has its share", () => {
  const share: Record<Type, number> = {
    normal: 14,
    fire: 6,
    water: 6,
    grass: 7,
    electric: 7,
    ice: 6,
    fighting: 7,
    poison: 6,
    ground: 6,
    flying: 7,
    psychic: 7,
    bug: 7,
    rock: 7,
    ghost: 7,
    dragon: 7,
    dark: 7,
    steel: 6,
  };
  const count = (type: Type) => moves.filter(([, move]) => move.type === type).length;
  expect(Object.fromEntries(TYPES.map((type) => [type, count(type)]))).toEqual(share);
});

test.each(moves)("%s is well formed", (id, move) => {
  expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
  expect(id).toBe(move.name.toLowerCase().replaceAll(" ", "-"));
  expect(move.name.length).toBeLessThanOrEqual(14);
  expect(move.text.length).toBeLessThanOrEqual(60);
  expect(canWrite(move.name + move.text)).toBe(true);

  if (move.kind === "support") expect(move.power).toBeNull();
  else expect(move.power).toBeGreaterThan(0);
  if (move.accuracy !== null) {
    expect(move.accuracy).toBeGreaterThanOrEqual(75);
    expect(move.accuracy).toBeLessThanOrEqual(100);
  }
  expect(Number.isInteger(move.uses)).toBe(true);
  expect(move.uses).toBeGreaterThanOrEqual(5);
  expect(move.uses).toBeLessThanOrEqual(40);
  for (const effect of move.effects ?? []) {
    if (!("chance" in effect)) continue;
    expect(effect.chance).toBeGreaterThan(0);
    expect(effect.chance).toBeLessThanOrEqual(100);
  }
});
