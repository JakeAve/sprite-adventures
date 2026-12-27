/** How many of each item, by id. Ids this version doesn't know are kept too. */
export type Bag = ReadonlyMap<string, number>;

type Start = readonly (readonly [id: string, count: number])[];
/** Only buying stops at `buy`. Nothing goes past `most`. */
export const BAG = { start: [["capsule", 5]] as Start, buy: 99, most: 999 };

export function withMore(bag: Bag, id: string, by: number): Bag {
  const count = (bag.get(id) ?? 0) + by;
  if (count < 0) throw new RangeError(`Not enough in the bag: ${id}`);
  const next = new Map(bag);
  if (count === 0) next.delete(id);
  else next.set(id, Math.min(count, BAG.most));
  return next;
}

export const without = (bag: Bag, spent: readonly string[]): Bag =>
  spent.reduce((left, id) => withMore(left, id, -1), bag);
