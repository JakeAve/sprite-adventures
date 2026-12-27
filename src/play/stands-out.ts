import { INK } from "../map/draw";
import { mix } from "./backdrops";

type Picture = { w: number; h: number; data: ArrayLike<number> };

/**
 * Creatures that lose more than that somewhere, for Jake to accept: `<id> <view> <place> <time>`.
 * Their colours are the background's own. A new one means the background needs work first.
 */
export const EXCEPTIONS: string[] = [
  "harebinger front field morning",
  "ribbonaga front field morning",
  "sorbear front field morning",
  "brinepod back field morning",
  "sorbear back field morning",
  "stegleaf back field morning",
  "ribbonaga front field day",
  "voltide front field day",
  "thinklet back field day",
  "fumox back field day",
  "quillmind front field night",
  "stegleaf back field night",
  "galleghast front forest morning",
  "magpike back forest morning",
  "pilfer back forest morning",
  "magpike back forest day",
  "grizzloak front forest night",
  "grizzloak back forest night",
  "harebinger front water morning",
  "voltide front water day",
  "quillmind front water night",
  "sorbear front cave day",
];

/** What is behind a creature once its shadow, at 3, 2, is drawn there. */
export function shaded(
  { w, h, data }: Picture,
  behind: (x: number, y: number) => string,
): (x: number, y: number) => string {
  return (x, y) => {
    const [i, j] = [x - 3, y - 2];
    const dark = i >= 0 && j >= 0 && i < w && j < h && data[(j * w + i) * 4 + 3] > 0;
    return dark ? mix(behind(x, y), INK, 0.3) : behind(x, y);
  };
}

/** Worked out once a colour: the test asks for millions of pixels. */
const KNOWN = new Map<number, number[]>();

/** A colour as lightness, green to red and blue to yellow (OKLab), where equal steps look equal. */
function seen(rgb: number) {
  const known = KNOWN.get(rgb);
  if (known) return known;
  const [r, g, b] = [16, 8, 0].map((shift) => {
    const v = ((rgb >> shift) & 255) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0815 * b);
  const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
  const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  const lab = [
    0.2105 * l + 0.7936 * m - 0.0041 * s,
    1.978 * l - 2.4286 * m + 0.4506 * s,
    0.0259 * l + 0.7828 * m - 0.8087 * s,
  ];
  KNOWN.set(rgb, lab);
  return lab;
}

/**
 * Set from the approved mockup. With 0.07 as too close, at most 8% of an edge was lost in it: Wickling
 * in front of the sun. Oakub's back lost 3% there, and neither lost any at night.
 */
const TOO_CLOSE = 0.07;
export const MOST_LOST = 0.12;

/**
 * The part of a creature's edge, from 0 to 1, that is too close in colour to what is behind it.
 * Each side of a pixel that meets empty space counts once, against the background just outside.
 */
export function lostEdge(
  { w, h, data }: Picture,
  behind: (x: number, y: number) => string,
): number {
  const solid = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
  let edge = 0;
  let lost = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      const at = (y * w + x) * 4;
      const mine = seen((data[at] << 16) | (data[at + 1] << 8) | data[at + 2]);
      for (const [i, j] of [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ]) {
        if (solid(i, j)) continue;
        const colour = behind(i, j);
        const its = seen(parseInt(colour.slice(1), 16));
        edge++;
        if (Math.hypot(...mine.map((v, n) => v - its[n])) < TOO_CLOSE) lost++;
      }
    }
  return edge ? lost / edge : 0;
}
