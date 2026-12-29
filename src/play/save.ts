import type { Creature } from "../creatures/creature";
import { BAG, type Bag } from "../items/bag";
import { isItem } from "../items/items";
import type { When } from "../map/draw";
import {
  DIRS,
  gather,
  isSurfing,
  keyOf,
  nearest,
  newWorld,
  reset,
  tileAt,
  type Ability,
  type Dir,
  type World,
} from "../map/rules";
import { gaveUp, newSearch, wayOut } from "../map/roam";
import { BADGES, FLAGS, holds, rides, WAITING, type Flag } from "../map/story";
import { isTrainerId } from "../map/trainers";
import { isDark, isLampPlace, ITEMS, START, ZONES, type Place, type Spot } from "../map/zones";
import { readBoxes } from "./boxes";
import { readDayCare, type DayCare } from "./day-care";
import { foundBy, readFound } from "./found";
import { ABILITIES, Game, HEROES, NAME, type Hero } from "./game";
import { isName } from "./lettering";
import { readParty, whole } from "./party";

export const TIMES: When[] = ["morning", "day", "night"];
export const MONEY = { start: 3000, most: 999_999 };
/** Money as it is written everywhere. */
export const amount = (money: number) => `¤${money.toLocaleString("en")}`;

/**
 * Where a player is in the game, as written to a file. To change it:
 * - Something new: add it with a default in `read`. The version stays the same.
 * - Something renamed, removed or with a new meaning: add a step to the end of `UPGRADES`.
 * - A zone: its id is in saves too. Add ids, never remove or rename one. What is in it can change.
 */
export type Save = {
  version: number;
  at: Place;
  dir: Dir;
  hero: Hero;
  /** What the player is called. */
  name: string;
  when: When;
  abilities: Ability[];
  running: boolean;
  biking: boolean;
  lamp: boolean;
  /** Ids from `ITEMS`. */
  taken: string[];
  /** Ids from `FLAGS`, and of beaten trainers. Where people are is worked out from these and the time. */
  flags: string[];
  /** What has moved in the zone the player is in. Every other zone is as it started. */
  cleared: Spot[];
  boulders: Spot[];
  party: Creature[];
  /** Creatures there was no room for in the party. */
  kept: Creature[];
  dayCare: DayCare;
  money: number;
  /** How many of each item, by the ids in `GOODS`. */
  bag: Record<string, number>;
  /** Where losing takes you. */
  safe: Place;
  /** Names of the boxes `kept` is shown in, "" for none. */
  boxes: string[];
  /** Species ids. What is in `party` and `kept` is always in both, except eggs. */
  seen: string[];
  caught: string[];
};

/** What a save sets in the game. */
export type State = Pick<
  Game,
  | "at"
  | "dir"
  | "hero"
  | "name"
  | "when"
  | "abilities"
  | "running"
  | "biking"
  | "lamp"
  | "world"
  | "party"
  | "kept"
  | "dayCare"
  | "money"
  | "bag"
  | "safe"
  | "boxes"
  | "seen"
  | "caught"
>;

type Raw = Record<string, unknown>;
/** Step 0 turns version 1 into version 2, and so on. Never edit a step that has shipped. */
const UPGRADES: ((save: Raw) => Raw)[] = [];

/** Items that no longer lie anywhere. Saves of whoever took one still name it. */
const GONE = ["pinholedark-west"];

export class BadSave extends Error {
  readonly newer: boolean;
  constructor(why: string, newer = false) {
    super(why);
    this.newer = newer;
  }
}

/** Bring an old save up to date, one version at a time. */
export function upgrade(raw: unknown, steps = UPGRADES): Raw {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw))
    throw new BadSave("not an object");
  let save = raw as Raw;
  const { version } = save;
  const latest = steps.length + 1;
  if (!Number.isInteger(version) || Number(version) < 1) throw new BadSave("version");
  if (Number(version) > latest) throw new BadSave(`version ${String(version)}`, true);
  for (let v = Number(version); v < latest; v++) save = { ...steps[v - 1](save), version: v + 1 };
  return save;
}

