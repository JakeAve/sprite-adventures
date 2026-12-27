import type { ZoneFile } from "../zones";

/**
 * The cave between Fold 3 and Waxham. The pale patches are daylight from the holes in the roof.
 *
 * Gus watches all of the gap in column 28, so nobody gets past him. Keep it that narrow, and keep the
 * pool on this side of it. The way through needs no ability; only the side cave does.
 *
 * Closed for now: the wall at the bottom, row 31, column 33, becomes the way out to Waxham. The sign
 * beside it says it is closed, so change that too.
 */
export default {
  name: "Pinhole Cave",
  kind: "cave",
  grid: `
########################################
########################################
########################################
########################################
####################M###################
###################...##################
#################.....S#########...#####
#######.....###.....,...#######.....####
#####......r.......,,,....####.......###
####................,.....####..,,,..###
####..,,,..................##..,,,,,..##
###..,,,,,.........~~~..........,,,...##
###..,,,,,.......~~~~~~~..............##
###..,,,,,......~~~~~~~~~.............##
####..,,,.......~~~~~~~~~...........r.##
####............~~~~~~~~~............###
#####............~~~~~~~...###.......###
#####.......#......~~~....#####.....####
#####....####r...........r#####....#####
#####....######.........#######....#####
#####....########.....#########....#####
#####........##################....#####
#####...........###############....#####
####r............####...######.....#####
###....,,,...............###.........###
###...,,,,,...............#....,,,....##
###....,,,...............##...,,,,,...##
####..........r..####...###.r..,,,....##
#####...........############.........###
#######...S..#################.S...#####
#######...######################...#####
########m###############################`,
  ways: {
    out: { at: [8, 31], to: "fold3/pinhole" },
    dark: { at: [20, 4], to: "pinholedark/out" },
  },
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
        ["For Waxham, go past the pool", "and keep to the light."],
      ],
    },
    { at: [22, 6], says: [["No pinholes past here.", "Bring a light."]] },
    { at: [31, 29], says: [["Waxham is this way.", "It’s closed for now."]] },
  ],
  wild: {
    cave: [
      { who: "cobblet", levels: [8, 10], chance: 100, when: ["morning", "day"] },
      { who: "cobblet", levels: [8, 10], chance: 50, when: ["night"] },
      { who: "flitmouse", levels: [8, 10], chance: 50, when: ["night"] },
    ],
    rod: [{ who: "minnet", levels: [7, 10], chance: 100 }],
  },
} satisfies ZoneFile;
