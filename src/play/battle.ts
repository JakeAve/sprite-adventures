import type { SideId } from "../battle/state";
import { create, nameOf, statsOf, type Creature } from "../creatures/creature";
import { MOVES } from "../creatures/moves";
import { expAt, MAX_LEVEL } from "../creatures/rules";
import { SPECIES, type SpeciesId } from "../creatures/species";
import type { Gender, Status } from "../creatures/types";
import type { When } from "../map/draw";
import type { Dir } from "../map/rules";
import { ZONES, type ZoneId } from "../map/zones";
import { NAMES } from "../sheets";
import type { Hero } from "./game";
import type { Look } from "./move-looks";
import { BATTLE_TUNES } from "./music";
import type { Box, ListFrame } from "./panel";
import { rowTaps, step, type Screen } from "./screens";
import type { TuneName } from "./tunes";

/**
 * The canvas in game pixels, and where the 160x144 frame starts in it.
 * `right` is the strip that A and B cover when a phone is sideways.
 */
export type Room = { w: number; h: number; x: number; y: number; right: number };
export const FRAME: Room = { w: 160, h: 144, x: 0, y: 0, right: 0 };

/** Every box is measured from the frame's corner, so one outside the frame can be below 0. */
export type Layout = {
  bottom: Box;
  /** Always has room for four moves. */
  moves: ListFrame;
  /** The picked move's type and uses. */
  info: Box;
  /** Your creature, or the hero before it is out. */
  mate: Box;
  matePanel: Box;
  foe: Box;
  foePanel: Box;
};

const { floor, max, min } = Math;

export function arrange({ w, x, y, right }: Room): Layout {
  /** How much taller the bottom panel grows. */
  const rise = min(42, y);
  /** How far your side moves left, to clear A and B. */
  const left = min(x, max(0, x + 160 - (w - right)));
  /** How far the foe moves right. */
  const apart = min(40, x);

  const top = 104 - rise;
  const rowH = max(11, floor((34 + rise) / 4));
  const movesTop = min(top, 138 - 4 * rowH);
  const mateTop = min(top - 4, movesTop) - 36;
  const foeTop = mateTop - 56 - min(32, floor((y - rise) / 3));
  // The panel's last two rows are its shadow.
  const spare = 140 - movesTop - 4 * rowH;

  return {
    bottom: [2 - left, top, 156, 38 + rise],
    moves: {
      panel: [2 - left, movesTop, 108, 142 - movesTop],
      area: [8 - left, movesTop + floor(spare / 2), 98, 4 * rowH],
      rowH,
    },
    info: [112 - left, top, 46, 38 + rise],
    mate: [4 - left, top - 50, 58, 50],
    matePanel: [70 - left, mateTop, 86, 36],
    foe: [98 + apart, foeTop, 58, 56],
    foePanel: [4 - min(apart, 24), foeTop + 4, 86, 25],
  };
}

/** Where choice `i` is drawn and tapped: two by two, at the right of the bottom panel. */
export function choiceBox({ bottom: [x, y, , h] }: Layout, i: number): Box {
  // On a tall panel the rows stay together in the middle.
  const rowH = min(24, floor((h - 6) / 2));
  const first = y + floor((h - 2 - 2 * rowH) / 2);
  return [x + 82 + (i % 2) * 36, first + floor(i / 2) * rowH, 36, rowH];
}

export const BACKDROPS = ["field", "forest", "water", "cave", "indoors"] as const;
export type Backdrop = (typeof BACKDROPS)[number];

export function backdropAt(zone: ZoneId, surfing: boolean): Backdrop {
  return surfing ? "water" : ZONES[zone].battle;
}

/**
 * What a panel says now, so a bar can drain while the real creature already has its new health.
 * `hp` can be a fraction on the way; the number on screen rounds up.
 */
export type Shown = {
  species: SpeciesId;
  /** Its own, even while it looks like another. */
  name: string;
  /** What it has turned into. */
  looks?: SpeciesId;
  level: number;
  gender: Gender;
  hp: number;
  max: number;
  status?: Status;
  confused?: boolean;
};
/** `exp` is the part of the way to the next level already done, from 0 to 1. */
export type Mate = Shown & { exp: number };

export const CHOICES = ["Fight", "Team", "Bag", "Run"] as const;
export type Ask =
  | { kind: "choices"; at: number }
  | { kind: "moves"; moves: Creature["moves"]; at: number };

export type BattleState = {
  place: Backdrop;
  when: When;
  hero: Hero;
  /** null shows the hero's back. */
  mate: Mate | null;
  /** null shows nothing there. */
  foe: Shown | null;
  /** null leaves the bottom panel empty. */
  ask: Ask | null;
  /** One in play, after `spent` milliseconds. `calm` is for less motion. */
  capsule?: { spent: number; shakes: number; caught: boolean; calm: boolean };
  /** The move being used now, and how long it has shown. */
  look?: { look: Look; by: SideId; spent: number; calm: boolean };
  /** One changing shape where the foe stands. `next` is the other shape, and `dark` is all ink. */
  changing?: { species: SpeciesId; next: SpeciesId; dark: boolean };
  /** An egg where the foe stands: whole, cracked or open. `by` is how far its top leans, in pixels. */
  egg?: { frame: 0 | 1 | 2; by: number; species: SpeciesId };
};

export function show(creature: Creature): Mate {
  const { species, level, gender, hp } = creature;
  const { curve } = SPECIES[species];
  const from = expAt(curve, level);
  const exp = level === MAX_LEVEL ? 1 : (creature.exp - from) / (expAt(curve, level + 1) - from);
  const status = creature.status?.kind;
  const name = nameOf(creature);
  return { species, name, level, gender, hp, max: statsOf(creature).hp, exp, status };
}

