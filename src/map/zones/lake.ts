import type { ZoneFile } from "../zones";

/**
 * The north shore of Lake Watermark, at the far end of the Blind Fold. For now the shore is all there
 * is, with water around it. The whirlpool will lead down to Watermark Deep.
 */
export default {
  name: "Lake Watermark",
  kind: "outside",
  grid: `
TTTT################################TTTT
TTTT################################TTTT
TTTT################################TTTT
TTTT##############M#################TTTT
TTTT..f......S......f...T....f..T...TTTT
TTT..T......,,,,.....f.....T......f.TTTT
TTTT....f..,,,,,,,......f.....T....TTTTT
TTT..T...,,,,,,,,,,,.........f...T..TTTT
TTTT...,,,,,,,,,,,,,,,,,......,,,..f.TTT
TTT.,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,.TTT
TTT~~~~~,,,,,,,,,,,,,,,,,,,,,~~~~~~~~TTT
TT~~~~~~~~~~,,,,,,,,,,~~~~~~~~~~~~~~~~TT
T~~~~~~~~~~~~~,,,,,,~~~~~~~~~~~~~~~~~~~T
~~~~~~~~~~~~~~~,,,~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~@~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~`,
  ways: { cave: { at: [18, 3], to: "kitestring/lake" } },
  people: {
    carrier: {
      at: [16, 13],
      who: "egg-carrier",
      dir: "down",
      thing: true,
      if: { not: ["egg-carrier"] },
      says: [],
      talks: [
        {
          do: [
            {
              do: "say",
              says: [["A warm, padded bag. It has", "six pockets, all egg-shaped."]],
            },
            { do: "give", item: "egg-carrier", flag: "egg-carrier" },
            { do: "say", says: [["Eggs in your team now hatch", "in half the steps."]] },
            { do: "leave", who: "carrier" },
          ],
        },
      ],
    },
  },
  signs: [{ at: [13, 4], says: [["Lake Watermark", "You’ll need a raft from here."]] }],
  wild: { rod: [{ who: "minnet", levels: [7, 10], chance: 100 }] },
} satisfies ZoneFile;
