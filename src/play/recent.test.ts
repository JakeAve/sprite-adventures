import { beforeEach, expect, test, vi } from "vite-plus/test";
import { Game } from "./game";
import { keep, recent } from "./recent";
import { toSave } from "./save";

const stored = new Map<string, string>();
beforeEach(() => {
  stored.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
  });
});

test("Continue comes back from the last copy kept", () => {
  expect(recent()).toBeNull();
  const game = new Game();
  game.at = { zone: "valley", x: 9, y: 9 };
  keep(toSave(game));
  expect(recent()?.at).toEqual(game.at);
});

test("Continue is at the time given", () => {
  keep({ ...toSave(new Game()), when: "night" });
  expect(recent()?.when).toBe("night");
  expect(recent("day")?.when).toBe("day");
});

test("a bad copy, or no storage, just means no Continue", () => {
  stored.set("sprite-adventures:recent", "{nonsense");
  expect(recent()).toBeNull();
  vi.stubGlobal("localStorage", undefined);
  expect(recent()).toBeNull();
  expect(() => keep(toSave(new Game()))).not.toThrow();
});
