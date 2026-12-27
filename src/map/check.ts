import { NAMES } from "../sheets";
import { wildProblems } from "./encounters";
import { place } from "./outdoors";
import { explore, openWorld, steps, wayOut } from "./roam";
import {
  act,
  ahead,
  canStand,
  DIRS,
  floorAt,
  keyOf,
  move,
  newWorld,
  WALK,
  type Can,
  type Dir,
  type World,
} from "./rules";
import {
  around,
  corner,
  look,
  onGrid,
  START,
  wayFrom,
  ZONES,
  type Join,
  type Place,
  type Spot,
  type Zone,
  type ZoneId,
} from "./zones";

/** How far the player can see, in tiles: just over half the tallest phone view. */
export const SIGHT = 14;

/** Made for trying obstacles, so their ledges and boulders may trap you until you leave. */
const STAGING = ["valley", "room", "cave"];

const LETTERS = ".,xfpw=Es_~@YT#BrHc123ov<>CROgDMXmudq%0SbVt";
const WAYS = "DMXmudq%0";
/** What a zone may end in: the edge tile is drawn again and again beyond it. */
const EDGES = "T#~Xm";
const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

const dirs = Object.keys(DIRS) as Dir[];
const all: Can = () => true;
const none: Can = () => false;
const noPush: Can = (ability) => ability !== "push";

/** What is wrong with these zones, in a sentence each. */
export function problems(ids: ZoneId[]): string[] {
  const cleared = openWorld(all);
  const walked = openWorld(none);
  return ids.flatMap((id) => {
    const zone = ZONES[id];
    if (!zone) return [`${id} does not exist.`];
    return [
      ...shape(zone),
      ...drawn(zone),
      ...zone.joins.flatMap((join) => joined(zone, join, cleared)),
      ...edges(zone),
      ...ways(zone),
      ...things(zone, walked),
      ...wildProblems(zone),
      ...(STAGING.includes(id) ? [] : [...ledges(zone, walked), ...boulderRooms(zone, cleared)]),
    ];
  });
}

const placeIn = ({ id: zone }: Zone, [x, y]: Spot): Place => ({ zone, x, y });
const cells = (zone: Zone) =>
  zone.rows.flatMap((row, y) =>
    row.split("").map((tile, x) => ({ tile, at: placeIn(zone, [x, y]) })),
  );

function shape(zone: Zone): string[] {
  const wide = zone.rows[0].length;
  return [
    ...zone.rows.flatMap((row, y) =>
      row.length === wide
        ? []
        : [`${zone.id},0,${y} starts a row of ${row.length} tiles, not ${wide}.`],
    ),
    ...cells(zone).flatMap(({ tile, at }) =>
      LETTERS.includes(tile) ? [] : [`${keyOf(at)} has an unknown letter, "${tile}".`],
    ),
  ];
}

function drawn({ id, rows, standIn }: Zone): string[] {
  if (standIn) return [];
  try {
    place(rows, "day");
    return [];
  } catch (error) {
    return [`${id} cannot be drawn: ${(error as Error).message}.`];
  }
}

function joined(zone: Zone, join: Join, world: World): string[] {
  const { side, to, by } = join;
  const name = `${zone.id} joins ${to} (${side}, by ${by})`;
  const other = ZONES[to];
  const at = corner(zone, join);
  if (!other || !at) return [`${name}, which does not exist.`];

  const shared = cells(zone).filter(({ at: from }) => {
    const [dx, dy] = DIRS[side];
    const over = { zone: to, x: from.x + dx - at[0], y: from.y + dy - at[1] };
    return !onGrid({ ...from, x: from.x + dx, y: from.y + dy }) && onGrid(over);
  });
  if (!shared.length) return [`${name}, but they do not touch.`];

  const found: string[] = [];
  if (!other.joins.some((j) => j.side === OPPOSITE[side] && j.to === zone.id && j.by === -by))
    found.push(`${name}, but ${to} does not join back (${OPPOSITE[side]}, by ${-by}).`);

  const crosses = shared.some(({ at: from }) => {
    if (!canStand(world, from)) return false;
    const step = move(world, from, side, noPush);
    const offer = act(world, from, side, all);
    const next = "to" in step ? step.to : offer?.does === "surf" ? offer.to : null;
    return step.how !== "way" && step.how !== "edge" && next?.zone === to;
  });
  if (!crosses)
    found.push(`${name}, but nobody can cross from ${keyOf(shared[0].at)} or beside it.`);

  const xs = shared.map(({ at: { x } }) => x);
  const ys = shared.map(({ at: { y } }) => y);
  const [left, right] = [Math.min(...xs) - SIGHT, Math.max(...xs) + SIGHT];
  const [top, bottom] = [Math.min(...ys) - SIGHT, Math.max(...ys) + SIGHT];
  const differs = (): string[] => {
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const here = seen(zone.id, x, y);
        const there = seen(to, x - at[0], y - at[1]);
        if (here !== there)
          return [
            `${name}, but ${zone.id},${x},${y} is ${here} from here and ${there} from there.`,
          ];
      }
    return [];
  };
  found.push(...differs());

  for (const { tile, at: thing } of cells(zone))
    if (
      "CROg@".includes(tile) &&
      thing.x >= left &&
      thing.x <= right &&
      thing.y >= top &&
      thing.y <= bottom
    )
      found.push(`${keyOf(thing)} has "${tile}" within ${SIGHT} tiles of the edge with ${to}.`);
  return found;
}

