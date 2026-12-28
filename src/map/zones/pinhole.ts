import type { ZoneFile } from "../zones";

/**
 * The cave between Fold 3 and Waxham. The pale patches are daylight from the holes in the roof.
 *
 * Gus watches all of the gap in column 28, so nobody gets past him. Keep it that narrow, and keep the
 * pool on this side of it. Past him, the last stretch to Waxham is dark, and so is
 * the side cave: both need Light. Both ends of that stretch are lit. In it is a maze, where a lost
 * Shusher watches the only way through.
 */
export default {
  name: "Pinhole Cave",
  kind: "cave",
  grid: `
########################################################
########################################################
########################################################
########################################################
####################M###################################
###################...##################################
#################.....S#########...#####################
#######.....###.....,...#######.....####################
#####......r.......,,,....####.......###################
####................,.....####..,,,..###################
####..,,,..................##..,,,,,..##################
###..,,,,,.........~~~..........,,,...##################
###..,,,,,.......~~~~~~~..............##################
###..,,,,,......~~~~~~~~~.............##################
####..,,,.......~~~~~~~~~...........r.##################
####............~~~~~~~~~............###################
#####............~~~~~~~...###S......###################
#####.......#......~~~....#####......r...............###
#####....####r...........r#####..................r...###
#####....######.........#########..################..###
#####....########.....###########..########.#######..###
#####........################......#####..........#..###
#####...........#############......#####..........#..###
####r............####...################..####..###.r###
###....,,,...............###############..####..###..###
###...,,,,,...............##############..####.......###
###....,,,...............#####...r........####r......###
####..........r..####...######............##############
#####...........############.........###################
#######...S..#################.S...#####################
#######...######################...#####################
########m########################m######################`,
  ways: {
    out: { at: [8, 31], to: "fold3/pinhole" },
    waxham: { at: [33, 31], to: "waxham/pinhole" },
    dark: { at: [20, 4], to: "pinholedark/out" },
  },
  dark: [[26, 17, 30, 11]],
  people: {
    moss: {
      at: [13, 8],
      who: "mystic",
      dir: "down",
      says: [["The rock says sorry. It was", "thinking of someone else."]],
      trainer: {
        id: "pinhole-moss",
        name: "Moss",
        skill: "able",
        says: [["Hush. I’m listening to a", "rock. It says you’ll lose."]],
        team: [{ who: "cobblet", level: 6 }],
      },
    },
    gus: {
      at: [28, 11],
      who: "hiker",
      dir: "down",
      says: [["You win. Now I’m wet, and", "I’m sad about it too."]],
      trainer: {
        id: "pinhole-gus",
        name: "Gus",
        skill: "new",
        says: [["I came in out of the rain.", "The roof has holes! Battle!"]],
        team: [{ who: "nibbin", level: 7 }],
      },
    },
    lost: {
      at: [43, 20],
      who: "grunt-bunches",
      dir: "down",
      says: [["Is this the way to the mill?", "I’ve asked that rock twice."]],
      trainer: {
        id: "pinhole-lost",
        name: "Four",
        skill: "new",
        says: [
          ["Who’s there? I’m not lost.", "I just can’t see. For days."],
          ["Don’t tell Officer Felt. He", "thinks I’m guarding the mill."],
        ],
        team: [
          { who: "nibbin", level: 8 },
          { who: "flitmouse", level: 8 },
        ],
      },
    },
  },
  items: {
    "pinhole-nook": [24, 25, "dried-plum"],
    "pinhole-past-gus": [33, 6, "fine-capsule"],
  },
  signs: [
    {
      at: [10, 29],
      says: [
        ["Pinhole Cave", "South: Fold 3"],
        ["For Waxham, go past the pool.", "Then you need a light."],
      ],
    },
    { at: [22, 6], says: [["No pinholes past here.", "Bring a light."]] },
    { at: [30, 16], says: [["No pinholes from here to", "Waxham. Bring a light."]] },
    { at: [31, 29], says: [["This way to Waxham.", "Mind the bright bit."]] },
  ],
  wild: {
    cave: [
      { who: "cobblet", levels: [6, 8], chance: 40 },
      { who: "flitmouse", levels: [6, 8], chance: 35 },
      { who: "webwick", levels: [6, 8], chance: 15 },
      { who: "zapkin", levels: [6, 8], chance: 10 },
    ],
    rod: [{ who: "minnet", levels: [7, 10], chance: 100 }],
  },
} satisfies ZoneFile;
