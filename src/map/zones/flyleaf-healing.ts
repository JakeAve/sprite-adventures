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
  signs: [
    {
      at: [6, 1],
      says: [["A computer. It looks after", "creatures you leave here."]],
      opens: "boxes",
    },
  ],
} satisfies ZoneFile;