const spots = (places: Iterable<Place>): Spot[] =>
  [...places].map(({ x, y }): Spot => [x, y]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
const cellsOf = (zone: Place["zone"]) =>
  ZONES[zone].rows.flatMap((row, y) => row.split("").map((_, x): Place => ({ zone, x, y })));

export function toSave(game: State): Save {
  const {
    at,
    dir,
    hero,
    when,
    abilities,
    running,
    biking,
    lamp,
    world,
    party,
    kept,
    money,
    bag,
    safe,
  } = game;
  const { seen, caught } = foundBy(game);
  return {
    version: UPGRADES.length + 1,
    at: { ...at },
    dir,
    hero,
    name: game.name,
    when,
    abilities: ABILITIES.filter((ability) => abilities.has(ability)),
    running,
    biking,
    lamp,
    taken: [
      ...Object.keys(ITEMS).filter((id) => world.taken.has(ITEMS[id])),
      // Ids this version doesn't know, kept by `read`.
      ...[...world.taken].filter((key) => !Object.values(ITEMS).includes(key)),
    ],
    flags: [...world.flags],
    cleared: spots(cellsOf(at.zone).filter((place) => world.cleared.has(keyOf(place)))),
    boulders: spots(world.boulders.filter((b) => b.zone === at.zone)),
    party: structuredClone(party),
    kept: structuredClone(kept),
    dayCare: structuredClone(game.dayCare),
    money,
    bag: Object.fromEntries(bag),
    safe: { ...safe },
    boxes: [...game.boxes],
    seen: [...seen],
    caught: [...caught],
  };
}

const isSpot = (v: unknown): v is Spot =>
  Array.isArray(v) && v.length === 2 && v.every((n) => Number.isInteger(n));
const listOf = (v: unknown, ok: (item: unknown) => boolean) => Array.isArray(v) && v.every(ok);
const isFlag = (v: unknown) => typeof v === "boolean";
const isPlace = (v: unknown) => {
  if (typeof v !== "object" || v === null) return false;
  const { zone, x, y } = v as Raw;
  return typeof zone === "string" && isSpot([x, y]);
};

const CHECKS: Record<keyof Save, (v: unknown) => boolean> = {
  version: Number.isInteger,
  at: isPlace,
  dir: (v) => Object.hasOwn(DIRS, String(v)),
  hero: (v) => HEROES.includes(v as Hero),
  // `read` puts right anything that isn't a name.
  name: () => true,
  when: (v) => TIMES.includes(v as When),
  abilities: (v) => listOf(v, (a) => ABILITIES.includes(a as Ability)),
  running: isFlag,
  biking: isFlag,
  lamp: isFlag,
  taken: (v) => listOf(v, (id) => typeof id === "string"),
  // `read` drops what isn't text.
  flags: Array.isArray,
  cleared: (v) => listOf(v, isSpot),
  boulders: (v) => listOf(v, isSpot),
  party: Array.isArray,
  kept: Array.isArray,
  dayCare: (v) => Array.isArray((v as Partial<DayCare> | null)?.left),
  // `read` puts right anything that isn't an amount.
  money: () => true,
  // `read` puts right anything that isn't a set of counts.
  bag: () => true,
  safe: isPlace,
  // `read` puts these right.
  boxes: () => true,
  seen: () => true,
  caught: () => true,
};

/** True if play could have left the zone's bushes, rocks, whirlpools, holes and boulders like this. */
function fits(world: World, { zone }: Place, cleared: Place[], boulders: Place[]) {
  const count = (tiles: string, places: Place[]) =>
    places.filter(({ x, y }) => tiles.includes(ZONES[zone].rows[y]?.[x] || "?")).length;
  const bare = { ...world, boulders: [], people: {} };
  return (
    count("CR@g", cleared) === cleared.length &&
    count("O", cellsOf(zone)) === boulders.length + count("g", cleared) &&
    new Set(boulders.map(keyOf)).size === boulders.length &&
    boulders.every((b) => ".,fp".includes(tileAt(bare, b)))
  );
}

function readBag(raw: unknown, repairs: string[]): Bag {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    repairs.push("bag put back as it started");
    return new Map(BAG.start);
  }
  const bag = new Map<string, number>();
  for (const [id, count] of Object.entries(raw)) {
    const right = typeof count === "number" && count >= 1 ? whole(count, 1, BAG.most, 0) : 0;
    if (right > 0) bag.set(id, right);
    if (right === 0 || right !== count) repairs.push(`count of ${id} set to ${right}`);
    // Kept even if unknown, as with `taken`.
    if (right > 0 && !isItem(id)) repairs.push(`no item called ${id}`);
  }
  return bag;
}

