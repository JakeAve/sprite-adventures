import type { Dir } from "../map/rules";
import { FAINTEST, visible, type Settings } from "./settings";
import { INTRO } from "./title";

/** Something on top of the map that takes the input. The game keeps a stack of them. */
export type Box = [x: number, y: number, w: number, h: number];
export type Row = { label: string; help: string; go: () => void; value?: () => string };
export type Screen = {
  /** What the A and B buttons do now. */
  a: string;
  b: string;
  ok: () => void;
  back: () => void;
  move?: (dir: Dir) => void;
  /** Areas that can be tapped. */
  taps: () => [Box, () => void][];
  /** A finger down at a point, then moving. True if it has hold of something. */
  drag?: (x: number, y: number, start: boolean) => boolean;
} & (
  | { kind: "say"; lines: () => string[]; full: () => boolean }
  | { kind: "title"; age: () => number }
  | { kind: "menu" | "options"; rows: Row[]; at: () => number }
);

const LETTERS_A_SECOND = 45;

/** The first thing seen. A press skips the intro, the next one starts the game. */
export function title(
  clock: () => number,
  start: () => void,
  /** For less motion: no intro to sit through. */
  instant: boolean,
): Screen {
  // A finite start, or everything that moves afterwards stops.
  let since = clock() - (instant ? INTRO : 0);
  const age = () => clock() - since;
  const ok = () => {
    if (age() < INTRO) since = clock() - INTRO;
    else start();
  };
  return {
    kind: "title",
    a: "Start",
    b: "",
    age,
    ok,
    back: ok,
    // Anywhere, including the edges of a full phone screen.
    taps: () => [[[-1000, -1000, 3000, 3000], ok]],
  };
}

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

export const MENU: Box = [92, 1, 66, 110];
const ROW = 13;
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

export const OPTIONS: Box = [2, 1, 156, 110];
export const optionRow = (i: number): Box => [8, 10 + i * 24, 144, 20];
/** The slider's track, inside the second row. */
export const SLIDER: Box = [82, 40, 64, 7];

/** The settings. Left and right move the slider; a held direction repeats, so they never flip the switch. */
export function options(settings: Settings, close: () => void): Screen {
  let at = 0;
  const flip = () => (settings.full = !settings.full);
  const rows: Row[] = [
    {
      label: "Full screen",
      help: "Fill a touch screen.",
      go: flip,
      value: () => (settings.full ? "On" : "Off"),
    },
    {
      label: "Buttons",
      help: "How clearly they show.",
      go: () => {},
      value: () => `${settings.buttons}%`,
    },
  ];
  return {
    kind: "options",
    get a() {
      return at ? "" : "Switch";
    },
    b: "Back",
    rows,
    at: () => at,
    ok: () => rows[at].go(),
    back: close,
    move: (dir) => {
      if (dir === "up" || dir === "down") at = 1 - at;
      else if (at) settings.buttons = visible(settings.buttons + (dir === "left" ? -5 : 5));
    },
    taps: () => [
      [
        optionRow(0),
        () => {
          at = 0;
          flip();
        },
      ],
    ],
    drag: (x, y, start) => {
      const [, top, , height] = optionRow(1);
      const [left, , width] = SLIDER;
      if (start && (x < left - 8 || x > left + width + 8 || y < top || y >= top + height))
        return false;
      at = 1;
      settings.buttons = visible(FAINTEST + ((x - left) / width) * (100 - FAINTEST));
      return true;
    },
  };
}
