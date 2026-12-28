import type { ZoneFile } from "../zones";

/**
 * A cave from Gusset through the hill to Lake Watermark. It keeps the id of the tower it replaced.
 *
 * By the mouth it is light. The front is only gloomy, so anyone can feel their way about in it. From
 * the gap in row 16 on it is dark, which turns you back without Light, right where you can see the egg
 * over the rocks. The way round to it goes up through the hall.
 */
export default {
  name: "The Blind Fold",
  kind: "cave",
  grid: `
################################
################################
################################
#########################M######
######...###############...#####
#####......###....#####.....####
####..r...............#.....####
####....#.....r..............###
#####...###.......##....r...####
######...####...######.....#####
#####....#####...#######..######
#####...#####....###############
####.....####...################
####.....###...#################
####.....#...###################
#####....#..####################
#####rrrr#.#####################
####........####################
###..........#########...#######
###...........#######.....######
####...####....#####......######
#####.######....####...r.#######
############.....###....########
######...####...........########
#####.....####.........#########
#####..r...###...####..#########
######.........######..#########
#######...##...#######...#######
##########S...########...#######
##########...###################
###########..###################
###########m####################`,
  ways: {
    out: { at: [11, 31], to: "gusset/tower" },
    lake: { at: [25, 3], to: "lake/cave" },
  },
  dark: [[0, 0, 32, 17]],
  gloom: [[0, 17, 32, 10]],
  glow: [
    [7, 14],
    [25, 4],
  ],
  people: {
    sweeper: {
      at: [5, 18],
      who: "veteran-man",
      dir: "up",
      says: [["I’ve swept here for a week.", "There’s more dust than ever."]],
      talks: [
        {
          if: { not: ["tower-disc"] },
          do: [
            {
              do: "say",
              says: [
                ["I came to sweep. It’s a cave.", "It’s all dust, right down."],
                ["You have my move. My arms", "are done with it."],
              ],
            },
            { do: "give", item: "broom-swat-disc", flag: "tower-disc" },
            {
              do: "say",
              says: [["See that egg past the rocks?", "It’s too dark to get to."]],
            },
          ],
        },
        {
          if: { not: ["dust-egg"] },
          says: [
            ["That egg sneezes. I’ve said", "“bless you” forty times."],
            ["The way round is through the", "gap. You’d need a light."],
          ],
        },
      ],
    },
    nest: {
      at: [7, 14],
      who: "nest",
      dir: "down",
      thing: true,
      if: { not: ["dust-egg"] },
      says: [],
      talks: [
        {
          do: [
            { do: "say", says: [["An egg, in a nest of dust."], ["It sneezed."]] },
            { do: "egg", species: "dustkit", flag: "dust-egg" },
            { do: "leave", who: "nest" },
          ],
        },
      ],
    },
  },
  signs: [{ at: [10, 28], says: [["The Blind Fold", "It gets dark. Then darker."]] }],
  wild: {
    cave: [
      { who: "cobblet", levels: [4, 6], chance: 35 },
      { who: "flitmouse", levels: [4, 6], chance: 35 },
      { who: "webwick", levels: [4, 6], chance: 20 },
      { who: "dewmite", levels: [4, 6], chance: 10 },
    ],
  },
} satisfies ZoneFile;
