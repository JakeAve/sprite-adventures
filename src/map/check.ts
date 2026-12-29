import { GOODS, type ItemId } from "../items/items";
import { NAMES } from "../sheets";
import type { When } from "./draw";
import { wildProblems } from "./encounters";
import { placeRoom } from "./rooms";
import { explore, openWorld, steps, wayOut } from "./roam";
import {
  act,
  ahead,
  canStand,
  DIRS,
  floorAt,
  isLoose,
  keyOf,
  landings,
  move,
  newWorld,
  OPEN,
  POSTS,
  WALK,
  type Can,
  type Dir,
  type World,
} from "./rules";
import { holds, type Cond, type Facts, type Step } from "./story";
import { trainerProblems } from "./trainers";
import { LAMPS, STACKS } from "./outdoors";
import { placePicture, placeWild } from "./wild";
import {
  around,
  BEHIND,
  corner,
  look,
  onGrid,
  openRoofs,
  roofOf,
  SIGHT,
  START,
  wayFrom,
  withItems,
  ZONES,
  type Join,
  type Person,
  type Place,
  type Spot,
  type Way,
  type Zone,
  type ZoneId,
} from "./zones";

/** Made for trying obstacles, so their ledges and boulders may trap you until you leave. */
const STAGING = ["valley", "room", "cave"];

const LETTERS = ".,xfpwW=Es_~@YT#BrHc123ov<>CROgDMXmudq%0SbVtLAGPQaelzyhnkjKF+*&ZIU^456$";
const WAYS = "DMXmudq%0";
/** What has to say something when you read it. A table without words is a plain table. */
const READ: Record<string, string> = {
  S: "sign",
  $: "sign on a wall",
  b: "shelf",
  V: "screen",
  j: "lever",
  "&": "bike rack",
  Z: "case",
};
/** What a zone may end in: the edge tile is drawn again and again beyond it. */
const EDGES = "T#~Xm";
const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

const dirs = Object.keys(DIRS) as Dir[];
const all: Can = () => true;
const none: Can = () => false;
const noPush: Can = (ability) => ability !== "push";
const TIMES: Record<When, string> = {
  morning: "in the morning",
  day: "by day",
  night: "at night",
};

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
      ...behind(zone, walked),
      ...changes(zone),
      ...zone.joins.flatMap((join) => joined(zone, join, cleared)),
      ...edges(zone),
      ...ways(zone),
      ...things(zone, walked),
      ...movers(zone, walked),
      ...scenes(zone, walked, cleared),
      ...wildProblems(zone),
      ...trainerProblems(
        zone,
        () => new Set(explore(entries(zone, cleared), all, id).map(({ at }) => keyOf(at))),
      ),
      ...(STAGING.includes(id)
        ? []
        : [
            ...ledges(zone, walked),
            ...boulderRooms(zone, cleared),
            ...hidden(zone, walked),
            ...peopleInTheWay(zone, cleared),
          ]),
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

/**
 * What is wrong with where people walk behind things. Whoever is there cannot be seen, so nothing may
 * happen there, and it may never be the only way to somewhere.
 */
