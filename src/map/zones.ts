import type { ItemId } from "../items/items";
import type { Ground, Wild } from "./encounters";
import type { Emblem, RoomKind } from "./rooms";
import type { Dir } from "./rules";
import {
  holds,
  type Cond,
  type Facts,
  type Flag,
  type Moves,
  type Scene,
  type Talk,
} from "./story";
import type { Trainer } from "./trainers";
import type { Land, Picture } from "./wild";

/*
 * The maps. Each file in `zones/` is one zone, and its file name is the zone's lasting id: saves use
 * it. A grid holds the ground and obstacles. People, items and ways are in lists, and the grid shows
 * the ground under them.
 *
 * Ground   . plain  , sand  x rug  f flowers  p path  w tall grass  W tall grass on a road  = bridge, open at its ends only
 *          E steps  s slope  _ ice
 * Water    ~ water  @ whirlpool  Y waterfall
 * Solid    T tree  # cliff or wall  B fence  r rock  H house  c counter  L lamp
 *          A lantern  G bug jar, four together  Q waterwheel, six together
 *          1 2 3 roof  o window. All but a roof's last row can be walked behind, at most two: see `openRoofs`
 *          I city wall  U a tower of it, two wide, on both sides of a gate of two D
 *          h beehive  n paper roll  k hushboard stack  K hand press
 *          F photo of the lock  + printed panel  * bicycle wheel, in a `room` only
 *          P picture  a emblem  e bed  l plant  z stove  y pennant, in a `room` only
 * Behind   ^ open, but the picture goes in front of whoever is there. In a `picture` only
 * Ledges   v < > hop over in that direction
 * Cleared  C bush  R cracked rock  O boulder  g hole a boulder fills
 * Ways     D door  M cave mouth  X map edge  m exit mat  u stairs  d stairs down  q ladder  % hole
 *          0 warp panel
 * Answers  S sign post, which you can walk behind like a lamp  $ sign or shut door on a wall, in a `picture` only  b shelf  V screen  t table  j lever, in a `room` only
 *          & bike rack  Z display case, in a `room` only  . plain, # wall or P, where it has a sign
 */
export type ZoneId = string;
export type Place = { zone: ZoneId; x: number; y: number };
export type Spot = [x: number, y: number];

/** The other zone's first row (or column) is at this zone's row (or column) `by`. */
export type Join = { side: Dir; to: ZoneId; by: number };
export type Way = {
  at: Spot;
  /** `"<zone>/<way>"`. Left out, this is only somewhere to land. */
  to?: string;
  /**
   * Where you stand on arriving. By default the tile below for `D` and `M`, and `at` for `m` and
   * `0`. Every other tile needs one.
   */
  front?: Spot;
  /** Shown over this door, on the eave two tiles up. */
  emblem?: Emblem;
};
/** `who` is a people sheet. */
export type Person = {
  at: Spot;
  who: string;
  dir: Dir;
  /** What they say when none of `talks` holds. */
  says: string[][];
  /** Tried in order. The first that holds wins. */
  talks?: Talk[];
  /** Only here while this holds. */
  if?: Cond;
  moves?: Moves;
  /** Not somebody, but something to take, such as an egg. */
  thing?: true;
  /** A creature in the water: it lives on `~` and stays there. */
  swims?: true;
  /** On a bicycle. */
  rides?: true;
  /** Battles you on sight. `says` is then for once they are beaten. */
  trainer?: Trainer;
};
/**
 * Someone who is here now. `id` is their key in `people`, `from` the tile they are stepping off, and
 * `moved` is set once they have left their first tile.
 */
export type Stander = { id: string; at: Spot; from?: Spot; dir: Dir; moved?: true };
/**
 * What an `S`, `$`, `b`, `V`, `t`, `j`, `&` or `Z` says, a wall (`#` or `P`) with something on it, or a `.`
 * where something used to be.
 */
export type Sign = {
  at: Spot;
  says: string[][];
  /** Played like a person's, so it can set a flag. `says` is then for when none holds. */
  talks?: Talk[];
  /** What a screen opens once it is read. */
  opens?: "boxes";
  /** What it says instead, once this holds. A lever is then drawn pulled. */
  later?: { if: Cond; says: string[][] };
};
export type Area = [x: number, y: number, w: number, h: number];
/** What a room, or a map that is a picture, changes once a flag is set. */
export type Later = {
  after: Flag;
  /** Parts drawn from the picture's `-later` sheet, which has every change in it. A room has none. */
  areas: Area[];
  /** What the ground becomes. Where two overlap, the last wins. */
  tiles?: [letter: string, ...area: Area][];
};
export type BattlePlace = "field" | "forest" | "water" | "cave" | "indoors";

