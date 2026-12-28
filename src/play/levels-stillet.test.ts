import { expect, test } from "vite-plus/test";
import { levelProblems } from "./levels";

test("stillet gets past every forced battle without grinding", () => {
  expect(levelProblems("stillet")).toEqual([]);
}, 300_000);
