import type { ZoneFile } from "../zones";

/**
 * A hill town of kites and washing lines, on two levels. The path at the bottom goes down to Fold 2.
 *
 * Closed for now: the trees at the top of the path, row 0, columns 17 and 18, open to Fold 3. To open
 * them, edit both files. The top sign says the way is closed, so change that too.
 *
 * Kitestring Tower has no door yet. It goes at 5,9, now a plain wall. Keep the tile below clear, and
 * change the sign beside it.
 *
 * The ledge in row 12 hops south. The steps are the way round for walking back.
 */
export default {
  name: "Gusset",
  kind: "outside",
  grid: `
TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTppTTTTTTTTTTT
TT...........f..Spp.........TT
TT..333..........pp.2222222.TT
TT..333...f......pp.2222222.TT
TT..HoH..........pp.2222222.TT
TT..HHH..BBBBB...pp.HoHHHoH.TT
TT..HoH..fffff...pp.HoHDHoH.TT
TT..HHH..BBBBB...pppppppp.S.TT
TT..HHHS.......L.pppppppp...TT
TT..ppppppppppppppp..f...L..TT
TT...pppppppppppppp......f..TT
TT##########EE####vvvv######TT
TT##########EE####....######TT
TT..........pp..............TT
TT..33333.f.pp...L...11111..TT
TT..33333...pp.......11111..TT
TT..33333...ppp......11111f.TT
TTf.HoHoH...ppp..f...HoHoH..TT
TT..HoDoHS..ppp.....SHoDoH..TT
TT.L..pppppppppppppppppp..L.TT
TT...ppppppppppppppppppp....TT
TT.BBBBBB..pppppp..BBBBBB...TT
TT.ffffff..f.pppp..ffffff...TT
TT.BBBBBB...Sppp...BBBBBB.T.TT
TT............pp............TT
TTTTTTTTTTTTTTppTTTTTTTTTTTTTT
TTTTTTTTTTTTTTppTTTTTTTTTTTTTT`,
  joins: [{ side: "down", to: "fold2", by: 3 }],
  ways: {
    healing: { at: [6, 19], to: "gusset-healing/out", emblem: "healing" },
    shop: { at: [23, 19], to: "gusset-shop/out", emblem: "shop" },
    gym: { at: [23, 7], to: "gusset-gym/out", emblem: "gym" },
  },
  people: {
    washer: {
      at: [9, 23],
      who: "mom",
      dir: "left",
      says: [
        ["I hung out six socks. The", "wind only took four."],
        ["Two whole socks left! That’s", "the best week I’ve had."],
      ],
    },
    neighbor: {
      at: [19, 19],
      who: "gentleman",
      dir: "down",
      says: [
        ["No kite will fly over a red", "roof. Nobody knows why."],
        ["So I’ve ordered a red hat,", "just to be safe."],
      ],
    },
    child: {
      at: [15, 22],
      who: "child",
      dir: "down",
      says: [["I let go of my kite to wave", "at it. It waved back."]],
      moves: { wander: 2 },
    },
    leaner: {
      at: [8, 10],
      who: "veteran-woman",
      dir: "up",
      says: [
        ["The tower sways in the wind.", "You get used to it."],
        ["Now I feel ill whenever", "something stands still."],
      ],
    },
    flier: {
      at: [19, 11],
      who: "schoolgirl",
      dir: "up",
      says: [["I’m not flying this kite.", "I’m only here to apologize."]],
    },
  },
  signs: [
    {
      at: [16, 2],
      says: [
        ["Gusset", "North: Fold 3"],
        ["The way to Fold 3 is closed", "for now."],
      ],
    },
    { at: [12, 24], says: [["Gusset", "South: Fold 2"]] },
    { at: [9, 19], says: [["Healing house", "Tired teams, come in."]] },
    { at: [20, 19], says: [["Shop", "Nothing here will blow away."]] },
    { at: [7, 9], says: [["Kitestring Tower", "Closed until it stops moving."]] },
    { at: [26, 8], says: [["Kite loft", "Gym leader: Twill. Look up."]] },
  ],
  kites: [
    [13, 2],
    [20, 3],
    [10, 4],
    [18, 9],
    [18, 15],
    [15, 17],
    [9, 14],
    [17, 21],
    [25, 21],
    [10, 23],
  ],
} satisfies ZoneFile;