export type ZoneFile = {
  name: string;
  kind: "outside" | "inside" | "cave";
  /** Every zone that is inside needs this. It picks the floor, the walls and the rug. */
  room?: RoomKind;
  /** Drawn from this picture of the whole map. The grid then only says what each tile does. */
  picture?: Picture;
  /** Changes to the room or the picture, and its grid, each after a flag. */
  later?: Later[];
  /** The floor under everything. By default a cave has its own, and the rest is grass. */
  land?: Land;
  grid: string;
  joins?: Join[];
  /** Edges that open onto the sea: the region map draws no land beyond them. */
  sea?: Dir[];
  ways?: Record<string, Way>;
  people?: Record<string, Person>;
  scenes?: Record<string, Scene>;
  /**
   * By an id that save files use. An item can move, but never rename its id or give it to another
   * item, or a player who picked it up loses track of it.
   */
  items?: Record<string, [x: number, y: number, item: ItemId]>;
  signs?: Sign[];
  /** Lightning bugs, so many around a tile. Outside they are only out at night, and indoors always. */
  bugs?: [x: number, y: number, count: number][];
  /** Strings of small paper lanterns, each hung between two lantern tiles. */
  strings?: [from: Spot, to: Spot][];
  /** The parts you cannot see until you light them. */
  dark?: [x: number, y: number, w: number, h: number][];
  /** As dark to look at, but nobody is turned back without Light. */
  gloom?: [x: number, y: number, w: number, h: number][];
  /** Parts drawn and heard as the murky woods, whatever the zone's `land` is. */
  murk?: [x: number, y: number, w: number, h: number][];
  /** What a battle here looks like. By default it follows `kind`. */
  battle?: BattlePlace;
  /** The creatures that live here, by the ground they are met on. */
  wild?: Partial<Record<Ground, Wild[]>>;
};
export type Zone = Omit<Required<ZoneFile>, "grid" | "room" | "picture"> &
  Pick<ZoneFile, "room" | "picture"> & { id: ZoneId; rows: string[] };

const BATTLE = { outside: "field", inside: "indoors", cave: "cave" } as const;

/** Tiles that hide whoever is on them: `^` in a picture, and the open rows of roofs 1, 2 and 3. */
export const BEHIND = "^456";
/** A roof's letter, whether or not that row of it is open. */
export const roofOf = (tile: string) => (/^[456]$/.test(tile) ? String(+tile - 3) : tile);

/**
 * Opens every roof for walking behind: all its rows but the last, at most two, turn from 1, 2 or 3 into
 * 4, 5 or 6. Nobody writes those in a grid.
 */
export const openRoofs = (rows: string[]): string[] =>
  rows.map((row, y) =>
    row.replace(/[123]/g, (roof, x: number) => {
      const isRoof = (by: number) => rows[y + by]?.[x] === roof;
      return isRoof(1) && !(isRoof(-1) && isRoof(-2)) ? String(+roof + 3) : roof;
    }),
  );

export const build = (files: Record<ZoneId, ZoneFile>): Record<ZoneId, Zone> =>
  Object.fromEntries(
    Object.entries(files).map(([id, { grid, ...file }]) => [
      id,
      {
        later: [],
        joins: [],
        sea: [],
        ways: {},
        people: {},
        scenes: {},
        items: {},
        signs: [],
        bugs: [],
        strings: [],
        dark: [],
        gloom: [],
        murk: [],
        battle: BATTLE[file.kind],
        land: file.kind === "cave" ? "cave" : "grass",
        wild: {},
        ...file,
        id,
        rows: openRoofs(grid.trim().split("\n")),
      },
    ]),
  );

const files = import.meta.glob<ZoneFile>("./zones/*.ts", { eager: true, import: "default" });
export const ZONES = build(
  Object.fromEntries(
    Object.entries(files).map(([path, file]) => [path.split("/").at(-1)!.replace(".ts", ""), file]),
  ),
);

export const START: Place = { zone: "flyleaf", x: 6, y: 7 };
/** Where a new game starts, beside the bed. `START` is for saves with nowhere better. */
export const HOME: Place = { zone: "flyleaf-bedroom", x: 7, y: 3 };

/** How far the player can see, in tiles: just over half the tallest phone view. */
export const SIGHT = 14;

export const keyOf = ({ zone, x, y }: Place) => `${zone},${x},${y}`;

/** Where every item is, by its id. */
export const ITEMS: Record<string, string> = Object.fromEntries(
  Object.values(ZONES).flatMap(({ id: zone, items }) =>
    Object.entries(items).map(([id, [x, y]]) => [id, keyOf({ zone, x, y })]),
  ),
);

/** The top left corner of a joined zone, in this zone's tiles. */
export function corner({ rows }: Zone, { side, to, by }: Join): Spot | undefined {
  const other = ZONES[to]?.rows;
  if (!other) return undefined;
  if (side === "left") return [-other[0].length, by];
  if (side === "right") return [rows[0].length, by];
  return [by, side === "up" ? -other.length : rows.length];
}

export const onGrid = ({ zone, x, y }: Place) => ZONES[zone]?.rows[y]?.[x] !== undefined;

