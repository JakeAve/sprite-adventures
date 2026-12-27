import { expect, test } from "vite-plus/test";
import { create, type Creature } from "../creatures/creature";
import {
  BOX,
  boxCount,
  boxName,
  putAway,
  readBoxes,
  release,
  renamed,
  takeOut,
  type Owned,
} from "./boxes";
import { PARTY_MAX } from "./party";

const well = (): Creature => create("oakub", 5, () => 0.5);
const fainted = (): Creature => ({ ...well(), hp: 0 });
const many = (count: number, make = well) => Array.from({ length: count }, make);

/** By identity: these creatures are all alike, so `toEqual` would miss a copy. */
function expectSame(owned: Owned | null, party: Creature[], kept: Creature[]) {
  expect(owned).not.toBeNull();
  for (const [got, wanted] of [
    [owned!.party, party],
    [owned!.kept, kept],
  ]) {
    expect(got).toHaveLength(wanted.length);
    got.forEach((creature, i) => expect(creature).toBe(wanted[i]));
  }
}

test("no run of moves loses or copies a creature", () => {
  let seed = 1;
  const roll = (below: number) =>
    Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * below);
  /** Sometimes a place that isn't there. */
  const place = (list: unknown[]) =>
    roll(12) ? roll(list.length) : [-1, list.length, 0.5][roll(3)];
  const make = () => (roll(3) ? fainted() : well());
  let owned: Owned = { party: [well(), ...many(5, make)], kept: many(45, make) };
  const tally: Record<string, number> = {};
  for (let i = 0; i < 500; i++) {
    const { party, kept } = owned;
    const before = [[...party], [...kept]];
    const worn = structuredClone(owned);
    const kind = roll(15) ? ["put", "take", "swap"][roll(3)] : "release";
    const from = roll(2) ? "party" : "kept";
    const result =
      kind === "put"
        ? putAway(owned, place(party))
        : kind === "take"
          ? takeOut(owned, place(kept))
          : kind === "swap"
            ? takeOut(owned, place(kept), place(party))
            : release(owned, from, place(owned[from]));

    expectSame(owned, before[0], before[1]);
    expect(owned).toEqual(worn);
    const key = `${kind} ${result ? "done" : "refused"}`;
    tally[key] = (tally[key] ?? 0) + 1;
    if (!result) continue;

    const were = new Set([...party, ...kept]);
    const are = [...result.party, ...result.kept];
    expect(new Set(are).size).toBe(are.length);
    expect(are.every((creature) => were.has(creature))).toBe(true);
    expect(are).toHaveLength(were.size - (kind === "release" ? 1 : 0));
    expect(result.party.length).toBeGreaterThanOrEqual(1);
    expect(result.party.length).toBeLessThanOrEqual(PARTY_MAX);
    expect(result.party.some(({ hp }) => hp > 0)).toBe(true);
    owned = result;
  }
  // Each was both done and refused, or this tested nothing.
  expect(Object.keys(tally)).toHaveLength(8);
});

test("moves go to the end, and a swap trades places", () => {
  const [a, b, c, d] = many(4);
  const owned = { party: [a, b], kept: [c, d] };
  expectSame(putAway(owned, 0), [b], [c, d, a]);
  expectSame(takeOut(owned, 0), [a, b, c], [d]);
  expectSame(takeOut(owned, 1, 0), [d, b], [c, a]);
  expectSame(release(owned, "party", 0), [b], [c, d]);
  expectSame(release(owned, "kept", 0), [a, b], [d]);
});

test("a full team swaps, and takes nobody else", () => {
  const party = many(PARTY_MAX);
  const [one] = many(1);
  expect(takeOut({ party, kept: [one] }, 0)).toBeNull();
  expectSame(takeOut({ party, kept: [one] }, 0, 0), [one, ...party.slice(1)], [party[0]]);
});

test("a team of one stays", () => {
  const owned = { party: [well()], kept: [well()] };
  expect(putAway(owned, 0)).toBeNull();
  expect(release(owned, "party", 0)).toBeNull();
});

test("the last one who can fight only leaves for another who can", () => {
  const [last, other] = many(2);
  const [tired, resting] = many(2, fainted);
  const owned = { party: [last, tired], kept: [resting, other] };
  expect(putAway(owned, 0)).toBeNull();
  expect(release(owned, "party", 0)).toBeNull();
  expect(takeOut(owned, 0, 0)).toBeNull();
  expectSame(takeOut(owned, 1, 0), [other, tired], [resting, last]);
  expectSame(putAway(owned, 1), [last], [resting, other, tired]);
});

test.each([
  [0, 1],
  [19, 1],
  [20, 2],
  [21, 2],
  [40, 3],
])("%i kept fill %i boxes, the last with room", (count, boxes) => {
  const owned = { party: many(2), kept: many(count) };
  expect(boxCount(owned.kept)).toBe(boxes);
  const { kept } = putAway(owned, 0)!;
  expect(kept[count]).toBe(owned.party[0]);
  expect(Math.floor(count / BOX)).toBe(boxes - 1);
  expect(takeOut(owned, count)).toBeNull();
  if (count) expect(takeOut(owned, count - 1)!.party[2]).toBe(owned.kept[count - 1]);
});

test("a box has its name, or its number", () => {
  const names = renamed([], 2, "Damp ones");
  expect(names).toEqual(["", "", "Damp ones"]);
  expect([0, 2, 3].map((box) => boxName(names, box))).toEqual(["Box 1", "Damp ones", "Box 4"]);
  expect(renamed(names, 0, "Old")).toEqual(["Old", "", "Damp ones"]);
  expect(names[0]).toBe("");
});

test.each<[string, unknown, string[], number]>([
  ["none", undefined, [], 0],
  ["null", null, [], 1],
  ["text", "x", [], 1],
  ["an object", {}, [], 1],
  ["good names, past the last box too", ["", "Moss", "", "Far"], ["", "Moss", "", "Far"], 0],
  ["bad names", [1, null, "Moss", " x", "far too long a name"], ["", "", "Moss", "", ""], 4],
])("box names from a file: %s", (_, raw, boxes, repairs) => {
  const got = readBoxes(raw);
  expect(got.boxes).toEqual(boxes);
  expect(got.repairs).toHaveLength(repairs);
  expect(readBoxes(got.boxes)).toEqual({ boxes, repairs: [] });
});
