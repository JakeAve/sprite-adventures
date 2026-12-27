import type { CapsuleId } from "../battle/capsule";
import { nameOf, type Creature } from "../creatures/creature";
import { withMore, without, type Bag } from "../items/bag";
import { GOODS, type ItemId, type Kind } from "../items/items";
import { useOn } from "../items/use";
import type { Fight } from "./fight";
import { tell } from "./fight-events";
import type { Game } from "./game";
import { openSlow } from "./learn";
import { wrap } from "./lettering";
import type { ListFrame } from "./panel";
import { HELP, list } from "./screens";
import { NOBODY, pickOne, WIDE } from "./team";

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

/** Asks who gets it. `use` runs only if it would do something. */
function askWho(
  game: Game,
  item: ItemId,
  team: () => Creature[],
  use: (at: number, changed: Creature) => void,
) {
  if (!team().length) return tell({ game }, NOBODY);
  const close = pickOne(
    game,
    team(),
    (creature) => `Use ${GOODS[item].name} on ${nameOf(creature)}.`,
    (at) => {
      const creature = team()[at];
      const changed = useOn(item, creature);
      if (!changed) return tell({ game }, `It would do nothing for ${nameOf(creature)}.`);
      close();
      use(at, changed);
    },
  );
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
      const team = () => game.party;
      askWho(game, item, team, (at, changed) => {
        const bag = withMore(game.bag, item, -1);
        game.party = game.party.with(at, changed);
        game.bag = bag;
        game.close(screen);
        game.say([wrap(`You used ${GOODS[item].name} on ${nameOf(changed)}.`, 139)], () =>
          openItems(kind, from, row),
        );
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
  const ids = inBag(bag, ["capsule", "healing"]);
  if (!ids.length) return sayEmpty(game);
  const back = () => game.close(screen);
  const rows = rowsOf(bag, ids, (item) => {
    const { kind } = GOODS[item];
    if (kind !== "capsule") {
      const team = () => fight.state.sides.you.team;
      return askWho(game, item, team, (at) => {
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