function behind(zone: Zone, world: World): string[] {
  const at = (x: number, y: number) => zone.rows[y]?.[x] ?? "";
  const hides = (tile: string) => tile !== "" && BEHIND.includes(tile);
  if (
    openRoofs(zone.rows.map((row) => row.split("").map(roofOf).join(""))).join() !==
    zone.rows.join()
  )
    return [`${zone.id} has a 4, 5 or 6 in its grid. Write roofs as 1, 2 or 3.`];
  if (zone.rows.join("").includes("^") && !NAMES.tiles.includes(`${zone.picture}-ground`))
    return [`${zone.id} has a "^", but no picture with a ground sheet to hide anyone.`];

  const found = [...landings(zone.id)].flatMap((key) => {
    const [, x, y] = key.split(",");
    return hides(at(+x, +y))
      ? [`${key} is behind something, but a way or a ledge puts you there.`]
      : [];
  });
  const isUsed = (tile: string) => Object.hasOwn(READ, tile) || "DMc".includes(tile);
  for (const { tile, at: used } of cells(zone))
    if (isUsed(tile) && hides(at(used.x, used.y + 1)))
      found.push(
        `${keyOf(used)} is used from ${zone.id},${used.x},${used.y + 1}, behind something.`,
      );

  // A post looks as if it shuts a gap, so it may not be the only way either.
  const passes = (tile: string) => hides(tile) || POSTS.includes(tile);
  // Someone who never moves can shut a street, and going round them out of sight must not be the way.
  const still = new Set(
    Object.values(zone.people).flatMap((one) =>
      one.moves && !("turn" in one.moves) ? [] : [keyOf(placeIn(zone, one.at))],
    ),
  );
  for (const ground of [OPEN, `${OPEN}~`]) {
    /** Which piece of open ground each tile is in, as its first tile. */
    const pieces = new Map<string, string>();
    const flood = (from: Place, ok: (tile: string, key: string) => boolean) => {
      const reached = new Map([[keyOf(from), from]]);
      for (const { x, y } of reached.values())
        for (const [dx, dy] of Object.values(DIRS)) {
          const to = placeIn(zone, [x + dx, y + dy]);
          const tile = at(to.x, to.y);
          if (tile && !reached.has(keyOf(to)) && ok(tile, keyOf(to))) reached.set(keyOf(to), to);
        }
      return reached;
    };
    const isOpen = (tile: string, key: string) => ground.includes(tile) && !still.has(key);
    const spots = cells(zone).map(({ at: spot }) => ({ spot, tile: floorAt(world, spot) }));
    for (const { spot, tile } of spots)
      if (isOpen(tile, keyOf(spot)) && !pieces.has(keyOf(spot)))
        for (const key of flood(spot, isOpen).keys()) pieces.set(key, keyOf(spot));
    const seen = new Set<string>();
    for (const { spot, tile } of spots) {
      if (!passes(tile) || seen.has(keyOf(spot))) continue;
      const sides = new Set<string>();
      for (const [key, { x, y }] of flood(spot, passes)) {
        seen.add(key);
        for (const [dx, dy] of Object.values(DIRS)) {
          const piece = pieces.get(keyOf(placeIn(zone, [x + dx, y + dy])));
          if (piece) sides.add(piece);
        }
      }
      if (sides.size > 1)
        found.push(
          `Walking behind ${keyOf(spot)} is the only way between ${[...sides].join(" and ")}.`,
        );
    }
  }
  return [...new Set(found)];
}

function drawn(zone: Zone): string[] {
  const { id, kind, rows, room, picture, land } = zone;
  if (kind === "inside" && !room) return [`${id} is inside and finished, so it needs a \`room\`.`];
  try {
    if (room) placeRoom(rows, room);
    else if (picture) placePicture(rows, "night", picture);
    else placeWild(withItems(zone), "night", land);
    return [];
  } catch (error) {
    return [`${id} cannot be drawn: ${(error as Error).message}.`];
  }
}

function changes({ id, picture, room, later, rows }: Zone): string[] {
  if (later.length && !picture && !room)
    return [`${id} has a \`later\`, so it needs a \`picture\` or a \`room\`.`];
  return later.flatMap(({ after, areas, tiles = [] }) => [
    ...[...areas, ...tiles.map(([, ...area]) => area)].flatMap(([x, y, w, h]) =>
      x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= rows[0].length && y + h <= rows.length
        ? []
        : [
            `${id} changes ${w} by ${h} tiles at ${x},${y} after ${after}, which are not all on the grid.`,
          ],
    ),
    ...tiles.flatMap(([letter]) =>
      letter.length === 1 && LETTERS.includes(letter)
        ? []
        : [`${id} has an unknown letter after ${after}, "${letter}".`],
    ),
  ]);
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

  // Each tile is drawn with its own zone's floor, but a cave is another kind of picture.
  if (other.land !== zone.land && [other.land, zone.land].includes("cave"))
    found.push(`${name}, but ${zone.id} is ${zone.land} and ${to} is ${other.land}.`);

  const crossings = shared.filter(({ at: from }) => {
    if (!canStand(world, from)) return false;
    const step = move(world, from, side, noPush);
    const offer = act(world, from, side, all);
    const next = "to" in step ? step.to : offer?.does === "surf" ? offer.to : null;
    return step.how !== "way" && step.how !== "edge" && next?.zone === to;
  });
  if (!crossings.length)
    found.push(`${name}, but nobody can cross from ${keyOf(shared[0].at)} or beside it.`);

  // What can be seen while crossing.
  const spots = crossings.length ? crossings : shared;
  const xs = spots.map(({ at: { x } }) => x);
  const ys = spots.map(({ at: { y } }) => y);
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
      "ROg@".includes(tile) &&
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
    return open.length && !`${EDGES}${zone.room ? "oPaF+*" : ""}`.includes(tile)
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
    ...list.flatMap(([name, way]) => emblem(zone, name, way)),
  ];
}

