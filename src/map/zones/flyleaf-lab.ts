import type { ZoneFile } from "../zones";

export default {
  name: "Professor’s lab",
  kind: "inside",
  standIn: true,
  grid: `
########
#Vbb.bV#
#......#
#.tttt.#
#......#
#t....t#
####m###`,
  ways: { out: { at: [4, 6], to: "flyleaf/lab" } },
  signs: [
    { at: [1, 1], says: [["A map of Flyleaf. The lab", "has the blue roof."]] },
    { at: [2, 1], says: [["Notes on creatures that", "live in tall grass."]] },
    { at: [3, 1], says: [["Notes on creatures that", "live in water."]] },
    { at: [5, 1], says: [["Notes on creatures that", "live in caves."]] },
    { at: [6, 1], says: [["A long list of numbers."]] },
  ],
} satisfies ZoneFile;
