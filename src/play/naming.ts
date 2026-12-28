import { INK } from "../map/draw";
import { DIRS } from "../map/rules";
import { canWrite, isName, measure, wrap, write, type Pen } from "./lettering";
import { drawCursor, drawPanel, drawText, PAPER, PICK, type Box } from "./panel";
import type { Screen } from "./screens";

const PANEL: Box = [2, 1, 156, 141];
/** 44 CSS pixels on a phone 390 wide, so a finger can hit one. */
const CELL = 19;
const ACROSS = 8;
/** Rows of letters and keys. OK has a row of its own under them. */
const DOWN = 4;
const TOP = 43;
const WIDEST = 52;

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ-’".split("");
const [SPACE, CASE, DELETE, DONE] = [28, 29, 30, 31];
const SHORT: Record<number, string> = { [CASE]: "Aa" };

const letterAt = (cell: number, caps: boolean) =>
  cell === SPACE ? " " : caps ? LETTERS[cell] : LETTERS[cell]?.toLowerCase();

/** Where a tap counts. Delete takes the place OK left, and OK reaches the bottom of the screen. */
export const cellBox = (cell: number): Box =>
  cell === DONE
    ? [5, TOP + DOWN * CELL, ACROSS * CELL, 144 - TOP - DOWN * CELL]
    : [
        5 + (cell % ACROSS) * CELL,
        TOP + Math.floor(cell / ACROSS) * CELL,
        cell === DELETE ? 2 * CELL : CELL,
        CELL,
      ];

/**
 * Asks for a name, by touch, cursor or typing. `done` gets null for no name, and closes the screen.
 * What is pressed in the first 300ms was meant for whatever opened it.
 */
export function naming(
  ask: string,
  done: (name: string | null) => void,
  clock: () => number = () => performance.now(),
): Screen {
  const opened = clock();
  const early = () => clock() - opened < 300;
  let name = "";
  let caps = true;
  let at = 0;
  let over = false;

  const finish = (result: string | null) => {
    if (over) return;
    over = true;
    done(result);
  };
  const add = (char: string) => {
    // A space needs room for a letter after it. None is narrower than an i.
    if (!isName(name + (char === " " ? " i" : char))) return;
    if (!name) caps = false;
    name += char;
  };
  const remove = () => {
    name = name.slice(0, -1);
    if (!name) caps = true;
  };
  const pick = () => {
    if (early()) return;
    if (at === CASE) caps = !caps;
    else if (at === DELETE) remove();
    else if (at === DONE) finish(name.trim() || null);
    else add(letterAt(at, caps));
  };
  const cell = () => {
    if (at === SPACE) return "Space";
    if (at === CASE) return caps ? "Small letters" : "Capitals";
    if (at === DELETE) return "Delete";
    if (at === DONE) return "Done";
    const letter = letterAt(at, caps);
    return letter === "-" ? "Hyphen" : letter === "’" ? "Apostrophe" : letter;
  };

  return {
    kind: "name",
    ask,
    name: () => name,
    caps: () => caps,
    at: () => at,
    get a() {
      return at === DONE ? "Done" : "Pick";
    },
    get b() {
      return name ? "Delete" : "Skip";
    },
    ok: pick,
    back: () => {
      if (early()) return;
      if (name) remove();
      else finish(null);
    },
    move: (dir) => {
      const [dx, dy] = DIRS[dir];
      const row = at === DONE ? DOWN : Math.floor(at / ACROSS);
      if (dy) {
        const next = (row + dy + DOWN + 1) % (DOWN + 1);
        // Delete is two wide, so it is also what's under the last column.
        at = next === DOWN ? DONE : Math.min(next * ACROSS + (at % ACROSS), DELETE);
      } else if (at !== DONE) {
        const width = row === DOWN - 1 ? ACROSS - 1 : ACROSS;
        at = row * ACROSS + (((at % ACROSS) + dx + width) % width);
      }
    },
    taps: () =>
      Array.from({ length: DONE + 1 }, (_, i) => [
        cellBox(i),
        () => {
          if (early()) return;
          at = i;
          pick();
        },
      ]),
    type: (key) => {
      if (key.length > 1 && !["Backspace", "Escape", "Shift"].includes(key)) return false;
      if (early()) return true;
      const char = key === "'" ? "’" : key;
      if (key === "Backspace") remove();
      else if (key === "Escape") finish(null);
      else if (key.length === 1 && canWrite(char)) {
        add(char);
        at = DONE;
      }
      return true;
    },
    spoken: () => `${ask} ${name || "No name yet"}. ${cell()}.`,
  };
}

export function drawNaming(pen: Pen, screen: Screen & { kind: "name" }) {
  const name = screen.name();
  drawPanel(pen, PANEL);
  drawText(pen, wrap(screen.ask, 140), 12, 8);
  write(pen, name, 12, 29, INK);
  pen.fillStyle = INK;
  pen.fillRect(12, 39, WIDEST, 1);
  pen.fillStyle = PICK;
  pen.fillRect(12 + (name ? measure(`${name}i`) - 1 : 0), 29, 1, 7);
  for (let i = 0; i < DONE; i++) {
    const [left, top, width] = cellBox(i);
    const x = left + Math.floor((width - CELL) / 2) + 6;
    const y = top + 6;
    if (i === screen.at()) drawCursor(pen, left + 1, y);
    pen.fillStyle = INK;
    if (i === SPACE) {
      pen.fillRect(x, y + 6, 8, 1);
      pen.fillRect(x, y + 4, 1, 2);
      pen.fillRect(x + 7, y + 4, 1, 2);
    } else if (i === DELETE) {
      // An arrow back, as on a phone's keyboard.
      [1, 3, 5, 7].forEach((h, j) => pen.fillRect(x + j, y + 3 - j, 1, h));
      pen.fillRect(x + 4, y + 2, 5, 3);
    } else write(pen, SHORT[i] ?? letterAt(i, screen.caps()), x, y, INK);
  }
  const y = cellBox(DONE)[1] + 2;
  if (screen.at() === DONE) drawCursor(pen, 8, y + 5);
  pen.fillStyle = INK;
  pen.fillRect(15, y, 130, 17);
  write(pen, "OK", 80 - Math.floor(measure("OK") / 2), y + 5, PAPER);
}
