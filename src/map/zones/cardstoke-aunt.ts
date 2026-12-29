import type { ZoneFile } from "../zones";

export default {
  name: "The aunt’s house",
  kind: "inside",
  room: "house",
  grid: `
##o##P##o#
##########
#zzb.bl.e#
#.......e#
#.tttt...#
#.tttt...#
#.....xx.#
#.....xx.#
####mm####`,
  ways: { out: { at: [4, 8], to: "cardstoke/aunt" }, out2: { at: [5, 8], to: "cardstoke/aunt" } },
  people: {
    aunt: {
      at: [6, 4],
      who: "matriarch",
      dir: "down",
      says: [["I’m the aunt. Sit. Eat. Who’s", "been feeding you? Nobody?"]],
    },
  },
  signs: [
    { at: [3, 2], says: [["Photos of nephews, in order", "of how often they write."]] },
    { at: [5, 2], says: [["Jars of jam. The labels say", "“Not yet”."]] },
    { at: [2, 4], says: [["Soup, stew and two pies.", "This is the small lunch."]] },
    { at: [2, 5], says: [["Soup, stew and two pies.", "This is the small lunch."]] },
    { at: [3, 4], says: [["Soup, stew and two pies.", "This is the small lunch."]] },
    { at: [3, 5], says: [["Soup, stew and two pies.", "This is the small lunch."]] },
    { at: [4, 4], says: [["Soup, stew and two pies.", "This is the small lunch."]] },
    { at: [4, 5], says: [["Soup, stew and two pies.", "This is the small lunch."]] },
    { at: [5, 4], says: [["Soup, stew and two pies.", "This is the small lunch."]] },
    { at: [5, 5], says: [["Soup, stew and two pies.", "This is the small lunch."]] },
  ],
} satisfies ZoneFile;
