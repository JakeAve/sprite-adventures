import {
  act,
  ahead,
  canStand,
  clear,
  DIRS,
  isLoose,
  move,
  newWorld,
  reset,
  same,
  type Act,
  type Can,
  type Dir,
  type World,
} from "./rules";
import type { Facts } from "./story";
import { keyOf, onGrid, ZONES, type Place, type ZoneId } from "./zones";

type State = { at: Place; world: World };

const dirs = Object.keys(DIRS) as Dir[];
/** Kept by list, because `rules.ts` makes a new list whenever a boulder moves. */
const named = new WeakMap<Place[], string>();
function boulders({ boulders: list }: World): string {
  let name = named.get(list);
  if (name === undefined) named.set(list, (name = list.map(keyOf).sort().join(" ")));
  return name;
}

/**
 * Every spot one move, or one surf or climb, away. A zone is put back when you leave it. Unless that
 * happens or a boulder moves, the world is the one passed in, which never changes.
 */
export function steps(world: World, at: Place, can: Can): State[] {
  return dirs.flatMap((dir) => {
    const copy = (from: World): World => ({ ...from, cleared: new Set(from.cleared) });
    const next = ahead(at, dir);
    let after = world.boulders.some((b) => same(b, next)) ? copy(world) : world;
    const step = move(after, at, dir, can);
    const offer = "to" in step ? null : act(after, at, dir, can);
    const to = step.how === "push" ? step.from : "to" in step ? step.to : null;
    const reached = to ?? (offer && "to" in offer ? offer.to : null);
    if (!reached) return [];
    if (reached.zone !== at.zone || step.how === "edge") {
      after = copy(after);
      reset(after, at.zone);
    }
    return [{ at: reached, world: after }];
  });
}

/** The same world without anyone who would make way. */
export const withoutLoose = (world: World): World => ({
  ...world,
  people: Object.fromEntries(
    Object.entries(world.people).map(([zone, here]) => [
      zone,
      here.filter((who) => !isLoose(zone, who)),
    ]),
  ),
});

/**
 * A new world with everything gone that these abilities can clear, and every item taken. The only
 * people in it are those who stay put.
 */
export function openWorld(can: Can, facts?: Facts): World {
  const world = withoutLoose(newWorld(facts));
  // Again until nothing changes, since one whirlpool can be behind another.
  for (let size = -1; size !== world.cleared.size + world.taken.size;) {
    size = world.cleared.size + world.taken.size;
    for (const [zone, { rows }] of Object.entries(ZONES))
      rows.forEach((row, y) =>
        row.split("").forEach((_, x) => {
          for (const dir of dirs) {
            const offer = act(world, { zone, x, y }, dir, can);
            if (offer) clear(world, offer);
          }
        }),
      );
  }
  return world;
}

type Reached = State & { from: Reached[] };

/**
 * Every state you can get into from some spots, and the states each was reached from. With `zone`,
 * never leaves that zone.
 *
 * ponytail: starts with everything cleared that can be, so only boulders and filled holes tell
 * states apart. A boulder can then end up where a bush was before you could have cut it. The number
 * of states multiplies with each boulder in a zone.
 */
