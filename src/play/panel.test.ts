import { beforeEach, expect, test } from "vite-plus/test";
import { Game } from "./game";
import { LINE_HEIGHT, measure, wrap } from "./lettering";
import { drawList, rowBox, type Box, type ListFrame } from "./panel";
import { list, SAVE_TEXT, saveFrame } from "./screens";

const FRAME: ListFrame = { panel: [2, 1, 156, 110], area: [8, 6, 144, 100], rowH: 13 };
const [LEFT, TOP, WIDTH, HEIGHT] = FRAME.area;

let game: Game;
let picked: number[];
let closed: number[];
beforeEach(() => {
  game = new Game();
  picked = [];
  closed = [];
});

function open(count: number, start?: number) {
  const rows = Array.from({ length: count }, (_, i) => ({
    label: `Row ${i}`,
    help: "",
    go: () => picked.push(i),
  }));
  const screen = list(FRAME, rows, (at) => closed.push(at), start);
  if (screen.kind !== "list") throw new Error("not a list");
  game.screens.push(screen);
  return screen;
}
const press = (dir: "up" | "down" | "left" | "right") => {
  game.hold(dir);
  game.hold(null);
};
/** Every rectangle a list paints. */
function painted(count: number, at: number, over?: Box) {
  const rects: number[][] = [];
  const rows = Array.from({ length: count }, () => ({ label: "Row", value: () => "10" }));
  const pen = { fillStyle: "", fillRect: (...rect: number[]) => void rects.push(rect) };
  drawList(pen, FRAME, rows, at, over);
  return rects;
}

test("wrap breaks at spaces, and inside a word only if it must", () => {
  expect(wrap("Your creatures.", 140)).toEqual(["Your creatures."]);
  expect(wrap("one two three", measure("one two"))).toEqual(["one two", "three"]);
  expect(wrap("a mmmm b", measure("mm"))).toEqual(["a", "mm", "mm", "b"]);
  expect(wrap("mm", 1)).toEqual(["m", "m"]);
  expect(wrap("", 140)).toEqual([""]);
});

test("a long list keeps the picked row in view, inside its area", () => {
  const screen = open(20);
  for (let at = 0; at < 20; at++) {
    expect(screen.at()).toBe(at);
    expect(rowBox(FRAME, 20, at, at)).not.toBeNull();
    const boxes = Array.from({ length: 20 }, (_, i) => rowBox(FRAME, 20, at, i)).filter(
      (box) => box !== null,
    );
    expect(boxes.length).toBe(7);
    for (const [x, y, w, h] of boxes) {
      expect([x, w]).toEqual([LEFT, WIDTH]);
      expect(y).toBeGreaterThanOrEqual(TOP);
      expect(y + h).toBeLessThanOrEqual(TOP + HEIGHT);
    }
    press("down");
  }
  expect(screen.at()).toBe(0);
});

test("a message on top never cuts a row in half", () => {
  const [panel, whole] = [painted(0, 0).length, painted(7, 0)];
  for (let y = 0; y < 90; y++) {
    const over: Box = [2, y, 156, 38];
    const letters = painted(7, 0, over).slice(panel);
    for (const [, top, , h] of letters) expect(top + h <= y || top >= y + 38, `${y}`).toBe(true);
    expect(letters.length).toBeLessThan(whole.length - panel);
    expect(letters.length).toBeGreaterThan(0);
  }
});

test("arrows show only where more rows lie", () => {
  const up = [LEFT + WIDTH - 7, TOP + 3, 7, 1];
  const down = [LEFT + WIDTH - 7, TOP + HEIGHT - 4, 7, 1];
  const shown = (count: number, at: number) => {
    const rects = painted(count, at);
    return [up, down].map((mark) => rects.some((rect) => rect.join() === mark.join()));
  };
  expect(shown(7, 3)).toEqual([false, false]);
  expect(shown(20, 0)).toEqual([false, true]);
  expect(shown(20, 10)).toEqual([true, true]);
  expect(shown(20, 19)).toEqual([true, false]);
});

test("a tap picks the row that is drawn there", () => {
  const screen = open(20, 10);
  const [x, y] = rowBox(FRAME, 20, 10, 12)!;
  expect(game.tap(x + 5, y + 5)).toBe(true);
  expect([picked, screen.at()]).toEqual([[12], 12]);
});

