import { noise, TILE, type When } from "./draw";
import type { Spot } from "./zones";

/*
 * Picks the finished outdoor tiles for a map made of letters.
 *
 * Ground   . grass  f flowers  w tall grass  p path  X path at the map's edge  ~ water
 * Standing T tree  B fence  S sign
 * Building 1 red roof  2 blue roof  3 brown roof  H wall  o window  D door
 *
 * A roof is at least two rows. A door is two tiles tall, so put an H above each D. Keep windows
 * and doors off the ends of a wall.
 */
export type TileSheet = "grass" | "path" | "water" | "fence" | "tree" | "roof" | "wall" | "sign";
/** One 16x16 cell of a sheet, and where it goes in map pixels. */
export type Stamp = { sheet: TileSheet; col: number; row: number; x: number; y: number };

/** How dark a shadow is, as the opacity of INK over the ground. */
export const SHADE = 0.3;

const WALLS = "HoD";
const ROOFS = "123";

/**
 * The ground, and everything on it that casts a shadow, each in the order to draw it. `from` is where
 * these rows start in a bigger map, so that the grass differs from one part to the next.
 */
export function place(
  rows: string[],
  when: When,
  from: Spot = [0, 0],
): { ground: Stamp[]; standing: Stamp[] } {
  const ground: Stamp[] = [];
  const standing: Stamp[] = [];

  const put = (letter: string, tx: number, ty: number) => {
    const x = tx * TILE;
    const y = ty * TILE;
    /** Whether the tile this many steps away is one of these letters. */
    const near = (dx: number, dy: number, letters: string, edge = false) => {
      const tile = rows[ty + dy]?.[tx + dx];
      return tile === undefined ? edge : letters.includes(tile);
    };
    /** The cell of a 4 by 4 sheet, by which sides are open. */
    const edges = (letters: string, edge = false) => ({
      col: (near(-1, 0, letters, edge) ? 0 : 1) + (near(1, 0, letters, edge) ? 0 : 2),
      row: (near(0, -1, letters, edge) ? 0 : 1) + (near(0, 1, letters, edge) ? 0 : 2),
      x,
      y,
    });
    const side = (letters: string) => (!near(-1, 0, letters) ? 0 : near(1, 0, letters) ? 1 : 2);

    const [nx, ny] = [tx + from[0], ty + from[1]];
    const tufts = (noise(nx + 2, ny) > 0.6 ? 1 : 0) + (noise(nx + 10, ny) > 0.6 ? 2 : 0);
    const cover = letter === "f" ? 4 : letter === "w" ? 5 : tufts;
    ground.push({ sheet: "grass", col: cover, row: 0, x, y });

    if (".fw".includes(letter)) return;
    if ("pX".includes(letter)) ground.push({ sheet: "path", ...edges("pXD", true) });
    else if (letter === "~") ground.push({ sheet: "water", ...edges("~", true) });
    else if (letter === "B") standing.push({ sheet: "fence", ...edges("B") });
    else if (letter === "S") standing.push({ sheet: "sign", col: 0, row: 0, x, y });
    else if (letter === "T")
      for (const row of [0, 1])
        for (const col of [0, 1])
          standing.push({
            sheet: "tree",
            col,
            row,
            x: x - TILE / 2 + col * TILE,
            y: y - TILE + row * TILE,
          });
    else if (ROOFS.includes(letter)) {
      const part = !near(0, -1, letter) ? 0 : near(0, 1, letter) ? 1 : 2;
      const row = ROOFS.indexOf(letter) * 3 + part;
      standing.push({ sheet: "roof", col: side(letter), row, x, y });
    } else if (WALLS.includes(letter)) {
      const door = letter === "D" || near(0, 1, "D");
      const pane = when === "night" ? 4 : 3;
      const col = door ? 5 : letter === "o" ? pane : side(WALLS);
      standing.push({ sheet: "wall", col, row: near(0, 1, WALLS) ? 0 : 1, x, y });
    } else throw new Error(`No tile for "${letter}" at column ${tx}, row ${ty}`);
  };

  rows.forEach((row, ty) => row.split("").forEach((letter, tx) => put(letter, tx, ty)));
  return { ground, standing };
}
