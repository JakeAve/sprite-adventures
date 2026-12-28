import { VISIT } from "../story";
import type { ZoneFile } from "../zones";

/**
 * A shady hill town on two levels, full of lightning bugs at night. The path goes down to Fold 2 at the
 * bottom, and up to Fold 3 at the top, where a guard asks for the first badge.
 *
 * The ledge in row 12 hops south. The steps are the way round for walking back.
 */
export default {
  name: "Gusset",
  kind: "outside",
  grid: `
TTTTTTTTTTTTTTTTTppTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTppTTTTTTTTTTTTTTTTTTT
TTT..T..TT.T..T.Spp......TTTTTTTTTTTTT
TTTT.......T..f..pp.2222222..#######TT
TT11111...T...T..pp.2222222.T#######TT
TT11111.....T....pp.2222222..#######TT
TT11111.T.T......pp.HoHHHoH..#######TT
TTHoHoH......GG..pp.HoHDHoH.T.HoHoH.TT
TTHoDoH....T.GG..pppppppp.S...HoDoH.TT
TT..p...AT..f..fAppppppppp....App..ATT
TT.Appppppppppppppp..f..Appppppppp..TT
TT...pppppppppppppp.T....fA..T..f..TTT
TT##########EE####vvvv##############TT
TT##########EE####....##############TT
TTT........Tpp..T...T......TT.....TTTT
TT..33333.f.ppT......11111....33333.TT
TT..33333...pp....T..11111..f.33333.TT
TT..33333...ppp......11111f...33333.TT
TTf.HoHoH.T.ppp..f.T.HoHoH..T.HoHoH.TT
TT..HoDoHSA.ppp.A..ASHoDoH.A..HoDoH.TT
TT.A..ppppppppppppppppppppppppppp...TT
TT...pppppppppppppppppppppppppppp..ATT
TT.T..T.T..ppppppA.T..T..T..........TT
TT..T..f.TA.Spppp.T..f..T.T...T..f.TTT
TT.T..T..T...ppp...T..T.f.T.T..T..T.TT
TT..T...T.....pp..T..T..T......T....TT
TTTTTTTTTTTTTTppTTTTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTppTTTTTTTTTTTTTTTTTTTTTT`,
  joins: [
    { side: "down", to: "fold2", by: 3 },
    { side: "up", to: "fold3", by: 6 },
  ],
  ways: {
    // For old saves: see `kitestring2`.
    "outside-cave": { at: [32, 9] },
    minder: { at: [4, 8], to: "gusset-minder/out" },
    sleeper: { at: [32, 8], to: "gusset-sleeper/out" },
    "lantern-maker": { at: [32, 19], to: "gusset-lantern-maker/out" },
    healing: { at: [6, 19], to: "gusset-healing/out", emblem: "healing" },
    shop: { at: [23, 19], to: "gusset-shop/out", emblem: "shop" },
    gym: { at: [23, 7], to: "gusset-gym/out", emblem: "gym" },
  },
  people: {
    mom: {
      at: [11, 22],
      who: "mom",
      dir: "right",
      says: [
        ["We never need a night light", "here. There’s a bug for that."],
        ["The hard part is asking it", "to go out again."],
      ],
    },
    neighbor: {
      at: [26, 19],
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
    // Glim is away until the packet is given. This is the only tile the gym's door opens from, and
    // walking past it says nothing.
    "gym-shut": {
      if: { not: ["packet-given", "badge-1"] },
      at: [[23, 8]],
      push: "up",
      do: [{ do: "say", says: [["It’s locked. A sign says", "“Visiting professor.”"]] }],
    },
  },
  signs: [
    { at: [16, 2], says: [["Gusset", "North: Fold 3"]] },
    { at: [12, 23], says: [["Gusset", "South: Fold 2"]] },
    { at: [9, 19], says: [["Healing house", "Tired teams, come in."]] },
    { at: [20, 19], says: [["Shop", "Yes, we’re open. Feel around."]] },
    { at: [26, 8], says: [["Jar house", "Gym leader: Glim. Lights out."]] },
  ],
  strings: [
    [
      [10, 19],
      [16, 19],
    ],
    [
      [16, 19],
      [19, 19],
    ],
    [
      [16, 9],
      [24, 10],
    ],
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
    [31, 3, 4],
    [34, 11, 5],
    [33, 14, 4],
    [31, 22, 5],
    [14, 7, 7],
  ],
} satisfies ZoneFile;
