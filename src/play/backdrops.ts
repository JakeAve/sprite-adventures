/*
 * What is behind a battle, one drawing in code for each kind of place, at any size.
 * Flat rectangles only, like the title, so the same code can paint outside a browser.
 * Colours are the day's. Every one is shifted for the time of day as it is painted.
 */
import { grade, INK, type When } from "../map/draw";
import type { Backdrop, Layout, Room } from "./battle";
import type { Pen } from "./lettering";

type Pt = [number, number];

const { abs, ceil, floor, max, min, round, sqrt } = Math;

const channel = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
export const mix = (a: string, b: string, t: number) =>
  `#${[0, 1, 2]
    .map((i) => round(channel(a, i) + (channel(b, i) - channel(a, i)) * t))
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;

/** The same scatter every time, 0 to 1. */
const spread = (n: number) => abs((Math.sin(n * 127.1) * 43758.5) % 1);

/** The moon and the stars. The one colour that night doesn't change. */
const LAMP = "#fff0b0";

/** The ground under your side, for the hero's shadow. */
const GROUND: Record<Backdrop, string> = {
  field: "#a4dc7c",
  forest: "#7cc870",
  water: "#a0d874",
  cave: "#b0cc78",
  indoors: "#b0cc78",
};
/** Caves and rooms look the same all day, as on the map. */
export const timeIn = (place: Backdrop, when: When): When =>
  place === "cave" || place === "indoors" ? "day" : when;
/** A colour at night in warm light. The more of it, the nearer to how it looks by day. */
const warmed = (colour: string, part: number) =>
  mix(grade(colour, "night"), mix(colour, "#ffb850", 0.3), part);
const INNER = 0.85;
const OUTER = 0.45;
export function shadowOn(place: Backdrop, when: When) {
  const ground = GROUND[place];
  const time = timeIn(place, when);
  return mix(time === "night" ? warmed(ground, INNER) : grade(ground, time), INK, 0.3);
}

/** The canvas edges, the ground line, and where each side stands. All in the frame's coordinates. */
type Scene = {
  brush: Brush;
  night: boolean;
  left: number;
  right: number;
  top: number;
  bottom: number;
  ground: number;
  foe: Pt;
  mate: Pt;
};
/** An oval that each side stands on. */
type Spot = [x: number, y: number, rx: number, ry: number];
type Brush = ReturnType<typeof makeBrush>;

/** A round light: its middle, how far it reaches, and the row it starts at. */
type Light = [x: number, y: number, rx: number, ry: number, top: number];

/** Paints shapes a row at a time. Lights fall on them in two hard steps. */
function makeBrush(pen: Pen, when: When, lights: Light[]) {
  const tones = new Map<string, string[]>();
  /** A colour in the dark, in the outer ring of a light and in the inner one. */
  const tonesOf = (colour: string) => {
    let made = tones.get(colour);
    if (!made) {
      const lit = colour === LAMP ? [LAMP, LAMP] : [warmed(colour, OUTER), warmed(colour, INNER)];
      made = [colour === LAMP ? LAMP : grade(colour, when), ...lit];
      tones.set(colour, made);
    }
    return made;
  };
  const span = (colour: string, x: number, y: number, w: number) => {
    if (w <= 0) return;
    const shades = tonesOf(colour);
    const lit = lights.flatMap(([cx, cy, rx, ry, top]) =>
      (y < top ? [] : [1, 0.65]).flatMap((part, i) => {
        const up = (y + 0.5 - cy) / (ry * part);
        const half = abs(up) < 1 ? round(rx * part * sqrt(1 - up * up)) : 0;
        return half ? [{ from: cx - half, to: cx + half, level: i + 1 }] : [];
      }),
    );
    const cuts = [x, x + w, ...lit.flatMap(({ from, to }) => [from, to])]
      .filter((cut) => cut >= x && cut <= x + w)
      .sort((a, b) => a - b);
    cuts.slice(1).forEach((end, i) => {
      const from = cuts[i];
      if (end === from) return;
      const levels = lit.filter((l) => l.from <= from && l.to >= end).map((l) => l.level);
      pen.fillStyle = shades[max(0, ...levels)];
      pen.fillRect(from, y, end - from, 1);
    });
  };
  const box = (colour: string, x: number, y: number, w: number, h: number) => {
    if (!lights.length && w > 0 && h > 0) {
      pen.fillStyle = tonesOf(colour)[0];
      pen.fillRect(x, y, w, h);
      return;
    }
    for (let j = y; j < y + h; j++) span(colour, x, j, w);
  };
  const oval = (colour: string, cx: number, cy: number, rx: number, ry: number) => {
    for (let y = floor(cy - ry); y < cy + ry; y++) {
      const half = round(rx * sqrt(max(0, 1 - ((y + 0.5 - cy) / ry) ** 2)));
      span(colour, cx - half, y, half * 2);
    }
  };
  /** A filled polygon. */
  const shape = (colour: string, ...pts: Pt[]) => {
    const ys = pts.map(([, y]) => y);
    for (let y = floor(min(...ys)); y < max(...ys); y++) {
      const at = y + 0.5;
      const cuts = pts
        .flatMap(([xi, yi], i) => {
          const [xj, yj] = pts.at(i - 1)!;
          return yi > at === yj > at ? [] : [((xj - xi) * (at - yi)) / (yj - yi) + xi];
        })
        .sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const from = round(cuts[i]);
        span(colour, from, y, round(cuts[i + 1]) - from);
      }
    }
  };
  return { box, oval, shape };
}

/** A paper mountain: the side away from the light is a step darker. */
function peak(
  { shape }: Brush,
  [shade, base]: Pt2,
  x: number,
  foot: number,
  half: number,
  tall: number,
) {
  shape(base, [x - half, foot], [x, foot - tall], [x + half, foot]);
  shape(
    shade,
    [x, foot - tall],
    [x + half, foot],
    [x + half * 0.3, foot],
    [x + half * 0.12, foot - tall * 0.5],
  );
}
type Pt2 = [shade: string, base: string];

function cloud({ box }: Brush, colour: string, x: number, y: number) {
  box(colour, x, y + 3, 30, 4);
  box(colour, x + 5, y, 12, 3);
  box(colour, x + 17, y + 1, 7, 2);
}

/** A flat patch to stand on, with a thin lower lip like the paths. */
function patch({ oval }: Brush, [lip, top]: Pt2, [x, y, rx, ry]: Spot) {
  oval(lip, x, y + 2, rx, ry);
  oval(top, x, y, rx, ry);
}

/** Things on the ground: bigger and further apart towards you, and none where a side stands. */
function strew(
  s: Scene,
  gap: number,
  spots: Spot[],
  draw: (x: number, y: number, size: number, n: number) => void,
) {
  let n = 0;
  for (let y = s.ground + 5; y < s.bottom + 8; y += 5 + floor((y - s.ground) / 9)) {
    const size = min(3, 1 + floor((y - s.ground) / 26));
    for (let x = s.left; x < s.right; x += gap + size * 5) {
      n++;
      const at: Pt = [round(x + spread(n) * gap), round(y + spread(n + 50) * 4)];
      const clear = ([cx, cy, rx, ry]: Spot) =>
        ((at[0] - cx) / (rx + 6)) ** 2 + ((at[1] - cy) / (ry + 4)) ** 2 > 1;
      if (spots.every(clear)) draw(...at, size, floor(spread(n + 7) * 20));
    }
  }
}

/** Night has its own colours here, from the approved mockup: a blue sky and violet hills. */
function sky(s: Scene, { foePanel: [x, y, w] }: Layout, cloudy: string) {
  const { brush, left, right, top, bottom, ground, foe, night } = s;
  const [high, low, puff] = night
    ? ["#4c5ca4", "#5468b0", "#6c80c4"]
    : ["#f4bc64", "#f8cc70", cloudy];
  brush.box(low, left, top, right - left, bottom - top);
  brush.box(high, left, top, right - left, ground - 78 - top);
  // Clouds only where there is sky above the foe.
  for (let cy = ground - 66, n = 0; cy > top + 2; cy -= 21, n++)
    for (let cx = left - 20 + ((n * 47) % 70); cx < right; cx += 96)
      cloud(brush, puff, round(cx + spread(n + cx) * 20), cy);
  if (!night) {
    brush.oval("#fbe0a0", foe[0], foe[1] - 32, 40, 40);
    return;
  }
  // The moon is over the foe's panel, or beside it. With no room for either, it comes up low.
  const moon: Pt =
    y - top > 34
      ? [x + floor(w / 2), y - 22]
      : foe[0] - 29 - x - w > 40
        ? [x + w + 24, y + 6]
        : [x + w - 68, ground - 8];
  brush.oval(LAMP, ...moon, 8, 8);
  for (let n = 0; n < ((right - left) * (ground - top)) / 420; n++) {
    const at: Pt = [
      round(left + spread(n + 1) * (right - left)),
      round(top + spread(n + 30) * (ground - top - 24)),
    ];
    if (Math.hypot(at[0] - moon[0], at[1] - moon[1]) < 14) continue;
    brush.box(LAMP, ...at, 1, 1);
    if (n % 5) continue;
    brush.box(LAMP, at[0] - 1, at[1], 3, 1);
    brush.box(LAMP, at[0], at[1] - 1, 1, 3);
  }
}

function field(s: Scene, layout: Layout) {
  const { brush, left, right, top, bottom, ground, foe, mate, night } = s;
  sky(s, layout, "#fbe0a0");
  const far: Pt2 = night ? ["#6c5ca4", "#7c6cb0"] : ["#e48c54", "#ee9a5c"];
  const near: Pt2 = night ? ["#4c4088", "#5c5098"] : ["#cc6848", "#e07c50"];
  const tall = min(1.6, (ground - top) / 46);
  for (let x = foe[0] - 101 - 330, n = 0; x < right + 60; x += 165, n++)
    peak(brush, far, x, ground, 58, round((36 - (n % 2) * 7) * tall));
  for (let x = foe[0] - 41 - 330, n = 0; x < right + 60; x += 110, n++)
    peak(brush, near, x, ground, 46, round((24 + (n % 2) * 3) * tall));
  // A green hill behind the foe: hardly any creature is lost on grass.
  brush.oval("#6cba5c", foe[0] + 6, ground + 6, 68, 38);
  brush.oval("#98d470", foe[0] + 4, ground + 7, 65, 37);

  brush.box("#a4dc7c", left, ground, right - left, bottom - ground);
  // Round trees along the edge of the grass, away from the foe.
  for (let x = left - 4, n = 0; x < right + 8; x += 9 + floor(spread(n) * 9), n++) {
    if (abs(x - foe[0]) < 46) continue;
    const r = 4 + floor(spread(n + 9) * 4);
    brush.oval("#2c7c54", x + 1, ground - r + 3, r, r);
    brush.oval("#48a460", x, ground - r + 2, r - 1, r - 1);
  }
  brush.box("#6cba5c", left, ground, right - left, 2);
  for (let y = ground + 14, step = 0; y < bottom; y += 58, step++)
    brush.shape(
      "#84c868",
      [left, y + 14],
      [right, y - 4],
      [right, y + 6 + step * 4],
      [left, y + 34 + step * 6],
    );
  const spots: Spot[] = [
    [...foe, 38, 7],
    [...mate, 44, 9],
  ];
  for (const spot of spots) patch(brush, ["#6cba5c", "#c8ec9c"], spot);
  strew(s, 22, spots, (x, y, size, n) => {
    if (n % 4 === 0) {
      brush.box("#ffffff", x - size, y, size * 3, size);
      brush.box("#ffffff", x, y - size, size, size * 3);
      brush.box("#f0b430", x, y, size, size);
    } else {
      const c = n % 4 === 1 ? "#6cba5c" : "#c8ec9c";
      brush.shape(c, [x, y], [x + 1 + size, y - 2 - size * 2], [x + 2 + size * 2, y]);
      brush.shape(c, [x + 1 + size, y], [x + 3 + size * 2, y - 1 - size], [x + 4 + size * 3, y]);
    }
  });
}

function forest(s: Scene) {
  const { brush, left, right, top, bottom, ground, foe, mate, night } = s;
  brush.box("#98d470", left, top, right - left, bottom - top);
  if (!night) brush.oval("#a8dc78", foe[0], foe[1] - 32, 42, 42);
  /** Trunks fill the wood from the ground up, thicker and darker as they come closer. */
  const trunks = (
    colour: [string, string],
    gap: number,
    w: number,
    clear: number,
    from: number,
  ) => {
    for (let x = left - 6, n = from; x < right + 10; x += gap * (0.7 + spread(n) * 0.6), n++) {
      const at = round(x);
      if (at + w > foe[0] - clear && at < foe[0] + clear) continue;
      brush.box(colour[1], at, top, w, ground - top + 2);
      brush.box(colour[0], at + w - ceil(w / 3), top, ceil(w / 3), ground - top + 2);
      brush.shape(
        colour[1],
        [at - w / 2, ground + 2],
        [at, ground - w],
        [at + w, ground - w],
        [at + w * 1.5, ground + 2],
      );
    }
  };
  /** Leaves hang down in rounds. */
  const leaves = (colour: string, y: number, r: number, from: number) => {
    brush.box(colour, left, top, right - left, max(0, y - top));
    for (let x = left - 4, n = from; x < right + r; x += r * 1.4, n++)
      brush.oval(colour, round(x), round(y + spread(n) * 6), r, r * 0.8);
  };
  const roof = ground - 46;
  trunks(["#7cc870", "#7cc870"], 15, 4, 0, 1);
  leaves("#7cc870", roof - 5, 12, 5);
  brush.box("#7cc870", left, ground - 5, right - left, 6);
  trunks(["#2c7c54", "#48a460"], 40, 8, 38, 20);
  leaves("#48a460", roof - 16, 13, 15);
  leaves("#2c7c54", roof - 27, 14, 35);
  // Up in the dark, more leaves behind those.
  for (let y = roof - 52, n = 60; y > top - 14; y -= 24, n += 20) {
    leaves("#1c5c48", y, 15, n);
    leaves("#2c7c54", y - 9, 15, n + 9);
  }
  // Bushes at the foot of the trees.
  for (let x = left, n = 0; x < right + 8; x += 11, n++) {
    if (abs(x - foe[0]) < 42) continue;
    const r = 5 + floor(spread(n + 4) * 4);
    brush.oval("#2c7c54", x + 1, ground - 1, r + 1, r);
    brush.oval("#48a460", x, ground - 2, r, r - 1);
  }
  brush.box("#7cc870", left, ground, right - left, bottom - ground);
  brush.box("#48a460", left, ground, right - left, 2);
  for (let y = ground + 12, step = 0; y < bottom; y += 50, step++)
    brush.shape(
      "#6cba5c",
      [left, y],
      [right, y + 12],
      [right, y + 32 + step * 6],
      [left, y + 10 + step * 4],
    );
  const spots: Spot[] = [
    [...foe, 38, 7],
    [...mate, 44, 9],
  ];
  for (const spot of spots) patch(brush, ["#48a460", "#a0d874"], spot);
  strew(s, 24, spots, (x, y, size, n) => {
    if (n % 5 === 0) {
      // A toadstool.
      brush.box("#fff0d4", x + size, y - size * 2, size, size * 2);
      brush.box("#ee6444", x, y - size * 3, size * 3, size);
      brush.box("#ee6444", x + size - 1, y - size * 3 - 1, size + 2, 1);
    } else {
      const c = n % 2 ? "#48a460" : "#a4dc7c";
      for (const lean of [-1, 0, 1])
        brush.shape(
          c,
          [x - 1, y],
          [x + lean * size * 3, y - 2 - size * (lean ? 1 : 2)],
          [x + 1 + size, y],
        );
    }
  });
}

function water(s: Scene, layout: Layout) {
  const { brush, left, right, bottom, ground, foe, mate, night } = s;
  sky(s, layout, "#fff0d4");
  const shore = ground - 8;
  // Far islands.
  const land: Pt2 = night ? ["#4c4088", "#5c5098"] : ["#e07c50", "#ee9a5c"];
  for (let x = foe[0] - 74 - 380, n = 0; x < right + 60; x += 95, n++)
    peak(brush, land, x, shore, 34, 11 + (n % 2) * 6);
  // A green island behind the foe.
  brush.oval("#6cba5c", foe[0] + 6, shore + 2, 60, 28);
  brush.oval("#98d470", foe[0] + 4, shore + 3, 57, 27);
  brush.box("#3470c4", left, shore, right - left, bottom - shore);
  brush.box("#a8d4f4", left, shore, right - left, 1);
  for (let y = ground + 6, h = 5; y < bottom; y += h * 2, h += 3)
    brush.box("#4c90dc", left, y, right - left, h);
  // Each side has a lily pad, with rings around it.
  const pads: Spot[] = [
    [foe[0], foe[1] - 1, 40, 9],
    [mate[0], mate[1] - 14, 58, 31],
  ];
  for (const [x, y, rx, ry] of pads) {
    brush.oval("#a8d4f4", x, y + 1, rx + 5, ry + 4);
    brush.oval("#4c90dc", x, y + 1, rx + 3, ry + 3);
    brush.oval("#48a460", x, y + 2, rx, ry);
    brush.oval("#a0d874", x, y, rx, ry);
    for (const [dx, dy] of [
      [-0.8, -0.5],
      [-0.2, -0.9],
      [0.5, -0.8],
      [0.9, -0.3],
      [0.8, 0.5],
      [-0.9, 0.3],
    ])
      brush.shape(
        "#7cc870",
        [x, y],
        [x + rx * dx, y + ry * dy],
        [x + rx * dx + 2, y + ry * dy + 1],
      );
  }
  strew(s, 26, pads, (x, y, size, n) => {
    const c = n % 3 ? "#a8d4f4" : "#2858a8";
    brush.box(c, x, y, 4 + size * 3, size);
    if (n % 2) brush.box(c, x + 3 + size, y + size, 4 + size * 2, size);
  });
}

function cave(s: Scene) {
  const { brush, left, right, top, bottom, ground, foe, mate } = s;
  brush.box("#74606c", left, top, right - left, bottom - top);
  // Light falls in from a hole behind the foe.
  brush.oval("#98906c", foe[0], foe[1] - 32, 47, 47);
  brush.oval("#b8b47c", foe[0], foe[1] - 32, 39, 39);
  /** Rock teeth, down from the roof or up from the floor. */
  const teeth = (
    colour: Pt2,
    y: number,
    up: boolean,
    gap: number,
    tall: number,
    clear: number,
    from: number,
  ) => {
    for (let x = left - 5, n = from; x < right + gap; x += gap, n++) {
      const h = round(tall * (0.5 + spread(n) * 0.7)) * (up ? -1 : 1);
      const half = gap * 0.62;
      if (abs(x - foe[0]) < clear) continue;
      brush.shape(colour[1], [x - half, y], [x, y + h], [x + half, y]);
      brush.shape(colour[0], [x + half * 0.2, y], [x, y + h], [x + half, y]);
    }
  };
  const roof = ground - 48;
  brush.box("#5c4858", left, top, right - left, max(0, roof - top));
  teeth(["#5c4858", "#5c4858"], max(top, roof), false, 17, 22, 0, 3);
  brush.box("#4c3c50", left, top, right - left, max(0, roof - 18 - top));
  teeth(["#4c3c50", "#4c3c50"], max(top, roof - 18), false, 23, 24, 0, 11);
  // Higher up, more rows of teeth, with crystals between them.
  for (let y = roof - 54, n = 30; y > top; y -= 36, n += 20) {
    teeth(["#5c4858", "#5c4858"], y, false, 27, 26, 0, n);
    teeth(["#4c3c50", "#4c3c50"], y - 2, false, 27, 17, 0, n);
    brush.box("#4c3c50", left, top, right - left, max(0, y - 1 - top));
    for (let i = 0; i < 2; i++) {
      const x = round(left + 12 + (i + spread(n + i)) * (right - left - 30) * 0.5);
      brush.shape("#58b8c0", [x, y + 8], [x + 3, y + 21], [x + 6, y + 8]);
      brush.shape("#a8ecdc", [x, y + 8], [x + 3, y + 21], [x + 3, y + 8]);
    }
  }
  teeth(["#5c4858", "#8c7880"], ground, true, 19, 20, 46, 8);
  brush.box("#b89c94", left, ground, right - left, bottom - ground);
  brush.box("#8c7880", left, ground, right - left, 2);
  for (let y = ground + 14, step = 0; y < bottom; y += 52, step++)
    brush.shape(
      "#a08484",
      [left, y + 6],
      [right, y - 6],
      [right, y + 8 + step * 4],
      [left, y + 30 + step * 6],
    );
  // Moss, where the light reaches.
  const spots: Spot[] = [
    [...foe, 40, 8],
    [mate[0], mate[1] - 12, 54, 28],
  ];
  for (const spot of spots) patch(brush, ["#7c8450", "#b0cc78"], spot);
  strew(s, 28, spots, (x, y, size, n) => {
    if (n % 5 === 0) {
      // A crystal.
      brush.shape("#58b8c0", [x, y], [x + size, y - size * 4], [x + size * 2, y]);
      brush.shape("#a8ecdc", [x, y], [x + size, y - size * 4], [x + size, y]);
    } else {
      brush.oval("#8c7880", x + 1, y + 1, 1 + size * 1.6, size);
      brush.oval("#d8c0b0", x, y, 1 + size * 1.4, size);
    }
  });
}

function indoors(s: Scene, { foePanel: [px, py, pw, ph] }: Layout) {
  const { brush, left, right, top, bottom, ground, foe, mate } = s;
  // A papered wall with a rail, and a round window's light behind the foe.
  brush.box("#94b88c", left, top, right - left, ground - top);
  for (let x = left - ((left - foe[0]) % 12); x < right; x += 12)
    brush.box("#a8c49c", x, top, 6, ground - top);
  brush.oval("#b4d484", foe[0], foe[1] - 32, 40, 40);
  // Windows.
  for (let y = ground - 40; y > top - 30; y -= 58)
    for (let x = foe[0] - 90 - 240; x < right; x += 60) {
      if (abs(x + 11 - foe[0]) < 56 && y > foe[1] - 104) continue;
      // Not half behind the panel.
      if (x + 30 > px && x - 6 < px + pw && y + 30 > py && y - 4 < py + ph) continue;
      brush.box("#7c5044", x - 2, y - 2, 28, 28);
      brush.box("#fbe0a0", x, y, 24, 24);
      brush.shape("#fff6e4", [x, y + 14], [x + 14, y], [x + 21, y], [x, y + 21]);
      brush.box("#a87050", x + 11, y, 2, 24);
      brush.box("#a87050", x, y + 11, 24, 2);
      brush.box("#a87050", x - 4, y + 25, 32, 3);
    }
  brush.box("#a87050", left, ground - 7, right - left, 7);
  brush.box("#d09c70", left, ground - 7, right - left, 2);
  // Floorboards run away from you.
  brush.box("#d8b890", left, ground, right - left, bottom - ground);
  brush.box("#b88c60", left, ground, right - left, 2);
  const deep = bottom - ground;
  for (let n = -30; n < 30; n++) {
    const x = foe[0] - 40 + n * 13;
    const out = foe[0] - 40 + n * 13 * (1 + deep / 60);
    if (max(x, out) < left || min(x, out) > right) continue;
    brush.shape("#c09868", [x, ground + 2], [x + 1, ground + 2], [out + 2, bottom], [out, bottom]);
  }
  // A mat for each side.
  for (const [x, y, rx, ry] of [
    [...foe, 40, 9],
    [mate[0], mate[1] - 12, 56, 29],
  ]) {
    patch(brush, ["#a83030", "#cc4030"], [x, y, rx, ry]);
    patch(brush, ["#94a068", "#b0cc78"], [x, y, rx - 4, ry - 2]);
  }
}

const PLACES: Record<Backdrop, (scene: Scene, layout: Layout) => void> = {
  field,
  forest,
  water,
  cave,
  indoors,
};

/** Fills the canvas behind a battle. Like `arrange`, it measures from the frame's corner. */
export function drawBackdrop(
  pen: Pen,
  place: Backdrop,
  when: When,
  room: Room,
  layout: Layout,
): void {
  const [foeX, foeY] = layout.foe;
  const [mateX, mateY] = layout.mate;
  const time = timeIn(place, when);
  const night = time === "night";
  PLACES[place](
    {
      brush: makeBrush(
        pen,
        time,
        night
          ? [
              [foeX + 33, foeY + 27, 44, 38, -Infinity],
              // On the ground only, or it would light the hills.
              [mateX + 29, mateY + 33, 70, 46, foeY + 44],
            ]
          : [],
      ),
      night,
      left: -room.x,
      right: room.w - room.x,
      top: -room.y,
      bottom: room.h - room.y,
      ground: foeY + 44,
      foe: [foeX + 29, foeY + 53],
      mate: [mateX + 27, mateY + 45],
    },
    layout,
  );
}
