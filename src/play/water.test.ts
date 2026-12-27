import { expect, test } from "vite-plus/test";
import { newWorld } from "../map/rules";
import type { Game } from "./game";
import { drawCalming, drawWater } from "./water";

test("calming a whirlpool starts on the frame the ambient swirl was showing", () => {
  const at = { zone: "valley" as const, x: 23, y: 7 };
  let pixels: string[] = [];
  const ctx = {
    fillStyle: "",
    fillRect(x: number, y: number) {
      if (x >= 368 && x < 384 && y >= 112 && y < 128) pixels.push(`${x},${y},${this.fillStyle}`);
    },
  };
  const canvas = ctx as unknown as CanvasRenderingContext2D;
  const world = newWorld();
  const game = { clock: 12345, calm: false, at, world } as unknown as Game;

  drawWater(canvas, game, "day", [360, 100, 40, 40]);
  const ambient = pixels;
  expect(ambient.length).toBeGreaterThan(0);

  world.cleared.add("valley,23,7");
  pixels = [];
  drawWater(canvas, game, "day", [360, 100, 40, 40]);
  drawCalming(canvas, { kind: "whirl", at, spent: 0 }, "day");
  expect(pixels).toEqual(ambient);
});
