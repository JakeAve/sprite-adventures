import { TILE, type When } from "./draw";
import { LAMPS, place, STACKS, type Pool, type Stack, type Stamp } from "./outdoors";
import type { Spot } from "./zones";

/*
 * Picks the finished tiles for a cave, a forest or open country, from a map made of letters.
 * Everything in outdoors.ts works here too. These are the letters it doesn't have:
 *
 * Ground   , sand  = bridge, left to right only  E steps  s slope  _ ice
 * Water    @ whirlpool  Y waterfall
 * Solid    # cliff, or cave wall  r rock, in water unless it is in a cave
 * Standing I city wall and U one of its towers, five tall. Two D between towers are its gate
 *          c counter  h beehive  n paper roll  k hushboard stack  K hand press, the stacks and press two tiles tall
 *          & bike rack  Z display case, two tiles tall too, but meant for rooms
 * Ledges   v < > hop over in that direction
 * Cleared  C bush  R cracked rock  O boulder  g hole a boulder fills
 * Ways     M cave mouth  q ladder  % hole  0 warp panel  and in a cave only: m exit  u stairs
 * Answers  i item
 *
 * The land is the floor under everything, so . is grass, forest floor or cave floor. A cave has no
 * f, w or W.
 */
export type Land = "grass" | "forest" | "murk" | "cave";
/**
 * A whole map drawn as one sheet, a cell a tile. Its night sheet has the lit windows, and its later
 * sheets everything that a zone's `later` changes. Its ground sheet is clear where the picture goes in
 * front of people. A picture with nothing to walk behind has none.
 */
export type Picture = "cardstoke" | "cardstoke-wall";
export type PictureSheet = `${Picture}${"" | "-later"}${"" | "-night"}` | `${Picture}-ground`;
export type WildSheet =
  | Stack
  | PictureSheet
  | "counter"
  | "city-wall"
  | "forest-floor"
  /* The forest floor, path and tree leaves, darkened as they load. */
  | "murk-floor"
  | "murk-path"
  | "murk-tree"
  | "cave-floor"
  | "sand"
  | "surf"
  | "pale-tree"
  | "cliff"
  | "cave-wall"
  | "ice"
  | "ledge"
  | "bridge"
  | "passage"
  | "rock"
  | "boulder"
  | "cracked-rock"
  | "bush"
  | "pit"
  | "item"
  | "waterfall"
  | "whirlpool"
  | "ripple";
export type WildStamp = Omit<Stamp, "sheet"> & { sheet: Stamp["sheet"] | WildSheet };

const FLOOR = {
  grass: "grass",
  forest: "forest-floor",
  murk: "murk-floor",
  cave: "cave-floor",
} as const;
const LEDGES = "v<>";
/** In the order of the columns of `passage`, and of `pit`. */
const PASSAGES = "EsMmuq0";
const PITS = "%g";
const SINGLE: Record<string, WildSheet> = {
  O: "boulder",
  R: "cracked-rock",
  C: "bush",
  i: "item",
};

/**
 * Everything that keeps still: the ground, the light on it, and what casts a shadow, each in the order
 * to draw it. `from` is where these rows start in a bigger map, and `landAt` is for rows that run
 * across a join into another land.
 */
