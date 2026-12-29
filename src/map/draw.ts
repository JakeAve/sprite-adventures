import { ahead, isSlope, isTallGrass, keyOf, tileAt, WALK, watched, type World } from "./rules";
import { isUnlit, ZONES, type Place, type ZoneId } from "./zones";

/*
 * What all the map drawing shares: the tile size, the times of day and their colours. Also colours a
 * zone by what each tile does.
 */
export type When = "morning" | "day" | "night";
/** Warm light at night falls in two hard steps. This is how near each brings a colour to the day's. */
const STEPS = { outer: 0.45, inner: 0.85 };
export type Light = When | keyof typeof STEPS;
export const TILE = 16;

export const INK = "#22304c";
const LIT = "#ffdc78";
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const hex = (v: number[]) =>
  `#${v
    .map((n) => Math.min(255, Math.round(n)))
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;
export const mix = (a: string, b: string, t: number) => {
  const to = rgb(b);
  return hex(rgb(a).map((v, i) => v + (to[i] - v) * t));
};
/** Morning and night are colour shifts of the day art. Lit windows keep their brightness. */
export function grade(c: string, when: Light): string {
  if (when === "outer" || when === "inner")
    return mix(grade(c, "night"), mix(c, "#ffb850", 0.3), STEPS[when]);
  if (when === "day" || c === LIT) return c;
  const [scale, lift] =
    when === "night"
      ? [
          [0.34, 0.4, 0.66],
          [14, 16, 42],
        ]
      : [
          [0.88, 0.76, 0.74],
          [34, 28, 38],
        ];
  return hex(rgb(c).map((n, i) => n * scale[i] + lift[i]));
}

/** People take only part of the time-of-day shift, so they stay easy to see. */
export const partGrade = (c: string, when: Light) => mix(c, grade(c, when), 0.4);

/** A steady 0 to 1 for each tile, so the ground varies but never flickers. */
export const noise = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5;
  return n - Math.floor(n);
};

/** What each tile does, for the test view. */
export const KINDS = {
  walk: ["#e8e4d8", "Walk"],
  solid: ["#4a4f5c", "Solid"],
  grass: ["#8cd07c", "Tall grass"],
  water: ["#6caae8", "Water: needs surf"],
  ledge: ["#f0b430", "Ledge, one way"],
  gate: ["#e8704c", "Needs an ability"],
  way: ["#b48ce8", "Takes you somewhere"],
  answer: ["#f0a0c0", "Solid, answers the action key"],
  moves: ["#6cd0d0", "Moves you"],
  watched: ["#f8d8e4", "Trainer’s view"],
  dark: ["#a8a498", "Dark until lit"],
} as const;

function kindAt(world: World, at: Place): keyof typeof KINDS {
  const c = tileAt(world, at);
  if (isTallGrass(world, at)) return "grass";
  if (isSlope(world, at) || c === "_") return "moves";
  if (c === "~") return "water";
  if ("v<>".includes(c)) return "ledge";
  if ("CROg@Y".includes(c)) return "gate";
  if ("DMXmudq%0".includes(c)) return "way";
  if ("S$iNbVtc".includes(c)) return "answer";
  if (WALK.includes(c)) return isUnlit(at) ? "dark" : "walk";
  return "solid";
}

const MARKS: Record<string, string> = {
  v: "↓",
  "<": "←",
  ">": "→",
  C: "cut",
  R: "smash",
  O: "push",
  g: "fill",
  "@": "whirl",
  Y: "climb",
};

/** Colours a zone by what each tile does. `size` is canvas pixels per tile. */
export function drawKinds(x: CanvasRenderingContext2D, world: World, zone: ZoneId, size: number) {
  const seen = new Set<string>();
  for (const { id, at, dir } of world.people[zone])
    if (ZONES[zone].people[id].trainer)
      for (const p of watched(world, { zone, x: at[0], y: at[1] }, dir)) seen.add(keyOf(p));
  x.textAlign = "center";
  x.textBaseline = "middle";
  ZONES[zone].rows.forEach((row, y) =>
    row.split("").forEach((_, tx) => {
      const at = { zone, x: tx, y };
      const c = tileAt(world, at);
      x.fillStyle = KINDS[seen.has(keyOf(at)) ? "watched" : kindAt(world, at)][0];
      x.fillRect(tx * size, y * size, size - 1, size - 1);
      x.fillStyle = INK;
      // Rails, on the sides you cannot cross.
      if (c === "=")
        for (const dir of ["up", "down"] as const)
          if (tileAt(world, ahead(at, dir)) !== "=")
            x.fillRect(tx * size, y * size + (dir === "up" ? 0 : size - 4), size, 4);
      const mark = MARKS[c];
      if (!mark) return;
      x.font = `600 ${mark.length > 1 ? size * 0.32 : size * 0.6}px system-ui, sans-serif`;
      x.fillText(mark, (tx + 0.5) * size, (y + 0.5) * size);
    }),
  );
}
