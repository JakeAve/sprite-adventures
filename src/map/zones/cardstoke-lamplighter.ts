import type { ZoneFile } from "../zones";

export default {
  name: "Lamplighter’s house",
  kind: "inside",
  room: "house",
  grid: `
##P##P##P#
##########
#eb..bl.z#
#e.......#
#........#
#...xxx..#
#tt.xxx..#
#........#
####mm####`,
  ways: {
    out: { at: [4, 8], to: "cardstoke/lamplighter" },
    out2: { at: [5, 8], to: "cardstoke/lamplighter" },
  },
  people: {
    lighter: {
      at: [5, 4],
      who: "lamp-keeper",
      dir: "down",
      says: [["I light the lamps at night.", "By day I’m barely here."]],
      talks: [
        { if: { time: ["night"] }, says: [["Every lamp is lit. Now I’m", "too bright to sleep."]] },
      ],
    },
  },
  signs: [
    { at: [2, 2], says: [["Lamp wicks in a row. Each", "one has a name."]] },
    { at: [5, 2], says: [["“Is It Dark Yet?” The last", "page just says “Yes.”"]] },
    { at: [1, 6], says: [["A list of the city’s lamps.", "One is marked “moody”."]] },
    { at: [2, 6], says: [["A list of the city’s lamps.", "One is marked “moody”."]] },
  ],
} satisfies ZoneFile;
