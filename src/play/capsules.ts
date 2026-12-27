import { CAPSULES, type CapsuleId } from "../battle/capsule";
import type { Fight } from "./fight";
import { tell } from "./fight-events";
import type { ListFrame } from "./panel";
import { HELP, list } from "./screens";

const FRAME: ListFrame = {
  panel: [2, 52, 156, 62],
  area: [8, 56, 144, 54],
  rowH: 18,
  help: HELP,
};

/** Test items that never run out, until there is a bag (story 21). */
export function openCapsules(fight: Fight): void {
  const { game } = fight;
  if (!fight.state.canRun) return tell(fight, "You can’t catch another trainer’s creature.");
  const rows = (Object.keys(CAPSULES) as CapsuleId[]).map((capsule) => ({
    label: CAPSULES[capsule].name,
    help: `Test item. ${CAPSULES[capsule].text}`,
    go: () => {
      game.close(screen);
      fight.act({ kind: "capsule", capsule });
    },
  }));
  const screen = list(FRAME, rows, () => game.close(screen));
  game.open(screen);
}
