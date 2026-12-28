import type { SpeciesId } from "../creatures/species";
import { DIRS, type Dir } from "../map/rules";
import type { ZoneId } from "../map/zones";
import type { BattleState } from "./battle";
import { inView, rowBox, type Box, type ListFrame, type ListRow } from "./panel";
import { CLOSEST, held, placeOn, wholeMap, type Eye } from "./region";
import { FAINTEST, stepped, type Settings } from "./settings";
import { INTRO } from "./title";
import type { TuneName } from "./tunes";

export type Row = ListRow & { help: string; go: () => void };
type Listed = { frame: ListFrame; rows: Row[]; at: () => number };
/** A creature's page, above the rows of its list: its picture, a few facts, then a line or two. */
export type Page = { species: SpeciesId; facts: string[]; about: string };
type Slider = { row: number; least: number; value: () => number };
/** Something on top of the map that takes the input. The game keeps a stack of them. */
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
  /** False while the last touch began on this screen and hasn't scrolled it, so it may be a tap. */
  scrolled?: () => boolean;
  /** Plays while this is open, in place of what is under it. `null` is silence. */
  readonly music?: TuneName | null;
} & (
  | { kind: "say"; lines: () => string[]; full: () => boolean }
  | {
      kind: "battle";
      state: () => BattleState;
      tick: (ms: number) => void;
      /** null while a turn plays: keep what was said last. */
      spoken: () => string | null;
    }
  | {
      kind: "name";
      ask: string;
      name: () => string;
      caps: () => boolean;
      at: () => number;
      /** A key from a keyboard, as `e.key`. True if it was meant for the name. */
      type: (key: string) => boolean;
      spoken: () => string;
    }
  | { kind: "map"; zone: ZoneId; eye: Eye }
  | ({ kind: "title"; age: () => number; open: () => boolean; waiting: () => boolean } & Listed)
  | ({ kind: "list" | "menu"; page?: Page } & Listed)
  | ({ kind: "options"; sliders: Slider[] } & Listed)
);

const LETTERS_A_SECOND = 45;

const ROW = 13;
/** The panel under a list, for a line about the picked row. */
export const HELP: Box = [2, 118, 156, 24];
const MENU: ListFrame = { panel: [92, 1, 66, 110], area: [98, 5, 56, 104], rowH: ROW, help: HELP };
const OPTIONS: ListFrame = {
  panel: [2, 1, 156, 110],
  area: [8, 6, 144, 96],
  rowH: 24,
  help: HELP,
};
/** A slider's track, inside its row. */
export const sliderBox = (row: number): Box => [
  82,
  OPTIONS.area[1] + row * OPTIONS.rowH + 8,
  64,
  7,
];

/** The save panel. It has the whole frame, so it hides the menu it was opened from. */
export const saveFrame = (count: number): ListFrame => ({
  panel: [2, 1, 156, 141],
  area: [8, 6, 144, 22 * count],
  rowH: 22,
});
export const SAVE_TEXT = {
  replace:
    "The game keeps Continue up to date. A file is a copy that stays as it is. Opening one replaces this game and Continue.",
  testing:
    "You’re testing, so Continue stays as it was. Save to a file or open one, and it follows that game.",
  stopped:
    "Continue was changed elsewhere, so it has stopped updating here. Save to a file or open one to follow this game.",
  pick: "Pick a save file you made earlier. It replaces Continue. The file stays as it is.",
  shared: "Your save file went where you picked.",
  started: "Check your downloads for the file.",
  canceled: "No file was saved.",
  failed: "That didn’t work, so no file was saved. Try again.",
  newer: "This save is from a newer version of the game. Reload the page, then try again.",
  broken: "This file can’t be opened. It isn’t a save, or it’s damaged. Your game hasn’t changed.",
};

/** Up and down go round from one end to the other. */
export function step(at: number, dir: Dir, count: number) {
  const by = dir === "up" ? -1 : dir === "down" ? 1 : 0;
  return count ? (at + by + count) % count : 0;
}

