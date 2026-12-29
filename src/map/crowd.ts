import {
  ahead,
  DIRS,
  floorAt,
  isLoose,
  landings,
  move,
  nearest,
  same,
  tileAt,
  OPEN,
  WALK,
  type Can,
  type Dir,
  type World,
} from "./rules";
import { withoutLoose } from "./roam";
import {
  around,
  keyOf,
  ZONES,
  type Place,
  type Spot,
  type Stander,
  type Zone,
  type ZoneId,
} from "./zones";

/** Milliseconds a tile. */
export const STEP = 220;
/** Milliseconds between things to do, plus up to `MORE`. */
const PAUSE = 800;
const MORE = 1200;
/** How soon someone whose path is blocked tries again. */
const RETRY = 250;

const dirs = Object.keys(DIRS) as Dir[];
const none: Can = () => false;
/** Scenes go on in the dark. */
const lit: Can = (ability) => ability === "light";

/** `by` is the way from where they set off, while they are on the move. `next` counts turns and stops. */
type Pace = { by?: Spot; spent: number; wait: number; next: number };

/** Moves the people on the map. Where they are is in the world; this holds how far along they are. */
export class Crowd {
  /** By the person, whom `gather` makes anew, so nobody carries on from where they were. */
  private paces = new WeakMap<Stander, Pace>();
  private kept = new WeakMap<Zone, Set<string>>();

  constructor(private readonly roll = Math.random) {}

  /**
   * Time passes for everyone who may be in sight. `taken` is the hero's tile, then the one they are
   * stepping to. Without `start`, people only finish the step they are on.
   */
  tick(world: World, ms: number, taken: Place[], start: boolean) {
    for (const { zone } of around(taken[0].zone))
      for (const who of world.people[zone] ?? []) {
        const pace = this.paceOf(who);
        // Spare time carries over, so speed does not depend on the frame rate.
        for (let left = ms; left > 0;) {
          if (pace.by) {
            const used = Math.min(left, STEP - pace.spent);
            pace.spent += used;
            left -= used;
            if (pace.spent < STEP) continue;
            pace.by = undefined;
            delete who.from;
          } else if (!start) break;
          else if (pace.wait > 0) {
            const used = Math.min(left, pace.wait);
            pace.wait -= used;
            left -= used;
          } else this.decide(world, zone, who, taken);
        }
      }
  }

  /** Turn someone, and start them on a step if they may take it. False if they stay where they are. */
  step(world: World, zone: ZoneId, id: string, dir: Dir, taken: Place[]): boolean {
    const who = world.people[zone]?.find((one) => one.id === id);
    if (!who || this.paceOf(who).by) return false;
    who.dir = dir;
    if (!this.next(world, placeOf(zone, who.at), dir, taken)) return false;
    this.send(who, dir);
    return true;
  }

  /** Start someone on a step without asking whether they may take it. */
  send(who: Stander, dir: Dir) {
    const [x, y] = who.at;
    who.dir = dir;
    this.glide(who, [x + DIRS[dir][0], y + DIRS[dir][1]]);
    who.from = [x, y];
  }

  isMoving(who: Stander) {
    return this.paceOf(who).by !== undefined;
  }

  /**
   * Clear loose people out of the hero's way in this direction. False if nobody was in it, or if the
   * hero couldn't go there anyway.
   */
  makeWay(world: World, hero: Place, dir: Dir, can: Can): boolean {
    // A copy, since a push changes the world.
    const empty = withoutLoose(world);
    const step = move({ ...empty, cleared: new Set(world.cleared) }, hero, dir, can);
    if (!("to" in step) || step.how === "way" || step.how === "edge") return false;
    // Everything up to where the hero lands, or where the boulder goes.
    const path = [ahead(hero, dir)];
    while (!same(path.at(-1)!, step.to)) path.push(ahead(path.at(-1)!, dir));

    let made = false;
    for (const zone of new Set(path.map((at) => at.zone)))
      for (const who of world.people[zone] ?? []) {
        const isInWay = (spot: Spot) => path.some((at) => same(at, placeOf(zone, spot)));
        if (!isLoose(zone, who) || !(isInWay(who.at) || (who.from && isInWay(who.from)))) continue;
        made = true;
        // Whoever is already stepping out of the way only has to let go of the tile.
        delete who.from;
        if (!isInWay(who.at)) continue;

        const { moves } = ZONES[zone].people[who.id];
        const walks = moves && !("turn" in moves);
        const at = placeOf(zone, who.at);
        const isFree = (to: Place) =>
          to.zone === zone &&
          WALK.includes(tileAt(world, to)) &&
          this.canStop(world, to) &&
          !path.some((one) => same(one, to));
        const isAside = (to: Place) => !same(to, hero) && isFree(to);
        const swaps = step.how === "walk" && isFree(hero);
        const to = swaps
          ? hero
          : (this.search(empty, at, [], isAside)?.at ?? nearest(world, at, isAside));
        if (to) {
          // The rest keep facing the way they were put.
          if (walks && swaps) who.dir = dirs.find((way) => same(ahead(at, way), hero))!;
          this.glide(who, [to.x, to.y]);
        } else {
          // Nowhere at all to put them. They are back the next time people are gathered.
          world.people[zone] = world.people[zone].filter((one) => one !== who);
        }
      }
    return made;
  }