export const TAGS: Record<Status, string> = {
  burn: "Burn",
  poison: "Sick",
  paralysis: "Numb",
  sleep: "Zzz",
  freeze: "Ice",
};

/** The short words a panel shows. "" for none. */
export const tagOf = ({ status, confused }: Pick<Shown, "status" | "confused">) =>
  [status && TAGS[status], confused && "?"].filter(Boolean).join(" ");

/** How much taller the foe's panel is while it has a tag. */
export const TAG_ROW = 9;

/** The filled part of a bar. Anything above 0 shows, and only a full bar looks full. */
export function barWidth(part: number, whole: number, width: number): number {
  if (part <= 0) return 0;
  if (part >= whole) return width;
  return max(1, floor((part * width) / whole));
}

/** Runs a battle. The screen moves the cursor in `state.ask`; the rest is the driver's to change. */
export type Driver = {
  readonly state: BattleState;
  pick: (at: number) => void;
  /** Out of the moves. */
  back: () => void;
  /** Time in milliseconds, but none while a message or a fade is over the battle. */
  tick?: (ms: number) => void;
  /** One of `BATTLE_TUNES`, by default `wild`. Can change mid-battle; `null` is silence after a win. */
  music?: TuneName | null;
};

export function battle(driver: Driver, room: () => Room, clock: () => number): Screen {
  const ask = () => driver.state.ask;
  let opened = -Infinity;
  const pick = (at: number) => {
    const before = ask()?.kind;
    driver.pick(at);
    if (before === "choices" && ask()?.kind === "moves") opened = clock();
  };
  const pickAt = (at: number) => {
    // The second of a double tap on Fight lands before the moves can be read.
    if (ask()!.kind === "moves" && clock() - opened < 300) return;
    ask()!.at = at;
    pick(at);
  };
  const move = (dir: Dir) => {
    const now = ask();
    if (now?.kind === "moves") now.at = step(now.at, dir, now.moves.length);
    else if (now) {
      // They stop at the edge: a held direction repeats, and would flip between two choices.
      const bit = dir === "up" || dir === "down" ? 2 : 1;
      now.at = dir === "down" || dir === "right" ? now.at | bit : now.at & ~bit;
    }
  };
  return {
    kind: "battle",
    state: () => driver.state,
    tick: (ms) => driver.tick?.(ms),
    get music() {
      return driver.music === undefined ? BATTLE_TUNES.wild : driver.music;
    },
    get a() {
      return ask() ? "Pick" : "";
    },
    get b() {
      return ask()?.kind === "moves" ? "Back" : "";
    },
    ok: () => {
      const now = ask();
      if (now) pick(now.at);
    },
    back: () => {
      if (ask()?.kind === "moves") driver.back();
    },
    get move() {
      return ask() ? move : undefined;
    },
    taps: () => {
      const now = ask();
      if (!now) return [];
      const layout = arrange(room());
      if (now.kind === "moves") return rowTaps(layout.moves, now.moves.length, now.at, pickAt);
      return CHOICES.map((_, i) => [choiceBox(layout, i), () => pickAt(i)]);
    },
    spoken: () => {
      const { mate, foe } = driver.state;
      const now = ask();
      if (!now) return null;
      const said: string[] = [];
      if (mate) said.push(`Your ${health(mate)}`);
      if (foe) said.push(`Opposing ${health(foe)}`);
      if (now.kind === "choices") said.push(`${CHOICES[now.at]}.`);
      else {
        const { id, uses } = now.moves[now.at];
        const { name, type, uses: most } = MOVES[id];
        said.push(`${name}, ${type}, ${uses} of ${most} uses.`);
      }
      return said.join(" ");
    },
  };
}

/** How each is said in a sentence. */
export const SAID: Record<Status, string> = {
  burn: "burned",
  poison: "poisoned",
  paralysis: "numb",
  sleep: "asleep",
  freeze: "frozen",
};

const health = ({ name, level, hp, max, status, confused }: Shown) => {
  const ails = [status && SAID[status], confused && "confused"].filter(Boolean);
  const said = [`level ${level}`, `${Math.ceil(hp)} of ${max} health`, ...ails];
  return `${name}, ${said.join(", ")}.`;
};

export const STARTERS: SpeciesId[] = ["oakub", "wickling", "stillet"];
const TIMES: When[] = ["morning", "day", "night"];

const isOne = <T extends string>(all: readonly T[], name: string): name is T =>
  (all as readonly string[]).includes(name);
const hasSheet = (name: string): name is SpeciesId => NAMES.creatures.includes(name);

export type Sample = {
  you: Creature;
  foe: Creature;
  look: Pick<BattleState, "place" | "when" | "hero">;
};

/** A battle to try, from `<yours>.<foe>.<place>.<time>`. Only the first part is needed. */
export function sample(name: string, now: Sample["look"]): Sample | null {
  const [first, ...rest] = name.split(".");
  const isHero = first === "boy" || first === "girl";
  const yours = isHero ? "oakub" : first;
  const [foe = nextStarter(yours), place = now.place, when = now.when] = rest;
  if (!hasSheet(yours) || !hasSheet(foe)) return null;
  if (!isOne(BACKDROPS, place) || !isOne(TIMES, when)) return null;
  const at5 = (species: SpeciesId) => create(species, 5, () => 0.5);
  return {
    you: at5(yours),
    foe: at5(foe),
    look: { place, when, hero: isHero ? first : now.hero },
  };
}

/** Oakub for anything that isn't a starter. */
const nextStarter = (name: string): string =>
  STARTERS[((STARTERS as string[]).indexOf(name) + 1) % STARTERS.length];
