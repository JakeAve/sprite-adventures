import { VISIT } from "../story";
import type { ZoneFile } from "../zones";

/**
 * A shady hill town on two levels, full of lightning bugs at night. The path goes down to Fold 2 at the
 * bottom, and up to Fold 3 at the top, where a guard asks for the first badge.
 *
 * The ledge in row 12 hops south. The steps are the way round for walking back.
 *
 * The cave at the top left is the Blind Fold.
 */
export default {
  name: "Gusset",
  kind: "outside",
  grid: `
TTTTTTTTTTTTTTTTTppTTTTTTTTTTT
TTTTTTTTTTTTTTTTTppTTTTTTTTTTT
TTT..T..TT.T..T.Spp......TTTTT
TTTT.......T..f..pp.2222222.TT
TT#####...T...T..pp.2222222.TT
TT#####.T...T....pp.2222222.TT
TT#####...T...f..pp.HoHHHoH.TT
TT#####.T....T...pp.HoHDHoH.TT
TT#####....T.....pppppppp.S.TT
TT###M#S.T...T.L.pppppppp...TT
TT..ppppppppppppppp..f.T.L..TT
TT...pppppppppppppp.T....f..TT
TT##########EE####vvvv######TT
TT##########EE####....######TT
TTT........Tpp..T...T......TTT
TT..33333.f.ppT..L...11111..TT
TT..33333...pp....T..11111..TT
TT..33333...ppp......11111f.TT
TTf.HoHoH.T.ppp..f.T.HoHoH..TT
TT..HoDoHS..ppp.....SHoDoH..TT
TT.L..pppppppppppppppppp..L.TT
TT...ppppppppppppppppppp....TT
TT.T..T.T..pppppp..T..T..T..TT
TT..T..f.T..Spppp.T..f..T.T.TT
TT.T..T..T...ppp...T..T.f.T.TT
TT..T...T.....pp..T..T..T...TT
TTTTTTTTTTTTTTppTTTTTTTTTTTTTT
TTTTTTTTTTTTTTppTTTTTTTTTTTTTT`,
  joins: [
    { side: "down", to: "fold2", by: 3 },
    { side: "up", to: "fold3", by: 6 },
  ],
  ways: {
    tower: { at: [5, 9], to: "kitestring/out" },
    // For old saves: see `kitestring2`.
    "outside-cave": { at: [5, 10] },
    healing: { at: [6, 19], to: "gusset-healing/out", emblem: "healing" },
    shop: { at: [23, 19], to: "gusset-shop/out", emblem: "shop" },
    gym: { at: [23, 7], to: "gusset-gym/out", emblem: "gym" },
  },
  people: {
    mom: {
      at: [10, 22],
      who: "mom",
      dir: "right",
      says: [
        ["We never need a night light", "here. There’s a bug for that."],
        ["The hard part is asking it", "to go out again."],
      ],
    },
    neighbor: {
      at: [19, 19],
      who: "gentleman",
      dir: "down",
      says: [
        ["The trees keep it nice and", "dim. The bugs like that."],
        ["I like it, too. Nobody can", "see my hedge."],
      ],
    },
    child: {
      at: [15, 22],
      who: "child",
      dir: "down",
      says: [["I counted the lights last", "night. I got to eleventy."]],
      talks: [{ if: VISIT, says: [["No map? How will you find", "your way back home?"]] }],
      moves: { wander: 2 },
    },
    listener: {
      at: [8, 10],
      who: "veteran-woman",
      dir: "left",
      says: [["No more sneezing from the", "cave. I do miss it a bit."]],
      talks: [
        {
          if: { has: ["badge-1"], not: ["dust-egg"] },
          says: [
            ["Glim’s badge! Then you can", "light up that cave."],
            ["Do find out what sneezes in", "there. It keeps me up."],
          ],
        },
        {
          if: { not: ["dust-egg"] },
          says: [
            ["That’s the Blind Fold. It’s", "dark, but you can feel along."],
            ["Deep in there, something keeps", "sneezing. I say “bless you”."],
          ],
        },
      ],
    },
    watcher: {
      at: [19, 11],
      who: "schoolgirl",
      dir: "up",
      says: [
        ["Glim’s gym is pitch dark. You", "can still find your way."],
        ["Count the lights. One comes", "first, and then two."],
      ],
    },
  },
  scenes: {
    // Glim is away until the packet is given. This is the only tile the gym's door opens from.
    "gym-shut": {
      if: { not: ["packet-given", "badge-1"] },
      at: [[23, 8]],
      do: [
        { do: "turn", who: "hero", to: "up" },
        { do: "say", says: [["It’s locked. A sign says", "“Visiting professor.”"]] },
        { do: "walk", who: "hero", to: [23, 9] },
      ],
    },
  },
  signs: [
    { at: [16, 2], says: [["Gusset", "North: Fold 3"]] },
    { at: [12, 23], says: [["Gusset", "South: Fold 2"]] },
    { at: [9, 19], says: [["Healing house", "Tired teams, come in."]] },
    { at: [20, 19], says: [["Shop", "Yes, we’re open. Feel around."]] },
    { at: [7, 9], says: [["The Blind Fold", "Dark inside. Dusty, too."]] },
    { at: [26, 8], says: [["Jar house", "Gym leader: Glim. Lights out."]] },
  ],
  bugs: [
    [9, 3, 5],
    [13, 6, 5],
    [8, 7, 4],
    [15, 4, 4],
    [18, 6, 5],
    [21, 2, 5],
    [11, 9, 5],
    [21, 10, 5],
    [26, 9, 4],
    [5, 14, 5],
    [10, 16, 5],
    [15, 16, 5],
    [19, 14, 5],
    [25, 14, 4],
    [18, 18, 4],
    [4, 21, 4],
    [9, 21, 5],
    [21, 22, 5],
    [26, 21, 4],
    [7, 24, 5],
    [16, 24, 5],
    [24, 24, 5],
  ],
} satisfies ZoneFile;