export function placeWild(
  rows: string[],
  when: When,
  land: Land,
  from?: Spot,
  landAt: (x: number, y: number) => Land = () => land,
): { ground: WildStamp[]; pools: Pool[]; standing: WildStamp[] } {
  const cave = land === "cave";
  const isWater = (letter: string) => "~@Y".includes(letter) || (letter === "r" && !cave);

  const at = (x: number, y: number) => rows[y]?.[x];
  /** City wall, a tower of it, or its gate. */
  const isCity = (x: number, y: number) => {
    const tile = at(x, y);
    return (
      tile === "I" ||
      tile === "U" ||
      (tile === "D" && (at(x - 1, y) === "U" || at(x + 1, y) === "U"))
    );
  };

  /** The letter `place` is given, so that its path and water join ours. */
  const swap = (letter: string, x: number, y: number) => {
    if (cave && "fwW".includes(letter))
      throw new Error(`No tile for "${letter}" at column ${x}, row ${y}`);
    if (isCity(x, y)) return letter === "D" ? "p" : ".";
    if ("=EsM".includes(letter)) return "p";
    if (isWater(letter)) return "~";
    return `,#v<>CROg%i_q0rchnkK&Z${cave ? "mu" : ""}`.includes(letter) ? "." : letter;
  };
  const placed = place(
    rows.map((row, y) =>
      row
        .split("")
        .map((letter, x) => swap(letter, x, y))
        .join(""),
    ),
    when,
    from,
  );

  const beside = (x: number, y: number, is: (x: number, y: number) => boolean) =>
    is(x - 1, y) || is(x + 1, y) || is(x, y - 1) || is(x, y + 1);
  /** Sand, or something standing on it. */
  const beach = (x: number, y: number) => {
    const tile = at(x, y) ?? ".";
    if (".fwWT".includes(tile) || isWater(tile)) return false;
    return tile === "," || beside(x, y, (i, j) => at(i, j) === ",");
  };
  /** Whether sand is laid here. It runs on under the water's edge, and past the edge of the map. */
  const sandy = (x: number, y: number) => {
    const tile = at(x, y);
    return tile === undefined || beach(x, y) || (isWater(tile) && beside(x, y, beach));
  };
  /** The cell of a 4 by 4 sheet, by which sides are open. */
  const edges = (x: number, y: number, joins: (x: number, y: number) => boolean) => ({
    col: (joins(x - 1, y) ? 0 : 1) + (joins(x + 1, y) ? 0 : 2),
    row: (joins(x, y - 1) ? 0 : 1) + (joins(x, y + 1) ? 0 : 2),
  });
  /** Whether a tile is one of these letters, or past the edge of the map. */
  const among = (letters: string) => (x: number, y: number) => letters.includes(at(x, y) ?? "");

  /** Ice, or a rock frozen into it. */
  const icy = (x: number, y: number) =>
    among("_")(x, y) || (cave && at(x, y) === "r" && beside(x, y, (i, j) => at(i, j) === "_"));

  /** Water, a bridge over it, or past the edge of the map. */
  const wet = (x: number, y: number) => among("=Q")(x, y) || isWater(at(x, y));

  /**
   * The cell of a tile of city wall. A part of a map has a margin of 3, so this looks no further than 3
   * down, 2 across and 1 up, where its shadow comes from.
   */
  const city = (x: number, y: number) => {
    const below = [1, 2, 3].findIndex((n) => !isCity(x, y + n));
    const row = below >= 0 ? 4 - below : isCity(x, y - 1) ? 1 : 0;
    const tower = (dx: number) => at(x + dx, y) === "U";
    if (tower(0)) return { col: (tower(-1) ? 2 : 1) + (when === "night" ? 4 : 0), row };
    // The gate is the two tiles between towers.
    return { col: tower(-1) && tower(2) ? 3 : tower(1) && tower(-2) ? 4 : 0, row };
  };

  const floor: WildStamp[] = [];
  const sand: WildStamp[] = [];
  const laid: WildStamp[] = [];
  const flat: WildStamp[] = [];
  // A tree is four stamps around the tile it grows on, and all of them take that tile's land.
  const standing = placed.standing.map((stamp): WildStamp => {
    if (stamp.sheet !== "tree") return stamp;
    const x = (stamp.x + TILE / 2) / TILE - stamp.col;
    const y = stamp.y / TILE + 1 - stamp.row;
    const land = landAt(x, y);
    if (land === "murk") return { ...stamp, sheet: "murk-tree" };
    return land === "forest" ? { ...stamp, sheet: "pale-tree" } : stamp;
  });

  for (const stamp of placed.ground) {
    const x = stamp.x / TILE;
    const y = stamp.y / TILE;
    if (stamp.sheet === "grass") floor.push({ ...stamp, sheet: FLOOR[landAt(x, y)] });
    else if (stamp.sheet === "water" && beside(x, y, beach))
      laid.push({
        ...stamp,
        sheet: "surf",
        ...edges(x, y, (i, j) => at(i, j) === "=" || !beach(i, j)),
      });
    else if (stamp.sheet === "path" && landAt(x, y) === "murk" && !"=EsM".includes(rows[y][x]))
      laid.push({ ...stamp, sheet: "murk-path" });
    // Water runs on under a bridge.
    else if (stamp.sheet === "water") laid.push({ ...stamp, ...edges(x, y, wet) });
    // The path under these was only there for its neighbours to join.
    else if (stamp.sheet !== "path" || !"=EsM".includes(rows[y][x])) laid.push(stamp);
  }

  const put = (letter: string, tx: number, ty: number) => {
    const spot = { x: tx * TILE, y: ty * TILE };
    if (sandy(tx, ty)) sand.push({ sheet: "sand", ...edges(tx, ty, sandy), ...spot });

    if (isCity(tx, ty)) standing.push({ sheet: "city-wall", ...city(tx, ty), ...spot });
    else if (letter === "#") {
      const sheet = cave ? "cave-wall" : "cliff";
      standing.push({ sheet, ...edges(tx, ty, among("#MEY")), ...spot });
    } else if (letter === "r") {
      if (icy(tx, ty)) flat.push({ sheet: "ice", ...edges(tx, ty, icy), ...spot });
      standing.push({ sheet: "rock", col: icy(tx, ty) ? 1 : 0, row: 0, ...spot });
    } else if (SINGLE[letter]) standing.push({ sheet: SINGLE[letter], col: 0, row: 0, ...spot });
    else if (letter === "c") {
      const [left, right] = [among("c")(tx - 1, ty), among("c")(tx + 1, ty)];
      const col = left ? (right ? 1 : 2) : right ? 0 : 3;
      standing.push({ sheet: "counter", col, row: among("c")(tx, ty + 1) ? 0 : 1, ...spot });
    } else if (STACKS[letter]) {
      const sheet = STACKS[letter];
      standing.push({ sheet, col: 0, row: 0, x: spot.x, y: spot.y - TILE });
      standing.push({ sheet, col: 0, row: 1, ...spot });
    } else if (letter === "_") flat.push({ sheet: "ice", ...edges(tx, ty, icy), ...spot });
    else if (letter === "=")
      flat.push({ sheet: "bridge", ...edges(tx, ty, among("=")), col: 0, ...spot });
    else if (LEDGES.includes(letter)) {
      const [dx, dy] = letter === "v" ? [1, 0] : [0, 1];
      const same = among(letter);
      const col = !same(tx - dx, ty - dy) ? 0 : same(tx + dx, ty + dy) ? 1 : 2;
      flat.push({ sheet: "ledge", col, row: LEDGES.indexOf(letter), ...spot });
    } else if (PASSAGES.includes(letter)) {
      // Steps and a cave mouth can be crossed, but stand so the cliff's shadow doesn't fall on them.
      const layer = "EM".includes(letter) ? standing : flat;
      layer.push({ sheet: "passage", col: PASSAGES.indexOf(letter), row: 0, ...spot });
    } else if (PITS.includes(letter))
      flat.push({ sheet: "pit", col: PITS.indexOf(letter), row: 0, ...spot });
  };
  rows.forEach((row, ty) => row.split("").forEach((letter, tx) => put(letter, tx, ty)));

  // The top half of anything two tiles tall belongs to the row its foot is on.
  const foot = ({ sheet, row, y }: WildStamp) =>
    ["tree", "pale-tree", "murk-tree", ...Object.values({ ...LAMPS, ...STACKS })].includes(sheet) &&
    row === 0
      ? y + TILE
      : y;
  standing.sort((a, b) => foot(a) - foot(b));
  return { ground: [...floor, ...sand, ...laid, ...flat], pools: placed.pools, standing };
}

