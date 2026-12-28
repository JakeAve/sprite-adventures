import type { MoveId } from "./moves";
import type { Species } from "./types";

export const SPECIES_E = {
  filamite: {
    no: 101,
    name: "Filamite",
    types: ["bug", "electric"],
    base: { hp: 50, attack: 32, defense: 48, spAttack: 98, spDefense: 66, speed: 96 },
    curve: "medium",
    femaleIn8: 4,
    eggs: ["bug"],
    learns: [
      [1, "light-switch"],
      [1, "bobbin-tangle"],
      [9, "frayed-cord"],
      [12, "carpet-shuffle"],
      [17, "fuse-pop"],
      [23, "wingdust-haze"],
      [30, "lamplit-swarm"],
      [38, "weathervane"],
    ],
  },
} satisfies Record<string, Species<MoveId>>;
