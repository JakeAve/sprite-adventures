import type { ZoneFile } from "../zones";

/**
 * A cave from Fold 2 through the hill to Lake Watermark. It keeps the id of the tower it replaced.
 *
 * It is unlit all the way: all `gloom` and no `dark`, so anyone can feel their way about without
 * Light. The way to the egg goes up through the gap in row 16, through the hall and round to the left.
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
    out: { at: [11, 31], to: "fold2/blindfold" },
    lake: { at: [25, 3], to: "lake/cave" },
  },
  gloom: [[0, 0, 32, 32]],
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
              says: [["Hear that? An egg sneezed.", "It’s up past the gap."]],
            },
          ],
        },
        {
          if: { not: ["dust-egg"] },
          says: [
            ["That egg sneezes. I’ve said", "“bless you” forty times."],
            ["Go up through the gap, then", "round to the left. Feel along."],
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
  signs: [{ at: [10, 28], says: [["The Blind Fold", "Dark all the way. Mind out."]] }],
  wild: {
    cave: [
      { who: "cobblet", levels: [4, 6], chance: 35 },
      { who: "flitmouse", levels: [4, 6], chance: 35 },
      { who: "webwick", levels: [4, 6], chance: 20 },
      { who: "dewmite", levels: [4, 6], chance: 10 },
    ],
  },
} satisfies ZoneFile;
