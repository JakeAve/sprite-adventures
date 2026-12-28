import type { ZoneFile } from "../zones";

/**
 * The north shore of Lake Watermark, between the Blind Fold and the road up to Fold 4. From its tip you
 * see two things you can't get to yet: the waterfall that runs down towards Fold 1, and a Minnarch
 * behind a whirlpool. The whirlpool will also lead down to Watermark Deep.
 *
 * The rocks at the foot of the fall keep a raft from going over. Take them out once the stream below
 * leads on to Fold 1; until then nobody could get back.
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
~~~~~~~~~~~~~~~~~~~r~~~~~~~~~~~~~~~~~~~~
#############YY#~~r~@~~~~~~~~~~~~~~~~~~~
#############YY#~~~r~~~~~~~~~~~~~~~~~~~~
#############YY#~~~~~~~~~~~~~~~~~~~~~~~~
TTTTTTTT..T..rr#~~~~~~~~~~~~~~~~~~~~~~~~
TTTT..TT...T.~~#~~~~~~~~~~~~~~~~~~~~~~~~
TTT.f...T....~~#~~~~~~~~~~~~~~~~~~~~~~~~
TTTT..T....f.~~#~~~~~~~~~~~~~~~~~~~~~~~~
TTTTT...T...~~~#~~~~~~~~~~~~~~~~~~~~~~~~
TTTT..f..T..~~.#~~~~~~~~~~~~~~~~~~~~~~~~
TTTTT..T....~~.#~~~~~~~~~~~~~~~~~~~~~~~~
TTT..T...f.~~~.#~~~~~~~~~~~~~~~~~~~~~~~~
TTTT....T..~~..#~~~~~~~~~~~~~~~~~~~~~~~~
TTTTT.T....~~f.#~~~~~~~~~~~~~~~~~~~~~~~~
TTTT...T.f.~~..#~~~~~~~~~~~~~~~~~~~~~~~~
TTT.f.....~~~.T#~~~~~~~~~~~~~~~~~~~~~~~~
TTTT.T.T..~~.f.#~~~~~~~~~~~~~~~~~~~~~~~~
TTTTT....T~~...#~~~~~~~~~~~~~~~~~~~~~~~~
TTTT..f...~~.T.#~~~~~~~~~~~~~~~~~~~~~~~~
TTTTTTTTTT~~TTT#~~~~~~~~~~~~~~~~~~~~~~~~`,
  ways: {
    cave: { at: [18, 3], to: "kitestring/lake" },
    fold4: { at: [32, 0], to: "fold4/lake", front: [32, 1] },
    fold42: { at: [33, 0], to: "fold4/lake2", front: [33, 1] },
  },
  people: {
    minnarch: {
      at: [19, 15],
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
