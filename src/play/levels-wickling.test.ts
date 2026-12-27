import { expect, test } from "vite-plus/test";
import { levelProblems } from "./levels";

test("wickling gets past every forced battle without grinding", () => {
  expect(levelProblems("wickling")).toEqual([]);
}, 300_000);
