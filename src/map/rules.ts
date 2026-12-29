import type { When } from "./draw";
import { holds, type Facts } from "./story";
import {
  BEHIND,
  corner,
  isDark,
  isIn,
  keyOf,
  onGrid,
  personAt,
  SIGHT,
  signAt,
  wayFrom,
  ZONES,
  type Place,
  type Stander,
  type ZoneId,
} from "./zones";

export { keyOf };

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
  /** What has happened, by ids from `FLAGS`. */
  flags: Set<string>;
  /** Everyone who is here now, by zone. `gather` works it out. */
  people: Record<ZoneId, Stander[]>;
};

export const same = (a: Place, b: Place) => a.x === b.x && a.y === b.y && a.zone === b.zone;
/** The next tile this way, in the joined zone if that is over the edge. With no join it is off the grid. */
export function ahead({ zone, x, y }: Place, dir: Dir): Place {
  const next = { zone, x: x + DIRS[dir][0], y: y + DIRS[dir][1] };
  if (onGrid(next)) return next;
  for (const join of ZONES[zone].joins) {
    const at = join.side === dir && corner(ZONES[zone], join);
    if (!at) continue;
    const over = { zone: join.to, x: next.x - at[0], y: next.y - at[1] };
    if (onGrid(over)) return over;
  }
  return next;
}

const bouldersIn = (zone: ZoneId): Place[] =>
  ZONES[zone].rows.flatMap((row, y) =>
    row.split("").flatMap((c, x) => (c === "O" ? [{ zone, x, y }] : [])),
  );

export function newWorld({ flags, when }: Facts = { flags: new Set(), when: "day" }): World {
  const world: World = {
    cleared: new Set(),
    taken: new Set(),
    boulders: Object.keys(ZONES).flatMap(bouldersIn),
    flags: new Set(flags),
    people: {},
  };
  gather(world, when);
  return world;
}

/**
 * Work out who is in these zones, and put them at home. Someone whose home is under the hero or a
 * boulder starts on the nearest free dry tile instead.
 */
export function gather(world: World, when: When, hero?: Place, zones = Object.keys(ZONES)) {
  const facts: Facts = { flags: world.flags, when };
  for (const zone of zones) {
    const placeOf = ({ at: [x, y] }: Stander): Place => ({ zone, x, y });
    const isFree = (at: Place, ground = OPEN) =>
      !(hero && same(at, hero)) && ground.includes(floorAt(world, at));
    const isHome = (who: Stander) =>
      isFree(placeOf(who), ZONES[zone].people[who.id].swims ? "~" : OPEN);
    const here = Object.entries(ZONES[zone].people)
      .filter(([, person]) => holds(person.if, facts))
      .map(([id, { at, dir }]): Stander => ({ id, at, dir }));
    // Everyone goes home first, so nobody is moved onto someone else's tile.
    world.people[zone] = here;
    const moved = here.filter((who) => !isHome(who));
    if (!moved.length) continue;
    const kept = landings(zone);
    for (const who of moved) {
      const to = nearest(world, placeOf(who), (at) => isFree(at) && !kept.has(keyOf(at)));
      if (to) who.at = [to.x, to.y];
      // Nowhere at all to put them.
      else world.people[zone] = world.people[zone].filter((one) => one !== who);
    }
  }
}

/**
 * The same for the zones around the hero, as `around` gives them, but nobody in sight comes, goes or
 * moves, and whoever is still here stays where they are.
 */
export function gatherUnseen(world: World, when: When, hero: Place, near: Place[]) {
  const fresh: World = { ...world, people: {} };
  const zones = near.map(({ zone }) => zone);
  gather(fresh, when, hero, zones);
  for (const { zone, x, y } of near) {
    const isSeen = ({ at }: Stander) =>
      Math.max(Math.abs(x + at[0] - hero.x), Math.abs(y + at[1] - hero.y)) <= SIGHT;
    const isIn = (list: Stander[], { id }: Stander) => list.some((one) => one.id === id);
    const now = fresh.people[zone];
    const kept = world.people[zone].filter((who) => isSeen(who) || isIn(now, who));
    const come = now.filter((who) => {
      const at = { zone, x: who.at[0], y: who.at[1] };
      return !isIn(kept, who) && !isSeen(who) && !personAt({ people: { [zone]: kept } }, at);
    });
    world.people[zone] = [...kept, ...come];
  }
}

