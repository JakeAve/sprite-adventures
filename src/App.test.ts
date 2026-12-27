import { expect, test } from "vite-plus/test";

// Alone in this file, so nothing has loaded before it: modules that import each other in a circle
// can break the app and still pass their own tests.
test("the app loads", async () => {
  expect(await import("./App.svelte")).toHaveProperty("default");
}, 20_000);
