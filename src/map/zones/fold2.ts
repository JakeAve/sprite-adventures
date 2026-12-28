import type { ZoneFile } from "../zones";

/**
 * The windy climb from Jotterby to Gusset, along cliffs above the sea.
 *
 * Poppy, Otis and Mabel each watch a gap five tiles wide from one end of it, so nobody gets past them.
 * Keep the gaps that narrow. Mull's library comes before Otis, for a rest.
 *
 * The cave at the top right is the Blind Fold, in sight of the road up to Gusset.
 *
 * The gap in the lookout's fence lets a surfer onto the sea, which leads nowhere else.
 *
 * The bush in row 34 needs Cut, long before you have it.
 *
 * The ledges in rows 10, 20 and 44 hop south, towards home. Each has a way round for walking back.
 */
export default {
  name: "Fold 2",
  kind: "outside",
  sea: ["left"],
  grid: `
TTTTTTTTTTTppTTTTTTTTTTT
TTTTTTTTTTTppTTTTTTTTTTT
TTT...T...SppL.######TTT
TT..f......pp..######.TT
TT.........ppp.##M###.TT
TT.ww.......pppppp.S..TT
TT.www..T....ppppp....TT
TT.www...f...ppp.wwww.TT
TT..w.......ppp..wwww.TT
TT........pppp........TT
TT######pppp.####vvv##TT
TT######ppp..####...##TT
TT.....ppp..........w.TT
TT.f...ppp....T...www.TT
TT....ppp.........www.TT
##...ppp....######.w..TT
###..ppp...########...TT
~###..ppp..########...TT
~~##..pppp..#######...TT
~~##...pppp..######...TT
~~~##....pppp..####vv#TT
~~~##.f....pppp......#TT
~~~##......ppppp....##TT
~~~###.T....ppppp..###TT
~~~####......ppppp.###TT
~~~~######...ppppp.###TT
~~~~########wWWWWWw##TTT
~~~~~#######wWWWWWw##TTT
~~~~~########WWWWW###TTT
~~~~~########ppppp###TTT
~~~~########.pppp.####TT
~~~~####....pppp....##TT
~~~~##.f.....pppp....#TT
~~~~##.22222.pppp...##TT
~~~~#..22222..pppp.C.#TT
~~~~#..22222...pppp.##TT
~~~~B..HoHoH...pppp..#TT
~~~~S..HoDoHS..pppp..#TT
~~~~B....ppppppppp...#TT
~~~~..f..ppppppppp.L.#TT
~~~~#..BBBB....pppp..#TT
~~~##...........pppp.#TT
~~~##..BBBB.....pppp.#TT
~~###......f....pppp.#TT
~####vvv########pppp.#TT
#####...########ppp..#TT
###............pppp..#TT
###..wwwww....pppp...#TT
TT..wwwwwww..pppp..T..TT
TT..wwwwwww.pppp......TT
TT...wwwww.pppp..f....TT
TT.T......pppp......T.TT
TT.......pppp.........TT
TT######.pppp.########TT
TT######.pppp#########TT
TT.......pppp...T.....TT
TT..T...pppp.....f....TT
TT......ppp....wwwww..TT
TT.f...ppp....wwwwww..TT
TT.....ppp....wwwwww.TTT
TT....pppSf....wwww..TTT
TTT...pp........T...TTTT
TTTTT.pp....T..TTTTTTTTT
TTTTTTppTTTTTTTTTTTTTTTT`,
  joins: [
    { side: "down", to: "jotterby", by: -2 },
    { side: "up", to: "gusset", by: -3 },
  ],
  ways: {
    papermaker: { at: [9, 37], to: "fold2-papermaker/out" },
    blindfold: { at: [17, 4], to: "kitestring/out" },
  },
  people: {
    poppy: {
      at: [8, 54],
      who: "picnicker",
      dir: "right",
      says: [["Fine. I’ll share what’s", "left. It’s mostly napkins."]],
      trainer: {
        id: "fold2-poppy",
        name: "Poppy",
        skill: "new",
        says: [["The wind ate my picnic. I’m", "too hungry to be nice!"]],
        team: [
          { who: "inchlet", level: 3 },
          { who: "nibbin", level: 3 },
        ],
      },
    },
    bram: {
      at: [10, 46],
      who: "youngster",
      dir: "left",
      says: [["Now I need a new place to", "hide. It’s very good at this."]],
      trainer: {
        id: "fold2-bram",
        name: "Bram",
        skill: "new",
        says: [["I’m hiding from the wind,", "and you’ve let it in!"]],
        team: [{ who: "dewmite", level: 4 }],
      },
    },
    walker: {
      at: [6, 38],
      who: "gentleman",
      dir: "left",
      says: [
        ["I came up for the sea air.", "There’s rather a lot of it."],
        ["It took my best hat. This is", "the one I don’t mind losing."],
      ],
    },
    otis: {
      at: [17, 29],
      who: "hiker",
      dir: "left",
      says: [["Now my mouth says stop,", "too. We all agree."]],
      trainer: {
        id: "fold2-otis",
        name: "Otis",
        skill: "new",
        says: [["My legs say stop. My mouth", "says battle!"]],
        team: [{ who: "nibbin", level: 5 }],
      },
    },
    lottie: {
      at: [19, 18],
      who: "schoolgirl",
      dir: "right",
      says: [["Go on, look at it. Just", "don’t wear it out."]],
      trainer: {
        id: "fold2-lottie",
        name: "Lottie",
        skill: "able",
        says: [["I found this view first. Win,", "and you can have a turn."]],
        team: [{ who: "pomlet", level: 5 }],
      },
    },
    listener: {
      at: [16, 5],
      who: "veteran-woman",
      dir: "right",
      says: [["No more sneezing from the", "cave. I do miss it a bit."]],
      talks: [
        {
          if: { has: ["badge-1"], not: ["dust-egg"] },
          says: [
            ["Glim’s badge! Then you can", "light up that cave."],
            ["Do find out what sneezes in", "there. It keeps me up."],
          ],
        },
        {
          if: { not: ["dust-egg"] },
          says: [
            ["That’s the Blind Fold. It’s", "dark, but you can feel along."],
            ["Deep in there, something keeps", "sneezing. I say “bless you”."],
          ],
        },
      ],
    },
    mabel: {
      at: [12, 10],
      who: "bird-keeper",
      dir: "left",
      says: [["They’ve gone for supper.", "Nobody asked me along."]],
      trainer: {
        id: "fold2-mabel",
        name: "Mabel",
        skill: "new",
        says: [["I whistled for an eagle.", "These two came instead."]],
        team: [
          { who: "pomlet", level: 4 },
          { who: "nibbin", level: 4 },
        ],
      },
    },
  },
  items: {
    "fold2-behind-grass": [3, 46, "bandage"],
    "fold2-behind-bush": [20, 34, "grand-capsule"],
    "fold2-lookout": [21, 19, "capsule"],
  },
  signs: [
    { at: [10, 2], says: [["Fold 2", "North: Gusset"]] },
    { at: [19, 5], says: [["The Blind Fold", "Dark inside. Dusty, too."]] },
    { at: [4, 37], says: [["Lookout. Hold on to your", "hat, and to small friends."]] },
    { at: [12, 37], says: [["Mull’s Library", "Wipe your feet. Not on that."]] },
    { at: [9, 60], says: [["Fold 2", "South: Jotterby"]] },
  ],
  wild: {
    grass: [
      { who: "nibbin", levels: [3, 6], chance: 40 },
      { who: "pomlet", levels: [3, 6], chance: 60, when: ["morning"] },
      { who: "inchlet", levels: [3, 6], chance: 25, when: ["day"] },
      { who: "puffseed", levels: [3, 6], chance: 20, when: ["day"] },
      { who: "cocoil", levels: [3, 6], chance: 15, when: ["day"] },
      { who: "dewmite", levels: [3, 6], chance: 35, when: ["night"] },
      { who: "filamite", levels: [4, 6], chance: 25, when: ["night"] },
    ],
  },
} satisfies ZoneFile;