/**
 * Someone who wanders, walks a path, is away from home or has been, so they can be asked to make way.
 * Someone still who is back home may have shut in a hero who went past.
 */
export function isLoose(zone: ZoneId, { id, at, from, moved }: Stander): boolean {
  const { at: home, moves } = ZONES[zone].people[id];
  return (
    (moves !== undefined && !("turn" in moves)) ||
    moved === true ||
    from !== undefined ||
    at[0] !== home[0] ||
    at[1] !== home[1]
  );
}

/** Where a way, a ledge or a waterfall can put you in this zone. */
export function landings(zone: ZoneId): Set<string> {
  const found = new Set<string>();
  for (const [id, { ways }] of Object.entries(ZONES))
    for (const { at } of Object.values(ways)) {
      const to = wayFrom({ zone: id, x: at[0], y: at[1] });
      if (to?.zone === zone) found.add(keyOf(to));
    }
  ZONES[zone].rows.forEach((row, y) =>
    row.split("").forEach((_, x) => {
      const at = { zone, x, y };
      const beside = (dir: Dir) => gridAt(ahead(at, dir));
      if (
        beside("up") === "v" ||
        beside("right") === "<" ||
        beside("left") === ">" ||
        beside("up") === "Y" ||
        beside("down") === "Y"
      )
        found.add(keyOf(at));
    }),
  );
  return found;
}

/** Put a zone back as it was. Call it when the player leaves; items stay taken. */
export function reset(world: World, zone: ZoneId, keepBushes = false) {
  for (const key of world.cleared) {
    const [id, x, y] = key.split(",");
    if (id === zone && !(keepBushes && ZONES[zone].rows[+y][+x] === "C")) world.cleared.delete(key);
  }
  world.boulders = [...world.boulders.filter((b) => b.zone !== zone), ...bouldersIn(zone)];
}

const gridAt = ({ zone, x, y }: Place) => ZONES[zone].rows[y]?.[x] ?? "#";
/** What an obstacle leaves behind: sand if there is any beside it. */
const under = (place: Place) =>
  (Object.keys(DIRS) as Dir[]).some((dir) => gridAt(ahead(place, dir)) === ",") ? "," : ".";

/** The tile at a place, with this world's changes applied. "N" is a person and "i" an item. */
export function tileAt(world: World, place: Place): string {
  if (personAt(world, place)) return "N";
  const { items } = ZONES[place.zone];
  let item = false;
  for (const id in items) item ||= items[id][0] === place.x && items[id][1] === place.y;
  return item && !world.taken.has(keyOf(place)) ? "i" : floorAt(world, place);
}

/** The letter in the grid, or what a flag has made of it. */
export function groundAt(flags: ReadonlySet<string>, place: Place): string {
  let tile = gridAt(place);
  const { later } = ZONES[place.zone];
  // The searches ask this for every tile they look at.
  if (!later.length) return tile;
  for (const { after, tiles = [] } of later)
    if (flags.has(after))
      for (const [letter, ...area] of tiles) if (isIn([area], place)) tile = letter;
  return tile;
}

/** The same without people and items. */
export function floorAt(world: World, place: Place): string {
  if (world.boulders.some((b) => same(b, place))) return "O";
  const tile = groundAt(world.flags, place);
  if (tile === "O") return under(place);
  if ("CR@g".includes(tile) && world.cleared.has(keyOf(place)))
    return tile === "@" ? "~" : under(place);
  return tile;
}

