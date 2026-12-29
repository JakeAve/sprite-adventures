import { expect, test } from "vite-plus/test";
import { canStand, keyOf, newWorld, type Ability } from "../map/rules";
import { type Flag } from "../map/story";
import { type Place } from "../map/zones";
import { STARTERS } from "./battle";
import { ABILITIES } from "./game";
import { read, TIMES } from "./save";
import {
  SLOW,
  place,
  ANGLER,
  STAGES,
  allowed,
  isPastDark,
  isPastBushes,
  ALL_TRAINERS,
  WON,
  LOST,
  HEALS,
  reach,
  noWayOn,
  everyTrainer,
} from "./walkthrough";

/*
 * The whole map: from anywhere, at any point in the story, there is a way on and a way home. A change to
 * any place can break these. For a new part, add rows to `STAGES`, and to `OLD` for a new kind of old save.
 */

/** Saves from before the story, and the abilities each keeps. */
const OLD: { name: string; raw: object; can: Ability[] }[] = [
  { name: "before the opening", raw: { flags: [], abilities: ABILITIES }, can: ABILITIES },
  { name: "after the opening, won", raw: { flags: WON, abilities: ABILITIES }, can: ABILITIES },
  { name: "after the opening, lost", raw: { flags: LOST, abilities: ABILITIES }, can: ABILITIES },
  { name: "no field for abilities", raw: {}, can: ABILITIES },
  { name: "no abilities", raw: { abilities: [] }, can: [] },
  {
    name: "on the sea by Fold 2",
    raw: { at: place("fold2", 0, 20), abilities: ABILITIES },
    can: ABILITIES,
  },
];

const NEW = STARTERS.flatMap((yours) => {
  const lost: Flag[] = ["new-game", `chose-${yours}` as Flag, "rival-1-fought"];
  return [
    { name: `${yours}, won`, flags: [...lost, "rival-1-won" as Flag] },
    { name: `${yours}, lost`, flags: lost },
  ].map((one) => ({ ...one, can: [] as Ability[], from: [] as Place[] }));
});
const opened = OLD.map(({ name, raw, can }) => {
  const { state, repairs } = read({ version: 1, ...raw });
  const { at, safe, world, abilities } = state;
  return { name, can, repairs, abilities, flags: [...world.flags], from: [at, safe] };
});

test("old saves open as they are, and keep their abilities", () => {
  for (const { name, repairs, abilities, can } of opened)
    expect([name, repairs, [...abilities]]).toEqual([name, [], can]);
});

const GAMES = [...NEW, ...opened];
test.each(GAMES.flatMap((game) => STAGES.map((stage) => ({ game, stage, name: game.name }))))(
  "$name, $stage.name: from every healing place there is a way on and a way home",
  ({ game, stage }) => {
    for (const when of TIMES)
      for (const rod of [[], ["rod"]]) {
        const can = [...game.can, ...allowed(stage.flags)];
        const all = reach([...game.flags, ...stage.flags, ...rod], when, can);
        const heals = HEALS.filter(
          (at) =>
            (can.includes("light") || !isPastDark(at)) &&
            (can.includes("cut") || !isPastBushes(at)),
        );
        expect(noWayOn(all, [...heals, ...game.from], [stage.goal, ANGLER.at]), when).toEqual([]);
      }
  },
  SLOW,
);

// The rival is fought once each time, won or lost: see `opening.test.ts`, and `chapter-4.test.ts`.
test("every trainer but the rival has a row here", () => {
  const ids = everyTrainer.map(({ id }) => id).filter((id) => !id.startsWith("rival-"));
  expect(ALL_TRAINERS.map(({ id }) => id).sort()).toEqual(ids.sort());
});

test("each goal is a tile you can stand on", () => {
  for (const at of [...HEALS, ...STAGES.map(({ goal }) => goal)])
    expect(canStand(newWorld(), at), keyOf(at)).toBe(true);
});
