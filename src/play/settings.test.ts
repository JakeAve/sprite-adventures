import { afterEach, expect, test, vi } from "vite-plus/test";
import { loadSettings, newSettings } from "./settings";

const load = (saved: unknown) => {
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(saved) });
  return loadSettings();
};
afterEach(() => vi.unstubAllGlobals());

test("settings from before the volumes keep their values and get the default volumes", () => {
  expect(load({ full: false, buttons: 40 })).toEqual({
    full: false,
    buttons: 40,
    music: 70,
    sound: 100,
  });
});

test("a bad volume loads as the default or in range", () => {
  for (const bad of ["loud", null]) expect(load({ music: bad, sound: bad })).toEqual(newSettings());
  expect(load({ music: -5, sound: 900 })).toMatchObject({ music: 0, sound: 100 });
  expect(load({ music: 900, sound: -5 })).toMatchObject({ music: 100, sound: 0 });
  expect(load({ music: 33, sound: 0 })).toMatchObject({ music: 35, sound: 0 });
});

test("the buttons never fade out completely", () => {
  for (const low of [-5, 0, 14]) expect(load({ buttons: low }).buttons).toBe(15);
});