const top = (screen: ReturnType<typeof open>) =>
  screen.rows.findIndex((_, i) => rowBox(FRAME, screen.rows.length, screen.at(), i));

test("a finger scrolls a long list by whole rows, and both ends stop", () => {
  const screen = open(100, 50);
  const first = top(screen);
  expect(game.drag(50, 90, true)).toBe(true);
  game.drag(50, 90 - 5 * 13, false);
  expect([top(screen), screen.scrolled?.()]).toEqual([first + 5, true]);
  game.drag(50, 90, false);
  expect([top(screen), screen.scrolled?.()]).toEqual([first, true]);
  game.drag(50, 9000, false);
  expect(top(screen)).toBe(0);
  game.drag(50, -9000, false);
  expect(top(screen)).toBe(93);
  // Pulling at an end moves nothing, but isn't a tap.
  game.drag(50, 50, true);
  game.drag(50, 10, false);
  expect([top(screen), screen.scrolled?.()]).toEqual([93, true]);
  expect(picked).toEqual([]);
});

test("a finger that hardly moves can still tap, and leaves the cursor alone", () => {
  const screen = open(100);
  expect(screen.scrolled?.()).toBe(true);
  game.drag(50, 50, true);
  game.drag(50, 45, false);
  expect([screen.scrolled?.(), screen.at()]).toEqual([false, 0]);
  game.tap(50, 45);
  expect([picked, screen.scrolled?.()]).toEqual([[3], true]);
});

test("a sideways swipe of more than half a row is no tap", () => {
  const screen = open(100);
  for (const [x, scrolled] of [
    [56, false],
    [43, true],
    [57, true],
  ] as const) {
    game.drag(50, 50, true);
    game.drag(x, 50, false);
    // Coming back doesn't make it a tap again.
    game.drag(50, 50, false);
    expect([screen.scrolled?.(), screen.at()]).toEqual([scrolled, 0]);
  }
});

test("a finger can't take hold of a short list, or outside the panel", () => {
  const short = open(7);
  expect([game.drag(50, 50, true), short.scrolled?.()]).toEqual([false, true]);
  press("right");
  expect(short.at()).toBe(0);
  const long = open(100);
  expect([game.drag(50, 130, true), long.scrolled?.()]).toEqual([false, true]);
  expect([game.drag(50, 50, false), long.at()]).toEqual([false, 0]);
});

test("a drag lets go when a screen opens or closes under it", () => {
  const under = open(100);
  game.drag(50, 50, true);
  game.pressA();
  const over = open(100);
  expect([game.drag(50, 10, false), over.scrolled?.()]).toEqual([false, true]);
  game.drag(50, 50, true);
  game.close(over);
  expect([game.drag(50, 10, false), under.scrolled?.()]).toEqual([false, true]);
  expect([over.at(), under.at()]).toEqual([0, 0]);
});

test("left and right move a long list by a screenful, and stop at the ends", () => {
  const screen = open(20);
  const seen = (["right", "right", "right", "left", "left", "left"] as const).map((dir) => {
    press(dir);
    return screen.at();
  });
  expect(seen).toEqual([7, 14, 19, 12, 5, 0]);
});

test("up from the first row goes to the last", () => {
  const screen = open(20);
  press("up");
  expect(screen.at()).toBe(19);
  game.pressA();
  game.pressB();
  expect([picked, closed]).toEqual([[19], [19]]);
});

test("an empty list survives everything", () => {
  const screen = open(0);
  press("up");
  press("down");
  game.pressA();
  expect(game.tap(LEFT + 5, TOP + 5)).toBe(false);
  game.pressB();
  expect([screen.at(), picked, closed]).toEqual([0, [], [0]]);
  // Only the panel itself.
  expect(painted(0, 0).length).toBe(3);
});

test("the save panel has room for its rows, with any message below them", () => {
  for (const count of [2, 3]) {
    const frame = saveFrame(count);
    for (let i = 0; i < count; i++) {
      const [, y, , h] = rowBox(frame, count, 0, i)!;
      expect(y + h).toBeLessThanOrEqual(78);
    }
  }
  const [, top, , height] = saveFrame(3).panel;
  for (const text of Object.values(SAVE_TEXT))
    expect(78 + (wrap(text, 140).length - 1) * 11 + LINE_HEIGHT).toBeLessThanOrEqual(top + height);
});
