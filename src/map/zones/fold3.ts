import type { ZoneFile } from "../zones";

const HALT = [
  ["Halt! No badge, no Fold 3.", "The rule is older than me."],
  ["I’m twenty-six. Try the kite", "loft in Gusset."],
];

/**
 * The long road north from Gusset to Pinhole Cave, past a pond.
 *
 * The guard stands in the only gap in the fence in row 62. The scene covers that whole gap, so keep the
 * two the same width.
 *
 * Ned and Iris each watch all of a gap in the cliffs, so nobody gets past them. Keep the gaps that
 * narrow. The camper comes right before Iris, for a rest.
 *
 * Closed for now: the cliff at the top, row 3, column 11, becomes the mouth of Pinhole Cave. The top sign
 * says it is closed, so change that too.
 *
 * The ledges in rows 15 and 37 hop south, towards home. Each has a way round for walking back.
 */
export default {
  name: "Fold 3",
  kind: "outside",
  grid: `
TT####################TT
TT####################TT
TT####################TT
TT####################TT
TT.......S.pp.....f...TT
TT.f.......pp.........TT
TT.........ppp...ww...TT
TT...ww.....ppp.wwww..TT
TT..wwww....ppp.wwww..TT
TT..wwwww...ppp..ww...TT
TT..wwwww...ppp.....T.TT
TT...www...ppp........TT
TT........ppp....f....TT
TT.T.....ppp..........TT
TT......ppp......T....TT
#####.pppp####vvv#######
#####.pppp####...#######
TT....pppp............TT
TT...pppp.......www...TT
TT..pppp.......wwwww..TT
TT..pppp..L....wwwww..TT
TT..ppppp.....T.www...TT
TT...ppppp.......f....TT
TT.f..pppppp..........TT
TT.......ppppp........TT
TT.ww......pppp..~~~..TT
TT.www......ppp.~~~~~.TT
TT.wwww.....ppp.~~~~~.TT
TT.wwww....ppp.~~~~~~.TT
TT..www....ppp.~~~~~~.TT
TT.........ppp.~~~~~..TT
TT....f...pppp..~~~...TT
TT........ppp.........TT
TT.T.....ppp.....f....TT
TT......ppp.......T...TT
TT.....ppp............TT
TT....ppp.............TT
#####ppp.####vvvv#######
#####ppp.####....#######
TT..ppp...............TT
TT..ppp........wwww...TT
TT...ppp......wwwwww..TT
TT...pppp.....wwwwww..TT
TT.T..pppp.....wwww...TT
TT......pppp..........TT
TT.f.....pppp....T....TT
TT.........ppp........TT
TT..ww......ppp.......TT
TT.wwww......pp...f...TT
TT.wwwww.....ppp......TT
TT.wwwww......pp......TT
TT..www.......pp..ww..TT
TT...........ppp.wwww.TT
TT....T......pp..wwww.TT
TT..........ppp...ww..TT
TT..f.......pp........TT
TT..........pp....f...TT
TTT.........pp......T.TT
TTT........ppp.......TTT
TTTT.......pp.......TTTT
TTTTT......pp......TTTTT
TTTTTT.....pp....TTTTTTT
TTTTTTBBBB.ppBBBBTTTTTTT
TTTTTT.....pp....TTTTTTT
TTTTTT.L...pp.S..TTTTTTT
TTTTTTT....pp...TTTTTTTT
TTTTTTTT...pp..TTTTTTTTT
TTTTTTTTTT.pp.TTTTTTTTTT
TTTTTTTTTTTppTTTTTTTTTTT
TTTTTTTTTTTppTTTTTTTTTTT
TTTTTTTTTTTppTTTTTTTTTTT
TTTTTTTTTTTppTTTTTTTTTTT`,
  joins: [{ side: "down", to: "gusset", by: -6 }],
  people: {
    guard: {
      at: [10, 62],
      who: "gate-guard",
      dir: "down",
      says: [["A badge! Go on through. I’ll", "practice my “Halt!”"]],
      talks: [{ if: { not: ["badge-1"] }, says: HALT }],
    },
    ned: {
      at: [8, 38],
      who: "youngster",
      dir: "left",
      says: [["The other half can wait", "until my legs agree to it."]],
      trainer: {
        id: "fold3-ned",
        name: "Ned",
        skill: "able",
        says: [["I’ve walked half this road.", "You can carry me, or battle!"]],
        team: [
          { who: "nibbin", level: 8 },
          { who: "inchlet", level: 7 },
        ],
      },
    },
    kit: {
      at: [14, 29],
      who: "bird-keeper",
      dir: "left",
      says: [["It’s brought me a leaf now.", "I think that means sorry."]],
      trainer: {
        id: "fold3-kit",
        name: "Kit",
        skill: "able",
        says: [["I taught my bird to fetch.", "Today it fetched you."]],
        team: [{ who: "pomlet", level: 8 }],
      },
    },
    camper: {
      at: [8, 20],
      who: "camper",
      dir: "left",
      says: [],
      talks: [
        {
          do: [
            {
              do: "say",
              says: [
                ["My tent blew away. I camp", "where it would have been."],
                ["The soup stayed. Sit down,", "and your team can have mine."],
              ],
            },
            { do: "heal", at: [7, 20] },
          ],
        },
      ],
    },
    iris: {
      at: [5, 16],
      who: "picnicker",
      dir: "right",
      says: [["I’ll draw the next line", "somewhere quieter."]],
      trainer: {
        id: "fold3-iris",
        name: "Iris",
        skill: "able",
        says: [["I drew a line here with a", "stick. You’re standing on it."]],
        team: [
          { who: "nibbin", level: 9 },
          { who: "nibbin", level: 8 },
        ],
      },
    },
    vera: {
      at: [15, 9],
      who: "cyclist",
      dir: "left",
      says: [["Now my lamp is sulking. So", "is the bike, I think."]],
      trainer: {
        id: "fold3-vera",
        name: "Vera",
        skill: "able",
        says: [["Zapkin runs my bike lamp.", "It also bites. Battle!"]],
        team: [{ who: "zapkin", level: 8 }],
      },
    },
  },
  scenes: {
    // Every tile of the gap, his own too.
    guard: {
      if: { not: ["badge-1"] },
      at: [
        [10, 62],
        [11, 62],
        [12, 62],
      ],
      do: [
        { do: "turn", who: "guard", to: "hero" },
        { do: "turn", who: "hero", to: "guard" },
        { do: "say", says: HALT },
        { do: "walk", who: "hero", to: [11, 64] },
        { do: "turn", who: "guard", to: "down" },
      ],
    },
  },
  items: {
    "fold3-behind-grass": [21, 41, "bandage"],
    "fold3-behind-pond": [21, 28, "capsule"],
    "fold3-under-cliff": [2, 8, "tea-bag"],
  },
  signs: [
    {
      at: [9, 4],
      says: [["Fold 3", "North: Pinhole Cave"], ["The cave is closed for now."]],
    },
    { at: [14, 64], says: [["Fold 3", "South: Gusset"]] },
  ],
  wild: {
    grass: [
      { who: "zapkin", levels: [7, 10], chance: 20 },
      { who: "hoardle", levels: [7, 10], chance: 20 },
      { who: "pommartin", levels: [7, 10], chance: 60, when: ["morning"] },
      { who: "puffseed", levels: [7, 10], chance: 25, when: ["day"] },
      { who: "galeclock", levels: [7, 10], chance: 15, when: ["day"] },
      { who: "quiltwing", levels: [7, 10], chance: 20, when: ["day"] },
      { who: "webwick", levels: [7, 10], chance: 60, when: ["night"] },
    ],
    rod: [{ who: "minnet", levels: [6, 9], chance: 100 }],
  },
} satisfies ZoneFile;
