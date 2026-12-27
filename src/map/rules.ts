import { WAYS, ZONES, type Place, type ZoneId } from "./staging";

/** What each tile does. The map only answers questions; the caller owns input, animation and text. */
export type Dir = "down" | "up" | "left" | "right";
export type Ability = "surf" | "cut" | "smash" | "push" | "climb" | "whirl" | "light";
export type Can = (ability: Ability) => boolean;

export const DIRS: Record<Dir, [dx: number, dy: number]> = {
  down: [0, 1],
  up: [0, -1],
  left: [-1, 0],
  right: [1, 0],
};

/** What has changed since the map was loaded. */
export type World = {
  /** Bushes, rocks and whirlpools out of the way, and holes filled. Comes back when you leave. */
  cleared: Set<string>;
  /** Items picked up. Gone for good. */
  taken: Set<string>;
  boulders: Place[];
};

export const keyOf = ({ zone, x, y }: Place) => `${zone},${x},${y}`;
const same = (a: Place, b: Place) => a.x === b.x && a.y === b.y && a.zone === b.zone;
export const ahead = ({ zone, x, y }: Place, dir: Dir): Place => ({
  zone,
  x: x + DIRS[dir][0],
  y: y + DIRS[dir][1],
});

const bouldersIn = (zone: ZoneId): Place[] =>
  ZONES[zone].flatMap((row, y) =>
    row.split("").flatMap((c, x) => (c === "O" ? [{ zone, x, y }] : [])),
  );

export const newWorld = (): World => ({
  cleared: new Set(),
  taken: new Set(),
  boulders: (Object.keys(ZONES) as ZoneId[]).flatMap(bouldersIn),
});

/** Put a zone back as it was. Call it when the player leaves; items stay taken. */
export function reset(world: World, zone: ZoneId) {
  for (const key of world.cleared) if (key.startsWith(`${zone},`)) world.cleared.delete(key);
  world.boulders = [...world.boulders.filter((b) => b.zone !== zone), ...bouldersIn(zone)];
}

/** The tile at a place, with this world's changes applied. */
export function tileAt(world: World, place: Place): string {
  if (world.boulders.some((b) => same(b, place))) return "O";
  const tile = ZONES[place.zone][place.y]?.[place.x] ?? "#";
  if (tile === "O") return ".";
  if (tile === "i") return world.taken.has(keyOf(place)) ? "." : tile;
  if ("CR@g".includes(tile) && world.cleared.has(keyOf(place))) return tile === "@" ? "~" : ".";
  return tile;
}

const WALK = ".fpwEs=_";
const WATER = "~@Y";
const LEDGE: Record<string, Dir> = { v: "down", "<": "left", ">": "right" };
const isWater = (tile: string) => WATER.includes(tile);

/** True while standing on water, which only surfing allows. */
export const isSurfing = (world: World, at: Place) => isWater(tileAt(world, at));
/** On a bike with no key held, a slope rolls you down. */
export const isSlope = (world: World, at: Place) => tileAt(world, at) === "s";
/** True where the player can stop, on foot or surfing. A warp panel lands you on another. */
export const canStand = (world: World, at: Place) => `${WALK}~m0`.includes(tileAt(world, at));
/** The closest tile to stand on in the same zone. Not ice or a warp panel, and dry land before water. */
export function nearest(world: World, { zone, x, y }: Place): Place {
  const places = ZONES[zone].flatMap((row, j) =>
    row.split("").flatMap((_, i) => {
      const place = { zone, x: i, y: j };
      const tile = tileAt(world, place);
      const far = Math.hypot(i - x, j - y) + (tile === "~" ? 1.5 : 0);
      return canStand(world, place) && !"_0".includes(tile) ? [{ place, far }] : [];
    }),
  );
  return places.reduce((best, next) => (next.far < best.far ? next : best)).place;
}
export const isTallGrass = (world: World, at: Place) => tileAt(world, at) === "w";

export type Move =
  | { how: "bump" }
  | { how: "walk" | "hop" | "slide" | "way" | "edge"; to: Place }
  /** The boulder has moved; the player follows it into `from`. */
  | { how: "push"; from: Place; to: Place };

