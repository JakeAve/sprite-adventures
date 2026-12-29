import { corner, START, ZONES, type Spot, type ZoneId } from "../map/zones";

/*
 * The region map, worked out from the zones themselves, so it is never behind the world. Outdoor zones
 * are placed by their joins, by the ways off the edge of a map and by doors that lead outside.
 * `RegionMap.svelte` draws it. Spots are in tiles, counted from the start zone's corner.
 *
 * Adding a place takes nothing here. It is on the map once a join, a way off the edge of a map
 * or a door leads to it from the start, and a healing house makes it a town. A zone on the coast
 * says which edges are `sea`. `region.test.ts` fails if a place is left off.
 */

/** The top left corner of each outdoor zone you can walk to from the start. */
export function layout() {
  const at = new Map<ZoneId, Spot>([[START.zone, [0, 0]]]);
  // A map takes in what is added while it is walked, so this is breadth first.
  for (const [id, [x, y]] of at) {
    const zone = ZONES[id];
    const add = (to: ZoneId, dx: number, dy: number) => {
      if (!at.has(to)) at.set(to, [x + dx, y + dy]);
    };
    for (const join of zone.joins) {
      const c = corner(zone, join);
      if (c) add(join.to, ...c);
    }
    for (const way of Object.values(zone.ways)) {
      const [wx, wy] = way.at;
      const tile = zone.rows[wy][wx];
      if (!"XD".includes(tile) || !way.to) continue;
      const [to, name] = way.to.split("/");
      const there = ZONES[to]?.ways[name];
      if (ZONES[to]?.kind !== "outside" || !there) continue;
      // You go up through a door, so what is past it is north of this whole zone.
      if (tile === "D") {
        add(to, wx - there.at[0], -ZONES[to].rows.length);
        continue;
      }
      // One step further on, off whichever edge this way is on.
      const sx = wx === 0 ? -1 : wx === zone.rows[0].length - 1 ? 1 : 0;
      const sy = wy === 0 ? -1 : wy === zone.rows.length - 1 ? 1 : 0;
      add(to, wx + sx - there.at[0], wy + sy - there.at[1]);
    }
  }
  return at;
}

export const PLACED = layout();

/** How far the land runs past the zones, and the sea past the land, in tiles. */
const SHORE = 9;
const SEA = 5;

const boxes = [...PLACED].map(([id, [x, y]]) => {
  const { rows } = ZONES[id];
  return [x, y, x + rows[0].length, y + rows.length];
});
const LEFT = Math.min(...boxes.map((b) => b[0])) - SHORE - SEA;
const TOP = Math.min(...boxes.map((b) => b[1])) - SHORE - SEA;
const WIDE = Math.max(...boxes.map((b) => b[2])) + SHORE + SEA - LEFT;
const TALL = Math.max(...boxes.map((b) => b[3])) + SHORE + SEA - TOP;
/** The rectangle of the whole drawing, in tiles. */
export const BOUNDS = { left: LEFT, top: TOP, wide: WIDE, tall: TALL };

export type Terrain = "sea" | "grass" | "forest" | "water" | "hill";

/** How much of the square of tiles around each tile is one of these, from 0 to 1. */
function share(tiles: string, reach: number) {
  const hits = new Uint8Array(WIDE * TALL);
  for (const [id, [x, y]] of PLACED)
    ZONES[id].rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++)
        // A picture's edge is a wall or whatever it shows, not rock.
        if (tiles.includes(row[i]) && !(row[i] === "#" && ZONES[id].picture))
          hits[(y + j - TOP) * WIDE + x + i - LEFT] = 1;
    });
  return (col: number, line: number) => {
    let n = 0;
    for (let j = line - reach; j <= line + reach; j++)
      for (let i = col - reach; i <= col + reach; i++) n += hits[j * WIDE + i] ?? 0;
    return n / (2 * reach + 1) ** 2;
  };
}

/**
 * The landscape, one entry to a tile, row by row. It is blurred on purpose: it says where the woods,
 * water and hills are, not where each tree stands.
 */
