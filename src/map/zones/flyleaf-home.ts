import { WAITING } from "../story";
import type { ZoneFile } from "../zones";

const ERRAND = [
  ["There you are, {name}!"],
  ["The professor is asking for", "you. It’s about a creature."],
  ["Look for the blue roof, east", "of here."],
];

export default {
  name: "Your house",
  kind: "inside",
  room: "house",
  grid: `
##o##P##o#
##########
#zbbV....#
#.......u#
#.tt.....#
#.tt.xxx.#
#....xxx.#
#........#
####mm####`,
  ways: {
    out: { at: [4, 8], to: "flyleaf/home" },
    out2: { at: [5, 8], to: "flyleaf/home" },
    stairs: { at: [8, 3], to: "flyleaf-bedroom/stairs", front: [7, 3] },
  },
  people: {
    mom: {
      at: [5, 3],
      who: "mom",
      dir: "right",
      says: [["Take care, {name}."]],
      talks: [
        { if: WAITING, says: ERRAND },
        {
          if: { has: ["rival-1-fought"], not: ["rival-1-won", "rival-1-mom"] },
          sets: "rival-1-mom",
          says: [
            ["Tam won this one? You were", "brave to try, {name}."],
            ["You’re both rested now. Fold", "1 is west, when you’re ready."],
          ],
        },
        {
          if: { has: ["rival-1-won"], not: ["rival-1-mom"] },
          sets: "rival-1-mom",
          says: [
            ["You and Tam battled already?", "That was quick."],
            ["Fold 1 is west of town. Take", "care out there."],
          ],
        },
      ],
    },
  },
  scenes: {
    // Mom speaks up as soon as you first come downstairs.
    errand: {
      if: { ...WAITING, not: [...WAITING.not!, "mom-errand"] },
      do: [
        { do: "set", flag: "mom-errand" },
        { do: "turn", who: "mom", to: "hero" },
        { do: "say", says: ERRAND },
      ],
    },
  },
  signs: [
    { at: [2, 2], says: [["Picture books, read many", "times."]] },
    { at: [3, 2], says: [["Cookbooks, with a few", "sticky pages."]] },
    { at: [4, 2], says: [["The screen is off."]] },
  ],
} satisfies ZoneFile;