export function rowTaps(frame: ListFrame, count: number, at: number, pick: (i: number) => void) {
  const taps: [Box, () => void][] = [];
  for (let i = 0; i < count; i++) {
    const box = rowBox(frame, count, at, i);
    if (box) taps.push([box, () => pick(i)]);
  }
  return taps;
}

/**
 * The first thing seen. It waits, silent, for a press, because a browser plays no sound before one:
 * that way the intro and its music start together. Then a press skips the intro, or opens the choices.
 */
export function title(
  clock: () => number,
  rows: Row[],
  /** For less motion: no intro to sit through. */
  instant: boolean,
): Screen {
  let waiting = true;
  let since = 0;
  let open = false;
  let opened = 0;
  let at = 0;
  const tall = rows.length * ROW;
  const frame: ListFrame = { panel: [40, 64, 82, tall + 8], area: [46, 68, 72, tall], rowH: ROW };
  const toggle = () => {
    open = !open;
    opened = clock();
  };
  const age = () => (waiting ? 0 : clock() - since);
  /** True if the press was used up starting the intro. */
  const begun = () => {
    if (!waiting) return false;
    waiting = false;
    // A finite start, or everything that moves afterwards stops.
    since = clock() - (instant ? INTRO : 0);
    return true;
  };
  /** True if the press was used up skipping the intro. */
  const skipped = () => {
    if (age() >= INTRO) return false;
    since = clock() - INTRO;
    return true;
  };
  return {
    kind: "title",
    get music() {
      return waiting ? null : "Shimmer";
    },
    get a() {
      if (waiting) return "Begin";
      return open ? "Pick" : "Start";
    },
    get b() {
      return open ? "Back" : "";
    },
    age,
    frame,
    rows,
    at: () => at,
    open: () => open,
    waiting: () => waiting,
    ok: () => {
      if (begun() || skipped()) return;
      if (open) rows[at].go();
      else toggle();
    },
    back: () => {
      // Not from Begin: Escape comes here, and a browser starts no sound for it.
      if (!waiting && !skipped()) toggle();
    },
    get move() {
      if (!open) return undefined;
      return (dir: Dir) => {
        at = step(at, dir, rows.length);
      };
    },
    taps() {
      // Anywhere opens the choices, including the edges of a full phone screen.
      if (!open) {
        const press = () => {
          // The second of a double tap on Begin must not skip the intro.
          if (waiting || age() >= 300) this.ok();
        };
        return [[[-1000, -1000, 3000, 3000], press]];
      }
      return rowTaps(frame, rows.length, at, (i) => {
        // The second of a double tap lands before the choices can be read.
        if (clock() - opened < 300) return;
        at = i;
        rows[i].go();
      });
    },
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

function listOf(
  kind: "list" | "menu",
  frame: ListFrame,
  rows: Row[],
  close: (at: number) => void,
  start: number,
  page?: Page,
): Screen {
  let at = start;
  /** Where a finger took hold, and the first row in view then and now. */
  let held: { x: number; y: number; from: number; first: number; moved: boolean } | undefined;
  const view = () => inView(frame, rows.length, at);
  // Another screen may open or close under the finger, so both let go.
  const pick = () => {
    held = undefined;
    rows[at]?.go();
  };
  return {
    kind,
    a: rows.length ? "Pick" : "",
    b: kind === "menu" ? "Close" : "Back",
    frame,
    rows,
    page,
    at: () => at,
    ok: pick,
    back: () => {
      held = undefined;
      close(at);
    },
    move: (dir) => {
      const { fits } = view();
      if (dir === "up" || dir === "down") at = step(at, dir, rows.length);
      else if (rows.length > fits)
        at = Math.max(0, Math.min(rows.length - 1, at + (dir === "left" ? -fits : fits)));
    },
    drag: (x, y, start) => {
      const { first, fits } = view();
      if (start) {
        const [left, top, w, h] = frame.panel;
        const inside = x >= left && x < left + w && y >= top && y < top + h;
        held =
          inside && rows.length > fits ? { x, y, from: first, first, moved: false } : undefined;
      }
      if (!held) return false;
      const by = Math.round((held.y - y) / frame.rowH);
      // Pulling past an end is no tap either, nor is a swipe sideways.
      if (by || Math.abs(x - held.x) > frame.rowH / 2) held.moved = true;
      const to = Math.max(0, Math.min(rows.length - fits, held.from + by));
      if (to !== held.first) at = to + Math.floor(fits / 2);
      held.first = to;
      return true;
    },
    scrolled: () => !held || held.moved,
    taps: () =>
      rowTaps(frame, rows.length, at, (i) => {
        at = i;
        pick();
      }),
  };
}

/** A list to pick from. It scrolls if the frame is too short for its rows. */
export const list = (
  frame: ListFrame,
  rows: Row[],
  close: (at: number) => void,
  start = 0,
  page?: Page,
): Screen => listOf("list", frame, rows, close, start, page);

/** The start menu. */
export const menu = (rows: Row[], start: number, close: (at: number) => void): Screen =>
  listOf("menu", MENU, rows, close, start);

/** The region map. `RegionMap.svelte` draws it over the canvas, and reads and moves its `eye`. */
export function regionMap(zone: ZoneId, close: () => void): Screen {
  const map: Screen & { kind: "map" } = {
    kind: "map",
    zone,
    eye: wholeMap(),
    a: "Zoom",
    b: "Back",
    // In a step at a time, onto where you are, then out again.
    ok: () => {
      const { eye } = map;
      const [x, y] = eye.zoom === 1 ? (placeOn(zone).spot ?? [eye.x, eye.y]) : [eye.x, eye.y];
      map.eye = held({ zoom: eye.zoom < CLOSEST ? eye.zoom * 2 : 1, x, y });
    },
    back: close,
    move: (dir) => {
      const [dx, dy] = DIRS[dir];
      const step = 16 / map.eye.zoom;
      map.eye = held({ ...map.eye, x: map.eye.x + dx * step, y: map.eye.y + dy * step });
    },
    taps: () => [],
  };
  return map;
}

/** The settings. Left and right move a slider; a held direction repeats, so they never flip the switch. */
export function options(settings: Settings, close: () => void): Screen {
  let at = 0;
  /** The row whose slider a finger has hold of. */
  let held: number | undefined;
  const flip = () => (settings.full = !settings.full);
  /** The rows under the switch. */
  const levels = [
    { key: "buttons", label: "Buttons", help: "How clearly they show.", least: FAINTEST },
    { key: "music", label: "Music", help: "How loud the music is.", least: 0 },
    { key: "sound", label: "Sounds", help: "How loud the effects are.", least: 0 },
  ] as const;
  const rows: Row[] = [
    {
      label: "Full screen",
      help: "Fill a touch screen.",
      go: flip,
      value: () => (settings.full ? "On" : "Off"),
    },
    ...levels.map(({ key, label, help }) => ({
      label,
      help,
      go: () => {},
      value: () => `${settings[key]}%`,
    })),
  ];
  const sliders = levels.map(({ key, least }, i) => ({
    row: i + 1,
    least,
    value: () => settings[key],
  }));
  const set = (row: number, percent: number) => {
    const { key, least } = levels[row - 1];
    settings[key] = stepped(percent, least);
  };
  return {
    kind: "options",
    get a() {
      return at ? "" : "Switch";
    },
    b: "Back",
    frame: OPTIONS,
    rows,
    sliders,
    at: () => at,
    ok: () => rows[at].go(),
    back: close,
    move: (dir) => {
      if (dir === "up" || dir === "down") at = step(at, dir, rows.length);
      else if (at) set(at, sliders[at - 1].value() + (dir === "left" ? -5 : 5));
    },
    taps: () =>
      rowTaps(OPTIONS, 1, 0, () => {
        at = 0;
        flip();
      }),
    drag: (x, y, start) => {
      if (start) {
        const [left, , width] = sliderBox(0);
        held = sliders.find(({ row }) => {
          const [, top, , height] = rowBox(OPTIONS, rows.length, at, row)!;
          return x >= left - 8 && x <= left + width + 8 && y >= top && y < top + height;
        })?.row;
      }
      if (!held) return false;
      at = held;
      const [left, , width] = sliderBox(held);
      const { least } = sliders[held - 1];
      set(held, least + ((x - left) / width) * (100 - least));
      return true;
    },
  };
}
