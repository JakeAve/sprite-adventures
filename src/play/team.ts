import type { Side } from "../battle/state";
import { whyNot } from "../battle/switch";
import { EGG_STEPS } from "../creatures/breeding";
import { nameOf, statsOf, type Creature } from "../creatures/creature";
import { MOVES } from "../creatures/moves";
import { expAt, MAX_LEVEL } from "../creatures/rules";
import { SPECIES } from "../creatures/species";
import { itemName } from "../items/items";
import { hold } from "../items/use";
import { SAID, TAGS } from "./battle";
import type { Game } from "./game";
import { openSlow } from "./learn";
import { wrap } from "./lettering";
import type { ListFrame } from "./panel";
import { HELP, list, type Row } from "./screens";

/** Said in place of a list of nobody. */
export const NOBODY = "You have no creatures yet.";

/** Rows tall enough for a thumb. All six creatures fit. */
const ROW = 18;
export const WIDE: ListFrame = {
  panel: [2, 1, 156, 114],
  // Wider than other lists, for a long name, a tag, the level and the health.
  area: [7, 4, 147, 6 * ROW],
  rowH: ROW,
  help: HELP,
};
const DETAILS: ListFrame = { panel: [2, 1, 156, 141], area: [8, 5, 144, 132], rowH: 12 };
/** At the bottom right, so the cursor in the list behind it still shows. */
export const optionsFrame = (count: number): ListFrame => ({
  panel: [80, 107 - count * ROW, 78, count * ROW + 8],
  area: [86, 111 - count * ROW, 66, count * ROW],
  rowH: ROW,
  help: HELP,
});

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
export const typesOf = ({ species }: Creature) => capital(SPECIES[species].types.join(" and "));
const healthOf = (creature: Creature) => `${creature.hp}/${statsOf(creature).hp}`;

const STILL_AN_EGG = "It’s still an egg.";
/** How near it is to hatching, and nothing about what is inside. */
export function eggHelp({ egg = 0 }: Creature): string {
  if (egg > EGG_STEPS / 2) return "All is quiet. It needs many more steps.";
  if (egg > EGG_STEPS / 8) return "It wobbles now and then.";
  return "Something taps on the shell. It’s almost ready!";
}
/** Its name inside a sentence. */
export const inWords = (creature: Creature) =>
  creature.egg === undefined ? nameOf(creature) : "the egg";

/** How each is listed: name, status, level and health. An egg has only its name. */
const rowOf = (creature: Creature): Pick<Row, "label" | "value"> => {
  const { level, status, egg } = creature;
  if (egg !== undefined) return { label: nameOf(creature) };
  const tag = status ? `${TAGS[status.kind]} ` : "";
  return { label: nameOf(creature), value: () => `${tag}L${level} ${healthOf(creature)}` };
};

/** Why what it holds can't go back in the bag. */
export const noRoom = (held: string) => `Your bag has no room for ${itemName(held)}.`;

/** Asks for one of them, and stays open. An egg can’t be picked. Returns what closes it. */
export function pickOne(
  game: Game,
  team: Creature[],
  help: (creature: Creature) => string,
  pick: (at: number) => void,
): () => void {
  if (!team.length) {
    game.say([[NOBODY]]);
    return () => {};
  }
  const rows = team.map((creature, at) => ({
    ...rowOf(creature),
    ...(creature.egg === undefined
      ? { help: help(creature), go: () => pick(at) }
      : { help: STILL_AN_EGG, go: () => game.say([[STILL_AN_EGG]]) }),
  }));
  const close = () => game.close(screen);
  const screen = openSlow(game, WIDE, rows, close);
  return close;
}

/** A list to read, where a press on a row does nothing. */
export function openFacts(game: Game, frame: ListFrame, rows: Omit<Row, "go">[]) {
  const screen = list(
    frame,
    rows.map((row) => ({ ...row, go: () => {} })),
    () => game.close(screen),
  );
  screen.a = "";
  game.open(screen);
}
export const openMoves = (game: Game, { moves }: Creature) =>
  openFacts(
    game,
    WIDE,
    moves.map(({ id, uses }) => ({
      label: MOVES[id].name,
      value: () => `${capital(MOVES[id].kind)} ${uses}/${MOVES[id].uses}`,
      help: MOVES[id].text,
    })),
  );
