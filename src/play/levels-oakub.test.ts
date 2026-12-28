import { expect, test } from "vite-plus/test";
import { levelProblems } from "./levels";

test("oakub gets past every forced battle without grinding", () => {
  expect(levelProblems("oakub")).toEqual([]);
}, 300_000);