/** Ground in full view. People other than the hero stop nowhere else, and nothing puts the hero elsewhere. */
export const OPEN = ".,xfpwWEs=_";
/** Lamps and signs: thin enough to walk behind. */
export const POSTS = "LAS";
/** What you can walk on. A post or a roof hides whoever is behind it, but stops nobody. */
export const WALK = `${OPEN}${POSTS}${BEHIND}`;
const WATER = "~@Y";
const LEDGE: Record<string, Dir> = { v: "down", "<": "left", ">": "right" };
const isWater = (tile: string) => WATER.includes(tile);

/** True while standing on water, which only surfing allows. */
export const isSurfing = (world: World, at: Place) => isWater(tileAt(world, at));
/** On a bike with no key held, a slope rolls you down. */
export const isSlope = (world: World, at: Place) => tileAt(world, at) === "s";
/** True where the player can stop, on foot or surfing. A warp panel lands you on another. */
export const canStand = (world: World, at: Place) => `${WALK}~m0`.includes(tileAt(world, at));
/**
 * The closest tile to stand on in the same zone that is also `ok`, if there is one. Not ice or a warp
 * panel, nor behind anything, and dry land before water. `ok` can be slow: it is asked closest first, until it says yes.
 */
export function nearest(
  world: World,
  { zone, x, y }: Place,
  ok: (at: Place) => boolean = () => true,
): Place | undefined {
  const places = ZONES[zone].rows.flatMap((row, j) =>
    row.split("").flatMap((_, i) => {
      const place = { zone, x: i, y: j };
      const tile = tileAt(world, place);
      const far = Math.hypot(i - x, j - y) + (tile === "~" ? 1.5 : 0);
      return `${OPEN}~m`.includes(tile) && tile !== "_" ? [{ place, far }] : [];
    }),
  );
  return places.sort((a, b) => a.far - b.far).find(({ place }) => ok(place))?.place;
}
export const isGrassLetter = (letter: string) => letter === "w" || letter === "W";
export const isTallGrass = (world: World, at: Place) => isGrassLetter(tileAt(world, at));

export type Move =
  | { how: "bump" }
  /** Too dark to go on without the Light ability. */
  | { how: "dark" }
  | { how: "walk" | "hop" | "slide" | "way" | "edge"; to: Place }
  /** The boulder has moved; the player follows it into `from`. */
  | { how: "push"; from: Place; to: Place };

const BUMP: Move = { how: "bump" };
const DARK: Move = { how: "dark" };
/** Someone already in the dark can always keep going, so they can get out. */
const tooDark = (from: Place, to: Place, can: Can) => !can("light") && isDark(to) && !isDark(from);

/** What happens when the player steps this way. Changes the world only for a push. */
export function move(world: World, from: Place, dir: Dir, can: Can): Move {
  const step = stepTo(world, from, dir, can);
  // A push has checked already, before it moved the boulder.
  return "to" in step && step.how !== "push" && tooDark(from, step.to, can) ? DARK : step;
}

