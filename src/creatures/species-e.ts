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
  thimbuzz: {
    no: 105,
    name: "Thimbuzz",
    types: ["bug"],
    base: { hp: 40, attack: 32, defense: 34, spAttack: 50, spDefense: 34, speed: 42 },
    curve: "medium",
    // Worker bees and queens are all female.
    femaleIn8: 8,
    eggs: ["bug"],
    learns: [
      [1, "nibble-holes"],
      [1, "loose-thread"],
      [9, "ladle-clonk"],
    ],
    evolves: { to: "queenpin", level: 12 },
  },
  queenpin: {
    no: 106,
    name: "Queenpin",
    types: ["bug"],
    base: { hp: 60, attack: 42, defense: 66, spAttack: 92, spDefense: 72, speed: 68 },
    curve: "medium",
    femaleIn8: 8,
    eggs: ["bug"],
    learns: [
      [1, "nibble-holes"],
      [1, "loose-thread"],
      [9, "ladle-clonk"],
      [15, "tuning-fork"],
      [19, "hatpin-sting"],
      [25, "wingdust-haze"],
      [33, "lamplit-swarm"],
      [40, "foundry-glare"],
      [47, "broth-bowl"],
    ],
  },
} satisfies Record<string, Species<MoveId>>;
