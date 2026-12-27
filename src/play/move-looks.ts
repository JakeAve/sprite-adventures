import { LAST_STRAW, onFoe } from "../battle/move";
import { MOVES } from "../creatures/moves";
import { TYPES, type BattleMove, type Type } from "../creatures/types";
import { INK } from "../map/draw";
import type { Pen } from "./lettering";
import type { Box } from "./panel";

/** How a move's picture travels. `hit` and `send` go to the other creature, `settle` falls on it. */
export type Way = "hit" | "send" | "settle" | "rise" | "shield" | "heal";
export type Look = { type: Type; way: Way };

/** Pixel art: `o` is the base colour, `#` the shade. */
type Art = { colours: [base: string, shade: string]; rows: string[] };

const ART: Record<Type, Art> = {
  normal: {
    colours: ["#fffaf0", "#ecb868"],
    rows: [
      "     o     ",
      "     o     ",
      "    ooo    ",
      "    ooo    ",
      "  oooooo#  ",
      "ooooooo####",
      "  ooo####  ",
      "    o##    ",
      "    ###    ",
      "     #     ",
      "     #     ",
    ],
  },
  fire: {
    colours: ["#ffd050", "#e04c30"],
    rows: [
      "     #     ",
      "    ##     ",
      "    ###    ",
      "  # ####   ",
      " ## #####  ",
      " ###oo###  ",
      "####ooo### ",
      "###ooooo## ",
      "###ooooo## ",
      " ##ooooo#  ",
      "  ##ooo#   ",
    ],
  },
  water: {
    colours: ["#a8d4f4", "#2c68c0"],
    rows: [
      "     #     ",
      "     #     ",
      "    ###    ",
      "    ###    ",
      "   #o###   ",
      "  #oo####  ",
      "  #oo####  ",
      " #oo###### ",
      " #oo###### ",
      "  #oo####  ",
      "   #####   ",
    ],
  },
  electric: {
    colours: ["#fff080", "#f0a020"],
    rows: [
      "      ooo# ",
      "     ooo#  ",
      "    ooo#   ",
      "   ooo#    ",
      "  oooooo#  ",
      "  ##oooo#  ",
      "    ooo#   ",
      "   ooo#    ",
      "   oo#     ",
      "  oo#      ",
      "  #        ",
    ],
  },
  grass: {
    colours: ["#c0f078", "#2c7c54"],
    rows: [
      "        ###",
      "     ooo###",
      "   ooooo###",
      "  ooooo#o##",
      " ooooo#o###",
      " oooo#o### ",
      " ooo#o#### ",
      " oo#o####  ",
      "  #o####   ",
      " #         ",
      "#          ",
    ],
  },
  ice: {
    colours: ["#ffffff", "#70c4ec"],
    rows: [
      "     o     ",
      " o  #o#  o ",
      "  o  o  #  ",
      "   o o #   ",
      " #  ooo  # ",
      "ooooooo####",
      " #  o##  # ",
      "   o # #   ",
      "  o  #  #  ",
      " o  ###  # ",
      "     #     ",
    ],
  },
  fighting: {
    colours: ["#ff9c78", "#a83030"],
    rows: [
      "           ",
      "  oo#oo#   ",
      " ooo#oo#oo ",
      " ooo#oo#oo#",
      " ooo#oo#oo#",
      "#ooo#oo#oo#",
      "o##########",
      "oooooo#ooo#",
      " ooooo#oo# ",
      "  ooooooo# ",
      "  #######  ",
    ],
  },
  poison: {
    colours: ["#ecb4f8", "#8c44ac"],
    rows: [
      "   ####    ",
      "  #ooo###  ",
      " #oo###### ",
      " #o####### ",
      " ######### ",
      " ######### ",
      "  #######  ",
      "   ####  ##",
      "         ##",
      " ##        ",
      " ##        ",
    ],
  },
  ground: {
    colours: ["#f0c890", "#8c5838"],
    rows: [
      "           ",
      "     o     ",
      "       o   ",
      "  o  oo    ",
      "    oooo   ",
      "   ooooo#  ",
      "  ooooo### ",
      " oooooo### ",
      " oooo##### ",
      "oooo#######",
      "###########",
    ],
  },
  flying: {
    colours: ["#ffffff", "#8098d8"],
    rows: [
      "       ooo ",
      "     oooo#o",
      "    oooo#oo",
      "   oooo#oo#",
      "  oooo#oo# ",
      "  ooo#oo## ",
      "  oo#oo##  ",
      "  o#oo##   ",
      "  #o##     ",
      " #         ",
      "#          ",
    ],
  },
  psychic: {
    colours: ["#ffb0d8", "#d03c88"],
    rows: [
      "   #####   ",
      "  #ooooo#  ",
      " #o     o# ",
      "#o  ###  o#",
      "#o #ooo# o#",
      "#o #o #o o#",
      "#o #o   #o#",
      " #o #ooo#o ",
      "  #o ### o ",
      "   #ooooo  ",
      "    ####   ",
    ],
  },
  bug: {
    colours: ["#e8f078", "#6c7c14"],
    rows: [
      "   #   #   ",
      "    # #    ",
      " oo ### oo ",
      "oooo###oooo",
      "ooooo#ooooo",
      " oooo#oooo ",
      "  ooo#ooo  ",
      " oooo#oooo ",
      " ooo ### oo",
      "  o  ###  o",
      "      #    ",
    ],
  },
  rock: {
    colours: ["#dccaa8", "#786050"],
    rows: [
      "           ",
      "    oooo   ",
      "  ooooooo# ",
      " oooooo### ",
      " ooooo#### ",
      "ooooo######",
      "oooo#######",
      "ooo####o###",
      " ##########",
      "  ######## ",
      "   #####   ",
    ],
  },
  ghost: {
    colours: ["#d0c0ff", "#5c48a0"],
    rows: [
      "    ooo    ",
      "   ooooo#  ",
      "  ooooooo# ",
      "  o##o##o# ",
      "  o##o##o# ",
      "  ooooooo# ",
      "  ooo#ooo# ",
      "  ooooooo# ",
      " oooooooo# ",
      " oo#ooo#o# ",
      " #  ##  #  ",
    ],
  },
  dragon: {
    colours: ["#a0b0ff", "#3840b8"],
    rows: [
      "  o   o   o",
      "  o#  o#  o",
      " oo# oo# oo",
      " oo# oo# oo",
      " oo# oo# oo",
      " oo# oo# oo",
      "oo# oo# oo#",
      "oo# oo# oo#",
      "o#  o#  o# ",
      "o#  o#  o# ",
      "#   #   #  ",
    ],
  },
  dark: {
    colours: ["#d0c0ff", "#382c50"],
    rows: [
      "    ####   ",
      "  ###ooo   ",
      " ###oo     ",
      " ##oo      ",
      "###oo      ",
      "###oo      ",
      "###ooo     ",
      " ###ooo  oo",
      " ####oooooo",
      "  ######## ",
      "    ####   ",
    ],
  },
  steel: {
    colours: ["#eef4f8", "#74849c"],
    rows: [
      "   ooooo   ",
      "  ooooooo  ",
      " ooooooooo ",
      " ooo   oo# ",
      "ooo     o##",
      "ooo     ###",
      "oo#     ###",
      " oo#   ### ",
      " ######### ",
      "  #######  ",
      "   #####   ",
    ],
  },
};