function stepTo(world: World, from: Place, dir: Dir, can: Can): Move {
  // The floor, since for a person their own tile is "N".
  const here = floorAt(world, from);
  if (here === "m" && dir === "down") return through("way", from);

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
  if (tile === "O") return push(world, from, next, dir, can);
  if (tile === "Y") {
    if (dir !== "down") return BUMP;
    const to = pastWaterfall(world, next, dir);
    return canStand(world, to) ? { how: "slide", to } : BUMP;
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
  if (tile === "X") return through("edge", next);
  if ("DMudq%0".includes(tile)) return through("way", next);
  if (tile === "m" || WALK.includes(tile)) return { how: "walk", to: next };
  return BUMP;
}

function through(how: "way" | "edge", at: Place): Move {
  const to = wayFrom(at);
  return to ? { how, to } : BUMP;
}

function pastWaterfall(world: World, at: Place, dir: Dir) {
  while (tileAt(world, at) === "Y") at = ahead(at, dir);
  return at;
}

function push(world: World, player: Place, from: Place, dir: Dir, can: Can): Move {
  const to = ahead(from, dir);
  const tile = tileAt(world, to);
  if (!can("push") || !".,fpg".includes(tile)) return BUMP;
  // Boulders stay in their zone, and are not pushed from outside it.
  if (player.zone !== from.zone || to.zone !== from.zone) return BUMP;
  if (tooDark(player, from, can)) return DARK;
  world.boulders = world.boulders.filter((b) => !same(b, from));
  if (tile === "g") world.cleared.add(keyOf(to));
  else world.boulders.push(to);
  return { how: "push", from, to };
}

export type Act =
  | { does: "talk" | "read"; at: Place }
  | { does: "take"; at: Place }
  | { does: "cut" | "smash" | "whirl"; at: Place }
  /** With `fish`, the player can fish there instead. */
  | { does: "surf"; to: Place; fish?: true }
  | { does: "climb"; to: Place }
  | { does: "fish"; at: Place };

/** What the action key would do here, or null. Changes nothing, so it can label a button. */
export function act(world: World, from: Place, dir: Dir, can: Can): Act | null {
  const here = floorAt(world, from);
  // Someone stepping off the tile is already on their way.
  const talk = (at: Place): Act | null => {
    const [x, y] = personAt(world, at)!.at;
    return x === at.x && y === at.y ? { does: "talk", at } : null;
  };
  let at = ahead(from, dir);
  let tile = tileAt(world, at);
  if (tile === "c") {
    // Talk across a counter.
    at = ahead(at, dir);
    tile = tileAt(world, at);
    return tile === "N" ? talk(at) : null;
  }
  if (tile === "N") return talk(at);
  // Bare floor can have words too, where something used to be, and so can a wall with something on it.
  if ("S$bVtj".includes(tile) || (".#P&Z".includes(tile) && signAt(at)))
    return { does: "read", at };
  if (tile === "i") return { does: "take", at };
  if (tile === "C" && can("cut")) return { does: "cut", at };
  if (tile === "R" && can("smash")) return { does: "smash", at };
  if (tile === "@" && isWater(here) && can("whirl")) return { does: "whirl", at };
  if (tile === "~" && !isWater(here)) {
    if (tooDark(from, at, can)) return null;
    const fish = world.flags.has("rod") && ZONES[at.zone].wild.rod !== undefined;
    // Nobody surfs off a bridge, but it is a fine place to fish.
    if (can("surf") && here !== "=") return { does: "surf", to: at, ...(fish && { fish }) };
    return fish ? { does: "fish", at } : null;
  }
  if (tile === "Y" && dir === "up" && isWater(here) && can("climb")) {
    const to = pastWaterfall(world, at, dir);
    return canStand(world, to) && !tooDark(from, to, can) ? { does: "climb", to } : null;
  }
  // Whoever walked onto a sign can read it from there.
  if (here === "S") return { does: "read", at: from };
  return null;
}

/** Take an item or clear an obstacle that `act` offered. */
export function clear(world: World, act: Act) {
  if (act.does === "take") world.taken.add(keyOf(act.at));
  else if (act.does === "cut" || act.does === "smash" || act.does === "whirl")
    world.cleared.add(keyOf(act.at));
}

const lit: Can = (ability) => ability === "light";
/** Tiles a trainer watches: up to four ahead in their zone, as far as they could walk in full view. */
export function watched(world: World, trainer: Place, dir: Dir): Place[] {
  const seen: Place[] = [];
  while (seen.length < 4) {
    // Never a push, which would move the boulder.
    const step = move(world, seen.at(-1) ?? trainer, dir, lit);
    if (step.how !== "walk" || step.to.zone !== trainer.zone) break;
    if (!`${OPEN}${POSTS}`.includes(tileAt(world, step.to))) break;
    seen.push(step.to);
  }
  return seen;
}
