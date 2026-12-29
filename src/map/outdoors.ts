import { noise, TILE, type When } from "./draw";
import { roofOf, type Spot } from "./zones";

/*
 * Picks the finished outdoor tiles for a map made of letters.
 *
 * Ground   . grass  f flowers  w tall grass  W the same on a road  p path  X path at the map's edge  ~ water
 * Standing T tree  B fence  S sign  L lamp and A lantern, two tiles tall, on grass
 *          G bug jar, two tiles wide and two tall, so put four together
 *          Q waterwheel, two tiles wide and three tall, standing in water. It turns
 * Building 1 red roof  2 blue roof  3 brown roof  H wall  o window  D door
 *
 * A roof is at least two rows. A door is two tiles tall, so put an H above each D. Keep windows
 * and doors off the ends of a wall.
 *
 * At night, lamps, lanterns, bug jars and the bottom windows of a wall light the ground.
 */
export type TileSheet =
  | "grass"
  | "path"
  | "water"
  | "fence"
  | "tree"
  | "roof"
  | "wall"
  | "sign"
  | "lamp"
  | "lantern"
  | "bug-jar"
  | "waterwheel";
/** One 16x16 cell of a sheet, and where it goes in map pixels. */
export type Stamp = { sheet: TileSheet; col: number; row: number; x: number; y: number };

/** A round light on the ground, in map pixels, and how far each of its steps reaches. */
export type Pool = { x: number; y: number; outer: number; inner: number };
/** No light reaches further. A part of a map has a margin this wide, so it knows of all light on it. */
export const REACH = 32;

/** How dark a shadow is, as the opacity of INK over the ground. */
export const SHADE = 0.3;

/** One tile wide and two tall, by letter. They stand anywhere, inside or out. */
export type Stack = "beehive" | "paper-roll" | "hushboard" | "press" | "bike-rack" | "case";
export const STACKS: Record<string, Stack> = {
  h: "beehive",
  n: "paper-roll",
  k: "hushboard",
  K: "press",
  "&": "bike-rack",
  Z: "case",
};

/** Two tiles tall, by letter, and lit at night. */
export const LAMPS: Record<string, "lamp" | "lantern"> = { L: "lamp", A: "lantern" };
/** The light of each, from the corner of its tile. */
const GLOW = {
  lamp: { x: 8, y: 14, outer: 28, inner: 18 },
  lantern: { x: 12, y: 12, outer: 30, inner: 19 },
};

const WALLS = "HoD";
const ROOFS = "123";

/** The cell of the roof sheet for a tile, from the letters around it. Undefined if it is no roof. */
export function roofCell(at: (dx: number, dy: number) => string | undefined) {
  const tile = (dx: number, dy: number) => roofOf(at(dx, dy) ?? "");
  const letter = tile(0, 0);
  if (!letter || !ROOFS.includes(letter)) return undefined;
  const is = (dx: number, dy: number) => tile(dx, dy) === letter;
  return {
    col: !is(-1, 0) ? 0 : is(1, 0) ? 1 : 2,
    row: ROOFS.indexOf(letter) * 3 + (!is(0, -1) ? 0 : is(0, 1) ? 1 : 2),
  };
}

/**
 * The ground, the light on it, and everything on it that casts a shadow, each in the order to draw it.
 * `from` is where these rows start in a bigger map, so that the grass differs from one part to the next.
 */
export function place(
  rows: string[],
  when: When,
  from: Spot = [0, 0],
): { ground: Stamp[]; pools: Pool[]; standing: Stamp[] } {
  const ground: Stamp[] = [];
  const pools: Pool[] = [];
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

    const roof = roofCell((dx, dy) => rows[ty + dy]?.[tx + dx]);

    const [nx, ny] = [tx + from[0], ty + from[1]];
    const tufts = (noise(nx + 2, ny) > 0.6 ? 1 : 0) + (noise(nx + 10, ny) > 0.6 ? 2 : 0);
    const cover = letter === "f" ? 4 : letter === "w" ? 5 : letter === "W" ? 6 : tufts;
    ground.push({ sheet: "grass", col: cover, row: 0, x, y });

    if (".fwW".includes(letter)) return;
    if (letter === "Q") {
      const row = near(0, -1, "Q") ? (near(0, -2, "Q") ? 2 : 1) : 0;
      standing.push({ sheet: "waterwheel", col: near(-1, 0, "Q") ? 1 : 0, row, x, y });
    }
    if ("pX".includes(letter)) ground.push({ sheet: "path", ...edges("pXDW", true) });
    else if ("~Q".includes(letter)) ground.push({ sheet: "water", ...edges("~Q", true) });
    else if (letter === "B") standing.push({ sheet: "fence", ...edges("B") });
    else if (letter === "S") standing.push({ sheet: "sign", col: 0, row: 0, x, y });
    else if (LAMPS[letter]) {
      const sheet = LAMPS[letter];
      const col = when === "night" ? 1 : 0;
      for (const row of [0, 1]) standing.push({ sheet, col, row, x, y: y - TILE + row * TILE });
      const glow = GLOW[sheet];
      if (col) pools.push({ ...glow, x: x + glow.x, y: y + glow.y });
    } else if (letter === "G") {
      const night = when === "night";
      const col = (near(-1, 0, "G") ? 1 : 0) + (night ? 2 : 0);
      standing.push({ sheet: "bug-jar", col, row: near(0, 1, "G") ? 0 : 1, x, y });
      // Only from the bottom right, so a jar cut by the edge of a part adds no light in the wrong place.
      if (night && near(-1, 0, "G") && near(0, -1, "G"))
        pools.push({ x, y: y + 8, outer: 32, inner: 24 });
    } else if (letter === "T")
      for (const row of [0, 1])
        for (const col of [0, 1])
          standing.push({
            sheet: "tree",
            col,
            row,
            x: x - TILE / 2 + col * TILE,
            y: y - TILE + row * TILE,
          });
    else if (roof) standing.push({ sheet: "roof", ...roof, x, y });
    else if (WALLS.includes(letter)) {
      const door = letter === "D" || near(0, 1, "D");
      const pane = when === "night" ? 4 : 3;
      const col = door ? 5 : letter === "o" ? pane : side(WALLS);
      standing.push({ sheet: "wall", col, row: near(0, 1, WALLS) ? 0 : 1, x, y });
      // On the last row there may be more wall below, but its light would be out of sight.
      if (letter === "o" && when === "night" && !near(0, 1, WALLS, true))
        pools.push({ x: x + 8, y: y + TILE, outer: 20, inner: 12 });
    } else throw new Error(`No tile for "${letter}" at column ${tx}, row ${ty}`);
  };

  rows.forEach((row, ty) => row.split("").forEach((letter, tx) => put(letter, tx, ty)));
  return { ground, pools, standing };
}
