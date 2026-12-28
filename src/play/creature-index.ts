import { ENTRIES } from "../creatures/entries";
import { SPECIES, type SpeciesId } from "../creatures/species";
import type { When } from "../map/draw";
import { homesOf } from "../map/encounters";
import { ZONES } from "../map/zones";
import { foundBy } from "./found";
import type { Game } from "./game";
import type { ListFrame } from "./panel";
import { HELP, list, type Row } from "./screens";

const INDEX: ListFrame = {
  panel: [2, 1, 156, 114],
  area: [8, 5, 144, 104],
  rowH: 13,
  help: HELP,
};
/** Under the picture and the entry. The page draws the picked row's help itself. */
export const PAGE: ListFrame = { panel: [2, 1, 156, 141], area: [8, 104, 144, 26], rowH: 13 };

const TIMES: Record<When, string> = {
  morning: "in the morning",
  day: "by day",
  night: "at night",
};
function timesOf(when: When[]) {
  if (when.length === 1) return `Here ${TIMES[when[0]]}.`;
  const missing = (Object.keys(TIMES) as When[]).find((time) => !when.includes(time));
  return missing ? `Not here ${TIMES[missing]}.` : "Here at any time.";
}

export const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
const numberOf = (id: SpeciesId) => `${SPECIES[id].no}`.padStart(3, "0");

/** Every creature in number order, with a page for each one seen. */
export function openIndex(game: Game): void {
  const { seen, caught } = foundBy(game);
  const ids = (Object.keys(SPECIES) as SpeciesId[]).sort((a, b) => SPECIES[a].no - SPECIES[b].no);
  // Counted from the list, so an id from a newer version is left out.
  const count = (found: Set<string>) => ids.filter((id) => found.has(id)).length;
  const help = `Seen ${count(seen)}, caught ${count(caught)}.`;
  const markOf = (id: SpeciesId) => (caught.has(id) ? "Caught" : "Seen");

  function openPage(species: SpeciesId) {
    const { name, types } = SPECIES[species];
    const homes = homesOf(species).map(({ zone, ground, when }): Row => ({
      label: ZONES[zone].name,
      // A tower has the same ground as a cave.
      value: () => capital(ground === "cave" ? ZONES[zone].kind : ground),
      help: timesOf(when),
      go: () => {},
    }));
    const none: Row = { label: "No wild ones found yet", help: "", go: () => {} };
    const page = list(PAGE, homes.length ? homes : [none], () => game.close(page), 0, {
      species,
      facts: [numberOf(species), name, ...types.map(capital), markOf(species)],
      about: ENTRIES[species],
    });
    page.a = "";
    game.open(page);
  }

  const screen = list(
    INDEX,
    ids.map((id): Row => {
      const label = `${numberOf(id)}  `;
      return seen.has(id)
        ? { label: label + SPECIES[id].name, value: () => markOf(id), help, go: () => openPage(id) }
        : {
            label: `${label}???`,
            help,
            go: () => game.say([["You haven’t seen this one yet."]]),
          };
    }),
    () => game.close(screen),
  );
  game.open(screen);
}
