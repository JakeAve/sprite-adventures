import type { ZoneFile } from "../zones";

/**
 * A small empty cave. Only for saves from the tower that was here, like `kitestring3`: nobody can walk
 * in.
 */
export default {
  name: "Gusset cave",
  kind: "cave",
  grid: `
#######
#######
##...##
##...##
##...##
###m###`,
  ways: { out: { at: [3, 5], to: "gusset/outside-cave" } },
} satisfies ZoneFile;
