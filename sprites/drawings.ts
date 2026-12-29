import { readdirSync } from "node:fs";
import { CELLS, type Kind } from "./contract.ts";
import type { Sprite } from "./lib.ts";

const KINDS = Object.keys(CELLS) as Kind[];

/** How many rows and columns a kind must have. Tiles can have any number. */
const GRID: Partial<Record<Kind, { rows: number; cols: number[] }>> = {
  people: { rows: 4, cols: [3, 5] },
  creatures: { rows: 1, cols: [2] },
};

/** Draws every sheet in the three folders. */
export async function drawings(): Promise<{ kind: Kind; name: string; sprite: Sprite }[]> {
  const files = KINDS.flatMap((kind) =>
    readdirSync(new URL(`${kind}/`, import.meta.url))
      .filter((file) => file.endsWith(".ts"))
      .map((file) => ({ kind, url: new URL(`${kind}/${file}`, import.meta.url).href })),
  );
  const found = await Promise.all(
    files.map(async ({ kind, url }) => {
      const { SHEETS } = (await import(url)) as { SHEETS: Record<string, () => Sprite> };
      return Object.entries(SHEETS).map(([name, draw]) => ({ kind, name, sprite: draw() }));
    }),
  );
  return found.flat();
}

/** Everything wrong with a sheet, in words. Empty when it is fine. */
export function faults(kind: Kind, { w, h, p }: Sprite, name = ""): string[] {
  const cell = CELLS[kind];
  const cols = w / cell.w;
  const rows = h / cell.h;
  if (!cols || !rows || !Number.isInteger(cols) || !Number.isInteger(rows))
    return [`${w}x${h} is not a whole number of ${cell.w}x${cell.h} cells`];

  const found: string[] = [];
  const grid = GRID[kind];
  if (grid && rows !== grid.rows) found.push(`has ${rows} rows, not ${grid.rows}`);
  if (grid && !grid.cols.includes(cols))
    found.push(`has ${cols} columns, not ${grid.cols.join(" or ")}`);

  for (const c of new Set(p))
    if (c !== null && !/^#[0-9a-f]{6}$/.test(c))
      found.push(`"${c}" is not a lowercase #rrggbb color`);

  // A mask's clear cell is a whole tile that goes in front of people.
  if (name.endsWith("-ground")) return found;

  const full = new Set(
    p.flatMap((c, i) =>
      c ? [Math.floor(Math.floor(i / w) / cell.h) * cols + Math.floor((i % w) / cell.w)] : [],
    ),
  );
  for (let i = 0; i < cols * rows; i++)
    if (!full.has(i)) found.push(`column ${i % cols}, row ${Math.floor(i / cols)} is empty`);
  return found;
}