  /** The shortest way for someone to walk between two tiles of a zone, past everyone in it. */
  route(world: World, from: Place, to: Place, taken: Place[]): Dir[] | undefined {
    return this.search(world, from, taken, (at) => same(at, to))?.way;
  }

  /**
   * The way to the closest tile that is `ok` in a scene. It may cross places where nobody can stop,
   * like the front of a door, and water for a hero who is on it. It goes behind things only when there
   * is no way in full view.
   */
  wayTo(world: World, from: Place, taken: Place[], ok: (at: Place) => boolean) {
    const over = (ground: string) =>
      this.search(world, from, taken, ok, (at) => {
        const tile = tileAt(world, at);
        return tile !== "_" && `${ground}~`.includes(tile);
      });
    return over(OPEN) ?? over(WALK);
  }

  /** Where to draw someone, in tiles of their zone, and which frame of their sheet. */
  look(who: Stander): { x: number; y: number; frame: number } {
    const [x, y] = who.at;
    const { by, spent } = this.paceOf(who);
    if (!by) return { x, y, frame: 0 };
    const left = 1 - spent / STEP;
    // The other foot on every other tile.
    return { x: x - by[0] * left, y: y - by[1] * left, frame: left > 0.4 ? 1 + ((x + y) % 2) : 0 };
  }

  private paceOf(who: Stander): Pace {
    let pace = this.paces.get(who);
    if (!pace) this.paces.set(who, (pace = { spent: 0, wait: this.pause(), next: 0 }));
    return pace;
  }
  private pause() {
    return PAUSE + this.roll() * MORE;
  }

  private glide(who: Stander, [x, y]: Spot) {
    const seen = this.look(who);
    const pace = this.paceOf(who);
    pace.by = [x - seen.x, y - seen.y];
    pace.spent = 0;
    who.at = [x, y];
    who.moved = true;
  }

  /** Start a step, or wait before the next thing to do. */
  private decide(world: World, zone: ZoneId, who: Stander, taken: Place[]) {
    const pace = this.paceOf(who);
    const { at: home, moves } = ZONES[zone].people[who.id];
    const [x, y] = who.at;
    pace.wait = this.pause();
    if (!moves) return;
    if ("turn" in moves) who.dir = moves.turn[pace.next++ % moves.turn.length] ?? who.dir;
    else if ("wander" in moves) {
      const isNear = (dx: number, dy: number) =>
        Math.max(Math.abs(x + dx - home[0]), Math.abs(y + dy - home[1])) <= moves.wander;
      if (isNear(0, 0)) {
        const dir = dirs[Math.floor(this.roll() * dirs.length)];
        if (isNear(...DIRS[dir])) this.step(world, zone, who.id, dir, taken);
        else who.dir = dir;
      } else {
        const dir = this.towards(world, placeOf(zone, who.at), placeOf(zone, home), taken);
        if (dir) this.step(world, zone, who.id, dir, taken);
      }
    } else {
      const stops = [...moves.path, home];
      const stop = placeOf(zone, stops[pace.next % stops.length]);
      const at = placeOf(zone, who.at);
      if (same(at, stop)) {
        pace.next++;
        return;
      }
      // ponytail: looked up again for each tile. Keep the route if many people walk at once.
      const dir = this.towards(world, at, stop, taken);
      pace.wait = dir && this.step(world, zone, who.id, dir, taken) ? 0 : RETRY;
    }
  }

  /** Which way to go next. With no way past the hero and people who move, go up to them and wait. */
  private towards(world: World, from: Place, to: Place, taken: Place[]): Dir | undefined {
    const way = this.route(world, from, to, taken) ?? this.route(withoutLoose(world), from, to, []);
    return way?.[0];
  }

  /**
   * Ground people may stop on: not ice, nor behind anything, nor where a way, a ledge or a waterfall puts the hero. Nor
   * where something was cleared or a boulder began, since it comes back when the hero leaves the zone.
   */
  canStop(world: World, at: Place) {
    const zone = ZONES[at.zone];
    let kept = this.kept.get(zone);
    if (!kept) this.kept.set(zone, (kept = landings(at.zone)));
    const isGround = (tile: string) => tile !== "_" && OPEN.includes(tile);
    return isGround(floorAt(world, at)) && isGround(zone.rows[at.y][at.x]) && !kept.has(keyOf(at));
  }

  /** Where a step takes someone, if they may take it. */
  private next(
    world: World,
    from: Place,
    dir: Dir,
    taken: Place[],
    may = (at: Place) => this.canStop(world, at),
    can = none,
  ): Place | undefined {
    const step = move(world, from, dir, can);
    return step.how === "walk" &&
      step.to.zone === from.zone &&
      !taken.some((at) => same(at, step.to)) &&
      may(step.to)
      ? step.to
      : undefined;
  }

  /** The closest tile on foot that is `ok`, and the way there. */
  private search(
    world: World,
    from: Place,
    taken: Place[],
    ok: (at: Place) => boolean,
    may?: (at: Place) => boolean,
  ) {
    const reached = new Map([[keyOf(from), { at: from, way: [] as Dir[] }]]);
    for (const one of reached.values()) {
      if (ok(one.at)) return one;
      for (const dir of dirs) {
        const to = this.next(world, one.at, dir, taken, may, may && lit);
        if (to && !reached.has(keyOf(to)))
          reached.set(keyOf(to), { at: to, way: [...one.way, dir] });
      }
    }
    return undefined;
  }
}

const placeOf = (zone: ZoneId, [x, y]: Spot): Place => ({ zone, x, y });
