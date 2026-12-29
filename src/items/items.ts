import { CAPSULES, type CapsuleId } from "../battle/capsule";
import { MOVES, type MoveId } from "../creatures/moves";

export type ItemId =
  | CapsuleId
  | "bandage"
  | "big-bandage"
  | "bread"
  | "tea-bag"
  | "honey"
  | "wake-up-bell"
  | "dried-plum"
  | "whetstone"
  | "crumb-tin"
  | "broom-swat-disc"
  | "geode-gleam-disc"
  | "moss-lump"
  | "storm-glass"
  | "fishing-rod"
  | "rolling-pin-disc"
  | "egg-carrier"
  | "night-band"
  | "map";
export type Kind = "capsule" | "healing" | "held" | "disc" | "change" | "key";

export type Item = {
  name: string;
  text: string;
  kind: Kind;
  price: number;
  /** How much health it gives. */
  heals?: number;
  /** Used from the bag on the whole team at once, and not in battle. */
  shared?: true;
  /** Raises speed by a stage, if used in battle on the creature that is out. */
  rush?: true;
  /** Ends any status. */
  cures?: true;
  /** Brings a fainted creature back at half health. */
  wakes?: true;
  /** The move a disc teaches, any number of times. */
  teaches?: MoveId;
};

const capsule = (id: CapsuleId, price: number): Item => {
  const { name, text } = CAPSULES[id];
  return { name, text, kind: "capsule", price };
};

const disc = (teaches: MoveId): Item => {
  const { name } = MOVES[teaches];
  const text = `Teaches ${name}. You can use it again and again.`;
  return { name: `${name} Disc`, text, kind: "disc", price: 0, teaches };
};

/** Everything a bag can hold. Saves name these: add ids, never remove or rename one. */
export const GOODS: Record<ItemId, Item> = {
  capsule: capsule("capsule", 150),
  "fine-capsule": capsule("fine-capsule", 500),
  "grand-capsule": capsule("grand-capsule", 1000),
  bandage: { name: "Bandage", text: "Heals 20 health.", kind: "healing", price: 100, heals: 20 },
  "big-bandage": {
    name: "Big Bandage",
    text: "Heals 60 health.",
    kind: "healing",
    price: 400,
    heals: 60,
  },
  bread: {
    name: "Loaf of Bread",
    text: "Heals 20 health for everyone in your team.",
    kind: "healing",
    price: 300,
    heals: 20,
    shared: true,
  },
  "tea-bag": {
    name: "Herbal Tea Bag",
    text: "Cures any status.",
    kind: "healing",
    price: 150,
    cures: true,
  },
  honey: {
    name: "Honey",
    text: "Heals 30 health. In battle, a sugar rush raises speed.",
    kind: "healing",
    price: 200,
    heals: 30,
    rush: true,
  },
  "wake-up-bell": {
    name: "Wake-up Bell",
    text: "Wakes a fainted creature at half health.",
    kind: "healing",
    price: 800,
    wakes: true,
  },
  // What these do is in battle/held.ts.
  "dried-plum": {
    name: "Dried Plum",
    text: "Eaten at half health or less. Heals a quarter, once.",
    kind: "held",
    price: 100,
  },
  whetstone: {
    name: "Whetstone",
    text: "Moves that use attack do a tenth more damage.",
    kind: "held",
    price: 1500,
  },
  "crumb-tin": {
    name: "Crumb Tin",
    text: "Heals a little health each turn.",
    kind: "held",
    price: 2500,
  },
  "broom-swat-disc": disc("broom-swat"),
  "geode-gleam-disc": disc("geode-gleam"),
  // Which creature each one changes is in its species.
  "moss-lump": {
    name: "Moss Lump",
    text: "Lets a Ringcap change shape.",
    kind: "change",
    price: 2000,
  },
  "storm-glass": {
    name: "Storm Glass",
    text: "Lets a Zapquill change shape.",
    kind: "change",
    price: 2000,
  },
  // Fishing asks for the flag `rod`, not for this.
  "fishing-rod": {
    name: "Fishing Rod",
    text: "Bends more than it should. Face the water to use it.",
    kind: "key",
    price: 0,
  },
  "rolling-pin-disc": disc("rolling-pin"),
  // What it does is in play/day-care.ts.
  "egg-carrier": {
    name: "Egg Carrier",
    text: "Eggs in your team hatch in half the steps.",
    kind: "key",
    price: 0,
  },
  "night-band": {
    name: "Night Band",
    text: "At full health, its holder takes a quarter less damage.",
    kind: "held",
    price: 0,
  },
  // The menu asks for the flag `home-map`, not for this.
  map: { name: "Map", text: "Shows the region and where you are.", kind: "key", price: 0 },
};

/** What a shop can sell. */
export const priced = () => (Object.keys(GOODS) as ItemId[]).filter((id) => GOODS[id].price > 0);

export const isItem = (id: string): id is ItemId => Object.hasOwn(GOODS, id);

/** A save from a newer version can hold items this one doesn't know. */
export const itemName = (id: string): string => (isItem(id) ? GOODS[id].name : "something new");
