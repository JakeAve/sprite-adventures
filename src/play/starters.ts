import { create } from "../creatures/creature";
import { ENTRIES } from "../creatures/entries";
import { SPECIES, type SpeciesId } from "../creatures/species";
import { STARTERS } from "./battle";
import { capital, PAGE } from "./creature-index";
import type { Game } from "./game";
import { openSlow, SURE } from "./learn";
import type { ListFrame } from "./panel";
import { HELP } from "./screens";

const THREE: ListFrame = { ...PAGE, panel: [2, 1, 156, 47], area: [8, 5, 144, 39], help: HELP };
/** Tall enough to hide the whole entry, and still clear of the row that opened it. */
const TAKE: ListFrame = { ...SURE, panel: [2, 63, 156, 54], area: [8, 72, 144, 36] };

const flagOf = (id: SpeciesId) => `chose-${id}`;

/**
 * Shows the three starters and gives one. There is no way out but to choose, and nothing changes
 * until then. Does nothing if one was chosen already.
 */
export function openStarters(game: Game): void {
  const { flags } = game.world;
  if (STARTERS.some((id) => flags.has(flagOf(id)))) return;

  const openPage = (species: SpeciesId) => {
    const { name, types } = SPECIES[species];
    const confirm = () => {
      const back = () => game.close(sure);
      const take = () => {
        for (const screen of [sure, page, three]) game.close(screen);
        flags.add(flagOf(species));
        game.keep(create(species, 5, game.random), () => {});
      };
      const sure = openSlow(
        game,
        TAKE,
        [
          { label: "Go back", help: "Look again.", go: back },
          { label: `Take ${name}`, help: "It’s yours from now on.", go: take },
        ],
        back,
      );
    };
    const back = () => game.close(page);
    const page = openSlow(
      game,
      PAGE,
      [
        { label: "Look at the others", help: "", go: back },
        { label: `Take ${name}`, help: "", go: confirm },
      ],
      back,
    );
    page.page = { species, facts: [name, ...types.map(capital)], about: ENTRIES[species] };
  };

  const three = openSlow(
    game,
    THREE,
    STARTERS.map((id) => ({
      label: SPECIES[id].name,
      help: `${SPECIES[id].types.map(capital).join(" and ")}. Take a closer look.`,
      go: () => openPage(id),
    })),
    () => {},
  );
  three.b = "";
}
