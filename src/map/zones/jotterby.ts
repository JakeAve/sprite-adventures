import { VISIT } from "../story";
import type { ZoneFile } from "../zones";

/**
 * A crooked fishing village on a small bay. The path at the top goes up to Fold 2.
 */
export default {
  name: "Jotterby",
  kind: "outside",
  sea: ["down"],
  grid: `
TTTTTTTTppTTTTTTTTTTTTTTTTTT
TTTTTTTTppTTTTTTTTTTTTTTTTTT
TT.T...SppL..f...TT..T....TT
TT......pp..11111..T.....fTT
TT.3333.ppf.11111.....T...TT
TT.3333.pp..11111.f.......TT
TT.HooH.ppp.HoHoH..33333..TT
TTfHooHS.pp.HoDoHL.33333.fTT
TT.......pp...pS...33333..TT
TT.BBBB..pppppp....HoHoH..TT
TT.ffff..ppppppp.f.HoDoH.TTT
TT.BBBB..f..ppppp.L..p.S.TTT
TT......L...pppppppppppppppp
TT...T.....ppppppppppppppppp
TT.2222...pppp..fT...L..S.TT
TT.2222..pppp.,,,,,,,..f..TT
TT.HHHH.Lpp,,,~~~~~~~,,..TTT
TTfHoDHS,pp,,~~~~~L,~~~,..TT
TT.,,ppppp,=======,,~~~~,,TT
TT,,,,,,,,~~~~~~~~,,,~~~~,TT
~~~,,,~~~~~~r~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~r~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~`,
  joins: [
    { side: "right", to: "fold1", by: 4 },
    { side: "up", to: "fold2", by: 2 },
  ],
  ways: {
    healing: { at: [21, 10], to: "jotterby-healing/out", emblem: "healing" },
    shop: { at: [14, 7], to: "jotterby-shop/out", emblem: "shop" },
    angler: { at: [5, 17], to: "jotterby-angler/out" },
  },
  people: {
    mender: {
      at: [7, 10],
      who: "veteran-man",
      dir: "left",
      says: [
        ["I mend the nets. A net is", "mostly holes, you know."],
        ["My job is choosing which", "ones to keep."],
      ],
    },
    child: {
      at: [13, 12],
      who: "child",
      dir: "down",
      says: [["Nothing here is straight.", "The builder chased a gull."]],
      talks: [
        {
          if: VISIT,
          says: [
            ["My dad works nights. I", "save him my best stories."],
            ["Visit home when you can."],
          ],
        },
      ],
      moves: { wander: 2 },
    },
    sailor: {
      at: [19, 17],
      who: "sailor",
      dir: "down",
      says: [
        ["This jetty was going to", "cross the whole bay."],
        ["We ran out of planks here,", "so we called it finished."],
      ],
      talks: [{ if: VISIT, says: [["A map saved me once. It", "showed me the way home."]] }],
    },
  },
  signs: [
    { at: [7, 2], says: [["Jotterby", "North: Fold 2"]] },
    { at: [24, 14], says: [["Jotterby", "East: Fold 1"]] },
    { at: [23, 11], says: [["Healing house", "Tired teams, come in."]] },
    { at: [15, 8], says: [["Shop", "Capsules, bandages and tea"]] },
    { at: [7, 7], says: [["Net shed. The door is around", "the back. Don’t ask."]] },
    { at: [7, 17], says: [["Angler’s hut", "Come in. Nothing’s biting."]] },
  ],
  wild: { rod: [{ who: "minnet", levels: [3, 6], chance: 100 }] },
} satisfies ZoneFile;
