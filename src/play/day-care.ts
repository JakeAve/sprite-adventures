import { EGG_EVERY, eggChance, layEgg, raised } from "../creatures/breeding";
import { nameOf, type Creature } from "../creatures/creature";
import type { Random } from "../creatures/types";
import { BOX, boxName } from "./boxes";
import { tell } from "./fight-events";
import { mark } from "./found";
import type { Game } from "./game";
import { openSlow, SURE } from "./learn";
import { wrap } from "./lettering";
import { addCaught, isObject, onlyKnows, PARTY_MAX, readCreature, whole } from "./party";
import { amount, BadSave } from "./save";
import type { Row } from "./screens";
import { NOBODY, pickOne, WIDE } from "./team";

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

type Refusal = "nobody" | "egg" | "last" | "places" | "team" | "poor";
const REFUSED: Record<Refusal, string> = {
  nobody: "There’s nobody there.",
  egg: "Keep your egg with you. It hatches as you walk.",
  last: "Someone in your team must be able to fight.",
  places: "I can only look after two at a time.",
  team: "Your team is full. Make room first.",
  poor: "You don’t have enough money.",
};

const levelsGained = ({ creature, steps }: DayCare["left"][number]) =>
  raised(creature, steps).level - creature.level;
export const priceOf = (one: DayCare["left"][number]): number => 100 + 100 * levelsGained(one);

/** Leaves the one at this place in the team. Null once done, or why not, with nothing changed. */
export function leave(game: Game, at: number): Refusal | null {
  const { party, dayCare } = game;
  const creature = party[at];
  if (!creature) return "nobody";
  if (dayCare.left.length >= PLACES) return "places";
  if (creature.egg !== undefined) return "egg";
  const rest = party.filter((_, i) => i !== at);
  if (!rest.some(({ hp }) => hp > 0)) return "last";
  // `foundBy` looks only in the team and the boxes.
  mark(game, creature.species, "caught");
  game.party = rest;
  game.dayCare = { ...dayCare, left: [...dayCare.left, { creature, steps: 0 }] };
  return null;
}

/** Pays for the one at this place and takes it back. Null once done, or why not. */
export function takeBack(game: Game, at: number): Refusal | null {
  const { party, dayCare, money } = game;
  const one = dayCare.left[at];
  if (!one) return "nobody";
  if (party.length >= PARTY_MAX) return "team";
  const price = priceOf(one);
  if (money < price) return "poor";
  game.party = [...party, raised(one.creature, one.steps)];
  game.dayCare = { ...dayCare, left: dayCare.left.filter((_, i) => i !== at) };
  game.money = money - price;
  return null;
}

/** What to say of an egg that went to the team or a box. */
export function eggWent(game: Game, to: "party" | "kept"): string[] {
  if (to === "party") return ["You took the egg. Keep it close!"];
  const box = boxName(game.boxes, Math.floor((game.kept.length - 1) / BOX));
  return ["Your team is full.", `The egg went to ${box}.`];
}

/** Where the waiting egg went, or "nobody" if there is none. */
export function takeEgg(game: Game): "party" | "kept" | "nobody" {
  const { egg } = game.dayCare;
  if (!egg) return "nobody";
  game.dayCare = { ...game.dayCare, egg: null };
  return addCaught(game, egg);
}

/** Gives the waiting egg up for good. */
export function turnDown(game: Game): "nobody" | null {
  if (!game.dayCare.egg) return "nobody";
  game.dayCare = { ...game.dayCare, egg: null };
  return null;
}

/** One step of the hero's. Draws nothing unless a pair that can breed is due a check. */
export function countStep(
  { party, dayCare, bag }: Pick<Game, "party" | "dayCare" | "bag">,
  random: Random,
): void {
  const { left } = dayCare;
  for (const one of left) one.steps++;
  if (left.length === PLACES && !dayCare.egg && left[1].steps % EGG_EVERY === EGG_EVERY - 1) {
    const [a, b] = left.map(({ creature }) => creature);
    const chance = eggChance(a, b);
    if (chance && random() * 100 < chance) dayCare.egg = layEgg(a, b, random);
  }
  const by = bag.has("egg-carrier") ? 2 : 1;
  party.forEach((creature, at) => {
    if (creature.egg) party[at] = { ...creature, egg: Math.max(0, creature.egg - by) };
  });
}

const GET_ON = {
  50: "Those two are never far apart!",
  20: "They’re slowly making friends.",
  0: "They’re polite, but each likes its own corner.",
};

/**
 * The keeper: a waiting egg first, then who to leave or take back. A scene goes on as soon as
 * nothing is open, so whatever closes one of these opens the next at once.
 */
export function openDayCare(game: Game): void {
  const say = (texts: string[], then: () => void) =>
    game.say(
      texts.map((text) => wrap(text, 139)),
      then,
    );

  const askEgg = () => {
    const end = (...said: string[]) => {
      game.close(asking);
      say(said, openKeeper);
    };
    const take = () => {
      const to = takeEgg(game);
      end(...(to === "nobody" ? [REFUSED[to]] : eggWent(game, to)));
    };
    const confirm = () => {
      const back = () => game.close(sure);
      const yes = () => {
        turnDown(game);
        game.close(sure);
        end("All right. The egg is gone now.");
      };
      const rows = [
        // Said on both rows, because a tap picks one without showing its help.
        { label: "Go back", help: "If you give the egg up, it won’t be kept.", go: back },
        {
          label: "Give it up",
          help: "The egg won’t be kept. You can’t get it back later.",
          go: yes,
        },
      ];
      const sure = openSlow(game, SURE, rows, back);
    };
    const rows = [
      { label: "Take the egg", help: "It hatches as you walk with it.", go: take },
      { label: "Turn it down", help: "You don’t want this egg.", go: confirm },
    ];
    const asking = openSlow(game, SURE, rows, () => end("I’ll keep the egg warm for you."));
  };

  const openKeeper = () => {
    const { left } = game.dayCare;
    const done = (...said: string[]) => {
      game.close(screen);
      say(said, openKeeper);
    };
    const rows: Row[] = left.map((one, at) => {
      const name = nameOf(one.creature);
      const price = amount(priceOf(one));
      const levels = levelsGained(one);
      const grown = levels === 1 ? "1 level" : `${levels || "no"} levels`;
      return {
        label: `Take back ${name}`,
        value: () => price,
        help: `It has grown ${grown}, and is at level ${one.creature.level + levels}.`,
        go: () => {
          const why = takeBack(game, at);
          if (why) return tell({ game }, REFUSED[why]);
          done(`${name} is happy to see you!`, `You paid ${price}.`);
        },
      };
    });
    if (left.length < PLACES)
      rows.unshift({
        label: "Leave one",
        help: "It grows here while you walk.",
        go: () => {
          // Over this list, so going back from it leaves this one open.
          const close = pickOne(
            game,
            game.party,
            (creature) => `Leave ${nameOf(creature)} here.`,
            (at) => {
              const name = nameOf(game.party[at]);
              const why = leave(game, at);
              if (why) return tell({ game }, REFUSED[why]);
              close();
              done(`I’ll take good care of ${name}.`);
            },
          );
        },
      });
    else
      rows.push({
        label: "Do they get along?",
        help: "Ask about the two of them.",
        go: () => tell({ game }, GET_ON[eggChance(left[0].creature, left[1].creature)]),
      });
    const screen = openSlow(game, WIDE, rows, () => game.close(screen));
  };

  if (!game.party.length) return tell({ game }, NOBODY);
  if (!game.dayCare.egg) return openKeeper();
  say(["Look what we found! An egg! Would you like to raise it?"], askEgg);
}
