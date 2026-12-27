import { expect, test } from "vite-plus/test";
import { timeAt } from "./clock";

test.each([
  [0, 0, "night"],
  [4, 59, "night"],
  [5, 0, "morning"],
  [9, 59, "morning"],
  [10, 0, "day"],
  [18, 59, "day"],
  [19, 0, "night"],
])("%i:%i is %s", (hour, minute, when) => {
  expect(timeAt(new Date(2026, 11, 27, hour, minute))).toBe(when);
});
