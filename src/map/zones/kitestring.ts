import type { ZoneFile } from "../zones";

/**
 * The cave in Gusset, shut by rocks just inside. It was a tower once, so old saves can start here, or in
 * `kitestring2` and `kitestring3`, its other floors. Those are the same as this and nobody can walk in.
 */
export default {
  name: "Gusset cave",
  kind: "cave",
  grid: `
#######
#######
##rrr##
##.S.##
##...##
###m###`,
  ways: { out: { at: [3, 5], to: "gusset/tower" } },
  signs: [{ at: [3, 3], says: [["Closed by rocks.", "Please don’t sneeze back."]] }],
} satisfies ZoneFile;
