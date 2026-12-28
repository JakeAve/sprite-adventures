import { VISIT, WAITING } from "../story";
import type { ZoneFile } from "../zones";

const ERRAND = [
  ["There you are, {name}!"],
  ["Professor Linen is asking for", "you. It’s about a creature."],
  ["Look for the blue roof, east", "of here."],
];

export default {
  name: "Your house",
  kind: "inside",
  room: "house",
  grid: `
##o##P##o#
##########
#zbc..V..#
#..c....u#
#..c.....#
#....xxx.#
#.tt.xxx.#
#.tt.....#
####mm####`,
  ways: {
    out: { at: [4, 8], to: "flyleaf/home" },
    out2: { at: [5, 8], to: "flyleaf/home" },
    stairs: { at: [8, 3], to: "flyleaf-bedroom/stairs", front: [7, 3] },
  },
  people: {
    mom: {
      // At the stove.
      at: [1, 3],
      who: "mom",
      dir: "up",
      says: [["Take care, {name}."]],
      talks: [
        { if: WAITING, says: ERRAND },
        {
          if: { has: ["home-map"] },
          says: [
            ["Eat something warm out", "there, {name}."],
            ["If you find something nice", "out there, bring it home."],
          ],
        },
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
    dad: {
      at: [6, 4],
      who: "night-shift",
      dir: "down",
      // Home for one visit. He leaves at the end of it.
      if: { has: ["packet-given"], not: ["home-map"] },
      says: [["I’ll be at the far end of", "the road. Don’t hurry."]],
    },
  },
  scenes: {
    // Mom speaks up as soon as you first come downstairs.
    errand: {
      if: { ...WAITING, not: [...WAITING.not!, "mom-errand"] },
      do: [
        { do: "set", flag: "mom-errand" },
        { do: "walk", who: "mom", to: "hero" },
        { do: "turn", who: "mom", to: "hero" },
        { do: "turn", who: "hero", to: "mom" },
        { do: "say", says: ERRAND },
      ],
    },
    // Once, however late. Only the last `give` may end it, or a save partway could lose the gifts.
    visit: {
      if: VISIT,
      do: [
        { do: "turn", who: "mom", to: "hero" },
        { do: "turn", who: "hero", to: "mom" },
        { do: "say", says: [["There you are, {name}!"], ["Look who’s home! Come", "say hello."]] },
        { do: "walk", who: "hero", to: [5, 4] },
        { do: "walk", who: "mom", to: [4, 4] },
        { do: "turn", who: "dad", to: "hero" },
        { do: "turn", who: "hero", to: "dad" },
        {
          do: "say",
          says: [
            ["Is that one with you?", "It already trusts you."],
            ["I wanted to keep this life", "from you, but it seems"],
            ["Professor Linen sees the", "same potential in you"],
            ["that she saw in me."],
            ["I love my creatures. But", "they cost me a lot of"],
            ["time away from you and", "your mother."],
            ["Still. You’re going after", "the badges, aren’t you?"],
            ["Then take my old Night Band.", "It got me home safe."],
          ],
        },
        { do: "give", item: "night-band", flag: "night-band" },
        { do: "turn", who: "mom", to: "hero" },
        { do: "turn", who: "hero", to: "mom" },
        {
          do: "say",
          says: [
            ["Go see everything and", "win those badges!"],
            ["I’ll miss you the whole", "time."],
            ["Take this so you", "never get lost"],
            ["and can find home."],
          ],
        },
        { do: "give", item: "map", flag: "home-map" },
        { do: "turn", who: "dad", to: "hero" },
        { do: "turn", who: "hero", to: "dad" },
        { do: "say", says: [["I’ll be at the far end of", "the road. Don’t hurry."]] },
        { do: "walk", who: "dad", to: [4, 7] },
        { do: "leave", who: "dad" },
      ],
    },
  },
  signs: [
    { at: [2, 2], says: [["Cookbooks, with a few", "sticky pages."]] },
    { at: [6, 2], says: [["The screen is off."]] },
  ],
} satisfies ZoneFile;
