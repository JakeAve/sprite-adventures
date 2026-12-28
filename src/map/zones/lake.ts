import type { ZoneFile } from "../zones";

/**
 * The north shore of Lake Watermark, at the far end of the Blind Fold. From its tip you see two things
 * you can't get to yet: the waterfall that runs down towards Fold 1, and a Minnarch behind a
 * whirlpool. The whirlpool will also lead down to Watermark Deep.
 *
 * The rocks at the foot of the fall keep a raft from going over. Take them out once the stream below
 * leads on to Fold 1; until then nobody could get back.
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
  ways: { cave: { at: [18, 3], to: "kitestring/lake" } },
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
  signs: [{ at: [13, 4], says: [["Lake Watermark", "You’ll need a raft from here."]] }],
  wild: { rod: [{ who: "minnet", levels: [7, 10], chance: 100 }] },
} satisfies ZoneFile;
