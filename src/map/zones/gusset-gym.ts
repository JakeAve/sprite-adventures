import type { ZoneFile } from "../zones";

/**
 * The jar house, floor 1. It is dark, but the lightning bugs shine. Each wall has three gaps with one,
 * two or three bugs in them. Only the gap with one goes on, then the one with two, then three. The
 * others are a step deep.
 *
 * Fern and Jude each watch the tile where you come through a wall, so nobody gets past.
 */
export default {
  name: "Jar house",
  kind: "inside",
  room: "gym",
  grid: `
#####a###a#####
###############
#######u#######
###.###.###.###
#y...........y#
#.............#
#.............#
###.###########
###.###########
###.###.###.###
#l...........l#
#.............#
#.............#
###########.###
###########.###
###.###.###.###
#y...........y#
#.............#
#.............#
#######m#######`,
  ways: {
    out: { at: [7, 19], to: "gusset/gym" },
    stairs: { at: [7, 2], to: "gusset-loft/stairs", front: [7, 3] },
  },
  people: {
    guide: {
      at: [6, 18],
      who: "elder",
      dir: "right",
      says: [
        ["Mind your toes. Glim keeps it", "dark so the bugs will shine."],
        ["Go through by one bug. Then", "by two bugs, then by three."],
        ["Any other way, you’ll meet", "a wall. I’ve met them all."],
      ],
    },
    fern: {
      at: [9, 12],
      who: "netter",
      dir: "right",
      says: [["That was one bug. Look for", "two of them next."]],
      trainer: {
        id: "gusset-gym-fern",
        name: "Fern",
        skill: "new",
        says: [["Got one! Oh. You’re not a", "bug. Battle me anyway!"]],
        team: [
          { who: "inchlet", level: 4 },
          { who: "inchlet", level: 4 },
        ],
        wins: [{ do: "say", says: [["My net has a hole in it.", "You came right through."]] }],
      },
    },
    jude: {
      at: [5, 6],
      who: "sailor",
      dir: "left",
      says: [["Three bugs mark the stairs.", "I use them like stars."]],
      trainer: {
        id: "gusset-gym-jude",
        name: "Jude",
        skill: "new",
        says: [["Who’s there? A ship? You", "need a light, ship! Battle!"]],
        team: [{ who: "zapkin", level: 5 }],
        wins: [{ do: "say", says: [["Sunk! And I never even saw", "what hit me."]] }],
      },
    },
  },
  gloom: [[0, 0, 15, 20]],
  bugs: [
    [3, 15, 3],
    [7, 15, 2],
    [11, 15, 1],
    [3, 9, 2],
    [7, 9, 1],
    [11, 9, 3],
    [3, 3, 1],
    [7, 3, 3],
    [11, 3, 2],
  ],
} satisfies ZoneFile;
