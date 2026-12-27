import { expect, test } from "vite-plus/test";
import { Game } from "./game";
import { SLIDER } from "./screens";
import { Slide } from "./slide";

test("a slide sets the direction and a rest keeps it", () => {
  const slide = new Slide(100, 100);
  expect([slide.to(105, 100), slide.dir]).toEqual([false, null]);
  expect([slide.to(115, 102), slide.dir]).toEqual([true, "right"]);
  expect([slide.to(118, 104), slide.dir]).toEqual([false, "right"]);
});

test("only the latest movement counts, however far the thumb has gone", () => {
  const slide = new Slide(100, 100);
  for (let x = 110; x <= 300; x += 10) slide.to(x, 100);
  slide.to(285, 100);
  expect(slide.dir).toBe("left");
  slide.to(286, 85);
  expect(slide.dir).toBe("up");
});

test("a near diagonal keeps the direction already held", () => {
  const slide = new Slide(0, 0);
  slide.to(20, 0);
  slide.to(35, 17);
  expect(slide.dir).toBe("right");
});

test("the options change the settings and stay in range", () => {
  const game = new Game();
  expect(game.settings.full).toBe(true);
  game.pressMenu();
  for (let i = 0; i < 6; i++) {
    game.hold("down");
    game.hold(null);
  }
  game.pressA();
  expect(game.top?.kind).toBe("options");
  game.pressA();
  expect(game.settings.full).toBe(false);
  game.hold("right");
  for (let i = 0; i < 100; i++) game.tick(10);
  game.hold(null);
  expect(game.settings.full).toBe(false);

  const [x, y, w] = SLIDER;
  expect(game.drag(x + w / 2, y + 2, true)).toBe(true);
  expect(game.settings.buttons).toBe(60);
  game.drag(-500, 0, false);
  expect(game.settings.buttons).toBe(15);
  game.hold("left");
  game.hold(null);
  expect(game.settings.buttons).toBe(15);
  game.hold("right");
  game.hold(null);
  expect(game.settings.buttons).toBe(20);
  game.pressB();
  expect(game.top?.kind).toBe("menu");
  expect(game.drag(x, y, true)).toBe(false);
});
