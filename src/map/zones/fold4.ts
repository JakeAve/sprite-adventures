import type { ZoneFile } from "../zones";

/**
 * More of the forest, from Pulpwood round to the gate of Cardstoke, with the day care halfway. South of
 * the road are a clearing where the tall grass grows in letters, which is Prismite's, and a pond. The road
 * past the pond goes down to Lake Watermark, so you can get here through the Blind Fold with no badge.
 *
 * Tall grass covers the road on both sides of the day care, but not between it and the lake.
 *
 * The bushes in row 12 need Cut. They fill the only gap. Past them is a pocket with something to find,
 * the city wall, whose gate leads into Cardstoke, and a boulder that needs Push. It goes left into the hole
 * beside it, with something to find behind that. The fence below them is low: a tree there would hide
 * the boulder and the hole. Trees close the rest.
 */
export default {
  name: "Fold 4",
  kind: "outside",
  land: "forest",
  battle: "forest",
  // Still Pulpwood's woods up to the day care's clearing. The second keeps out of the letters' clearing.
  murk: [
    [0, 0, 19, 29],
    [0, 29, 16, 11],
  ],
  grid: `
TTTTTTTT.pp.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT
TTTTTTTT.pp.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTIIUUIIUUIIIITTTTTT
TTTTTTTT.pp.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTIIUUIIUUIIIITTTTTT
TTTTTT...pp..fTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTIIUUIIUUIIIITTTTTT
TTTTTwww.pp..ww.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTIIUUIIUUIIIITTTTTT
TTTTTwww.pp..ww.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTIIUUDDUUIIIITTTTTT
TTTTTf...pp..ww.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT.....pp.S.....TTTTT
TTTTT....pp.....TTTTTTTTTTTTTTTTTTTTTTTTTTTTT..gO.....pp.....f.TTTTT
TTTTwww..pp.f....TTTTTTTTTTTTTTTTTTTTTTTTTTTTBBBB.f...pp.......TTTTT
TTTTwwwf.pp..www.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT....pp......TTTTTT
TTTTwww..pp..www.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTpp.TTTTTTTTTTT
TTTTwww..pp..www.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTpp.TTTTTTTTTTT
TTTTwww..pp..www.TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTCCCTTTTTTTTTTT
TTTTwww..pp......TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTpp.TTTTTTTTTTT
TTTTT....pp.....TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT.....pp.S...TTTTTTT
TTTTTTTwwWWwwTTTTTTT..........................TT......pp......TTTTTT
TTTTTTTwwWWwwTTTTTT...33333333...BBBBBBBBBBB...T.www..pp.wwww.TTTTTT
TTTTTTTwwWWwwTTTTTT...33333333...B.f......fB...T.www..pp.wwww.TTTTTT
TTTTTTTwwWWwwTTTTTT...33333333.f.B.....f...B...T.www..pp.wwww.TTTTTT
TTTTTT...pp......TT...HoHHHHoH...B..f......B...T......pp.wwww.TTTTTT
TTTTT.ww.pp..wwww.T...HoHDHHoH...B........fB.f.T......pp.wwww.TTTTTT
TTTTT.ww.pp..wwww.T..L..ppp.S....BBBB...BBBB...T.....fpp......TTTTTT
TTTTT.ww.pp......www....ppp.....L....ppp......www.....pp......TTTTTT
TTTTT.ww.ppppppppWWWppppppppppppppppppppppppppWWWppppppp......TTTTTT
TTTTT.ww.ppppppppWWWppppppppppppppppppppppppppWWWppppppp......TTTTTT
TTTTT.ww.........www......................pp..www.www.........TTTTTT
TTTTT.......wwwwwwwwf.........f...........ppS.www.www.........TTTTTT
TTTTT............TTT......................pp..TTT............TTTTTTT
TTTTT...TTTTTTTTTTTTTTT....TTTTTTTTTTTTTT.pp.TTTTTTTTTTTTTwwwTTTTTTT
TTTTT...TTTTTTTTT................TTTTT..............TTTTTTwwwTTTTTTT
TTTTT...TTTTTTTT..wwwwS....wwww...TTT..............f.TTTTT...TTTTTTT
TTTTT...TTTTTTTT..w..w.www.w......TTT.....~~~~~~.....TT......TTTTTTT
TTTTT...TTTTTTTT..w..w.w.w.wwww...TTT....~~~~~~~~....TT......TTTTTTT
TTTTT.......TTTT..w..w.www.w....f.TTT....~~~~~~~~....TTTTTTTTTTTTTTT
TTTTT.......TTTT.fwwww.w.w.wwww...TTT..f..~~~~~~.....TTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTT.......w.w........TTT.......pp.......TTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTT.............f.f..TTTT......pp......TTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTT.......f........TTTTTTTTTT.pp.TTTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT.pp.TTTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTppTTTTTTTTTTTTTTTTTTTTTT`,
  joins: [
    { side: "up", to: "pulpwood", by: -12 },
    { side: "down", to: "lake", by: 12 },
  ],
  ways: {
    daycare: { at: [25, 20], to: "fold4-daycare/out" },
    cardstoke: { at: [54, 5], to: "cardstoke/south" },
    cardstoke2: { at: [55, 5], to: "cardstoke/south2" },
  },
  people: {
    maud: {
      at: [16, 22],
      who: "schoolgirl",
      dir: "left",
      says: [["I’ll write “lost to a", "stranger”. It’s good drama."]],
      trainer: {
        id: "fold4-maud",
        name: "Maud",
        skill: "able",
        says: [["I’m writing about my day.", "So far it needs a battle."]],
        team: [{ who: "mewsli", level: 12 }],
      },
    },
    bert: {
      at: [46, 30],
      who: "angler",
      dir: "left",
      says: [["You scared the fish. They", "were scared of me before."]],
      trainer: {
        id: "fold4-bert",
        name: "Bert",
        skill: "able",
        says: [["Nothing’s biting today.", "Except mine. Mine bite."]],
        team: [
          { who: "minnet", level: 10 },
          { who: "minnet", level: 11 },
          { who: "minnet", level: 12 },
        ],
      },
    },
    hugo: {
      at: [58, 19],
      who: "cyclist",
      dir: "left",
      says: [["No bell, no brakes, no win.", "I should visit a shop."]],
      trainer: {
        id: "fold4-hugo",
        name: "Hugo",
        skill: "able",
        says: [["I can’t ride through those", "bushes, so I’ll race you!"]],
        team: [
          { who: "woolt", level: 12 },
          { who: "zapkin", level: 13 },
        ],
      },
    },
    ivo: {
      at: [13, 13],
      who: "youngster",
      dir: "left",
      says: [["I’m going back to the path.", "Where’s the path?"]],
      trainer: {
        id: "fold4-ivo",
        name: "Ivo",
        skill: "able",
        says: [["I walked through all that", "grass. I’m basically wild."]],
        team: [
          { who: "nibbin", level: 12 },
          { who: "toadstub", level: 13 },
        ],
      },
    },
    helper: {
      at: [38, 19],
      who: "creature-fan",
      dir: "down",
      says: [
        ["This is the yard. Everyone", "gets a turn in the flowers."],
        ["I’m only here to help. I’ve", "had nine turns."],
      ],
      moves: { wander: 1 },
    },
    child: {
      at: [28, 26],
      who: "child",
      dir: "down",
      says: [
        ["The grass down there grows", "in letters. So does Prismite."],
        ["I can’t read yet, so I can’t", "tell you if it’s rude."],
      ],
    },
    guard: {
      at: [56, 6],
      who: "gate-guard",
      dir: "down",
      says: [
        ["This gatehouse leads into", "Cardstoke. It’s a real gate."],
        ["They forgot it at first. We", "don’t talk about that."],
      ],
    },
  },
  items: {
    "fold4-west-end": [11, 33, "capsule"],
    "fold4-in-the-letter": [24, 32, "fine-capsule"],
    "fold4-east-end": [55, 31, "wake-up-bell"],
    "fold4-behind-boulder": [45, 7, "whetstone"],
    "fold4-past-bushes": [62, 8, "grand-capsule"],
  },
  signs: [
    { at: [28, 21], says: [["Day care", "Mind the small ones."]] },
    { at: [44, 26], says: [["South: Lake Watermark"]] },
    { at: [22, 30], says: [["Please don’t mow the words."]] },
    { at: [57, 14], says: [["North: Cardstoke", "Bushes! You’ll need Cut."]] },
    { at: [57, 6], says: [["Cardstoke gatehouse", "Straight through."]] },
  ],
  wild: {
    grass: [
      { who: "prismite", levels: [11, 13], chance: 15 },
      { who: "mewsli", levels: [11, 13], chance: 25 },
      { who: "zapquill", levels: [12, 13], chance: 10 },
      { who: "snoutruff", levels: [11, 13], chance: 50, when: ["morning"] },
      { who: "woolt", levels: [11, 13], chance: 50, when: ["day"] },
      { who: "toadstub", levels: [11, 13], chance: 50, when: ["night"] },
    ],
    rod: [
      { who: "minnet", levels: [8, 12], chance: 95 },
      { who: "minnarch", levels: [13, 14], chance: 5 },
    ],
  },
} satisfies ZoneFile;
