import type { ZoneFile } from "../zones";

/**
 * The north shore of Lake Watermark, between the Blind Fold and the road up to Fold 4. From its tip you
 * see two things you can't get to yet: the waterfall that runs down towards Fold 1, and a Minnarch at the
 * edge of the view, behind rocks. The only way in is a whirlpool too far out to see from the shore. It
 * will also lead down to Watermark Deep.
 *
 * A raft can go over the fall. The stream below runs down into Fold 1, so nobody is stranded without
 * Climb, which is the only way back up.
 */
export default {
  name: "Lake Watermark",
  kind: "outside",
  grid: `
TTTT##########################TTXXTTTTTT
TTTT##########################T.pp.TTTTT
TTTT##########################T.pp.TTTTT
TTTT##############M###########T.pp.TTTTT
TTTT..f......S......f...T....f..pp..TTTT
TTT..T......,,,,.....f.....T...Sppf.TTTT
TTTT....f..,,,,,,,......f.....T.pp.TTTTT
TTT..T...,,,,,,,,,,,.........f..pp..TTTT
TTTT...,,,,,,,,,,,,,,,,,......,,pp.f.TTT
TTT.,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,.TTT
TTT~~~~~,,,,,,,,,,,,,,,,,,,,,~~~~~~~~TTT
TT~~~~~~~~~~,,,,,,,,,,~~~~~~~~~~~~~~~~TT
T~~~~~~~~~~~~~,,,,,,~~~~~~~~~~~~~~~~~~~T
~~~~~~~~~~~~~~~,,,~~~~~~~~~~~~~~~~~~~~~~
~~~~~~~~~~~~~~~~~~~~~~~r~~~~~~~~~~~~~~~~
#############YY#~~r~~rr~rr~~~~~~~~~~~~~~
#############YY#~~~~r~~~~~r~~~~~~~~~~~~~
#############YY#~~~~r~~~~~~r~~~~~~~~~~~~
TTTTTTTT..T..~~#~~~r~~~~~~~r~~~~~~~~~~~~
TTTT..TT...T.~~#~~~~r~~~~~r~~r~~~~~~~~~~
TTT.f...T....~~#~~~~r~~~~~~r~~~~~~~~~~~~
TTTT..T....f.~~#~~~~~r~~~~~r~~~~~~~~~~~~
TTTTT...T...~~~#~~~~~~r~~~~~r~~~~~~~~~~~
TTTT..f..T..~~.#~~~~~~~r~~~~r~~~~~~~~~~~
TTTTT..T....~~.#~~~~~~~~rr~~r~~~~~~~~~~~
TTT..T...f.~~~.#~~~~~~~~~~r@~~~~~~~~~~~~
TTTT....T..~~..#~~~~~~~~~~~~~~~~~~~~~~~~
TTTTT.T....~~f.#~~~~~~~~~~~~~~~~~~~~~~~~
TTTTT...f.~~~.T#########################
TTTTTT..T~~~~.T#########################
TTTTT.f.~~~~.TTTTTTTTTTTTTTTTTTTTTTTTTTT
TTTTTTTTT~~~~TTTTTTTTTTTTTTTTTTTTTTTTTTT
TTTTTTTTT~~~~TTTTTTTTTTTTTTTTTTTTTTTTTTT`,
  joins: [{ side: "down", to: "fold1", by: -35 }],
  ways: {
    cave: { at: [18, 3], to: "kitestring/lake" },
    fold4: { at: [32, 0], to: "fold4/lake", front: [32, 1] },
    fold42: { at: [33, 0], to: "fold4/lake2", front: [33, 1] },
  },
  people: {
    minnarch: {
      at: [21, 17],
      who: "minnarch",
      dir: "left",
      swims: true,
      moves: { turn: ["left", "right"] },
      says: [["The golden Minnarch looks", "at you, then swims on."]],
    },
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
  signs: [
    { at: [13, 4], says: [["Lake Watermark", "You’ll need a raft from here."]] },
    { at: [31, 5], says: [["North: Fold 4", "and the day care"]] },
  ],
  wild: { rod: [{ who: "minnet", levels: [7, 10], chance: 100 }] },
} satisfies ZoneFile;