/** The same for a map that is a picture. Of its letters, only the lamps are drawn: their light is in the picture. */
export function placePicture(
  rows: string[],
  when: When,
  picture: Picture,
  isLater: (x: number, y: number) => boolean = () => false,
): ReturnType<typeof placeWild> {
  const lamps = rows.map((row) => row.replace(/[^L]/g, "."));
  const { standing } = placeWild(lamps, when, "grass");
  const sheetAt = (x: number, y: number): PictureSheet =>
    `${picture}${isLater(x, y) ? "-later" : ""}${when === "night" ? "-night" : ""}`;
  const ground = rows.flatMap((row, y) =>
    row.split("").map((_, x): WildStamp => ({
      sheet: sheetAt(x, y),
      col: x,
      row: y,
      x: x * TILE,
      y: y * TILE,
    })),
  );
  return { ground, pools: [], standing };
}

/** Waterfalls, their flecks, whirlpools and waterwheels at this many milliseconds. 0 is the still picture. */
export function flowing(rows: string[], clock: number): WildStamp[] {
  const fall = Math.floor(clock / 60) % 8;
  const turn = Math.floor(clock / 100) % 8;
  const wheel = Math.floor(clock / 90) % 8;
  return rows.flatMap((line, ty) =>
    line.split("").flatMap((letter, tx): WildStamp[] => {
      const spot = { x: tx * TILE, y: ty * TILE };
      if (letter === "Q") {
        const row = rows[ty - 1]?.[tx] !== "Q" ? 0 : rows[ty - 2]?.[tx] !== "Q" ? 1 : 2;
        const col = wheel * 2 + (rows[ty]?.[tx - 1] === "Q" ? 1 : 0);
        return [{ sheet: "waterwheel", col, row, ...spot }];
      }
      if (letter === "@") return [{ sheet: "whirlpool", col: turn, row: 0, ...spot }];
      if (letter !== "Y") return [];
      const below = rows[ty + 1]?.[tx];
      const row = below !== "Y" ? 2 : rows[ty - 1]?.[tx] !== "Y" ? 0 : 1;
      const water: WildStamp = { sheet: "waterfall", col: fall, row, ...spot };
      return below === "~" ? [water, { ...water, row: 3, y: spot.y + TILE }] : [water];
    }),
  );
}