const PLUS: Art = {
  colours: ["#d8ffb0", "#38a85c"],
  rows: ["  ooo", "  oo#", "ooooooo", "ooooo##", "oo#####", "  o##", "  ###"],
};

type Run = [x: number, y: number, w: number, shade: 0 | 1];
const HALF = 5;

/** The art as rows of one colour, measured from its middle. */
const runsOf = ({ rows }: Art, half: number): Run[] =>
  rows.flatMap((row, y) =>
    [...row.matchAll(/o+|#+/g)].map(({ 0: { length }, index }): Run => [
      index - half,
      y - half,
      length,
      row[index] === "o" ? 0 : 1,
    ]),
  );
const RUNS = Object.fromEntries(
  Object.entries(ART).map(([type, art]) => [type, runsOf(art, HALF)]),
) as Record<Type, Run[]>;
const PLUS_RUNS = runsOf(PLUS, 3);

const LASTS: Record<Way, number> = {
  hit: 500,
  send: 640,
  settle: 640,
  rise: 600,
  shield: 600,
  heal: 640,
};
/** With reduced motion, one moment of it stays still for this long. */
const STILL = 450;
const STILL_AT: Record<Way, number> = {
  hit: 230,
  send: 300,
  settle: 330,
  rise: 300,
  shield: 300,
  heal: 320,
};

