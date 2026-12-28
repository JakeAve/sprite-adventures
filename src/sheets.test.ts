import { afterEach, expect, test, vi } from "vite-plus/test";
import { grade, partGrade } from "./map/draw";
import { loadSheet, NAMES, recolour } from "./sheets";

afterEach(() => vi.unstubAllGlobals());

test.each(["morning", "day", "night"] as const)("each kind takes its own shift: %s", (when) => {
  for (const colour of ["#a4dc7c", "#ffdc78", "#22304c"]) {
    expect(recolour("tiles", colour, when)).toBe(grade(colour, when));
    expect(recolour("people", colour, when)).toBe(partGrade(colour, when));
    expect(recolour("creatures", colour, when)).toBe(colour);
  }
});

test("lamplight stays bright on tiles, and still shifts on people", () => {
  for (const when of ["morning", "night"] as const) {
    expect(recolour("tiles", "#fff0b0", when)).toBe("#fff0b0");
    expect(recolour("people", "#fff0b0", when)).toBe(partGrade("#fff0b0", when));
    expect(partGrade("#fff0b0", when)).not.toBe("#fff0b0");
  }
});

test("a sheet is asked for once, and again only after a failure", async () => {
  expect(NAMES.people).toContain("boy");
  const request = vi.fn(async () => new Response(null, { status: 404 }));
  vi.stubGlobal("fetch", request);
  const first = loadSheet("people", "boy");
  expect(loadSheet("people", "boy")).toBe(first);
  await expect(first).rejects.toThrow("404");
  expect(request).toHaveBeenCalledTimes(1);
  await expect(loadSheet("people", "boy")).rejects.toThrow("404");
  expect(request).toHaveBeenCalledTimes(2);
  await expect(loadSheet("people", "nobody")).rejects.toThrow("people/nobody");
  expect(request).toHaveBeenCalledTimes(2);
});
