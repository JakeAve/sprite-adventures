import type { MoveId } from "./moves";
import { SPECIES_A } from "./species-a";
import { SPECIES_B } from "./species-b";
import { SPECIES_C } from "./species-c";
import { SPECIES_D } from "./species-d";
import { SPECIES_E } from "./species-e";
import type { Species } from "./types";

const all = { ...SPECIES_A, ...SPECIES_B, ...SPECIES_C, ...SPECIES_D, ...SPECIES_E };

// Widened, so `evolves` can be read from any of them.
export const SPECIES: Record<keyof typeof all, Species<MoveId>> = all;

export type SpeciesId = keyof typeof SPECIES;
