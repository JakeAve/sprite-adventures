import type { Step } from "../story";
import type { Spot, ZoneFile } from "../zones";

const BADGE: Step[] = [
  {
    do: "say",
    says: [
      ["Oh! That was lovely. Sorry.", "I meant to say well done."],
      ["Take the Lockwheel Badge.", "It’s iron. Nothing’s as good."],
    ],
  },
  { do: "badge", flag: "badge-3" },
];

/**
 * The wrestling hall. From the bottom: the lobby, Marta's mat, two more mats with a bare way between
 * them, then Sam.
 *
 * Crossing a mat is a match, and you may walk round one, as the guide in the lobby says. So a trainer
 * watches only mats. Marta's fills the only way, so nobody gets past her. Nils and Piet can both be
 * missed. Keep the tiles beside Sam, and the one below the tile in front, solid: a leader sees four
 * tiles ahead. Nobody in here heals you.
 *
 * A wall between floors is two rows deep. A third row would draw as a dark hole.
 */
export default {
  name: "Wrestling hall",
  kind: "inside",
  room: "gym",
  grid: `
###a###oo###a###
################
#b.l..y.y...l.b#
#..............#
#.....ttt......#
#..............#
###..###########
###..###########
#l............l#
#..............#
#..............#
#xxxx.#.##.xxxx#
#xxxx##.###xxxx#
#..............#
#..............#
##########..####
##########..####
#l............l#
######.xxxx#####
#######xxxx#####
#by.l......l.yb#
#..............#
#..............#
#tt..........tt#
#######mm#######`,
  ways: {
    out: { at: [7, 24], to: "cardstoke/gym" },
    out2: { at: [8, 24], to: "cardstoke/gym" },
  },
  people: {
    guide: {
      at: [5, 22],
      who: "elder",
      dir: "right",
      says: [
        ["Cross a mat and it’s a match.", "That’s the only rule."],
        ["Nobody ever said you can’t", "walk round one. Well, I did."],
      ],
    },
    marta: {
      at: [6, 18],
      who: "martial-artist",
      dir: "right",
      says: [["You may cross my mat. Wipe", "your feet, please."]],
      trainer: {
        id: "cardstoke-gym-marta",
        name: "Marta",
        skill: "able",
        says: [["Nobody gets round this mat.", "I measured it. Battle!"]],
        team: [
          { who: "scrappup", level: 13 },
          { who: "lopdust", level: 12 },
        ],
        wins: [{ do: "say", says: [["Flat on my back. The ceiling", "needs a dusting."]] }],
      },
    },
    nils: {
      at: [5, 11],
      who: "boxer",
      dir: "left",
      says: [["There’s a way between the", "mats. I’m too wide for it."]],
      trainer: {
        id: "cardstoke-gym-nils",
        name: "Nils",
        skill: "able",
        says: [["Left foot on the mat! That", "counts. Both feet count."]],
        team: [
          { who: "tinpan", level: 11 },
          { who: "scrappup", level: 12 },
        ],
        wins: [{ do: "say", says: [["Ow. Good match. Ow."]] }],
      },
    },
    piet: {
      at: [10, 11],
      who: "sailor",
      dir: "right",
      says: [["Two weeks on a stuck barge.", "I got very good at sitting."]],
      trainer: {
        id: "cardstoke-gym-piet",
        name: "Piet",
        skill: "able",
        says: [["My barge moves again, but I’m", "not moving. Battle!"]],
        team: [{ who: "lopdust", level: 14 }],
        wins: [{ do: "say", says: [["Unloaded! In one go!"]] }],
      },
    },
    sam: {
      at: [7, 2],
      who: "wrestler",
      dir: "down",
      says: [["Oh no. Your team’s worn out.", "Rest first. Please."]],
      talks: [
        { if: { not: ["badge-3"] }, do: BADGE },
        { says: [["There’s a boulder outside", "the south gate. Be gentle."]] },
      ],
      trainer: {
        id: "cardstoke-sam",
        name: "Sam",
        skill: "new",
        says: [
          ["You came! I can feel my arms", "again. Most of them."],
          ["I’ll be gentle. Sorry if I", "forget. Ready?"],
        ],
        team: [
          { who: "scrappup", level: 13 },
          { who: "sumole", level: 12 },
        ],
        wins: BADGE,
      },
    },
  },
  signs: [
    { at: [1, 2], says: [["“How to Say Sorry in Forty", "Languages.” Well thumbed."]] },
    { at: [14, 2], says: [["Cups, all for second place.", "Sam lets people win."]] },
    { at: [1, 20], says: [["“Holds, Locks and Hugs.”", "The last part is longest."]] },
    { at: [14, 20], says: [["Rolled towels, sorted by how", "sorry they look."]] },
    ...[6, 7, 8].map((x) => ({
      at: [x, 4] as Spot,
      says: [["A jug of water and a plate", "of buns. Bill was here."]],
    })),
    ...[1, 2, 13, 14].map((x) => ({
      at: [x, 23] as Spot,
      says: [["A bench. It has been sat on", "by very large people."]],
    })),
  ],
} satisfies ZoneFile;
