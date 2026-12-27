import { INK } from "../map/draw";
import { DIRS } from "../map/rules";
import { canWrite, isName, measure, wrap, write, type Pen } from "./lettering";
import { drawCursor, drawPanel, drawText, PICK, type Box } from "./panel";
import type { Screen } from "./screens";

const PANEL: Box = [2, 1, 156, 141];
/** 44 CSS pixels on a phone 390 wide, so a finger can hit one. */
const CELL = 19;
const ACROSS = 8;
const DOWN = 4;
const WIDEST = 52;

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ-’".split("");
const [SPACE, CASE, DELETE, DONE] = [28, 29, 30, 31];
/** "Done" is wider than a cell. */
const SHORT: Record<number, string> = { [CASE]: "Aa", [DONE]: "OK" };

const letterAt = (cell: number, caps: boolean) =>
  cell === SPACE ? " " : caps ? LETTERS[cell] : LETTERS[cell]?.toLowerCase();

export const cellBox = (cell: number): Box => [
  5 + (cell % ACROSS) * CELL,
  62 + Math.floor(cell / ACROSS) * CELL,
  CELL,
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
      const col = ((at % ACROSS) + dx + ACROSS) % ACROSS;
      const row = (Math.floor(at / ACROSS) + dy + DOWN) % DOWN;
      at = row * ACROSS + col;
    },
    taps: () =>
      Array.from({ length: ACROSS * DOWN }, (_, i) => [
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
  write(pen, name, 12, 40, INK);
  pen.fillStyle = INK;
  pen.fillRect(12, 50, WIDEST, 1);
  pen.fillStyle = PICK;
  pen.fillRect(12 + (name ? measure(`${name}i`) - 1 : 0), 40, 1, 7);
  for (let i = 0; i < ACROSS * DOWN; i++) {
    const [left, top] = cellBox(i);
    // OK is the widest, and would touch the edge of the panel.
    const x = left + (i === DONE ? 5 : 6);
    const y = top + 6;
    if (i === screen.at()) drawCursor(pen, x - 5, y);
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
}