export function explore(starts: Place[], can: Can, zone?: ZoneId, facts?: Facts): Reached[] {
  const open = openWorld(can, facts);
  // One world for each layout, so states in it are told apart by spot alone.
  const layouts = new Map<string, World>();
  const spots = new Map<World, Map<string, Reached>>();
  const moved = new Map<World, Place[]>();
  const usual = new Map<string, State[]>();
  const found: Reached[] = [];
  const reach = (at: Place, world: World) => {
    if (!spots.has(world)) {
      const filled = [...world.cleared].filter((key) => !open.cleared.has(key)).sort();
      const layout = [boulders(world), ...filled].join("|");
      const known = layouts.get(layout);
      if (known) world = known;
      else {
        layouts.set(layout, world);
        spots.set(world, new Map());
        const differs = (a: World, b: World) =>
          a.boulders.filter((one) => !b.boulders.some((other) => same(one, other)));
        const holes = filled.map((key): Place => {
          const [where, x, y] = key.split(",");
          return { zone: where, x: Number(x), y: Number(y) };
        });
        moved.set(world, [...differs(world, open), ...differs(open, world), ...holes]);
      }
    }
    const here = spots.get(world)!;
    const key = keyOf(at);
    let state = here.get(key);
    if (!state) {
      here.set(key, (state = { at, world, from: [] }));
      found.push(state);
    }
    return state;
  };
  /**
   * A move looks only straight ahead, so with nothing changed in line the steps are the same as in
   * the open world. This saves most of the time, since most spots are not in line with a boulder.
   */
  const stepsFrom = ({ world, at }: State): State[] => {
    if (moved.get(world)!.some((b) => b.x === at.x || b.y === at.y)) return steps(world, at, can);
    const key = keyOf(at);
    let same = usual.get(key);
    if (!same) usual.set(key, (same = steps(open, at, can)));
    // A step that changes the world has to be worked out in this one.
    return same.every((next) => next.world === open)
      ? same.map((next) => ({ at: next.at, world }))
      : steps(world, at, can);
  };
  for (const at of starts) reach(at, open);
  for (const state of found)
    for (const next of stepsFrom(state)) {
      if (zone && next.at.zone !== zone) continue;
      // A zone put back is opened again.
      if (next.world !== state.world) for (const gone of open.cleared) next.world.cleared.add(gone);
      reach(next.at, next.world).from.push(state);
    }
  return found;
}

/** Everywhere you can get to, and the states with no route back to the start. */
export function roam(from: Place, can: Can): { places: Set<string>; stuck: string[] } {
  const found = explore([from], can);
  const home = new Set([found[0]]);
  for (const state of home) for (const before of state.from) home.add(before);
  return {
    places: new Set(found.map(({ at }) => keyOf(at))),
    stuck: found
      .filter((state) => !home.has(state))
      .map(({ at, world }) => `${keyOf(at)} with boulders at ${boulders(world)}`),
  };
}

const CLEARS = new Set<Act["does"]>(["take", "cut", "smash", "whirl"]);
const MOST = 50_000;
/** What `wayOut` has been through. It gave up if `count` is over `MOST`. */
export type Search = { seen: Map<string, World[]>; count: number };
export const newSearch = (): Search => ({ seen: new Map(), count: 0 });
export const gaveUp = ({ count }: Search) => count > MOST;
const within = (few: Set<string>, many: Set<string>) =>
  few === many || (few.size <= many.size && [...few].every((key) => many.has(key)));

/**
 * True if some route leads from here to another zone. Clears each thing only on reaching it, so the
 * route is real. Gives up after `MOST` states and says true: ask `gaveUp` if that is not sure enough.
 *
 * To ask about many spots, pass the same `search` with the same world and abilities. What a failed
 * search went through is then not searched again, and `MOST` is the limit for all of them together.
 */
export function wayOut(world: World, at: Place, can: Can, search = newSearch()): boolean {
  world = withoutLoose(world);
  if (!Object.hasOwn(ZONES, at.zone) || !onGrid(at) || !canStand(world, at)) return false;
  const { seen } = search;
  const near: State[] = [{ at, world }];
  // Routes that move a boulder wait until the rest are used up: most ways out need no push.
  const later: State[] = [];
  for (let state; (state = near.pop() ?? later.pop());) {
    const here = state.at;
    let open = state.world;
    for (const dir of dirs)
      // More than once, for an item lying on something else.
      for (let offer; (offer = act(open, here, dir, can)) && CLEARS.has(offer.does);) {
        open = { ...open, cleared: new Set(open.cleared), taken: new Set(open.taken) };
        clear(open, offer);
      }
    // Being here before with as much out of the way, or more, was at least as good.
    const key = `${keyOf(here)}|${boulders(open)}`;
    const before = seen.get(key) ?? [];
    if (before.some((w) => within(open.cleared, w.cleared) && within(open.taken, w.taken)))
      continue;
    search.count++;
    if (gaveUp(search)) return true;
    seen.set(key, [...before, open]);
    for (const next of steps(open, here, can)) {
      if (next.at.zone === here.zone)
        (next.world.boulders === open.boulders ? near : later).push(next);
      else if (canStand(next.world, next.at)) return true;
    }
  }
  return false;
}
