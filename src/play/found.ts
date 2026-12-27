import type { Creature } from "../creatures/creature";
import { SPECIES, type SpeciesId } from "../creatures/species";

/** Species ids, and any this version doesn't know. */
export type Found = { seen: Set<string>; caught: Set<string> };

const inOrder = (ids: Set<string>) =>
  new Set([...Object.keys(SPECIES).filter((id) => ids.has(id)), ...ids]);

/** Whatever you have, except eggs, counts as caught, and whatever is caught as seen. */
export function foundBy({
  seen,
  caught,
  party,
  kept,
}: Found & { party: Creature[]; kept: Creature[] }): Found {
  const own = [...party, ...kept].filter(({ egg }) => egg === undefined);
  const had = new Set([...caught, ...own.map(({ species }) => species)]);
  return { seen: inOrder(new Set([...seen, ...had])), caught: inOrder(had) };
}

export function mark(game: Found, species: SpeciesId, as: keyof Found): void {
  game[as].add(species);
}

/** What a save has, with what is damaged put right. */
export function readFound(seen: unknown, caught: unknown): Found & { repairs: string[] } {
  const repairs: string[] = [];
  const idsOf = (raw: unknown, what: keyof Found) => {
    const ids = new Set<string>();
    if (raw !== undefined && !Array.isArray(raw)) repairs.push(`${what} that isn’t a list`);
    for (const id of new Set<unknown>(Array.isArray(raw) ? raw : [])) {
      if (typeof id !== "string") {
        repairs.push(`one ${what} that isn’t text`);
        continue;
      }
      // Kept even if unknown, as with items: it may be from a newer version.
      ids.add(id);
      if (!Object.hasOwn(SPECIES, id)) repairs.push(`no creature called ${id}, ${what}`);
    }
    return ids;
  };
  return { seen: idsOf(seen, "seen"), caught: idsOf(caught, "caught"), repairs };
}
