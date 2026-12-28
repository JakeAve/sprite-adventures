import type { ZoneFile } from "../zones";

/** The staging map: every obstacle in one small place, for building the controls. */
export default {
  name: "Staging map",
  kind: "outside",
  grid: `
TTTTTTTTTTTTTTTTTT##########
T........>.<...#TT##.~~.####
T........>.<...#TT##.~~.####
T........#.##E##TT###YY#####
T#####vvE.......TT###YY#####
T##M##....f1111....~~~~r~~~T
T..p.......1111....~~~~r~.~T
T..p.......HHHH....~~~~@~~~T
T..p......SHDoH....~~~~rrrrT
Tpppppppppppppppppp========X
T.f.............p..~~~~~~~~T
Twwwww..........p..~~~~~~~~T
Twwwww..........p..~~~~~~~~T
Twwwwww.........p...~~~~~~.T
Twwwwww.........p..........T
TTTCTTTBBBBBBBBBp.#####sss#T
T.....TBppppppppp.#...#sss#T
T.....TBpBBBBBBBp.O...#sss#T
T.....TBpppppppBp.#...#sss#T
TTRTTTTBBBBBBBpBp.#####sss#T
T.....TBpppppppBp......sss.T
T.....TBpBBBBBBBp..........T
T.....TBppppppppp..........T
TTTTTTTTTTTTTTTTXTTTTTTTTTTT`,
  ways: {
    door: { at: [12, 8], to: "room/mat" },
    cave: { at: [3, 5], to: "cave/mouth" },
    // With no next map yet, each edge leads to the other one.
    east: { at: [27, 9], to: "valley/south", front: [26, 9] },
    south: { at: [16, 23], to: "valley/east", front: [16, 22] },
  },
  people: {
    neighbour: {
      at: [7, 7],
      who: "grown-up",
      dir: "down",
      says: [["Hello again! Moved any", "boulders today?"]],
      talks: [
        {
          if: { not: ["neighbour-met"] },
          sets: "neighbour-met",
          says: [
            ["Hello! I don’t think", "we’ve met."],
            ["Boulders go back when", "you leave and return."],
          ],
        },
        {
          if: { time: ["night"] },
          says: [["Hello again! You’re out", "late."]],
        },
      ],
    },
    walker: {
      at: [10, 11],
      who: "elder",
      dir: "down",
      says: [["Round and round I go.", "Push past if I’m slow."]],
      moves: {
        path: [
          [14, 11],
          [14, 12],
          [10, 12],
        ],
      },
    },
    trainer: {
      at: [8, 13],
      who: "netter",
      dir: "right",
      says: [["Well, somebody got past.", "I’ll keep looking."]],
      trainer: {
        id: "valley-juno",
        name: "Juno",
        skill: "sharp",
        says: [["I look east all day.", "Nobody gets past me."]],
        team: [
          { who: "dewmite", level: 5 },
          { who: "puffseed", level: 5 },
          { who: "nibbin", level: 6 },
        ],
      },
    },
    child: {
      at: [16, 6],
      who: "child",
      dir: "down",
      says: [["I’m not lost. I’m", "wandering."]],
      moves: { wander: 1 },
    },
    "lamp-keeper": {
      at: [9, 6],
      who: "lamp-keeper",
      dir: "down",
      says: [["I only come out at", "night."]],
      if: { time: ["night"] },
    },
    gentleman: {
      at: [6, 6],
      who: "gentleman",
      dir: "down",
      says: [["I have a parcel for", "whoever walks to the cave."]],
      talks: [
        {
          if: { has: ["gentleman-parcel"] },
          says: [["I hope that parcel is", "still in one piece."]],
        },
      ],
    },
  },
  scenes: {
    parcel: {
      if: { not: ["gentleman-parcel"] },
      at: [[3, 8]],
      do: [
        { do: "turn", who: "hero", to: "gentleman" },
        { do: "say", says: [["Wait! You there!"]] },
        { do: "walk", who: "gentleman", to: "hero" },
        { do: "turn", who: "gentleman", to: "hero" },
        { do: "turn", who: "hero", to: "gentleman" },
        { do: "say", says: [["This parcel is for you."]] },
        { do: "give", item: "big-bandage", flag: "gentleman-parcel" },
        { do: "wait", ms: 300 },
        { do: "say", says: [["Take good care of it."]] },
        { do: "walk", who: "gentleman", to: [6, 6] },
        { do: "turn", who: "gentleman", to: "down" },
      ],
    },
  },
  items: {
    "valley-above-waterfall": [20, 1, "grand-capsule"],
    "valley-lake": [25, 6, "fine-capsule"],
    "valley-by-path": [13, 14, "bandage"],
    "valley-behind-boulder": [20, 16, "wake-up-bell"],
    "valley-behind-bush": [2, 17, "tea-bag"],
    "valley-behind-rock": [3, 21, "big-bandage"],
  },
  signs: [
    {
      at: [10, 8],
      says: [
        ["Cave to the west.", "Lake to the east."],
        ["The edges of this map", "lead to each other."],
      ],
    },
  ],
  wild: {
    grass: [
      { who: "nibbin", levels: [2, 4], chance: 40 },
      { who: "pomlet", levels: [2, 4], chance: 60, when: ["morning"] },
      { who: "inchlet", levels: [2, 4], chance: 40, when: ["day"] },
      { who: "puffseed", levels: [2, 3], chance: 20, when: ["day"] },
      { who: "dewmite", levels: [2, 4], chance: 60, when: ["night"] },
    ],
    water: [
      { who: "minnet", levels: [2, 3], chance: 80 },
      { who: "gulpet", levels: [2, 2], chance: 20 },
    ],
  },
} satisfies ZoneFile;