const BUMP: Move = { how: "bump" };

/** What happens when the player steps this way. Changes the world only for a push. */
export function move(world: World, from: Place, dir: Dir, can: Can): Move {
  const here = tileAt(world, from);
  if (here === "m" && dir === "down") return { how: "way", to: WAYS[keyOf(from)] };

  const next = ahead(from, dir);
  const tile = tileAt(world, next);
  const upOrDown = dir === "up" || dir === "down";
  if (upOrDown && (here === "=" || tile === "=")) return BUMP;

  if (LEDGE[tile]) {
    const land = ahead(next, dir);
    return LEDGE[tile] === dir && WALK.includes(tileAt(world, land))
      ? { how: "hop", to: land }
      : BUMP;
  }
  if (tile === "O") return push(world, next, dir, can);
  if (tile === "Y") {
    if (dir !== "down") return BUMP;
    return { how: "slide", to: pastWaterfall(world, next, dir) };
  }
  if (tile === "~") return isWater(here) ? { how: "walk", to: next } : BUMP;
  if (tile === "_") {
    let to = next;
    while (tileAt(world, to) === "_") {
      const after = ahead(to, dir);
      if (!WALK.includes(tileAt(world, after))) break;
      to = after;
    }
    return { how: "slide", to };
  }
  if (tile === "X") return { how: "edge", to: WAYS[keyOf(next)] };
  if ("DMuq%0".includes(tile)) return { how: "way", to: WAYS[keyOf(next)] };
  if (tile === "m" || WALK.includes(tile)) return { how: "walk", to: next };
  return BUMP;
}

function pastWaterfall(world: World, at: Place, dir: Dir) {
  while (tileAt(world, at) === "Y") at = ahead(at, dir);
  return at;
}

function push(world: World, from: Place, dir: Dir, can: Can): Move {
  const to = ahead(from, dir);
  const tile = tileAt(world, to);
  if (!can("push") || !".fpg".includes(tile)) return BUMP;
  world.boulders = world.boulders.filter((b) => !same(b, from));
  if (tile === "g") world.cleared.add(keyOf(to));
  else world.boulders.push(to);
  return { how: "push", from, to };
}

export type Act =
  | { does: "talk" | "read"; at: Place }
  | { does: "take"; at: Place }
  | { does: "cut" | "smash" | "whirl"; at: Place }
  | { does: "surf" | "climb"; to: Place };

/** What the action key would do here, or null. Changes nothing, so it can label a button. */
export function act(world: World, from: Place, dir: Dir, can: Can): Act | null {
  const here = tileAt(world, from);
  let at = ahead(from, dir);
  let tile = tileAt(world, at);
  if (tile === "c") {
    // Talk across a counter.
    at = ahead(at, dir);
    tile = tileAt(world, at);
    return tile === "K" ? { does: "talk", at } : null;
  }
  if ("NWKL".includes(tile)) return { does: "talk", at };
  if ("SbVt".includes(tile)) return { does: "read", at };
  if (tile === "i") return { does: "take", at };
  if (tile === "C" && can("cut")) return { does: "cut", at };
  if (tile === "R" && can("smash")) return { does: "smash", at };
  if (tile === "@" && isWater(here) && can("whirl")) return { does: "whirl", at };
  if (tile === "~" && !isWater(here) && here !== "=" && can("surf"))
    return { does: "surf", to: at };
  if (tile === "Y" && dir === "up" && isWater(here) && can("climb"))
    return { does: "climb", to: pastWaterfall(world, at, dir) };
  return null;
}

/** Take an item or clear an obstacle that `act` offered. */
export function clear(world: World, act: Act) {
  if (act.does === "take") world.taken.add(keyOf(act.at));
  else if (act.does === "cut" || act.does === "smash" || act.does === "whirl")
    world.cleared.add(keyOf(act.at));
}

/** Tiles a trainer watches: up to four to the right, until something is in the way. */
export function watched(world: World, trainer: Place): Place[] {
  const seen: Place[] = [];
  let at = ahead(trainer, "right");
  while (seen.length < 4 && WALK.includes(tileAt(world, at))) {
    seen.push(at);
    at = ahead(at, "right");
  }
  return seen;
}
