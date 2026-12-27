// Drawing helpers for every sheet.
import { crc32, deflateSync } from "node:zlib";
import { CELLS, type Kind } from "./contract.ts";
export type Sprite = { w: number; h: number; p: (string | null)[] };
export type Pt = [number, number];
export type Quad = [number, number, number, number];
export type Creature = {
  name: string;
  group: "grass" | "fire" | "water" | "legendary" | "wild";
  stage?: 1 | 2 | 3;
  role?: "pair" | "morning" | "day" | "night" | "secret";
  draw: () => Sprite;
  back?: () => Sprite;
};

export const INK = "#22304c",
  WHITE = "#fff6e4";
export const buf = (w = 58, h = 56): Sprite => ({ w, h, p: Array(w * h).fill(null) });
export const get = (b: Sprite, x: number, y: number) =>
  x < 0 || y < 0 || x >= b.w || y >= b.h ? null : b.p[y * b.w + x];
export const set = (b: Sprite, x: number, y: number, c: string | null) => {
  x = Math.round(x);
  y = Math.round(y);
  if (c && x >= 0 && y >= 0 && x < b.w && y < b.h) b.p[y * b.w + x] = c;
};
export const rect = (b: Sprite, x: number, y: number, w: number, h: number, c: string) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(b, x + i, y + j, c);
};
export const blit = (d: Sprite, s: Sprite) =>
  s.p.forEach((c, i) => {
    if (c) d.p[i] = c;
  });
export const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a: string, b: string, t: number) => {
  const A = rgb(a),
    B = rgb(b);
  return (
    "#" +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, "0"),
    ).join("")
  );
};
export function line(b: Sprite, x0: number, y0: number, x1: number, y1: number, c: string, w = 1) {
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
  for (let i = 0; i <= n; i++) rect(b, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, w, w, c);
}
export const path = (b: Sprite, pts: Pt[], c: string, w?: number) =>
  pts.slice(1).forEach((p, i) => line(b, ...pts[i], ...p, c, w));
export function poly(b: Sprite, pts: Pt[], c: string | ((x: number, y: number) => string)) {
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      let on = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i],
          [xj, yj] = pts[j],
          Y = y + 0.5;
        if (yi > Y !== yj > Y && x + 0.5 < ((xj - xi) * (Y - yi)) / (yj - yi) + xi) on = !on;
      }
      if (on) set(b, x, y, typeof c === "function" ? c(x, y) : c);
    }
}
// Two-tone ellipse, r=[shade,base]. Draws a seam where it overlaps something already there.
export function ell(
  b: Sprite,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  r: string[],
  {
    rot = 0,
    clip = () => true,
    seams = true,
  }: { rot?: number; clip?: (x: number, y: number) => boolean; seams?: boolean } = {},
) {
  const c = Math.cos(rot),
    s = Math.sin(rot),
    q = (x: number, y: number) => {
      const dx = x + 0.5 - cx,
        dy = y + 0.5 - cy;
      return [(dx * c + dy * s) / rx, (-dx * s + dy * c) / ry];
    };
  const inside = (x: number, y: number) => {
      const [u, v] = q(x, y);
      return u * u + v * v <= 1 && clip(x, y);
    },
    old = b.p.slice(),
    out: [number, number, string][] = [],
    R = Math.max(rx, ry);
  for (let y = Math.floor(cy - R); y < cy + R; y++)
    for (let x = Math.floor(cx - R); x < cx + R; x++) {
      if (!inside(x, y)) continue;
      const [u, v] = q(x, y),
        nx = u * c - v * s,
        ny = u * s + v * c,
        z = Math.sqrt(Math.max(0, 1 - u * u - v * v)),
        l = -0.45 * nx - 0.6 * ny + 0.66 * z;
      const seam =
        seams &&
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(
          ([i, j]) =>
            !inside(x + i, y + j) &&
            x + i >= 0 &&
            y + j >= 0 &&
            x + i < b.w &&
            y + j < b.h &&
            old[(y + j) * b.w + x + i],
        );
      out.push([x, y, seam || l < 0.1 ? r[0] : r[1]]);
    }
  out.forEach((o) => set(b, ...o));
}
export const eye = (b: Sprite, x: number, y: number, w = 3, h = 4) => {
  rect(b, x, y, w, h, INK);
  set(b, x, y, WHITE);
  if (w > 2) set(b, x + 1, y, WHITE);
};
export const flip = (b: Sprite) => {
  const o = buf(b.w, b.h);
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) o.p[y * b.w + x] = b.p[y * b.w + b.w - 1 - x];
  return o;
};
export const mirror = (b: Sprite, draw: (h: Sprite) => void) => {
  const h = buf(b.w, b.h);
  draw(h);
  blit(b, h);
  blit(b, flip(h));
};

function chunk(type: string, data: Uint8Array) {
  const body = Buffer.concat([Buffer.from(type), data]),
    out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}
export function png({ w, h, p }: Sprite) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 6], 8);
  const raw = Buffer.alloc(h * (w * 4 + 1));
  p.forEach((c, i) => {
    if (c)
      raw.writeUInt32BE(
        parseInt(c.slice(1) + "ff", 16),
        Math.floor(i / w) * (w * 4 + 1) + 1 + (i % w) * 4,
      );
  });
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Puts frames on a grid of cells, each at the left and on the bottom edge of its cell. */
export function sheet(kind: Kind, rows: Sprite[][]): Sprite {
  const cell = CELLS[kind];
  const out = buf(cell.w * Math.max(0, ...rows.map((row) => row.length)), cell.h * rows.length);
  rows.forEach((row, r) =>
    row.forEach((frame, c) => {
      if (frame.w > cell.w || frame.h > cell.h)
        throw new Error(
          `Column ${c}, row ${r} is ${frame.w}x${frame.h}, too big for a ${cell.w}x${cell.h} cell`,
        );
      const left = c * cell.w;
      const top = (r + 1) * cell.h - frame.h;
      frame.p.forEach((colour, i) =>
        set(out, left + (i % frame.w), top + Math.floor(i / frame.w), colour),
      );
    }),
  );
  return out;
}

/** Turns rows of letters into a sprite, one letter per pixel. A dot is clear. */
export function fromRows(rows: string[], colours: Record<string, string>): Sprite {
  const out = buf(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    if (row.length !== out.w)
      throw new Error(`Row ${y} is ${row.length} wide, but row 0 is ${out.w}`);
    row.split("").forEach((letter, x) => {
      if (letter === ".") return;
      if (!Object.hasOwn(colours, letter))
        throw new Error(`No color for "${letter}" at column ${x}, row ${y}`);
      set(out, x, y, colours[letter]);
    });
  });
  return out;
}
