import { expect, test } from "vite-plus/test";
import { Game } from "./game";
import { sliderBox } from "./screens";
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

  const press = (dir: "up" | "down" | "left" | "right") => {
    game.hold(dir);
    game.hold(null);
  };
  const keys = ["buttons", "music", "sound"] as const;
  keys.forEach((key, i) => {
    const least = key === "buttons" ? 15 : 0;
    const [x, y, w] = sliderBox(i + 1);
    const others = () => keys.filter((k) => k !== key).map((k) => game.settings[k]);
    const before = others();
    expect(game.drag(x + w / 2, y + 2, true)).toBe(true);
    expect(game.settings[key]).toBe(key === "buttons" ? 60 : 50);
    // Straying over another row keeps hold of the first.
    game.drag(-500, sliderBox(((i + 1) % 3) + 1)[1], false);
    expect(game.settings[key]).toBe(least);
    press("left");
    expect(game.settings[key]).toBe(least);
    press("right");
    expect(game.settings[key]).toBe(least + 5);
    game.drag(500, 0, false);
    press("right");
    expect(game.settings[key]).toBe(100);
    press("left");
    expect(game.settings[key]).toBe(95);
    expect(others()).toEqual(before);
  });

  // Down from the last row is the first, and up from the first is the last.
  press("down");
  expect(game.a).toBe("Switch");
  press("up");
  press("left");
  expect(game.settings.sound).toBe(90);

  game.pressB();
  expect(game.top?.kind).toBe("menu");
  expect(game.drag(...(sliderBox(1).slice(0, 2) as [number, number]), true)).toBe(false);
});