export function landscape(): Terrain[] {
  const water = share("~@YQ_", 3);
  const hill = share("#", 4);
  const forest = share("T", 4);
  const past = SHORE + SEA;
  // Past a `sea` edge, as far along it as its tiles are water. Past an end, as its end tile is.
  const coasts = [...PLACED].flatMap(([id, [l, t]]) => {
    const { rows, sea } = ZONES[id];
    const [w, h] = [rows[0].length, rows.length];
    return sea.map((side) => (x: number, y: number) => {
      const upright = side === "up" || side === "down";
      const beyond = { up: y < t, down: y >= t + h, left: x < l, right: x >= l + w }[side];
      const along = upright ? x - l : y - t;
      const length = upright ? w : h;
      if (!beyond || along < -past || along >= length + past) return false;
      const i = Math.max(0, Math.min(length - 1, along));
      const tile = upright
        ? rows[side === "up" ? 0 : h - 1][i]
        : rows[i][side === "left" ? 0 : w - 1];
      return "~@Y".includes(tile);
    });
  });
  const offCoast = (x: number, y: number) => coasts.some((coast) => coast(x, y));
  const land = Array.from({ length: WIDE * TALL }, (_, n): Terrain => {
    const [col, line] = [n % WIDE, Math.floor(n / WIDE)];
    const [x, y] = [col + LEFT, line + TOP];
    const away = Math.min(
      ...boxes.map(([l, t, r, b]) =>
        Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b)),
      ),
    );
    if (away > 0 && offCoast(x, y)) return "sea";
    // A wandering coast: two waves that never quite repeat.
    if (away > SHORE + 2.5 * Math.sin(x / 5 + y / 11) + 1.5 * Math.sin(y / 3.5 - x / 7))
      return "sea";
    if (water(col, line) > 0.4) return "water";
    if (hill(col, line) > 0.16) return "hill";
    return forest(col, line) > 0.45 ? "forest" : "grass";
  });
  // Sea is only what the edge of the drawing reaches. A gap walled in by land is not a lake.
  const open = new Set<number>();
  for (let n = 0; n < land.length; n++)
    if (land[n] === "sea" && (n < WIDE || n >= land.length - WIDE || n % WIDE === 0)) open.add(n);
  // A set takes in what is added while it is walked, so this spreads until the sea runs out.
  for (const n of open)
    for (const m of [n % WIDE ? n - 1 : n, (n + 1) % WIDE ? n + 1 : n, n - WIDE, n + WIDE])
      if (land[m] === "sea") open.add(m);
  return land.map((terrain, n) => (terrain === "sea" && !open.has(n) ? "grass" : terrain));
}

/** A way from the middle of a zone to where it leaves: across first, or down first. */
export type Route = { points: Spot[]; water: boolean };

const mean = (spots: Spot[]): Spot => [
  spots.reduce((n, [x]) => n + x, 0) / spots.length,
  spots.reduce((n, [, y]) => n + y, 0) / spots.length,
];
const WET = "~@Y";
const DRY = "p=EX";

const middle = ([left, top]: Spot, [x, y]: Spot): Spot => [left + x + 0.5, top + y + 0.5];

/** The way out of one zone to another. A door's road runs on to it, as a door is not on the edge. */
const gate = (from: ZoneId, to: ZoneId) =>
  Object.values(ZONES[from].ways)
    .filter((way) => way.to?.split("/")[0] === to)
    .map((way) => middle(PLACED.get(from)!, way.at));

/** Where each outdoor zone leads, by the map it leads to, as spots in tiles. */
function exits(id: ZoneId) {
  const zone = ZONES[id];
  const [left, top] = PLACED.get(id)!;
  const found = new Map<string, { at: Spot; upright: boolean; water: boolean }>();
  for (const join of zone.joins) {
    const c = corner(zone, join);
    const other = ZONES[join.to];
    if (!c || !other) continue;
    const upright = join.side === "up" || join.side === "down";
    const edge = join.side === "left" || join.side === "up" ? 0 : undefined;
    const paths: Spot[] = [];
    const streams: Spot[] = [];
    for (let i = 0; i < (upright ? zone.rows[0].length : zone.rows.length); i++) {
      const x = upright ? i : (edge ?? zone.rows[0].length - 1);
      const y = upright ? (edge ?? zone.rows.length - 1) : i;
      const tile = zone.rows[y][x];
      // The line between the two zones, not the middle of the edge tile.
      const spot: Spot = upright
        ? [left + x + 0.5, top + y + (join.side === "up" ? 0 : 1)]
        : [left + x + (join.side === "left" ? 0 : 1), top + y + 0.5];
      const over =
        other.rows[upright ? (join.side === "up" ? other.rows.length - 1 : 0) : y - c[1]]?.[
          upright ? x - c[0] : join.side === "left" ? other.rows[0].length - 1 : 0
        ];
      if (over === undefined) continue;
      if (DRY.includes(tile)) paths.push(spot);
      else if (WET.includes(tile) && WET.includes(over)) streams.push(spot);
    }
    const spots = paths.length ? paths : streams;
    if (spots.length) found.set(join.to, { at: mean(spots), upright, water: !paths.length });
  }
  const doors = new Map<string, Spot[]>();
  for (const { at, to } of Object.values(zone.ways)) {
    const next = to?.split("/")[0] ?? "";
    const kind = ZONES[next]?.kind;
    const tile = zone.rows[at[1]][at[0]];
    if (kind !== "cave" && !(kind === "outside" && "XD".includes(tile))) continue;
    const beyond = kind === "outside" && tile === "D" ? gate(next, id) : [];
    const spots = beyond.length ? beyond : [middle([left, top], at)];
    doors.set(next, [...(doors.get(next) ?? []), ...spots]);
  }
  for (const [next, spots] of doors)
    found.set(next, { at: mean(spots), upright: true, water: false });
  return found;
}

