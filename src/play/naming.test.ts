import { beforeEach, expect, test } from "vite-plus/test";
import type { Dir } from "../map/rules";
import { isName, measure } from "./lettering";
import { cellBox, drawNaming, naming } from "./naming";
import type { Screen } from "./screens";

const CELLS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ-’ ".split("").concat("Aa", "Delete", "Done");

let screen: Screen & { kind: "name" };
let given: (string | null)[];
let now: number;
function open() {
  given = [];
  now = 0;
  const made = naming(
    "Name it?",
    (name) => given.push(name),
    () => now,
  );
  if (made.kind !== "name") throw new Error("not a naming screen");
  screen = made;
  now = 300;
}
beforeEach(open);

const type = (...keys: string[]) => keys.map((key) => screen.type(key));
const tap = (cell: string) => {
  const [x, y] = cellBox(CELLS.indexOf(cell));
  const hit = screen
    .taps()
    .find(([[l, t, w, h]]) => x + 9 >= l && x + 9 < l + w && y + 9 >= t && y + 9 < t + h);
  hit![1]();
};
/** Walks the cursor to a cell and picks it. */
const steer = (cell: string) => {
  const to = CELLS.indexOf(cell);
  const go = (dir: Dir, there: () => boolean) => {
    for (let i = 0; i < 8 && !there(); i++) screen.move!(dir);
  };
  if (to === 31) go("down", () => screen.at() === to);
  else go("down", () => screen.at() >> 3 === to >> 3);
  go("right", () => screen.at() === to);
  screen.ok();
};

test("characters are added as typed, and the cursor goes to Done", () => {
  expect(type(..."Wasdzxm 12".split(""))).not.toContain(false);
  expect(screen.name()).toBe("Wasdzxm 12");
  expect(CELLS[screen.at()]).toBe("Done");
  screen.ok();
  expect(given).toEqual(["Wasdzxm 12"]);
});

test("arrows, Enter, Tab and other named keys are left to the game", () => {
  for (const key of ["ArrowUp", "ArrowLeft", "Enter", "Tab", "F5", "Dead"])
    expect(screen.type(key), key).toBe(false);
  expect(screen.name()).toBe("");
});

test("Shift, backtick and letters the font lacks do nothing", () => {
  type("a");
  screen.move!("down");
  const at = screen.at();
  expect(type("Shift", "`", "é", "@")).toEqual([true, true, true, true]);
  expect([screen.name(), screen.at(), given]).toEqual(["a", at, []]);
});

test("Backspace deletes, and does nothing with nothing left", () => {
  type("a", "b", "Backspace");
  expect(screen.name()).toBe("a");
  expect(type("Backspace", "Backspace", "Backspace")).toEqual([true, true, true]);
  expect([screen.name(), given]).toEqual(["", []]);
});

test("Escape skips, whatever was typed", () => {
  type("a", "Escape");
  expect(given).toEqual([null]);
});

test("B deletes, then skips, and says which", () => {
  type("a");
  expect(screen.b).toBe("Delete");
  screen.back();
  expect([screen.name(), screen.b, given]).toEqual(["", "Skip", []]);
  screen.back();
  expect(given).toEqual([null]);
});

test("taps, the cursor and typing give the same name", () => {
  for (const use of [tap, steer]) {
    open();
    for (const cell of ["M", "O", " ", "Aa", "J", "Aa", "-", "’", "X", "Delete", "Done"]) use(cell);
    expect(given).toEqual(["Mo J-’"]);
  }
  open();
  // A keyboard has the straight one.
  type(..."Mo J-'".split(""));
  screen.ok();
  expect(given).toEqual(["Mo J-’"]);
});

test("capitals come first, and again once it is empty", () => {
  const seen = [screen.caps()];
  for (const cell of ["M", "O", "Delete", "Delete"]) {
    tap(cell);
    seen.push(screen.caps());
  }
  expect(seen).toEqual([true, false, false, false, true]);
});

test("a letter past the limit isn’t added", () => {
  type(..."MMMMMMMMM".split(""));
  expect(screen.name()).toBe("MMMMMMMM");
  type("a", "i");
  expect(screen.name()).toBe("MMMMMMMMa");
  open();
  type(..."iiiiiiiiiiii".split(""));
  expect(screen.name()).toBe("i".repeat(10));
});

test("a space can only wait at the end, and Done trims it", () => {
  type(" ", "a", " ");
  expect(screen.name()).toBe("a ");
  tap("Done");
  expect(given).toEqual(["a"]);
  expect(isName(given[0])).toBe(true);
});

test("Done without a name gives null", () => {
  type(" ", " ");
  tap("Done");
  expect(given).toEqual([null]);
});

test("done is called once", () => {
  type("a");
  screen.ok();
  screen.ok();
  type("Escape");
  expect(given).toEqual(["a"]);
});

test("the second of a double tap does nothing", () => {
  now = 299;
  tap("A");
  screen.ok();
  screen.back();
  type("z", "Escape");
  expect([screen.name(), given]).toEqual(["", []]);
  now = 300;
  tap("A");
  expect(screen.name()).toBe("A");
});

test("the cursor goes round the edges", () => {
  screen.move!("left");
  expect(screen.at()).toBe(7);
  screen.move!("up");
  expect(CELLS[screen.at()]).toBe("Done");
});

test("OK is under the keys, and Delete is two wide", () => {
  const at = (dir: Dir) => {
    screen.move!(dir);
    return CELLS[screen.at()];
  };
  expect(at("up")).toBe("Done");
  expect([at("left"), at("right")]).toEqual(["Done", "Done"]);
  expect(at("up")).toBe("Delete");
  expect(at("right")).toBe("Y");
  expect(at("left")).toBe("Delete");
  expect(at("down")).toBe("Done");
  expect(cellBox(30)[2]).toBe(cellBox(0)[2] * 2);
});

test("it says the question, the name and the cell", () => {
  expect(screen.spoken()).toBe("Name it? No name yet. A.");
  type("T", "o");
  expect(screen.spoken()).toBe("Name it? To. Done.");
});

test("everything is drawn inside the panel", () => {
  type(..."MMMMMMMMa".split(""));
  expect(measure(screen.name())).toBe(52);
  for (let at = 0; at < 32; at++) {
    screen.move!(at % 8 ? "right" : "down");
    const fillRect = (x: number, y: number, w: number, h: number) => {
      expect([x, y, w, h].every(Number.isInteger)).toBe(true);
      expect(x).toBeGreaterThanOrEqual(2);
      expect(y).toBeGreaterThanOrEqual(1);
      expect(x + w).toBeLessThanOrEqual(158);
      expect(y + h).toBeLessThanOrEqual(142);
    };
    drawNaming({ fillStyle: "", fillRect }, screen);
  }
});
