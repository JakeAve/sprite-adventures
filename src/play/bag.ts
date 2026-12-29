import type { CapsuleId } from "../battle/capsule";
import { nameOf, type Creature } from "../creatures/creature";
import { becomes, canLearn } from "../creatures/growth";
import { MOVES, type MoveId } from "../creatures/moves";
import { withMore, without, type Bag } from "../items/bag";
import { GOODS, itemName, type ItemId, type Kind } from "../items/items";
import { hold, useOn } from "../items/use";
import type { Fight } from "./fight";
import { tell } from "./fight-events";
import type { Game } from "./game";
import { learn, openSlow } from "./learn";
import { wrap } from "./lettering";
import type { ListFrame } from "./panel";
import { HELP, list } from "./screens";
import { noRoom, pickOne, WIDE } from "./team";

/** Low, so the battle still shows above it. */
const FRAME: ListFrame = {
  panel: [2, 52, 156, 62],
  area: [8, 56, 144, 54],
  rowH: 18,
  help: HELP,
};

/** In the order they are listed. */
const KINDS: Record<Kind, { label: string; help: string }> = {
  capsule: { label: "Capsules", help: "For catching wild creatures." },
  healing: { label: "Healing", help: "For looking after your team." },
  held: { label: "To hold", help: "For a creature to hold in battle." },
  disc: { label: "Discs", help: "For teaching moves." },
  change: { label: "For changing", help: "For some creatures to change shape." },
  key: { label: "To keep", help: "Things only you can use." },
};
const ALL = Object.keys(KINDS) as Kind[];

/** What there is of these kinds. Items from a newer version aren't shown. */
const inBag = (bag: Bag, kinds: Kind[]) =>
  kinds.flatMap((kind) =>
    (Object.keys(GOODS) as ItemId[]).filter((id) => GOODS[id].kind === kind && bag.has(id)),
  );
const rowsOf = (bag: Bag, ids: ItemId[], pick: (item: ItemId, at: number) => void) =>
  ids.map((id, at) => ({
    label: GOODS[id].name,
    value: () => `× ${bag.get(id)}`,
    help: GOODS[id].text,
    go: () => pick(id, at),
  }));
const sayEmpty = (game: Game) => tell({ game }, "Your bag is empty.");

/** Asks who gets it. `use` runs only if it would do something, with what `works` found. */
function askWho<T>(
  game: Game,
  item: ItemId,
  team: () => Creature[],
  works: (item: ItemId, creature: Creature) => T | null,
  use: (at: number, found: T) => void,
) {
  const close = pickOne(
    game,
    team(),
    (creature) => `Use ${GOODS[item].name} on ${nameOf(creature)}.`,
    (at) => {
      const creature = team()[at];
      const found = works(item, creature);
      if (!found) return tell({ game }, `It would do nothing for ${nameOf(creature)}.`);
      close();
      use(at, found);
    },
  );
}

/** Asks who is to hold it, and gives it. `done` gets what to say, a page each. */
function askHolder(game: Game, item: ItemId, done: (...said: string[]) => void) {
  const { name } = GOODS[item];
  const hasOne = (creature: Creature) => `${nameOf(creature)} already holds one.`;
  const close = pickOne(
    game,
    game.party,
    (creature) => {
      const { held } = creature;
      if (held === item) return hasOne(creature);
      if (held !== undefined) return `Swap ${itemName(held)} for ${name}.`;
      return `Give ${name} to ${nameOf(creature)}.`;
    },
    (at) => {
      const creature = game.party[at];
      const { held } = creature;
      if (held === item) return tell({ game }, hasOne(creature));
      const given = hold(game.bag, creature, item);
      if (!given) return tell({ game }, noRoom(held!));
      close();
      game.party = game.party.with(at, given.creature);
      game.bag = given.bag;
      const back = held === undefined ? [] : [`You took back ${itemName(held)}.`];
      done(`You gave ${name} to ${nameOf(creature)}.`, ...back);
    },
  );
}

