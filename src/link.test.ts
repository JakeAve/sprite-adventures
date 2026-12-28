import { expect, test } from "vite-plus/test";
import { opens } from "./link";

test.each(["#save=night-lake", "#save=x", "#dev-save=x", "#battle=x", "#nonsense=x"])(
  "%s names something to open",
  (hash) => expect(opens(hash)).toBe(true),
);

test.each(["", "#", "#play", "#map", "#save="])("“%s” doesn’t", (hash) =>
  expect(opens(hash)).toBe(false),
);
