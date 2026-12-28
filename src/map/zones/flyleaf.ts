import { VISIT, WAITING } from "../story";
import type { ZoneFile } from "../zones";

/**
 * The first town, around a cove that opens to the sea.
 *
 * Closed for now: the trees down the east side open to Fold 14, and the water along the south edge
 * goes on to Fold 9. To open one, edit both files.
 */
export default {
  name: "Flyleaf",
  kind: "outside",
  sea: ["down"],
  grid: `
TTTTTTTTTTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTTTTTTTTTTTT
TT..........2222222.......TT
TT..11111.T.2222222..T....TT
TT..11111...2222222.....T.TT
TT..HoHoH...HoHHHoH.f..f..TT
TT..HoDoH...HoHDHoH.......TT
TT....p........p..........TT
TT....ppp...L..p....33333.TT
TT.BBBB.ppppppppppp.33333.TT
TT.Bfff.ppppppppppp.HoHoH.TT
TT.Bfff.ppL......pp.HoDoH.TT
TT.BBBB.pf..f.f.LppS..p...TT
TT.S....ppf......pppppppp.TT
pppppppppp.......pppppppp.TT
pppppppppp..~~~~.pp.11111.TT
...........~~~~~~.p.11111.TT
TT.........~~~~~~.p.HoHoHfTT
TT..T...f..~~~~~~~p.HoDoH.TT
TT........~~~~~~~~pL..p...TT
TT.f...T..~~~~~~~~ppppppp.TT
TT........~~~~~~~~........TT
~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~`,
  joins: [{ side: "left", to: "fold1", by: 6 }],
  ways: {
    home: { at: [6, 6], to: "flyleaf-home/out" },
    lab: { at: [15, 6], to: "flyleaf-lab/out" },
    healing: { at: [22, 11], to: "flyleaf-healing/out", emblem: "healing" },
    rival: { at: [22, 18], to: "flyleaf-rival/out" },
  },
  people: {
    elder: {
      at: [13, 14],
      who: "elder",
      dir: "down",
      says: [["This cove opens onto", "the sea."], ["I could watch it all day."]],
      talks: [{ if: VISIT, says: [["Going far? Say goodbye at", "home first."]] }],
    },
    child: {
      at: [5, 10],
      who: "child",
      dir: "down",
      says: [["You can walk on the", "flowers. They don’t mind."]],
      moves: { wander: 1 },
    },
  },
  scenes: {
    // Every way out of town, on foot and by water.
    edge: {
      if: WAITING,
      at: [
        [0, 14],
        [0, 15],
        [0, 16],
        [0, 22],
        [0, 23],
        [0, 24],
        [0, 25],
      ],
      do: [
        {
          do: "say",
          says: [
            ["It isn’t safe out there", "without a creature."],
            ["Professor Linen can help. The", "lab has the blue roof."],
          ],
        },
        { do: "walk", who: "hero", to: [2, 15] },
      ],
    },
  },
  signs: [
    { at: [3, 13], says: [["Flyleaf"], ["West: Fold 1"]] },
    { at: [19, 12], says: [["Healing house", "The door is to the right."]] },
  ],
} satisfies ZoneFile;