export function lookOf({ type, kind, effects = [] }: BattleMove): Look {
  const does = (what: string) => effects.some((effect) => effect.does === what);
  if (kind === "physical") return { type, way: "hit" };
  if (kind === "special") return { type, way: "send" };
  if (does("protect")) return { type, way: "shield" };
  if (does("heal")) return { type, way: "heal" };
  return { type, way: effects.some(onFoe) ? "settle" : "rise" };
}

/** Every look that a move has, once, by type. */
export const LOOKS: Look[] = [
  ...new Map(
    [...Object.values(MOVES), LAST_STRAW].map((move) => {
      const look = lookOf(move);
      return [`${look.type} ${look.way}`, look];
    }),
  ).values(),
].sort((a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type));

export const lasts = ({ way }: Look, calm: boolean) => (calm ? STILL : LASTS[way]);

/** Draws a look `ms` after it began. `from` holds the creature using the move, `to` the other one. */
export function drawLook(pen: Pen, look: Look, from: Box, to: Box, ms: number, calm: boolean) {
  if (ms < 0 || ms >= lasts(look, calm)) return;
  const { type, way } = look;
  const { colours } = way === "heal" ? PLUS : ART[type];
  const runs = way === "heal" ? PLUS_RUNS : RUNS[type];
  const rect = (c: string, x: number, y: number, w: number, h: number) => {
    pen.fillStyle = c;
    pen.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const stamp = (x: number, y: number) => {
    const [left, top] = [Math.round(x), Math.round(y)];
    for (const [i, j, w] of runs) rect(INK, left + i + 1, top + j + 1, w, 1);
    for (const [i, j, w, shade] of runs) rect(colours[shade], left + i, top + j, w, 1);
  };
  const crumb = (x: number, y: number) => {
    rect(INK, x, y, 4, 4);
    rect(colours[1], x - 1, y - 1, 4, 4);
    rect(colours[0], x - 1, y - 1, 3, 3);
  };
  const middle = ([x, y, w, h]: Box) => [x + w / 2, y + h / 2];
  WAYS[way](
    { stamp, crumb, rect, colours, from, to, a: middle(from), b: middle(to) },
    calm ? STILL_AT[way] : ms,
  );
}

type Tools = {
  stamp: (x: number, y: number) => void;
  /** What a picture shrinks to before it is gone. */
  crumb: (x: number, y: number) => void;
  rect: (c: string, x: number, y: number, w: number, h: number) => void;
  colours: Art["colours"];
  from: Box;
  to: Box;
  /** The middles of `from` and `to`. */
  a: number[];
  b: number[];
};

/** How far along something is, from 0 to 1, or -1 outside its time. */
const part = (ms: number, start: number, length: number) =>
  ms < start || ms >= start + length ? -1 : (ms - start) / length;
const slowing = (t: number) => 1 - (1 - t) ** 2;

const WAYS: Record<Way, (tools: Tools, ms: number) => void> = {
  hit({ stamp, crumb, rect, colours, a, b }, ms) {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const lunge = part(ms, 0, 130);
    if (lunge >= 0) {
      const at = 0.5 + 0.5 * lunge ** 2;
      stamp(a[0] + dx * at, a[1] + dy * at);
    }
    const star = part(ms, 110, 190);
    if (star >= 0) {
      const size = Math.round(20 * slowing(Math.min(1, star * 2.5)));
      for (const [c, r] of [
        [colours[1], size],
        ["#fffaf0", size - 5],
      ] as const)
        for (let j = -r; j <= r; j++) {
          // A star with four long points and four short ones.
          const up = Math.abs(j);
          const long = Math.floor((r - up) ** 2 / Math.max(1, r));
          const short = up <= r * 0.55 ? Math.floor(r * 0.55) : 0;
          const half = Math.max(long, Math.min(short, Math.floor(r * 0.95 - up)));
          rect(c, b[0] - half, b[1] + j, 2 * half + 1, 1);
        }
    }
    const away = Math.atan2(dy, dx);
    for (const [i, turn] of [-1.9, -1, -0.2, 0.7, 1.6].entries()) {
      const t = part(ms, 150 + i * 8, 310);
      if (t < 0) continue;
      const out = 10 + (i % 2 ? 24 : 30) * slowing(t);
      const x = b[0] + Math.cos(away + turn) * out;
      const y = b[1] + Math.sin(away + turn) * out + 10 * t * t;
      (t < 0.72 ? stamp : crumb)(x, y);
    }
  },

  send({ stamp, crumb, a, b }, ms) {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const far = Math.hypot(dx, dy);
    for (let i = 0; i < 6; i++) {
      const t = part(ms, i * 45, 290);
      const side = i % 2 ? 1 : -1;
      if (t >= 0) {
        const at = 0.15 + 0.85 * t;
        // They fan out on the way and come together on the target.
        const wide = side * 13 * Math.sin(Math.PI * t);
        stamp(a[0] + dx * at - (dy / far) * wide, a[1] + dy * at + (dx / far) * wide);
      }
      const splash = part(ms, i * 45 + 290, 125);
      if (splash < 0) continue;
      const out = 6 + 16 * slowing(splash);
      for (const turn of [0, 2.1, 4.2])
        crumb(b[0] + Math.cos(i + turn) * out, b[1] + Math.sin(i + turn) * out);
    }
  },

  settle({ stamp, crumb, to: [x, y, w, h] }, ms) {
    for (const [i, across] of [0.5, 0.12, 0.85, 0.3, 0.68].entries()) {
      const t = part(ms, i * 50, 430);
      if (t < 0) continue;
      const sway = 5 * Math.sin(t * 5 + i * 2);
      (t < 0.85 ? stamp : crumb)(x + w * across + sway, y - 4 + h * 0.8 * t);
    }
  },

  rise({ stamp, crumb, rect, colours, from: [x, y, w, h] }, ms) {
    for (const [i, across] of [0.1, 0.9, 0.35, 0.68].entries()) {
      const t = part(ms, i * 50, 440);
      if (t < 0) continue;
      const left = x + w * across;
      const top = y + h * (0.95 - 0.85 * slowing(t));
      const tail = Math.round(16 * Math.sin(Math.PI * t));
      for (const side of [-4, 3]) {
        rect(colours[1], left + side, top + 9, 2, tail);
        rect(colours[0], left + side, top + 9, 1, tail);
      }
      (t < 0.85 ? stamp : crumb)(left, top);
    }
  },

  shield({ stamp, rect, colours, a, b }, ms) {
    const open = Math.min(1, ms / 130, (600 - ms) / 130);
    const x = a[0] + Math.sign(b[0] - a[0]) * 14;
    const y = a[1] - 2;
    const tall = Math.round(21 * open);
    for (const [c, grow, shift] of [
      [INK, 0, 2],
      [colours[0], 0, 0],
      [colours[1], -3, 0],
    ] as const)
      for (let j = -tall - grow; j <= tall + grow; j++) {
        // Straight sides, then a point.
        const down = Math.max(0, j / 21);
        const half = Math.round((17 + grow) * open * Math.sqrt(1 - down * down * 0.96));
        rect(c, x - half + shift, y + j + shift, 2 * half + 1, 1);
      }
    if (open === 1) stamp(x, y - 2);
  },

  heal({ stamp, from: [x, y, w, h] }, ms) {
    for (const [i, across] of [0.2, 0.75, 0.48, 0.05, 0.95, 0.35].entries()) {
      const t = part(ms, i * 45, 400);
      if (t >= 0) stamp(x + w * across + 2 * Math.sin(t * 6 + i), y + h * (0.9 - 0.8 * t));
    }
  },
};