/**
 * Turn the contents of a save file into something the game can load, or throw `BadSave`.
 * If the map has changed since, puts right what no longer fits and says so in `repairs`.
 * `now` takes the place of the save's time of day, which is still checked.
 */
export function read(raw: unknown, now?: When): { state: State; repairs: string[] } {
  const file = upgrade(raw);
  // A field nobody knows is a typo or lost progress, so never skip it quietly.
  for (const [key, value] of Object.entries(file)) {
    // New fields don't raise the version, so this page may be older than the save.
    if (!Object.hasOwn(CHECKS, key)) throw new BadSave(`unknown field ${key}`, true);
    if (!CHECKS[key as keyof Save](value)) throw new BadSave(key);
  }
  const given = file as Partial<Save>;
  const fresh = new Game();
  const save = { ...toSave(fresh), ...given };
  const { dir, hero, running } = save;
  const when = now ?? save.when;
  const { zone } = save.at;
  // The page may have been open since before the zone was added.
  for (const id of [zone, save.safe.zone])
    if (!Object.hasOwn(ZONES, id)) throw new BadSave(`no zone called ${id}`, true);
  const repairs: string[] = [];

  const world = newWorld();
  for (const id of save.taken)
    if (Object.hasOwn(ITEMS, id)) world.taken.add(ITEMS[id]);
    else {
      // Perhaps from a newer version: keep it, so saving again doesn't lose it.
      world.taken.add(id);
      if (!GONE.includes(id)) repairs.push(`no item called ${id}`);
    }
  for (const id of save.flags as unknown[]) {
    if (typeof id !== "string") {
      repairs.push("a flag that isn't text");
      continue;
    }
    // Kept even if unknown, as with items.
    world.flags.add(id);
    if (!FLAGS.includes(id as Flag) && !isTrainerId(id)) repairs.push(`no flag called ${id}`);
  }

  const place = ([x, y]: Spot): Place => ({ zone, x, y });
  const cleared = save.cleared.map(place);
  const boulders = given.boulders
    ? given.boulders.map(place)
    : world.boulders.filter((b) => b.zone === zone);
  const changed: World = {
    ...world,
    cleared: new Set(cleared.map(keyOf)),
    boulders: [...world.boulders.filter((b) => b.zone !== zone), ...boulders],
  };
  const ok = fits(changed, save.at, cleared, boulders);
  if (ok) Object.assign(world, changed);
  else repairs.push(`${zone} put back as it started`);

  const abilities = new Set(save.abilities);
  // A badge without its ability could shut the player in behind the dark.
  for (const [badge, { ability }] of Object.entries(BADGES))
    if (world.flags.has(badge) && !abilities.has(ability)) {
      abilities.add(ability);
      repairs.push(`${ability} given, for ${badge}`);
    }
  // Out of the far side of the dark there may be no way back.
  const isBlind = (spot: Place) => !abilities.has("light") && isDark(spot);
  const search = newSearch();
  let at: Place | undefined = { zone, x: save.at.x, y: save.at.y };
  // Whoever lives on the hero's tile steps aside, so the hero can stay.
  gather(world, when, at);
  if (
    isBlind(at) ||
    !wayOut(world, at, (ability) => abilities.has(ability), search) ||
    gaveUp(search)
  ) {
    // With no pushing the search is small, and sure.
    const calm = newSearch();
    const can = (ability: Ability) => ability !== "push" && abilities.has(ability);
    at = nearest(
      world,
      at,
      (spot) => !isBlind(spot) && wayOut(world, spot, can, calm) && !gaveUp(calm),
    );
  }
  if (!at) {
    at = { ...START };
    reset(world, zone);
  }
  // Again, in case the hero was moved or the zone put back.
  gather(world, when, at);
  if (keyOf(at) !== keyOf(save.at)) repairs.push(`moved to ${keyOf(at)}`);

  const biking =
    save.biking &&
    rides({ flags: world.flags, when }, at.zone) &&
    ZONES[at.zone].kind !== "inside" &&
    !isSurfing(world, at);
  const lamp = save.lamp && isLampPlace(at);
  if (biking !== save.biking) repairs.push("off the bike");
  if (lamp !== save.lamp) repairs.push("lamp off");

  const { dayCare, extra } = readDayCare(save.dayCare, repairs);
  const {
    party,
    kept,
    repairs: healing,
  } = readParty(save.party, save.kept, holds(WAITING, { flags: world.flags, when }), extra);
  repairs.push(...healing);
  // From the file, not `save`: a fresh game has found its starter.
  const { boxes, repairs: naming } = readBoxes(given.boxes);
  const found = readFound(given.seen, given.caught);
  repairs.push(...naming, ...found.repairs);
  const { seen, caught } = foundBy({ ...found, party, kept });

  const money = whole(save.money, 0, MONEY.most, MONEY.start);
  if (money !== save.money) repairs.push(`money set to ${money}`);
  const bag = readBag(save.bag, repairs);

  const name = isName(save.name) ? save.name : NAME;
  if (name !== save.name) repairs.push(`name set to ${name}`);

  const start = newSearch();
  let safe: Place = { zone: save.safe.zone, x: save.safe.x, y: save.safe.y };
  // As it is on arriving there: everyone home, except whoever lives on that tile.
  const later = newWorld({ flags: world.flags, when });
  gather(later, when, safe);
  if (
    isBlind(safe) ||
    !wayOut(later, safe, (ability) => abilities.has(ability), start) ||
    gaveUp(start)
  ) {
    safe = { ...START };
    repairs.push(`safe place moved to ${keyOf(safe)}`);
  }

  return {
    state: {
      at,
      dir,
      hero,
      name,
      when,
      abilities,
      running,
      biking,
      lamp,
      world,
      party,
      kept,
      dayCare,
      money,
      bag,
      safe,
      boxes,
      seen,
      caught,
    },
    repairs,
  };
}

const files = import.meta.glob<unknown>("../../saves/*.json", { eager: true, import: "default" });
/** The saves kept in the repo, by file name. Open one with `#save=<name>`. */
export const SAVES = new Map(
  Object.entries(files).map(([path, file]) => [path.split("/").at(-1)!.replace(".json", ""), file]),
);

/** Private saves, which only the development server has. Open one with `#dev-save=<name>`. */
const DEV_SAVES = `${import.meta.env.BASE_URL}dev-saves/`;
export async function devSaves(): Promise<string[]> {
  if (!import.meta.env.DEV) return [];
  const answer = await fetch(DEV_SAVES);
  return answer.ok ? ((await answer.json()) as string[]).sort() : [];
}

/** What a link names, not yet checked, or undefined if there is nothing there. */
export async function find({ kind, name }: { kind: string; name: string }): Promise<unknown> {
  if (kind === "save") return SAVES.get(name);
  if (kind === "dev-save" && import.meta.env.DEV) {
    const answer = await fetch(`${DEV_SAVES}${name}.json`);
    if (answer.ok) return answer.json();
  }
  return undefined;
}
