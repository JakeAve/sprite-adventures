import type { Dir } from "./rules";

/*
 * The maps. Each file in `zones/` is one zone, and its file name is the zone's lasting id: saves use
 * it. A grid holds the ground and obstacles. People, items and ways are in lists, and the grid shows
 * the ground under them.
 *
 * Ground   . plain  , sand  x rug  f flowers  p path  w tall grass  = bridge, open at its ends only
 *          E steps  s slope  _ ice
 * Water    ~ water  @ whirlpool  Y waterfall
 * Solid    T tree  # cliff or wall  B fence  r rock  H house  c counter
 * Ledges   v < > hop over in that direction
 * Cleared  C bush  R cracked rock  O boulder  g hole a boulder fills
 * Ways     D door  M cave mouth  X map edge  m exit mat  u stairs  d stairs down  q ladder  % hole
 *          0 warp panel
 * Answers  S sign  b shelf  V screen  t table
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
};
/** `who` is a people sheet. */
export type Person = { at: Spot; who: string; dir: Dir; says: string[][]; watches?: true };
/** What an `S`, `b`, `V` or `t` says. */
export type Sign = { at: Spot; says: string[][] };
export type BattlePlace = "field" | "forest" | "water" | "cave" | "indoors";

export type ZoneFile = {
  name: string;
  kind: "outside" | "inside" | "cave";
  /** Draw with `draw.ts` until the finished tiles are ready. */
  standIn?: true;
  grid: string;
  joins?: Join[];
  ways?: Record<string, Way>;
  people?: Record<string, Person>;
  /**
   * By an id that save files use. An item can move, but never rename its id or give it to another
   * item, or a player who picked it up loses track of it.
   */
  items?: Record<string, Spot>;
  signs?: Sign[];
  /** The parts you cannot see until you light them. */
  dark?: [x: number, y: number, w: number, h: number][];
  /** What a battle here looks like. By default it follows `kind`. */
  battle?: BattlePlace;
};
export type Zone = Omit<Required<ZoneFile>, "grid" | "standIn"> &
  Pick<ZoneFile, "standIn"> & { id: ZoneId; rows: string[] };

const BATTLE = { outside: "field", inside: "indoors", cave: "cave" } as const;

export const build = (files: Record<ZoneId, ZoneFile>): Record<ZoneId, Zone> =>
  Object.fromEntries(
    Object.entries(files).map(([id, { grid, ...file }]) => [
      id,
      {
        joins: [],
        ways: {},
        people: {},
        items: {},
        signs: [],
        dark: [],
        battle: BATTLE[file.kind],
        ...file,
        id,
        rows: grid.trim().split("\n"),
      },
    ]),
  );

const files = import.meta.glob<ZoneFile>("./zones/*.ts", { eager: true, import: "default" });
export const ZONES = build(
  Object.fromEntries(
    Object.entries(files).map(([path, file]) => [path.split("/").at(-1)!.replace(".ts", ""), file]),
  ),
);

export const START: Place = { zone: "valley", x: 8, y: 9 };

export const keyOf = ({ zone, x, y }: Place) => `${zone},${x},${y}`;

/** Where every item is, by its id. */
export const ITEMS: Record<string, string> = Object.fromEntries(
  Object.values(ZONES).flatMap(({ id: zone, items }) =>
    Object.entries(items).map(([id, [x, y]]) => [id, keyOf({ zone, x, y })]),
  ),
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
  const below = "DM".includes(ZONES[zone].rows[y][x]);
  const [fx, fy] = way.front ?? [x, below ? y + 1 : y];
  return { zone, x: fx, y: fy };
}

export const personAt = (at: Place): Person | undefined =>
  Object.values(ZONES[at.zone].people).find((person) => isAt(person.at, at));

export const wordsAt = (at: Place): string[][] =>
  (personAt(at) ?? ZONES[at.zone].signs.find((sign) => isAt(sign.at, at)))?.says ?? [
    ["A plain table."],
  ];

export const isDark = ({ zone, x, y }: Place): boolean =>
  ZONES[zone].dark.some(([l, t, w, h]) => x >= l && x < l + w && y >= t && y < t + h);