/** `from` is every zone it was worked out from, so a zone that is replaced or added is noticed. */
const known = new WeakMap<Zone, { places: Place[]; from: Map<ZoneId, Zone | undefined> }>();

/** This zone at 0,0, then every zone up to two joins away, by its top left corner in this zone's tiles. */
export function around(zone: ZoneId): Place[] {
  const middle = ZONES[zone];
  const last = known.get(middle);
  if (last && [...last.from].every(([id, was]) => ZONES[id] === was)) return last.places;
  const places: Place[] = [{ zone, x: 0, y: 0 }];
  const from = new Map<ZoneId, Zone | undefined>([[zone, middle]]);
  let ring = places;
  for (let far = 0; far < 2; far++) {
    ring = ring.flatMap((near) =>
      ZONES[near.zone].joins.flatMap((join) => {
        if (from.has(join.to)) return [];
        from.set(join.to, ZONES[join.to]);
        const at = corner(ZONES[near.zone], join);
        return at ? [{ zone: join.to, x: near.x + at[0], y: near.y + at[1] }] : [];
      }),
    );
    places.push(...ring);
  }
  known.set(middle, { places, from });
  return places;
}

/**
 * Whose tile is at these coordinates of a zone. Beyond every zone, the nearest edge tile of this one.
 * For drawing only: to move, use `ahead`.
 */
export function look(zone: ZoneId, x: number, y: number): Place {
  for (const near of around(zone)) {
    const place = { zone: near.zone, x: x - near.x, y: y - near.y };
    if (onGrid(place)) return place;
  }
  const { rows } = ZONES[zone];
  const within = (n: number, size: number) => Math.max(0, Math.min(size - 1, n));
  return { zone, x: within(x, rows[0].length), y: within(y, rows.length) };
}

/** The grid with its items in it, as the letter `i`. */
export const withItems = ({ rows, items }: Zone): string[] =>
  rows.map((row, y) =>
    row
      .split("")
      .map((tile, x) => (Object.values(items).some(([i, j]) => i === x && j === y) ? "i" : tile))
      .join(""),
  );

const isAt = ([x, y]: Spot, at: Place) => x === at.x && y === at.y;

/** Where the way at a place leads. */
export function wayFrom(at: Place): Place | undefined {
  const to = Object.values(ZONES[at.zone].ways).find((way) => isAt(way.at, at))?.to;
  if (!to) return undefined;
  const [zone, name] = to.split("/");
  const way = ZONES[zone]?.ways[name];
  if (!way) return undefined;
  const [x, y] = way.at;
  const below = "DM".includes(ZONES[zone].rows[y]?.[x]);
  const [fx, fy] = way.front ?? [x, below ? y + 1 : y];
  return { zone, x: fx, y: fy };
}

/** Who is on this tile. Someone halfway through a step is on both. */
export function personAt(
  world: { people: Record<ZoneId, Stander[]> },
  at: Place,
): (Stander & { person: Person }) | undefined {
  // A plain loop: the searches ask this for every tile they look at.
  for (const who of world.people[at.zone] ?? [])
    if (isAt(who.at, at) || (who.from && isAt(who.from, at)))
      return { ...who, person: ZONES[at.zone].people[who.id] };
  return undefined;
}

export const signAt = (at: Place): Sign | undefined =>
  ZONES[at.zone].signs.find((sign) => isAt(sign.at, at));

/** What a sign, shelf, screen or table says. */
export function wordsAt(at: Place, facts?: Facts): string[][] {
  const sign = signAt(at);
  const later = facts && sign?.later;
  return (later && holds(later.if, facts) ? later : sign)?.says ?? [["A plain table."]];
}

export const isIn = (parts: Area[], { x, y }: Pick<Place, "x" | "y">) =>
  parts.some(([l, t, w, h]) => x >= l && x < l + w && y >= t && y < t + h);
/** Which tiles of a picture are drawn from its later sheet. */
export const isLaterAt = ({ later }: Zone, flags: ReadonlySet<string>) => {
  const areas = later.flatMap((one) => (flags.has(one.after) ? one.areas : []));
  return (x: number, y: number): boolean => isIn(areas, { x, y });
};
/** The floor and trees of one tile. Past an edge of its zone, those of the nearest tile. */
export function landAt({ zone, x, y }: Place): Land {
  const { land, murk, rows } = ZONES[zone];
  const clamp = (n: number, size: number) => Math.min(size - 1, Math.max(0, n));
  const on = { zone, x: clamp(x, rows[0].length), y: clamp(y, rows.length) };
  return isIn(murk, on) ? "murk" : land;
}
/** Where Light is needed to go on. */
export const isDark = (at: Place): boolean => isIn(ZONES[at.zone].dark, at);
/** Where you see only what is around you until you light it. */
export const isUnlit = (at: Place): boolean => isDark(at) || isIn(ZONES[at.zone].gloom, at);
/** Where a light is of any use. */
export const isLampPlace = (at: Place): boolean => ZONES[at.zone].kind === "cave" || isUnlit(at);