/** Asks who is to learn it, and teaches it. `done` runs after the last words. */
function askLearner(game: Game, move: MoveId, done: () => void) {
  const { name } = MOVES[move];
  const knows = ({ moves }: Creature) => moves.some(({ id }) => id === move);
  const about = (creature: Creature) => {
    if (knows(creature)) return `${nameOf(creature)} already knows ${name}.`;
    return `${nameOf(creature)} ${canLearn(creature.species, move) ? "can" : "can’t"} learn ${name}.`;
  };
  const close = pickOne(game, game.party, about, (at) => {
    const creature = game.party[at];
    if (knows(creature) || !canLearn(creature.species, move))
      return tell({ game }, about(creature));
    close();
    learn(game, creature, move, (learned) => {
      const forgot = creature.moves.find(({ id }) => !learned.some((one) => one.id === id));
      // No more uses than the forgotten move had left, or swapping discs would refill them.
      const moves = learned.map((one) =>
        forgot && one.id === move ? { ...one, uses: Math.min(one.uses, forgot.uses) } : one,
      );
      game.party = game.party.with(at, { ...creature, moves });
      done();
    });
  });
}

/** The bag from the menu: a kind, then an item, then who gets it. */
export function openBag(game: Game): void {
  const openKinds = (start = 0) => {
    const kinds = ALL.filter((kind) => inBag(game.bag, [kind]).length);
    if (!kinds.length) return sayEmpty(game);
    const rows = kinds.map((kind, at) => ({
      ...KINDS[kind],
      go: () => {
        game.close(screen);
        openItems(kind, at);
      },
    }));
    const back = () => game.close(screen);
    const screen = list(WIDE, rows, back, Math.min(start, rows.length - 1));
    game.open(screen);
  };

  /** `from` is the row of the kind. */
  const openItems = (kind: Kind, from: number, start = 0) => {
    const ids = inBag(game.bag, [kind]);
    if (!ids.length) return openKinds(from);
    const rows = rowsOf(game.bag, ids, (item, row) => {
      if (kind === "capsule") return tell({ game }, "It only works in a wild battle.");
      if (kind === "key") return tell({ game }, "You don’t use this from your bag.");
      const done = (...said: string[]) => {
        game.close(screen);
        game.say(
          said.map((text) => wrap(text, 139)),
          () => openItems(kind, from, row),
        );
      };
      const { name, teaches, shared } = GOODS[item];
      // The list stays open, or half the menu would show under the moves.
      if (teaches)
        return askLearner(game, teaches, () => {
          game.close(screen);
          openItems(kind, from, row);
        });
      if (kind === "held") return askHolder(game, item, done);
      if (shared) {
        const fed = game.party.map((creature) => useOn(item, creature));
        if (!fed.some(Boolean)) return tell({ game }, "It would do nothing for your team.");
        const bag = withMore(game.bag, item, -1);
        game.party = game.party.map((creature, at) => fed[at] ?? creature);
        game.bag = bag;
        return done(`Your team shared the ${name}.`);
      }
      const team = () => game.party;
      if (kind === "change") {
        const works = (_: ItemId, { species }: Creature) => becomes(species, item);
        return askWho(game, item, team, works, (at) => game.evolveWith(at, item));
      }
      askWho(game, item, team, useOn, (at, changed) => {
        const bag = withMore(game.bag, item, -1);
        game.party = game.party.with(at, changed);
        game.bag = bag;
        done(`You used ${GOODS[item].name} on ${nameOf(changed)}.`);
      });
    });
    const back = () => {
      game.close(screen);
      openKinds(from);
    };
    const screen = openSlow(game, WIDE, rows, back, Math.min(start, rows.length - 1));
  };

  openKinds();
}

/** The bag in a battle, less what the battle has used. The game's own bag changes when it ends. */
export function openBattleBag(fight: Fight): void {
  const { game } = fight;
  const bag = without(game.bag, fight.state.spent);
  const ids = inBag(bag, ["capsule", "healing"]).filter((id) => !GOODS[id].shared);
  if (!ids.length) return sayEmpty(game);
  const back = () => game.close(screen);
  const rows = rowsOf(bag, ids, (item) => {
    const { kind } = GOODS[item];
    if (kind !== "capsule") {
      const team = () => fight.state.sides.you.team;
      return askWho(game, item, team, useOn, (at) => {
        back();
        fight.act({ kind: "item", item, at });
      });
    }
    if (!fight.state.canRun) return tell(fight, "You can’t catch another trainer’s creature.");
    back();
    fight.act({ kind: "capsule", capsule: item as CapsuleId });
  });
  const screen = openSlow(game, FRAME, rows, back);
}
