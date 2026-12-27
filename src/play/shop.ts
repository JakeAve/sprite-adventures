import { BAG, withMore } from "../items/bag";
import { GOODS, priced, type ItemId } from "../items/items";
import { tell } from "./fight-events";
import type { Game } from "./game";
import { openSlow } from "./learn";
import { amount, MONEY } from "./save";
import { optionsFrame, WIDE } from "./team";

export type Purse = Pick<Game, "money" | "bag">;
type Refusal = "poor" | "full" | "few" | "rich" | "unwanted";

const COUNTS = [1, 5, 10];
/** A function, because save.ts may load after this. */
const refused = (why: Refusal) =>
  ({
    poor: "You don’t have enough money.",
    full: `That would give you more than ${BAG.buy}.`,
    few: "You don’t have that many.",
    rich: `That would give you more than ${amount(MONEY.most)}.`,
    unwanted: "The shop doesn’t buy these.",
  })[why];

export const sellPrice = (item: ItemId): number => Math.floor(GOODS[item].price / 2);

function checkCount(count: number) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError(`Can't trade ${count} items`);
}

/** What you have afterwards, or why not. A whole deal or none of it. */
export function buy({ money, bag }: Purse, item: ItemId, count: number): Purse | "poor" | "full" {
  checkCount(count);
  const { price } = GOODS[item];
  if (!price) throw new RangeError(`Not for sale: ${item}`);
  if (price * count > money) return "poor";
  if ((bag.get(item) ?? 0) + count > BAG.buy) return "full";
  return { money: money - price * count, bag: withMore(bag, item, count) };
}

/** What you have afterwards, or why not. A whole deal or none of it. */
export function sell(
  { money, bag }: Purse,
  item: ItemId,
  count: number,
): Purse | "few" | "rich" | "unwanted" {
  checkCount(count);
  if (!GOODS[item].price) return "unwanted";
  if ((bag.get(item) ?? 0) < count) return "few";
  const gain = sellPrice(item) * count;
  if (money + gain > MONEY.most) return "rich";
  return { money: money + gain, bag: withMore(bag, item, -count) };
}

/**
 * Buy or sell, then an item, then how many. A scene goes on as soon as nothing is open, so whatever
 * closes one of these opens the next at once.
 */
export function openShop(game: Game, sells: ItemId[]): void {
  const sides = [
    {
      label: "Buy",
      help: "See what the shop sells.",
      deal: buy,
      items: () => sells,
      price: (item: ItemId) => GOODS[item].price,
      done: "You paid",
    },
    {
      label: "Sell",
      help: "The shop pays half its own price.",
      deal: sell,
      items: () => priced().filter((id) => game.bag.has(id)),
      price: sellPrice,
      done: "You got",
    },
  ];

  const openSides = (start = 0) => {
    const rows = sides.map(({ label, help, items }, side) => ({
      label,
      help,
      go: () => {
        if (!items().length) return tell({ game }, "You have nothing the shop buys.");
        back();
        openItems(side);
      },
    }));
    const back = () => game.close(screen);
    const screen = openSlow(game, optionsFrame(rows.length), rows, back, start);
  };

  const openItems = (side: number, start = 0) => {
    const { items, price } = sides[side];
    const ids = items();
    if (!ids.length) return openSides(side);
    const rows = ids.map((id, at) => ({
      label: GOODS[id].name,
      value: () => amount(price(id)),
      help: GOODS[id].text,
      go: () =>
        openCounts(side, id, (said) => {
          game.close(screen);
          game.say([said], () => openItems(side, at));
        }),
    }));
    const back = () => {
      game.close(screen);
      openSides(side);
    };
    const screen = openSlow(game, WIDE, rows, back, Math.min(start, rows.length - 1));
  };

  const openCounts = (side: number, item: ItemId, then: (said: string[]) => void) => {
    const { deal, price, done } = sides[side];
    const help = `You have ${amount(game.money)}, and ${game.bag.get(item) ?? "none"} of these.`;
    const rows = COUNTS.map((count) => {
      const total = amount(price(item) * count);
      return {
        label: `× ${count}`,
        value: () => total,
        help,
        go: () => {
          const after = deal(game, item, count);
          if (typeof after === "string") return tell({ game }, refused(after));
          Object.assign(game, after);
          back();
          then([`${done} ${total} for`, `${GOODS[item].name} × ${count}.`]);
        },
      };
    });
    const back = () => game.close(screen);
    const screen = openSlow(game, optionsFrame(rows.length), rows, back);
  };

  openSides();
}