export const isTown = (id: ZoneId) =>
  Object.values(ZONES[id].ways).some((way) => way.emblem === "healing");

/** The middle of each outdoor zone on the map: a town's own, else between the places it leads. */
export const HUBS = new Map<ZoneId, Spot>(
  [...PLACED].map(([id, [x, y]]) => {
    const { rows } = ZONES[id];
    const ends = [...exits(id).values()].map((e) => e.at);
    return [
      id,
      isTown(id) || ends.length < 2 ? [x + rows[0].length / 2, y + rows.length / 2] : mean(ends),
    ];
  }),
);

export const routes = (): Route[] =>
  [...PLACED.keys()].flatMap((id) => {
    const hub = HUBS.get(id)!;
    return [...exits(id).values()].map(({ at, upright, water }) => ({
      points: [hub, upright ? [at[0], hub[1]] : [hub[0], at[1]], at] as Spot[],
      water,
    }));
  });

/** What part of the map is in view: how far in, and the tile in the middle. */
export type Eye = { zoom: number; x: number; y: number };
export const CLOSEST = 4;
const MIDDLE: Spot = [LEFT + WIDE / 2, TOP + TALL / 2];
export const wholeMap = (): Eye => ({ zoom: 1, x: MIDDLE[0], y: MIDDLE[1] });

/** Keeps the zoom in range and the map in view: the further in, the further from the middle. */
export function held({ zoom, x, y }: Eye): Eye {
  const k = Math.max(1, Math.min(CLOSEST, zoom));
  const within = (n: number, middle: number, size: number) => {
    const reach = (size / 2) * (1 - 1 / k);
    return Math.max(middle - reach, Math.min(middle + reach, n));
  };
  return { zoom: k, x: within(x, MIDDLE[0], WIDE), y: within(y, MIDDLE[1], TALL) };
}

/** Where a zone is on the map, and the words under it. No `spot` means it is off the map. */
export function placeOn(zone: ZoneId): { place?: ZoneId; spot?: Spot; caption: string } {
  const own = HUBS.get(zone);
  if (own) return { place: zone, spot: own, caption: ZONES[zone].name };
  // Indoors and in caves: the nearest door or cave mouth that opens onto the map, breadth first.
  const found = new Set([zone]);
  for (const inner of found) {
    for (const { to } of Object.values(ZONES[inner]?.ways ?? {})) {
      if (!to) continue;
      const [next, name] = to.split("/");
      const corner = PLACED.get(next);
      const door = ZONES[next]?.ways[name];
      if (!corner || !door) {
        found.add(next);
        continue;
      }
      const spot: Spot = [corner[0] + door.at[0] + 0.5, corner[1] + door.at[1] + 0.5];
      // A building is in its town. A cave is at its mouth.
      return ZONES[zone].kind === "cave"
        ? { place: zone, spot, caption: ZONES[zone].name }
        : {
            place: next,
            spot: HUBS.get(next),
            caption: `${ZONES[zone].name}, ${ZONES[next].name}`,
          };
    }
  }
  return { caption: "This place isn’t on the map." };
}

/** What a screen reader says for the map. */
export function spokenMap(zone: ZoneId) {
  const { spot, caption } = placeOn(zone);
  return spot ? `Map. You are at ${caption}.` : `Map. ${caption}`;
}
