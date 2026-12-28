import type { ZoneFile } from "../zones";

/**
 * Behind the rocks in Gusset. Nobody can get in yet, but old saves can start here, from when this was
 * a tower. Its other two floors, `kitestring2` and `kitestring3`, are the same.
 */
export default {
  name: "Behind the rocks",
  kind: "cave",
  grid: `
#######
#######
##...##
##...##
###m###`,
  ways: { out: { at: [3, 4], to: "gusset/tower" } },
} satisfies ZoneFile;
