import type { Creature } from "../creatures/creature";
import { isObject, onlyKnows, readCreature, whole } from "./party";
import { BadSave } from "./save";

/** Who is left there with the steps each has been there, and an egg that waits to be taken. */
export type DayCare = { left: { creature: Creature; steps: number }[]; egg: Creature | null };

const PLACES = 2;

export const noDayCare = (): DayCare => ({ left: [], egg: null });

/** Puts right what is damaged, or throws `BadSave`. `extra` is whoever can't be there. */
export function readDayCare(
  raw: unknown,
  repairs: string[],
): { dayCare: DayCare; extra: Creature[] } {
  if (!isObject(raw) || !Array.isArray(raw.left)) throw new BadSave("dayCare");
  onlyKnows(raw, { left: 0, egg: 0 }, "field of the day care");
  const all = (raw.left as unknown[]).map((one) => {
    if (!isObject(one)) throw new BadSave("a creature at the day care");
    onlyKnows(one, { creature: 0, steps: 0 }, "field of a creature at the day care");
    const creature = readCreature(one.creature, repairs);
    // Finite, because JSON has no Infinity.
    const steps = whole(one.steps, 0, Number.MAX_SAFE_INTEGER, 0);
    if (steps !== one.steps) repairs.push(`steps of ${creature.species}`);
    return { creature, steps };
  });
  const grown = all.filter(({ creature }) => creature.egg === undefined);
  const left = grown.slice(0, PLACES);
  const extra = all.filter((one) => !left.includes(one)).map(({ creature }) => creature);

  let egg = raw.egg === undefined || raw.egg === null ? null : readCreature(raw.egg, repairs);
  if (egg && egg.egg === undefined) {
    extra.push(egg);
    egg = null;
  }
  if (extra.length) repairs.push("kept those who can’t be at the day care");
  return { dayCare: { left, egg }, extra };
}
