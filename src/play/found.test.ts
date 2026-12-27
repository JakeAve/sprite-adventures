import { expect, test } from "vite-plus/test";
import { create } from "../creatures/creature";
import { SPECIES } from "../creatures/species";
import { foundBy, mark, readFound } from "./found";

const one = (species: "oakub" | "minnet" | "pomlet") => create(species, 5, () => 0.5);

test("what you have is caught, and what is caught is seen", () => {
  const game = {
    seen: new Set(["moonling", "nibbin"]),
    caught: new Set(["toString", "cobblet"]),
    party: [one("minnet"), one("minnet")],
    kept: [one("pomlet")],
  };
  const { seen, caught } = foundBy(game);
  const order = (...ids: string[]) => Object.keys(SPECIES).filter((id) => ids.includes(id));
  expect([...caught]).toEqual([...order("cobblet", "minnet", "pomlet"), "toString"]);
  expect([...seen]).toEqual([
    ...order("cobblet", "minnet", "pomlet", "nibbin"),
    "moonling",
    "toString",
  ]);
  expect([game.seen.size, game.caught.size]).toEqual([2, 2]);
  const again = foundBy({ ...game, seen, caught });
  expect([[...again.seen], [...again.caught]]).toEqual([[...seen], [...caught]]);
});

test("an egg isn’t in the index", () => {
  const egg = { ...one("minnet"), hp: 0, egg: 9 };
  const { seen, caught } = foundBy({
    seen: new Set(),
    caught: new Set(),
    party: [one("oakub"), egg],
    kept: [egg],
  });
  expect([[...seen], [...caught]]).toEqual([["oakub"], ["oakub"]]);
});

test("marks one as seen or caught", () => {
  const game = { seen: new Set<string>(), caught: new Set<string>() };
  mark(game, "minnet", "seen");
  mark(game, "oakub", "caught");
  expect(game).toEqual({ seen: new Set(["minnet"]), caught: new Set(["oakub"]) });
});

test.each<[string, unknown, string[], number]>([
  ["nothing", undefined, [], 0],
  ["null", null, [], 1],
  ["a number", 5, [], 1],
  ["text", "x", [], 1],
  ["an object", {}, [], 1],
  ["ids, one twice", ["minnet", "oakub", "minnet"], ["minnet", "oakub"], 0],
  ["what isn’t text", [1, null, "minnet"], ["minnet"], 2],
  ["ids nobody knows", ["toString", "moonling"], ["toString", "moonling"], 2],
])("reads %s", (_, raw, ids, repairs) => {
  for (const [seen, caught] of [
    [raw, undefined],
    [undefined, raw],
  ]) {
    const got = readFound(seen, caught);
    expect([...got.seen, ...got.caught]).toEqual(ids);
    expect(got[seen === undefined ? "seen" : "caught"].size).toBe(0);
    expect(got.repairs).toHaveLength(repairs);
  }
});