function emblem(zone: Zone, name: string, { at: [x, y], emblem: kind }: Way): string[] {
  if (!kind) return [];
  const says = `The ${kind} emblem of ${zone.id}/${name}`;
  const up = (by: number) => roofOf(zone.rows[y - by]?.[x] ?? "");
  if (up(0) !== "D") return [`${says} is on "${up(0)}", not on a door.`];
  const isRoof = (tile: string) => tile !== "" && "123".includes(tile);
  if (up(2) !== "H" && !(isRoof(up(2)) && up(1) !== up(2)))
    return [`${says} is over "${up(2)}", not on a wall or the last row of a roof.`];
  let top = 2;
  while (up(top) === "H" || up(top) === "o") top++;
  const roof = { healing: "1", shop: "2", gym: "" }[kind];
  return roof && up(top) === roof ? [`${says} is under roof ${roof}, which it never has.`] : [];
}

function things(zone: Zone, world: World): string[] {
  return [
    ...Object.entries(zone.people).flatMap(([name, { at: spot, who, swims }]) => {
      const at = placeIn(zone, spot);
      return [
        ...(NAMES.people.includes(who)
          ? []
          : [`${name} at ${keyOf(at)} has no people sheet called ${who}.`]),
        ...((swims ? "~" : OPEN).includes(floorAt(world, at))
          ? []
          : [
              `${name} stands on ${keyOf(at)}, which ${swims ? "is not water" : BEHIND.includes(floorAt(world, at)) ? "hides them behind something" : "nobody can walk on"}.`,
            ]),
        ...inTheWay(at, `${name} stands on`),
      ];
    }),
    ...cells(zone).flatMap(({ tile, at }) =>
      !Object.hasOwn(READ, tile) ||
      zone.signs.some(
        ({ at: spot, says }) =>
          keyOf(placeIn(zone, spot)) === keyOf(at) && says.flat().some((line) => line.trim()),
      )
        ? []
        : [`The ${READ[tile]} at ${keyOf(at)} has no words.`],
    ),
    ...zone.signs.flatMap(({ at: [x, y], opens }) => {
      const tile = zone.rows[y]?.[x];
      return !opens || tile === "V"
        ? []
        : [`The ${opens} at ${zone.id},${x},${y} open from “${tile}”, not a screen.`];
    }),
    ...Object.entries(zone.items).flatMap(([item, [x, y]]) => {
      const at = placeIn(zone, [x, y]);
      const says = `The item ${item} at ${keyOf(at)}`;
      if (zone.room) return [`${says} is in a room, where items are not drawn yet.`];
      if (zone.picture) return [`${says} is in a picture, where items are not drawn yet.`];
      const tile = zone.rows[at.y]?.[at.x] ?? "";
      return tile && ".,".includes(tile)
        ? []
        : [`${says} is on "${tile}", but it can only lie on "." or ",".`];
    }),
    ...Object.entries(zone.items).flatMap(([item, [x, y]]) =>
      Object.values(ZONES)
        .filter((other) => other !== zone && Object.hasOwn(other.items, item))
        .map(
          (other) =>
            `The item ${item} at ${keyOf(placeIn(zone, [x, y]))} has the same id as one in ${other.id}.`,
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

/** Where a way or a joined zone can put you in this zone, and where the game starts. */
function entries(zone: Zone, world: World): Place[] {
  const doors = Object.values(ZONES).flatMap((other) =>
    other === zone
      ? []
      : Object.values(other.ways).flatMap((way) => wayFrom(placeIn(other, way.at)) ?? []),
  );
  const crossings = cells(zone)
    .filter(({ at }) => dirs.some((dir) => ahead(at, dir).zone !== zone.id))
    .map(({ at }) => at);
  return [START, ...doors, ...crossings].filter((at) => at.zone === zone.id && canStand(world, at));
}

/** The states with a way out of the zone among those `explore` found. */
function withWayOut(states: ReturnType<typeof explore>, zone: Zone, can: Can) {
  const free = new Set(
    states.filter((s) => steps(s.world, s.at, can).some((next) => next.at.zone !== zone.id)),
  );
  // A push changes the world.
  for (const s of free) for (const before of s.from) if (before.world === s.world) free.add(before);
  return free;
}

function boulderRooms(zone: Zone, world: World): string[] {
  if (!cells(zone).some(({ tile }) => tile === "O")) return [];
  const states = explore(entries(zone, world), all, zone.id);
  // Asking `wayOut` for every state is slow, so first work back from the exits.
  const free = withWayOut(states, zone, noPush);
  const shut = states.filter((s) => !free.has(s) && !wayOut(s.world, s.at, noPush));
  // One sentence for each spot, however many layouts it is shut in with.
  const spots = new Map<string, World>();
  for (const { at, world: w } of shut) if (!spots.has(keyOf(at))) spots.set(keyOf(at), w);
  return Array.from(spots, ([spot, w]) => {
    const boulders = w.boulders.filter((b) => b.zone === zone.id).map(keyOf);
    return `${spot} has no way out without a push, with boulders at ${boulders.join(" ") || "none"}.`;
  });
}

/** Drawn two tiles tall, so it covers whoever stands above it. */
const TALL = `T${Object.keys({ ...LAMPS, ...STACKS }).join("")}`;

/** Something tall right below the tile where you read a sign, use a counter or come out of a door. */
function hidden(zone: Zone, world: World): string[] {
  const at = (x: number, y: number) => zone.rows[y]?.[x] ?? "";
  const served = ([x, y]: Spot) => at(x, y + 1) === "c";
  const counters = Object.values(zone.people).flatMap((one) =>
    served(one.at) ? [keyOf(placeIn(zone, [one.at[0], one.at[1] + 1]))] : [],
  );
  return cells(zone).flatMap(({ tile, at: used }) => {
    const { x, y } = used;
    const isUsed =
      Object.hasOwn(READ, tile) || "DM".includes(tile) || counters.includes(keyOf(used));
    const tall = at(x, y + 2);
    return isUsed && tall && TALL.includes(tall) && canStand(world, { ...used, y: y + 1 })
      ? [`${zone.id},${x},${y + 2} is "${tall}", which hides you when you use ${keyOf(used)}.`]
      : [];
  });
}

/** What is wrong with leaving someone at a place. */
function inTheWay(at: Place, says: string): string[] {
  return [
    ...(landings(at.zone).has(keyOf(at))
      ? [`${says} ${keyOf(at)}, where a way, a ledge or a waterfall puts you.`]
      : []),
    ...(keyOf(at) === keyOf(START) ? [`${says} ${keyOf(at)}, where the game starts.`] : []),
  ];
}

function movers(zone: Zone, walked: World): string[] {
  // Only those who are always here, since the rest may not be when someone sets off.
  const here = walked.people[zone.id].filter(({ id }) => !zone.people[id].if);
  const world: World = { ...walked, taken: new Set(), people: { [zone.id]: here } };
  const kept = landings(zone.id);
  /** Everywhere someone can walk to from here, by the rules people move by. */
  const walks = (from: Place) => {
    const reached = new Map([[keyOf(from), from]]);
    for (const at of reached.values())
      for (const dir of dirs) {
        const step = move(world, at, dir, none);
        if (step.how !== "walk" || step.to.zone !== zone.id || kept.has(keyOf(step.to))) continue;
        const tile = floorAt(world, step.to);
        if (OPEN.includes(tile) && tile !== "_") reached.set(keyOf(step.to), step.to);
      }
    return reached;
  };
  return Object.entries(zone.people).flatMap(([name, { at, moves }]) => {
    const home = placeIn(zone, at);
    if (moves && "wander" in moves)
      return moves.wander >= 1 && walks(home).size > 1
        ? []
        : [`${name} at ${keyOf(home)} has nowhere to wander.`];
    if (!moves || !("path" in moves)) return [];
    const stops = moves.path.map((spot) => placeIn(zone, spot));
    return [
      ...stops.flatMap((stop) => inTheWay(stop, `${name} walks to`)),
      ...[...stops, home].flatMap((to, i) => {
        const from = [home, ...stops][i];
        return walks(from).has(keyOf(to))
          ? []
          : [`${name} has no way to walk from ${keyOf(from)} to ${keyOf(to)}.`];
      }),
    ];
  });
}

function scenes(zone: Zone, walked: World, cleared: World): string[] {
  const isPerson = (who: string) => who === "hero" || Object.hasOwn(zone.people, who);
  const inSteps = (says: string, list: Step[]) =>
    list.flatMap((step): string[] => {
      const names = [
        ...("who" in step ? [step.who] : []),
        ...(step.do === "walk" ? (step.behind ?? []) : []),
        ...(step.do === "turn" && !Object.hasOwn(DIRS, step.to) ? [step.to] : []),
      ];
      const spot =
        step.do === "come" || step.do === "heal" ? step.at : step.do === "walk" ? step.to : "hero";
      return [
        ...names
          .filter((who) => !isPerson(who))
          .map((who) => `${says} names ${who}, who is not in ${zone.id}.`),
        ...(step.do === "battle" && !zone.people[step.who]?.trainer
          ? [`${says} has a battle with ${step.who}, who is not a trainer.`]
          : []),
        ...(step.do === "shop" ? shop(says, step.sells) : []),
        ...(spot === "hero"
          ? []
          : ends(says, "who" in step ? step.who : "hero", placeIn(zone, spot))),
      ];
    });
  const shop = (says: string, sells: ItemId[]) =>
    sells.length
      ? sells
          .filter((item) => !GOODS[item].price)
          .map((item) => `${says} has a shop that sells ${item}, which has no price.`)
      : [`${says} has a shop that sells nothing.`];
  const ends = (says: string, who: string, at: Place) => {
    const tile = floorAt(walked, at);
    return [
      ...(WALK.includes(tile) && tile !== "_"
        ? []
        : [`${says} puts ${who} on ${keyOf(at)}, which nobody can stop on.`]),
      // The hero is in nobody's way.
      ...(who === "hero" ? [] : inTheWay(at, `${says} puts ${who} on`)),
    ];
  };
  return [
    ...Object.entries(zone.people).flatMap(([name, { talks = [], trainer }]) => [
      ...talks.flatMap((talk) =>
        "do" in talk ? inSteps(`A talk with ${zone.id}/${name}`, talk.do) : [],
      ),
      ...inSteps(`A win over ${zone.id}/${name}`, trainer?.wins ?? []),
      ...inSteps(`A loss to ${zone.id}/${name}`, trainer?.loses ?? []),
    ]),
    ...zone.signs.flatMap(({ at: [x, y], talks = [] }) =>
      talks.flatMap((talk) =>
        "do" in talk ? inSteps(`A talk with the sign at ${zone.id},${x},${y}`, talk.do) : [],
      ),
    ),
    ...Object.entries(zone.scenes).flatMap(([name, scene]) => {
      const says = `The scene ${zone.id}/${name}`;
      const sets = scene.do.flatMap((step) => ("flag" in step ? [step.flag] : []));
      return [
        ...inSteps(says, scene.do),
        ...(scene.at ?? [])
          .map((spot) => placeIn(zone, spot))
          .filter((at) => !canStand({ ...cleared, people: {} }, at))
          .map((at) => `${says} starts on ${keyOf(at)}, where nobody can stand.`),
        // One with spots only starts again when you step on one.
        ...(scene.at || sets.some((flag) => scene.if.not?.includes(flag))
          ? []
          : [
              `${says} never sets a flag in its own \`if.not\`, so it would start again and again.`,
            ]),
      ];
    }),
  ];
}

const depends = ({ has, any, not, time }: Cond = {}) =>
  Boolean(has?.length || any || not?.length || time);

/**
 * Still people who come and go can shut you in. Those who are always here are in the way of `roam`,
 * which the tests run from the start of the game.
 *
 * ponytail: the work doubles with each flag these people name, here and in the zones joined to it.
 */
function peopleInTheWay(zone: Zone, cleared: World): string[] {
  const stillIn = (one: Zone): [string, Person][] =>
    Object.entries(one.people).filter(
      ([id, { at, dir, if: cond }]) => depends(cond) && !isLoose(one.id, { id, at, dir }),
    );
  const near = [zone, ...zone.joins.flatMap(({ to }) => ZONES[to] ?? [])];
  const conds = near.flatMap((one) => stillIn(one).map(([, person]) => person.if!));
  if (!conds.length) return [];
  const homes = new Set(stillIn(zone).map(([, { at }]) => keyOf(placeIn(zone, at))));

  const named = new Set(
    conds.flatMap(({ has = [], any = [], not = [] }) => [...has, ...any, ...not]),
  );
  let sets: string[][] = [[]];
  for (const flag of named) sets = sets.flatMap((set) => [set, [...set, flag]]);
  const times = Object.keys(TIMES) as When[];
  // The first sentence of each kind for a spot, whatever the flags.
  const found = new Map<string, string>();

  for (const can of [none, noPush]) {
    const tries = new Map<string, { reached: Set<string>; free: Set<string> }>();
    const tryOut = (facts: Facts) => {
      // The same people here means the same answer.
      const here = conds.map((cond) => holds(cond, facts)).join();
      let last = tries.get(here);
      if (!last) {
        const people = newWorld(facts).people[zone.id].filter((who) => !isLoose(zone.id, who));
        const starts = entries(zone, { ...cleared, people: { [zone.id]: people } })
          // Nobody is on water without surfing.
          .filter((at) => can !== none || floorAt(cleared, at) !== "~");
        const states = explore(starts, can, zone.id, facts);
        const spots = (list: Iterable<{ at: Place }>) =>
          new Set(Array.from(list, ({ at }) => keyOf(at)));
        last = { reached: spots(states), free: spots(withWayOut(states, zone, can)) };
        tries.set(here, last);
      }
      return last;
    };
    const cases = sets.map((flags) => ({
      after: flags.length ? ` after ${flags.join(" and ")}` : "",
      byTime: times.map((when) => ({ when, ...tryOut({ flags: new Set(flags), when }) })),
    }));
    // Somewhere nobody can ever leave is not shut by someone who comes and goes.
    const everFree = new Set([...tries.values()].flatMap(({ free }) => [...free]));
    for (const { after, byTime } of cases)
      for (const { when, reached, free } of byTime) {
        const add = (spot: string, kind: string, says: string) => {
          if (!found.has(`${kind} ${spot}`)) found.set(`${kind} ${spot}`, says);
        };
        for (const spot of reached)
          if (!free.has(spot) && everFree.has(spot))
            add(
              spot,
              "shut",
              `${spot} has no way out past the people there ${TIMES[when]}${after}.`,
            );
        for (const other of byTime)
          for (const spot of other.reached)
            if (!reached.has(spot) && !homes.has(spot))
              add(
                spot,
                "cut off",
                `${spot} can be reached ${TIMES[other.when]} but not ${TIMES[when]}${after}, so people can shut you in there.`,
              );
      }
  }
  return [...found.values()];
}