export function openDetails(game: Game, creature: Creature) {
  const { species, gender, level, exp, held } = creature;
  const { name, curve } = SPECIES[species];
  const { attack, defense, spAttack, spDefense, speed } = statsOf(creature);
  const facts: [string, string | number][] = [
    ["Species", name],
    ["Type", typesOf(creature)],
    ["Gender", capital(gender)],
    ["Health", healthOf(creature)],
    ["Holding", held === undefined ? "Nothing" : itemName(held)],
    ["Attack", attack],
    ["Defense", defense],
    ["Special attack", spAttack],
    ["Special defense", spDefense],
    ["Speed", speed],
    level === MAX_LEVEL
      ? ["Level 100", "The highest"]
      : [`To level ${level + 1}`, `${expAt(curve, level + 1) - exp} exp`],
  ];
  openFacts(
    game,
    DETAILS,
    facts.map(([label, value]) => ({ label, value: () => `${value}`, help: "" })),
  );
}

/** The party, to look through and put in order. In a battle, to send one in instead. */
export function openTeam(
  game: Game,
  team: Creature[],
  /** With `must`, there is no way out but to send one in. */
  battle?: { side: Side; must: boolean; send: (at: number) => void },
): void {
  const tell = (text: string) => game.say([wrap(text, 139)]);

  /** `moving` is the one that will swap with the next one picked. */
  function openList(start: number, moving?: number) {
    const rows = team.map((creature, at): Row => {
      const { status, hp, egg } = creature;
      const active = battle?.side.active === at;
      const about = active ? "In battle now." : `${typesOf(creature)}.`;
      const health =
        hp === 0 ? "Fainted." : status ? `${capital(SAID[status.kind])}. ${about}` : about;
      const help = egg === undefined ? health : eggHelp(creature);
      const row = rowOf(creature);
      if (moving === undefined) return { ...row, help, go: () => openOptions(at) };
      return {
        ...row,
        help: at === moving ? "Pick one to swap with." : `Swap with ${inWords(team[moving])}.`,
        go: () => {
          [team[moving], team[at]] = [team[at], team[moving]];
          game.close(screen);
          openList(at);
        },
      };
    });
    const screen = list(
      WIDE,
      rows,
      () => {
        if (battle?.must) return tell("Someone has to go in.");
        game.close(screen);
        if (moving !== undefined) openList(moving);
      },
      start,
    );
    if (battle?.must) screen.b = "";
    if (moving !== undefined) screen.a = "Swap";
    game.open(screen);

    function openOptions(at: number) {
      const creature = team[at];
      const isEgg = creature.egg !== undefined;
      const name = inWords(creature);
      const rows: Row[] = isEgg
        ? []
        : [
            { label: "Moves", help: `What ${name} can do.`, go: () => openMoves(game, creature) },
            {
              label: "Details",
              help: `More about ${name}.`,
              go: () => openDetails(game, creature),
            },
          ];
      const leave = () => {
        game.close(options);
        game.close(screen);
      };
      if (battle)
        rows.unshift({
          label: "Send in",
          help: `Send ${name} into battle.`,
          go: () => {
            if (isEgg) return tell("An egg can’t battle.");
            const no = whyNot(battle.side, at);
            if (no)
              return tell(`${name} ${no === "active" ? "is already in battle" : "has fainted"}.`);
            leave();
            battle.send(at);
          },
        });
      else if (team.length > 1)
        rows.push({
          label: "Swap places",
          help: `Move ${name} in the list.`,
          go: () => {
            leave();
            openList(at, at);
          },
        });
      const { held } = creature;
      if (!battle && !isEgg && held !== undefined)
        rows.push({
          label: "Take item",
          help: `Take back ${itemName(held)}.`,
          go: () => {
            const taken = hold(game.bag, creature);
            if (!taken) return tell(noRoom(held));
            leave();
            // In place, like a swap: this list and the game share one array.
            team[at] = taken.creature;
            game.bag = taken.bag;
            openList(at);
            tell(`You took back ${itemName(held)} from ${name}.`);
          },
        });
      // One egg alone has nothing to choose.
      if (!rows.length) return tell(STILL_AN_EGG);
      const options = list(optionsFrame(rows.length), rows, () => game.close(options));
      game.open(options);
    }
  }

  openList(0);
}
