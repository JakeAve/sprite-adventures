import type { ZoneFile } from "../zones";

export default {
  name: "Knockers’ house",
  kind: "inside",
  room: "house",
  grid: `
##o##P##o#
##########
#zbl...be#
#.......e#
#........#
#.tt....e#
#.tt.xxxe#
#....xxx.#
####mm####`,
  ways: {
    out: { at: [4, 8], to: "cardstoke/knockers" },
    out2: { at: [5, 8], to: "cardstoke/knockers" },
  },
  people: {
    tap: {
      at: [4, 4],
      who: "twin-a",
      dir: "right",
      says: [["You knocked! So we knocked.", "That’s all our news."]],
    },
    rap: { at: [5, 4], who: "twin-b", dir: "left", says: [["Knocking back is only", "polite."]] },
  },
  signs: [
    { at: [2, 2], says: [["“Who’s There?” Volume two.", "Volume one never answered."]] },
    { at: [7, 2], says: [["Door knockers, in order of", "how loud they are."]] },
    { at: [2, 5], says: [["A knocker with no door. It’s", "having a rest."]] },
    { at: [2, 6], says: [["A knocker with no door. It’s", "having a rest."]] },
    { at: [3, 5], says: [["A knocker with no door. It’s", "having a rest."]] },
    { at: [3, 6], says: [["A knocker with no door. It’s", "having a rest."]] },
  ],
} satisfies ZoneFile;
