import type { ZoneFile } from "../zones";

/**
 * The windy climb from Jotterby to Gusset, along cliffs above the sea.
 *
 * Closed for now: the trees at the top of the path, row 0, columns 11 and 12, open to Gusset. To open
 * them, edit both files. The top sign says the path is closed, so change that too.
 *
 * Poppy, Otis and Mabel each watch a gap five tiles wide from one end of it, so nobody gets past them.
 * Keep the gaps that narrow. The papermaker's hut comes before Otis, for a rest.
 *
 * The gap in the lookout's fence lets a surfer onto the sea, which leads nowhere else.
 *
 * The ledges in rows 10, 20 and 44 hop south, towards home. Each has a way round for walking back.
 */
export default {
  name: "Fold 2",
  kind: "outside",
  grid: `
TTTTTTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTppTTTTTTTTTTT
TTT...T...SppL...T...TTT
TT..f......pp.....ww..TT
TT.........ppp...wwww.TT
TT.ww.......ppp..wwww.TT
TT.www..T....ppp..ww..TT
TT.www...f...ppp....f.TT
TT..w.......ppp...T...TT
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
~~~~########wwwwwww##TTT
~~~~~#######wwwwwww##TTT
~~~~~########wwwww###TTT
~~~~~########ppppp###TTT
~~~~########.pppp.####TT
~~~~####....pppp....##TT
~~~~##.f.....pppp....#TT
~~~~##.22222.pppp....#TT
~~~~#..22222..pppp.f.#TT
~~~~#..22222...pppp..#TT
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
TT....ppp.f....wwww..TTT
TTT...ppS.......T...TTTT
TTTTT.pp....T..TTTTTTTTT
TTTTTTppTTTTTTTTTTTTTTTT`,
  joins: [{ side: "down", to: "jotterby", by: -2 }],
  ways: { papermaker: { at: [9, 37], to: "fold2-papermaker/out" } },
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
    "fold2-lookout": [21, 19, "capsule"],
  },
  signs: [
    {
      at: [10, 2],
      says: [
        ["Fold 2", "North: Gusset"],
        ["The path north is closed", "for now."],
      ],
    },
    { at: [4, 37], says: [["Lookout. Hold on to your", "hat, and to small friends."]] },
    { at: [12, 37], says: [["Papermaker", "Wipe your feet. Not on that."]] },
    { at: [8, 61], says: [["Fold 2", "South: Jotterby"]] },
  ],
  wild: {
    grass: [
      { who: "nibbin", levels: [3, 6], chance: 40 },
      { who: "pomlet", levels: [3, 6], chance: 60, when: ["morning"] },
      { who: "inchlet", levels: [3, 6], chance: 25, when: ["day"] },
      { who: "puffseed", levels: [3, 6], chance: 20, when: ["day"] },
      { who: "cocoil", levels: [3, 6], chance: 15, when: ["day"] },
      { who: "dewmite", levels: [3, 6], chance: 60, when: ["night"] },
    ],
  },
} satisfies ZoneFile;
