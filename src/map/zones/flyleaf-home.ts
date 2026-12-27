import type { ZoneFile } from "../zones";

export default {
  name: "Your house",
  kind: "inside",
  standIn: true,
  grid: `
########
#bV..tt#
#....tt#
#......#
#t.....#
#......#
###m####`,
  ways: { out: { at: [3, 6], to: "flyleaf/home" } },
  signs: [
    { at: [1, 1], says: [["Picture books, read many", "times."]] },
    { at: [2, 1], says: [["The screen is off."]] },
  ],
} satisfies ZoneFile;
