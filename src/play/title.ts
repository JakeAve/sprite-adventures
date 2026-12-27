/*
 * The title screen: the sun sets behind paper hills, the heroes look out, the name drops in.
 * Everything is a pure function of `age`, and draws with flat rectangles only, so the icons
 * and share image come from the same code (scripts/brand.mjs).
 */
import { BACKS, COLOURS } from "./backs";
import { measure, write, type Pen } from "./lettering";

/** Milliseconds until the intro has finished. */
export const INTRO = 2800;

const INK = "#22304c";
const NAVY = "#141d30";
const CREAM = "#fff6e4";
const SAND = "#fae2b8";
const GOLD = "#f0b430";
const RED = "#cc4030";
const REDS = "#a83030";

type Pt = [number, number];

// ---- time
const clamp = (t: number) => Math.max(0, Math.min(1, t));
/** How far through a part of the intro, 0 to 1. */
const part = (age: number, from: number, ms: number) => clamp((age - from) / ms);
const ease = (t: number) => 1 - (1 - t) ** 3;
/** Arrives past its mark and settles back. */
const overshoot = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

const channel = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
const mix = (a: string, b: string, t: number) =>
  `#${[0, 1, 2]
    .map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t))
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;
/** A colour that passes through day, gold and dusk as `t` goes from 0 to 1. */
const through = (stops: string[], t: number) => {
  const at = clamp(t) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(at));
  return mix(stops[i], stops[i + 1], at - i);
};

/** Sky bands from the top down, each at day, gold and dusk. */
const SKY = [
  ["#4c90dc", "#6c6cb0", "#2c2c5c"],
  ["#6ca8e4", "#a47cac", "#4c3c74"],
  ["#8cc0ec", "#dc8c8c", "#8c4c80"],
  ["#a8d4f4", "#f4a86c", "#cc5c68"],
  ["#c8e4f8", "#f8cc70", "#f08c54"],
  ["#e4f2fc", "#fbdc90", "#f8c468"],
];
const LAND = {
  far: ["#8cb4c8", "#ee9a5c", "#8c4868"],
  near: ["#6c9cb0", "#e07c50", "#6c3460"],
  grass: ["#8ccc6c", "#6cba5c", "#3c7c58"],
  seam: ["#6cba5c", "#3c8c50", "#285c50"],
  path: ["#fff2d8", "#fae2b8", "#e0a884"],
};

// ---- shapes
/** A filled polygon, one row of rectangles at a time. */
function shape(pen: Pen, colour: string, pts: Pt[]) {
  pen.fillStyle = colour;
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
    const at = y + 0.5;
    const cuts: number[] = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > at !== yj > at) cuts.push(((xj - xi) * (at - yi)) / (yj - yi) + xi);
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const from = Math.round(cuts[i]);
      pen.fillRect(from, y, Math.round(cuts[i + 1]) - from, 1);
    }
  }
}
function box(pen: Pen, colour: string, x: number, y: number, w: number, h: number) {
  pen.fillStyle = colour;
  pen.fillRect(x, y, w, h);
}
export function disc(pen: Pen, colour: string, cx: number, cy: number, r: number) {
  pen.fillStyle = colour;
  for (let j = -r; j < r; j++) {
    const half = Math.round(Math.sqrt(Math.max(0, r * r - (j + 0.5) ** 2)));
    pen.fillRect(cx - half, cy + j, half * 2, 1);
  }
}

// ---- the wordmark: cut paper letters on a 10 by 12 grid. A second shape is a hole.
const LETTERS: Record<string, string[]> = {
  S: ["2,0 10,0 10,3 3,3 3,5 8,5 10,7 10,10 8,12 0,12 0,9 7,9 7,8 2,8 0,6 0,2"],
  P: ["0,0 7,0 10,3 10,5 7,8 3,8 3,12 0,12", "3,3 6,3 7,4 6,5 3,5"],
  R: ["0,0 7,0 10,3 10,5 8,7 10,12 7,12 5,8 3,8 3,12 0,12", "3,3 6,3 7,4 6,5 3,5"],
  I: ["3,0 7,0 7,12 3,12"],
  T: ["0,0 10,0 10,3 7,3 7,12 3,12 3,3 0,3"],
  E: ["0,0 10,0 10,3 3,3 3,5 8,5 8,7 3,7 3,9 10,9 10,12 0,12"],
  A: ["3,0 7,0 10,3 10,12 7,12 7,9 3,9 3,12 0,12 0,3", "3,4 4,3 6,3 7,4 7,6 3,6"],
  D: ["0,0 7,0 10,3 10,9 7,12 0,12", "3,3 6,3 7,4 7,8 6,9 3,9"],
  V: ["0,0 3,0 3,6 5,8 7,6 7,0 10,0 10,8 6,12 4,12 0,8"],
  N: ["0,0 3,0 7,5 7,0 10,0 10,12 7,12 3,7 3,12 0,12"],
  U: ["0,0 3,0 3,8 4,9 6,9 7,8 7,0 10,0 10,9 7,12 3,12 0,9"],
};

const cut = new Map<string, Pt[]>();
/** The pixels of one letter at a size, worked out once. */
function pixels(letter: string, w: number, h: number) {
  const key = `${letter} ${w} ${h}`;
  let made = cut.get(key);
  if (!made) {
    const rows = Array.from({ length: h }, () => Array<boolean>(w).fill(false));
    // Every shape flips what it covers, so holes come out.
    const flip: Pen = {
      fillStyle: "",
      fillRect: (x, y, across) => {
        for (let i = x; i < x + across; i++) rows[y][i] = !rows[y][i];
      },
    };
    for (const outline of LETTERS[letter])
      shape(
        flip,
        "",
        outline.split(" ").map((p): Pt => {
          const [x, y] = p.split(",").map(Number);
          return [(x * w) / 10, (y * h) / 12];
        }),
      );
    made = rows.flatMap((row, y) => row.flatMap((on, x): Pt[] => (on ? [[x, y]] : [])));
    cut.set(key, made);
  }
  return made;
}

/** SPRITE: each letter falls in turn and squashes as it lands. Gold with a red and navy edge. */
function name(pen: Pen, cx: number, top: number, age: number, still?: boolean) {
  const [w, h, gap] = [20, 26, 3];
  const left = cx - Math.floor((6 * (w + gap) - gap) / 2);
  // A shine sweeps across once they are down, then again now and then.
  const since = still ? -1 : age - 2250;
  const shine = since < 0 ? -99 : ((since % 4200) / 450) * 190 - 20;
  "SPRITE".split("").forEach((letter, n) => {
    const t = part(age, 1150 + n * 95, 300);
    if (!t) return;
    const landed = age - (1450 + n * 95);
    const squash = landed >= 0 && landed < 120 ? 4 : 0;
    const x = left + n * (w + gap) - squash / 2;
    const y = Math.round(top - (1 - t * t) * (top + h)) + squash;
    const dots = pixels(letter, w + squash, h - squash);
    for (const [dx, dy, colour] of [
      [3, 3, NAVY],
      [2, 2, REDS],
      [1, 1, REDS],
    ] as const)
      for (const [i, j] of dots) box(pen, colour, x + i + dx, y + j + dy, 1, 1);
    for (const [i, j] of dots) {
      const lit = Math.abs(x + i + j / 2 - (cx - 80) - shine) < 4;
      box(pen, lit ? "#ffffff" : j < (h - squash) / 2 ? CREAM : GOLD, x + i, y + j, 1, 1);
    }
    // Dust where it hits.
    if (landed >= 0 && landed < 260) {
      const out = Math.round(landed / 30);
      for (const side of [-1, 1])
        box(pen, SAND, x + w / 2 + side * (w / 2 + out), top + h - Math.round(out / 2), 2, 2);
    }
  });
}

/** ADVENTURES: a red ribbon unrolls from the middle and the letters pop onto it. */
function ribbon(pen: Pen, cx: number, top: number, age: number) {
  const half = Math.round(overshoot(part(age, 1800, 320)) * 70);
  if (half <= 0) return;
  box(pen, NAVY, cx - half + 2, top + 2, half * 2, 18);
  for (const side of [-1, 1]) {
    // Notched tails.
    const end = cx + side * half;
    shape(pen, REDS, [
      [end - side * 4, top + 4],
      [end + side * 9, top + 4],
      [end + side * 4, top + 11],
      [end + side * 9, top + 18],
      [end - side * 4, top + 18],
    ]);
  }
  box(pen, RED, cx - half, top, half * 2, 18);
  box(pen, "#ee6444", cx - half, top, half * 2, 2);
  const [w, h, gap] = [11, 12, 2];
  const left = cx - Math.floor((10 * (w + gap) - gap) / 2);
  "ADVENTURES".split("").forEach((letter, n) => {
    const t = part(age, 1950 + n * 40, 180);
    if (!t) return;
    const y = top + 3 + Math.round((1 - overshoot(t)) * 8);
    for (const [dx, colour] of [
      [1, REDS],
      [0, CREAM],
    ] as const)
      for (const [i, j] of pixels(letter, w, h))
        box(pen, colour, left + n * (w + gap) + i + dx, y + j + dx, 1, 1);
  });
}

/** A hero from behind, with a hard shadow. */
function hero(pen: Pen, who: keyof typeof BACKS, x: number, y: number, shade: number) {
  // They take a little of the dusk, as people do in the world. Mixed once, not per pixel.
  const tinted = Object.fromEntries(
    Object.entries(COLOURS).map(([key, c]) => [key, mix(c, "#6c3460", shade)]),
  );
  for (const [dx, dy, shadow] of [
    [3, 2, true],
    [0, 0, false],
  ] as const)
    BACKS[who].forEach((row, j) => {
      // A run of one colour is one rectangle.
      let from = 0;
      for (let i = 1; i <= row.length; i++) {
        if (row[i] === row[from]) continue;
        if (row[from] !== ".")
          box(pen, shadow ? NAVY : tinted[row[from]], x + from + dx, y + j + dy, i - from, 1);
        from = i;
      }
    });
}

/** The same scatter every time. */
const scatter = (n: number) => (Math.sin(n * 127.1) * 43758.5) % 1;
const spread = (n: number) => Math.abs(scatter(n));

function sparkle(pen: Pen, x: number, y: number, big: boolean, colour: string) {
  box(pen, colour, x, y, 1, 1);
  if (!big) return;
  box(pen, colour, x - 1, y, 3, 1);
  box(pen, colour, x, y - 1, 1, 3);
}

/** Flat paper cloud. */
function cloud(pen: Pen, x: number, y: number, colour: string) {
  box(pen, colour, x, y + 3, 28, 4);
  box(pen, colour, x + 5, y, 11, 3);
  box(pen, colour, x + 16, y + 1, 7, 2);
}

export type Title = {
  /** Milliseconds since it appeared. */
  age: number;
  /** What to do to start, or nothing for a still picture. */
  prompt?: string;
  /** Hold still: no blinking, no drifting. */
  still?: boolean;
  /** How far the heroes duck, to leave room for the choices. */
  duck?: number;
};

export function drawTitle(pen: Pen, w: number, h: number, { age, prompt, still, duck = 0 }: Title) {
  const cx = Math.round(w / 2);
  const idle = still ? 0 : Math.max(0, age - INTRO);
  const dusk = ease(part(age, 0, 1900));
  const horizon = Math.round(h * 0.66);

  // Sky, in flat bands.
  SKY.forEach((stops, i) => {
    const from = Math.round((horizon * i) / SKY.length);
    const to = i === SKY.length - 1 ? h : Math.round((horizon * (i + 1)) / SKY.length);
    box(pen, through(stops, dusk), 0, from, w, to - from);
  });

  // Stars come out as it darkens, and twinkle.
  for (let n = 0; n < Math.round((w * horizon) / 700); n++) {
    if (dusk < 0.55 + spread(n + 3) * 0.4) continue;
    const x = Math.floor(spread(n + 1) * w);
    const y = Math.floor(spread(n + 2) * horizon * 0.55);
    const big = (idle + n * 530) % 2600 < 260 || (age > 2200 && age < 2500 && n % 4 === 0);
    sparkle(pen, x, y, big, n % 3 ? CREAM : "#ffdc78");
  }
  // Now and then one falls.
  const fall = idle % 6500;
  if (fall > 3000 && fall < 3600) {
    const t = (fall - 3000) / 600;
    for (let i = 0; i < 9; i++)
      box(
        pen,
        mix(CREAM, "#4c3c74", i / 9),
        Math.round(w * 0.8 - t * 60 + i * 2),
        Math.round(8 + t * 30 - i),
        2,
        1,
      );
  }

  // The sun sinks to the hills, and its halo steps out around it.
  const sun = Math.round(h * 0.14 + (horizon - 10 - h * 0.14) * dusk);
  disc(pen, mix(through(SKY[4], dusk), CREAM, 0.25), cx, sun, 33 + (idle % 1800 < 900 ? 0 : 1));
  disc(pen, mix(through(SKY[5], dusk), CREAM, 0.55), cx, sun, 28);
  disc(pen, through([CREAM, "#fff0b0", "#ffe49c"], dusk), cx, sun, 23);

  // Clouds drift across, one layer slower than the other.
  for (let n = 0; n < 3; n++) {
    const x = ((spread(n + 40) * w + (still ? 0 : age) * (0.004 + n * 0.002)) % (w + 40)) - 34;
    cloud(
      pen,
      Math.round(x),
      Math.round(horizon * (0.34 + n * 0.17)),
      through(["#ffffff", "#ffd0a0", "#e87c78"], dusk),
    );
  }

  // Birds cross once the sun is down.
  const flight = idle % 11000;
  if (idle && flight < 5000)
    for (let n = 0; n < 3; n++) {
      const x = Math.round(-20 + (flight / 5000) * (w + 40) - n * 9);
      const y = Math.round(horizon * 0.62 + n * 5 + Math.sin(flight / 300 + n));
      const up = (flight + n * 90) % 360 < 180 ? 1 : 0;
      box(pen, INK, x, y, 1, 1);
      box(pen, INK, x - 2, y - up, 2, 1);
      box(pen, INK, x + 1, y - up, 2, 1);
    }

  // The land slides up in layers.
  const rise = (from: number) => Math.round((1 - ease(part(age, from, 700))) * (h - horizon + 50));
  const far = horizon + rise(0);
  const peak = (colour: string, x: number, base: number, half: number, tall: number) =>
    shape(pen, colour, [
      [x - half, base],
      [x, base - tall],
      [x + half, base],
    ]);
  const farColour = through(LAND.far, dusk);
  peak(farColour, cx - 52, far, 70, 36);
  peak(farColour, cx - 150, far, 60, 28);
  peak(farColour, cx + 140, far, 66, 34);
  const nearColour = through(LAND.near, dusk);
  const near = horizon + rise(100);
  peak(nearColour, cx + 54, near, 62, 28);
  peak(nearColour, cx + 160, near, 50, 20);
  peak(nearColour, cx - 112, near, 44, 18);

  const ground = horizon + rise(200);
  box(pen, through(LAND.grass, dusk), 0, ground, w, h);
  shape(pen, through(LAND.seam, dusk), [
    [0, ground + 10],
    [w, ground],
    [w, ground + 6],
    [0, ground + 24],
  ]);
  shape(pen, through(LAND.path, dusk), [
    [cx - 3, ground],
    [cx + 3, ground],
    [cx + 30, ground + h - horizon],
    [cx - 34, ground + h - horizon],
  ]);
  // Fireflies over the grass.
  if (idle)
    for (let n = 0; n < 8; n++) {
      if ((idle + n * 700) % 2400 > 1500) continue;
      const x = spread(n + 60) * w + Math.sin(idle / 700 + n) * 4;
      const y = horizon + 6 + spread(n + 70) * (h - horizon - 8) - ((idle / 260 + n * 3) % 8);
      box(pen, "#fff0b0", Math.round(x), Math.round(y), 1, 1);
    }

  // The heroes walk up into view, then breathe.
  const climb = Math.round((1 - overshoot(part(age, 700, 700))) * 60) + duck;
  const breath = (offset: number) => (idle && (idle + offset) % 2200 < 1100 ? 1 : 0);
  if (age > 700) {
    hero(pen, "boy", cx - 60, h - 49 + climb + breath(0), dusk * 0.18);
    hero(pen, "girl", cx + 2, h - 49 + climb + breath(600), dusk * 0.18);
  }

  // Short pictures, like the share image, tuck the name up so it clears their hats.
  const top = h < 120 ? 3 : Math.max(6, Math.round(h * 0.07));
  name(pen, cx, top, age, still);
  ribbon(pen, cx, top + (h < 120 ? 31 : 33), age);

  // Blinks slowly, and stays put for people who asked for less motion.
  if (prompt && age >= INTRO - 300 && idle % 1400 < 1000) {
    const wide = measure(prompt) + 17;
    const x = cx - Math.floor(wide / 2);
    const y = Math.round((top + 51 + horizon) / 2) - 6;
    box(pen, NAVY, x + 2, y + 2, wide, 15);
    box(pen, CREAM, x, y, wide, 15);
    box(pen, "#ee6444", x, y, 3, 15);
    write(pen, prompt, x + 10, y + 4, INK);
  }
}

/** The mark for tabs and home screens: the sun going down between two peaks, `n` pixels square. */
export function drawIcon(pen: Pen, n: number) {
  const s = n / 16;
  const at = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x * s, y * s]);
  const bands = ["#4c3c74", "#8c4c80", "#cc5c68", "#f08c54"];
  bands.forEach((c, i) =>
    box(pen, c, 0, Math.round((i * n * 13) / 64), n, Math.ceil((n * 13) / 64)),
  );
  disc(pen, "#ffe49c", Math.round(8 * s), Math.round(8.5 * s), Math.round(5 * s));
  shape(
    pen,
    "#6c3460",
    at([
      [-2, 13],
      [4, 7],
      [11, 13],
    ]),
  );
  shape(
    pen,
    "#3c2450",
    at([
      [6, 13],
      [12, 8],
      [18, 13],
    ]),
  );
  box(pen, "#285c50", 0, Math.round(13 * s), n, n);
  shape(
    pen,
    "#e0a884",
    at([
      [7, 13],
      [9, 13],
      [11, 16],
      [5, 16],
    ]),
  );
}
