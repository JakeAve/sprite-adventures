import { expect, test } from "vite-plus/test";
import { read } from "../play/save";
import { problems } from "./check";
import { explore } from "./roam";
import { act, DIRS, keyOf, newWorld, type Dir } from "./rules";
import { ZONES, type Way } from "./zones";

/** The rooms of this story. */
const INSIDES = [
  "cardstoke-angler",
  "cardstoke-aunt",
  "cardstoke-bargeman",
  "cardstoke-bikes",
  "cardstoke-knockers",
  "cardstoke-lamplighter",
  "cardstoke-lemons",
  "cardstoke-lock-watcher",
  "cardstoke-museum",
  "cardstoke-museum-upstairs",
  "cardstoke-narrow",
];

/** Doors that Cardstoke does not have yet, by the words on the shut one. Goes once the real ones are in. */
const DOORS: Record<string, string> = {
  knockers: "You knock. Somebody inside",
  bargeman: "Locked. The doormat says",
  "lock-watcher": "“Gone to look at the lock.",
  lemons: "It smells of somebody else’s",
  angler: "“Fishing. Back when it",
  lamplighter: "The wall keeps this house in",
  narrow: "Too narrow for visitors,",
  aunt: "“Beware of the aunt.”",
};
const { signs, rows, ways } = ZONES.cardstoke;
const grid = rows.map((row) => row.split(""));
const doors: Record<string, Way> = {};
for (const [name, words] of Object.entries(DOORS)) {
  const { at } = signs.find(({ says }) => says[0]?.[0] === words)!;
  grid[at[1]][at[0]] = "D";
  doors[name] = { at, to: `cardstoke-${name}/out` };
}
ZONES.cardstoke = {
  ...ZONES.cardstoke,
  rows: grid.map((row) => row.join("")),
  ways: { ...ways, ...doors },
};

test("the rooms keep the map's rules", () => {
  expect(problems([...INSIDES, "cardstoke"])).toEqual([]);
});

test.each(INSIDES)("everything in %s can be read, and everyone talked to", (id) => {
  for (const when of ["day", "night"] as const)
    for (const flags of [[], ["lock-fixed", "press-gone"]]) {
      const facts = { flags: new Set(flags), when };
      const world = newWorld(facts);
      const { ways: out, signs: words } = ZONES[id];
      const starts = Object.values(out).map(({ at: [x, y], front }) => ({
        zone: id,
        x: front?.[0] ?? x,
        y: front?.[1] ?? y,
      }));
      const used = explore(starts, () => false, id, facts).flatMap(({ at }) =>
        (Object.keys(DIRS) as Dir[]).flatMap((dir) => {
          const offer = act(world, at, dir, () => false);
          return offer && "at" in offer ? [keyOf(offer.at)] : [];
        }),
      );
      const wanted = [...words, ...world.people[id]]
        .map(({ at: [x, y] }) => keyOf({ zone: id, x, y }))
        // The press says nothing until it is gone.
        .filter((at) => flags.length || at !== "cardstoke-museum,5,4");
      expect(wanted.filter((at) => !used.includes(at))).toEqual([]);
    }
});

/** The two rooms as they were before they grew. A save can be on any tile of these. */
const SMALLER = {
  "cardstoke-museum": `
############
############
#b.b...t..b#
#..........#
#....K.....#
#..........#
#.tt....tt.#
#..........#
#..........#
#####mm#####`,
  "cardstoke-bikes": `
##########
##########
#bbbl..bb#
#........#
#.....ccc#
#.tt.....#
#.tt.....#
#........#
###mm#####`,
};
test.each(Object.entries(SMALLER))("a save in the old %s opens where it was", (zone, old) => {
  let tried = 0;
  for (const more of [[], ["press-gone"]])
    old
      .trim()
      .split("\n")
      .forEach((row, y) =>
        row.split("").forEach((tile, x) => {
          if (!".m".includes(tile) && !(tile === "K" && more.length)) return;
          const at = { zone, x, y };
          const flags = ["badge-1", "badge-2", "rival-bike", ...more];
          const { state, repairs } = read({ version: 1, at, flags, abilities: ["light", "cut"] });
          expect([keyOf(state.at), repairs]).toEqual([keyOf(at), []]);
          tried++;
        }),
      );
  expect(tried).toBeGreaterThan(70);
});
