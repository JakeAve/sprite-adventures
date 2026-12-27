import type { Dir } from "../map/rules";

/** Something on top of the map that takes the input. The game keeps a stack of them. */
export type Box = [x: number, y: number, w: number, h: number];
export type Row = { label: string; help: string; go: () => void };
export type Screen = {
  /** What the A and B buttons do now. */
  a: string;
  b: string;
  ok: () => void;
  back: () => void;
  move?: (dir: Dir) => void;
  /** Areas that can be tapped. */
  taps: () => [Box, () => void][];
} & (
  | { kind: "say"; lines: () => string[]; full: () => boolean }
  | { kind: "menu"; rows: Row[]; at: () => number }
);

const LETTERS_A_SECOND = 45;

/** Dialog: pages of one or two lines that type out. `clock` is in milliseconds. */
export function say(
  pages: string[][],
  clock: () => number,
  close: () => void,
  instant: boolean,
): Screen {
  let page = 0;
  let since = clock();
  const shown = () =>
    instant ? Infinity : Math.floor(((clock() - since) / 1000) * LETTERS_A_SECOND);
  const full = () => shown() >= pages[page].join("").length;
  const next = () => {
    if (!full()) since = -Infinity;
    else if (page + 1 < pages.length) {
      page++;
      since = clock();
    } else close();
  };
  return {
    kind: "say",
    a: "Next",
    b: "Next",
    ok: next,
    back: next,
    taps: () => [[[0, 0, 160, 144], next]],
    full,
    lines: () => {
      let left = shown();
      return pages[page].map((line) => {
        const part = line.slice(0, Math.max(0, left));
        left -= line.length;
        return part;
      });
    },
  };
}

export const MENU: Box = [92, 1, 66, 104];
const ROW = 14;
export const menuRow = (i: number): Box => [98, 5 + i * ROW, 56, ROW];

export function menu(rows: Row[], start: number, close: (at: number) => void): Screen {
  let at = start;
  const pick = () => rows[at].go();
  return {
    kind: "menu",
    a: "Pick",
    b: "Close",
    rows,
    at: () => at,
    ok: pick,
    back: () => close(at),
    move: (dir) => {
      const step = dir === "up" ? -1 : dir === "down" ? 1 : 0;
      at = (at + step + rows.length) % rows.length;
    },
    taps: () =>
      rows.map((_, i) => [
        menuRow(i),
        () => {
          at = i;
          pick();
        },
      ]),
  };
}
