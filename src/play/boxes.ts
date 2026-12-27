import type { Creature } from "../creatures/creature";
import { isName } from "./lettering";
import { PARTY_MAX } from "./party";

/** `kept` is the only store. Boxes are pages of it, counted from 0, and only their names are saved. */
export type Owned = { party: Creature[]; kept: Creature[] };

export const BOX = 20;

/** There is always one with room. */
export const boxCount = (kept: Creature[]): number => Math.floor(kept.length / BOX) + 1;

export const boxName = (names: string[], box: number): string => names[box] || `Box ${box + 1}`;

export const renamed = (names: string[], box: number, name: string): string[] =>
  Array.from({ length: Math.max(names.length, box + 1) }, (_, i) =>
    i === box ? name : (names[i] ?? ""),
  );

const without = (list: Creature[], at: number) => list.filter((_, i) => i !== at);

/** Every move ends here: someone in the party must be able to fight. */
const allowed = (owned: Owned): Owned | null =>
  owned.party.some(({ hp }) => hp > 0) ? owned : null;

/** To the end of the last box. Null if it can't be done, as with the other moves. */
export function putAway({ party, kept }: Owned, at: number): Owned | null {
  const creature = party[at];
  return creature ? allowed({ party: without(party, at), kept: [...kept, creature] }) : null;
}

/** To the end of the party, or in exchange for the one at `swap`. */
export function takeOut({ party, kept }: Owned, at: number, swap?: number): Owned | null {
  const creature = kept[at];
  if (!creature) return null;
  if (swap === undefined)
    return party.length < PARTY_MAX
      ? allowed({ party: [...party, creature], kept: without(kept, at) })
      : null;
  const other = party[swap];
  return other ? allowed({ party: party.with(swap, creature), kept: kept.with(at, other) }) : null;
}

export function release({ party, kept }: Owned, from: "party" | "kept", at: number): Owned | null {
  const owned = { party, kept };
  return owned[from][at] ? allowed({ ...owned, [from]: without(owned[from], at) }) : null;
}

/** The names in a save, with what is damaged put right. */
export function readBoxes(raw: unknown): { boxes: string[]; repairs: string[] } {
  if (raw === undefined) return { boxes: [], repairs: [] };
  if (!Array.isArray(raw)) return { boxes: [], repairs: ["box names that aren’t a list"] };
  const repairs: string[] = [];
  const boxes = raw.map((name: unknown, box) => {
    if (name === "" || isName(name)) return name;
    repairs.push(`the name of box ${box + 1}`);
    return "";
  });
  return { boxes, repairs };
}
