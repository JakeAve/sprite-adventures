import { statsOf, type Creature } from "../creatures/creature";
import { expAt, MAX_LEVEL } from "../creatures/rules";
import { SPECIES, type SpeciesId } from "../creatures/species";
import type { Gender } from "../creatures/types";
import type { When } from "../map/draw";
import type { ZoneId } from "../map/staging";
import type { Hero } from "./game";
import type { Box, ListFrame } from "./panel";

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
  const rowH = floor((h - 6) / 2);
  return [x + 82 + (i % 2) * 36, y + 2 + floor(i / 2) * rowH, 36, rowH];
}

export const BACKDROPS = ["field", "forest", "water", "cave", "indoors"] as const;
export type Backdrop = (typeof BACKDROPS)[number];

export function backdropAt(zone: ZoneId, surfing: boolean): Backdrop {
  if (zone === "cave") return "cave";
  if (zone === "room") return "indoors";
  return surfing ? "water" : "field";
}

/**
 * What a panel says now, so a bar can drain while the real creature already has its new health.
 * `hp` can be a fraction on the way; the number on screen rounds up.
 */
export type Shown = {
  species: SpeciesId;
  level: number;
  gender: Gender;
  hp: number;
  max: number;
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
};

export function show(creature: Creature): Mate {
  const { species, level, gender, hp } = creature;
  const { curve } = SPECIES[species];
  const from = expAt(curve, level);
  const exp = level === MAX_LEVEL ? 1 : (creature.exp - from) / (expAt(curve, level + 1) - from);
  return { species, level, gender, hp, max: statsOf(creature).hp, exp };
}

/** The filled part of a bar. Anything above 0 shows, and only a full bar looks full. */
export function barWidth(part: number, whole: number, width: number): number {
  if (part <= 0) return 0;
  if (part >= whole) return width;
  return max(1, floor((part * width) / whole));
}
