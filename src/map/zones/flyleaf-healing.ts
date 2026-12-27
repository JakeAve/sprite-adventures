import type { ZoneFile } from "../zones";

export default {
  name: "Healing house",
  kind: "inside",
  standIn: true,
  grid: `
########
#cccc.V#
#......#
#t....t#
#......#
#t....t#
####m###`,
  ways: { out: { at: [4, 6], to: "flyleaf/healing" } },
  signs: [{ at: [6, 1], says: [["Welcome to Flyleaf’s", "healing house."]] }],
} satisfies ZoneFile;