/** The place at these coordinates, or beyond every zone just the letter, since each side repeats its own edge. */
function seen(zone: ZoneId, x: number, y: number): string {
  const place = look(zone, x, y);
  const near = around(zone).find((z) => z.zone === place.zone)!;
  const beyond = near.x + place.x !== x || near.y + place.y !== y;
  return beyond ? `"${ZONES[place.zone].rows[place.y]?.[place.x]}" repeated` : keyOf(place);
}

const edges = (zone: Zone) =>
  cells(zone).flatMap(({ tile, at }) => {
    const open = dirs.filter((dir) => !onGrid(ahead(at, dir)));
    return open.length && !EDGES.includes(tile)
      ? [`${keyOf(at)} is "${tile}" on an edge with no join (${open.join(", ")}).`]
      : [];
  });

function ways(zone: Zone): string[] {
  const list = Object.entries(zone.ways);
  const world = newWorld();
  return [
    ...cells(zone).flatMap(({ tile, at }) => {
      const here = list.filter(([, way]) => keyOf(placeIn(zone, way.at)) === keyOf(at)).length;
      return WAYS.includes(tile) && here !== 1
        ? [`${keyOf(at)} is "${tile}" and needs one way, but has ${here}.`]
        : [];
    }),
    ...list.flatMap(([name, way]) => {
      const at = placeIn(zone, way.at);
      const says = `The way ${zone.id}/${name} at ${keyOf(at)}`;
      if (!onGrid(at)) return [`${says} is off the grid.`];
      const isWay = WAYS.includes(zone.rows[at.y][at.x]);
      if (!way.to) return isWay ? [`${says} leads nowhere.`] : [];
      if (!isWay) return [`${says} is on "${zone.rows[at.y][at.x]}", which nobody can go through.`];
      const to = wayFrom(at);
      if (!to) return [`${says} leads to ${way.to}, which does not exist.`];
      const [there, back] = way.to.split("/");
      const home = ZONES[there].ways[back].to?.split("/")[0];
      return [
        ...(canStand(world, to) ? [] : [`${says} lands on ${keyOf(to)}, where nobody can stand.`]),
        ...(home === undefined || home === zone.id
          ? []
          : [`${says} leads to ${way.to}, which leads back to ${home}.`]),
      ];
    }),
  ];
}

function things(zone: Zone, world: World): string[] {
  return [
    ...Object.entries(zone.people).flatMap(([name, { at: spot, who }]) => {
      const at = placeIn(zone, spot);
      return [
        ...(NAMES.people.includes(who)
          ? []
          : [`${name} at ${keyOf(at)} has no people sheet called ${who}.`]),
        ...(WALK.includes(floorAt(world, at))
          ? []
          : [`${name} stands on ${keyOf(at)}, which nobody can walk on.`]),
      ];
    }),
    ...cells(zone).flatMap(({ tile, at }) =>
      tile !== "S" ||
      zone.signs.some(
        ({ at: spot, says }) =>
          keyOf(placeIn(zone, spot)) === keyOf(at) && says.flat().some((line) => line.trim()),
      )
        ? []
        : [`The sign at ${keyOf(at)} has no words.`],
    ),
    ...Object.entries(zone.items).flatMap(([item, spot]) =>
      Object.values(ZONES)
        .filter((other) => other !== zone && Object.hasOwn(other.items, item))
        .map(
          (other) =>
            `The item ${item} at ${keyOf(placeIn(zone, spot))} has the same id as one in ${other.id}.`,
        ),
    ),
  ];
}

function ledges(zone: Zone, world: World): string[] {
  return cells(zone).flatMap(({ at }) =>
    canStand(world, at)
      ? dirs.flatMap((dir) => {
          const hop = move(world, at, dir, none);
          return hop.how !== "hop" || walksTo(hop.to, at)
            ? []
            : [`${keyOf(hop.to)}, below a ledge, has no way to walk back to ${keyOf(at)}.`];
        })
      : [],
  );
  function walksTo(from: Place, to: Place) {
    const reached = new Map([[keyOf(from), from]]);
    for (const at of reached.values()) {
      if (keyOf(at) === keyOf(to)) return true;
      // Leaving the zone gives a new world.
      for (const next of steps(world, at, none))
        if (next.world === world) reached.set(keyOf(next.at), next.at);
    }
    return false;
  }
}

function boulderRooms(zone: Zone, world: World): string[] {
  if (!cells(zone).some(({ tile }) => tile === "O")) return [];
  const doors = Object.values(ZONES).flatMap((other) =>
    other === zone
      ? []
      : Object.values(other.ways).flatMap((way) => wayFrom(placeIn(other, way.at)) ?? []),
  );
  const crossings = cells(zone)
    .filter(({ at }) => dirs.some((dir) => ahead(at, dir).zone !== zone.id))
    .map(({ at }) => at);
  const starts = [START, ...doors, ...crossings].filter(
    (at) => at.zone === zone.id && canStand(world, at),
  );
  const states = explore(starts, all, zone.id);
  // Asking `wayOut` for every state is slow, so first work back from the exits. A push changes the world.
  const free = new Set(
    states.filter((s) => steps(s.world, s.at, noPush).some((next) => next.at.zone !== zone.id)),
  );
  for (const s of free) for (const before of s.from) if (before.world === s.world) free.add(before);
  const shut = states.filter((s) => !free.has(s) && !wayOut(s.world, s.at, noPush));
  // One sentence for each spot, however many layouts it is shut in with.
  const spots = new Map<string, World>();
  for (const { at, world: w } of shut) if (!spots.has(keyOf(at))) spots.set(keyOf(at), w);
  return Array.from(spots, ([spot, w]) => {
    const boulders = w.boulders.filter((b) => b.zone === zone.id).map(keyOf);
    return `${spot} has no way out without a push, with boulders at ${boulders.join(" ") || "none"}.`;
  });
}
