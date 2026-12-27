import type { Random } from "../creatures/types";
import { activeOf, usable, type Choice, type State } from "./state";

export function choose(state: State, random: Random): Choice {
  const left = usable(activeOf(state, "foe"));
  return { kind: "move", at: left[Math.floor(random() * left.length)] ?? 0 };
}
