import { INK } from "../map/draw";
import type { Badge } from "../map/story";
import { LINE_HEIGHT, measure, write, type Pen } from "./lettering";

export type Box = [x: number, y: number, w: number, h: number];
export type ListFrame = {
  panel: Box;
  /** Where the rows go. It scrolls when they don't all fit. */
  area: Box;
  rowH: number;
  /** A second panel, for a line about the picked row. */
  help?: Box;
};
/** A `badge` shows its picture before the label. */
export type ListRow = { label: string; value?: () => string; badge?: Badge };
/** How far a badge moves the label over. */
export const BADGE_W = 20;

export const PAPER = "#fff6e4";
const EDGE = "#ee6444";
const DROP = "#25447a";
export const PICK = "#cc4030";

export function drawPanel(pen: Pen, [x, y, w, h]: Box) {
  pen.fillStyle = DROP;
  pen.fillRect(x + 2, y + 2, w - 2, h - 2);
  pen.fillStyle = PAPER;
  pen.fillRect(x, y, w - 2, h - 2);
  pen.fillStyle = EDGE;
  pen.fillRect(x, y, 3, h - 2);
}

export function drawText(pen: Pen, lines: string[], x: number, y: number, step = 11) {
  lines.forEach((line, i) => write(pen, line, x, y + i * step, INK));
}

/** A small arrow: there is more this way. */
export function drawMore(pen: Pen, x: number, y: number, up = false) {
  pen.fillStyle = PICK;
  [7, 5, 3, 1].forEach((w, i) => pen.fillRect(x + i, y + (up ? 3 - i : i), w, 1));
}

export function drawCursor(pen: Pen, x: number, y: number) {
  pen.fillStyle = PICK;
  [1, 2, 3, 4, 3, 2, 1].forEach((w, i) => pen.fillRect(x, y + i, w, 1));
}

/** The first row in view and how many fit, with the picked row near the middle. */
export function inView({ area, rowH }: ListFrame, count: number, at: number) {
  const fits = Math.floor(area[3] / rowH);
  const first = Math.max(0, Math.min(count - fits, at - Math.floor(fits / 2)));
  return { first, fits };
}

/** Where row `i` is, or null if it is scrolled out of view. */
export function rowBox(frame: ListFrame, count: number, at: number, i: number): Box | null {
  const { first, fits } = inView(frame, count, at);
  if (i < first || i >= Math.min(count, first + fits)) return null;
  const [x, y, w] = frame.area;
  return [x, y + (i - first) * frame.rowH, w, frame.rowH];
}

/** `over` is a panel drawn on top afterwards. Rows it would cut are left out. */
export function drawList(
  pen: Pen,
  frame: ListFrame,
  rows: ListRow[],
  at: number,
  over?: Box,
  drawBadge?: (badge: Badge, x: number, y: number) => void,
) {
  drawPanel(pen, frame.panel);
  const { first, fits } = inView(frame, rows.length, at);
  const [x, y, w, h] = frame.area;
  // A list that scrolls keeps a column on the right for its arrows.
  const right = x + w - (rows.length > fits ? 10 : 0);
  rows.forEach(({ label, value, badge }, i) => {
    const box = rowBox(frame, rows.length, at, i);
    if (!box) return;
    const top = box[1] + Math.floor((frame.rowH - 7) / 2);
    if (over && top < over[1] + over[3] && top + LINE_HEIGHT > over[1]) return;
    if (i === at) drawCursor(pen, x, top);
    if (badge) drawBadge?.(badge, x + 9, box[1] + 1);
    write(pen, label, x + 9 + (badge ? BADGE_W : 0), top, INK);
    if (value) write(pen, value(), right - measure(value()), top, INK);
  });
  if (first > 0) drawMore(pen, x + w - 7, y, true);
  if (first + fits < rows.length) drawMore(pen, x + w - 7, y + h - 4);
}
