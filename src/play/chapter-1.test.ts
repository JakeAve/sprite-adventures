import { expect, test } from "vite-plus/test";
import { STARTERS } from "./battle";
import { ABILITIES } from "./game";
import { read, SAVES, TIMES } from "./save";
import { SLOW, PROFESSOR, LOST, HEALS, reach, noWayOn, saving } from "./walkthrough";

/*
 * Chapter 1: the first creature, up to the errand.
 */

test(
  "before the first battle there is a way to the lab",
  () => {
    const { state, repairs } = read(SAVES.get("new-game-no-creature"));
    expect([repairs, [...state.abilities], state.party]).toEqual([[], ABILITIES, []]);
    // Without a creature, you are turned back at the edge of town.
    const town = [...HEALS, state.at].filter(({ zone }) => zone.startsWith("flyleaf"));
    const chosen = STARTERS.map((yours) => ["new-game", `chose-${yours}`]);
    for (const flags of [[...state.world.flags], ...chosen])
      for (const can of [[], ABILITIES])
        for (const when of TIMES)
          expect(noWayOn(reach(flags, when, can), town, [PROFESSOR.at])).toEqual([]);
  },
  SLOW,
);

saving([
  {
    name: "the first battle, then the errand",
    flags: LOST.slice(0, 2),
    from: PROFESSOR,
    // The professor asks later if the game was closed during the battle.
    done: ["rival-1-won", "rival-1-professor"],
  },
  { name: "the errand after a loss", flags: LOST, from: PROFESSOR, done: ["rival-1-professor"] },
  { name: "the errand in an old save", flags: [], from: PROFESSOR, done: ["rival-1-professor"] },
]);
