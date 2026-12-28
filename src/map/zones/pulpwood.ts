import type { ZoneFile } from "../zones";

/**
 * A forest maze south of Waxham. The trail is the short way through; everything off it is a detour or
 * a dead end. Nobody here can be in your way for good: you can walk around every trainer.
 *
 * The bushes in row 3 need Cut, which is Waxham's badge. The lake road gets you here with no badge, and
 * they keep you from the second gym before the first.
 *
 * Waxham is on grass and this is on forest floor, so the two meet at a map edge, not a join.
 */
export default {
  name: "Pulpwood",
  kind: "outside",
  land: "forest",
  battle: "forest",
  grid: `
TTTTTTTTTTTTTTTTXXTTTTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTT.pp.TTTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTT.pp.TTTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTCCCCTTTTTTTTTTT......TTTT
TTTTTTTTTTTTTTT.pp.TTTTTTTTTTT......TTTT
TTTTTTTTTTTTTTT.pp.TTTTTTTTTTTTTT.f.TTTT
TTTTTTTTT.......pp.S.........TTTT...TTTT
TTTTTTTT..f.....pp..wwwww..f..TTT...TTTT
TTTTT........f..pp..wwwwwww.........TTTT
TTTTT.pppppppppppp..wwwwwww.........TTTT
TTTTT.pppppppppppp..wwwwwww.........TTTT
TTTTT.pp.....................TTT....TTTT
TTTTT.pp.TTTTTTTTT...TTTTTTTTTTT....TTTT
TTTTT.pp.TTTTTTTTTwwwTTTTTTTTTTT....TTTT
TTTTT.pp.TTTTTTTTTwwwTTTTTTT........TTTT
TTTTT.pp.TTTT.....wwwTTTTTT.wwww.....TTT
TTTTT.pp.TTTT........TTTTTT.wwww....fTTT
TTTTT.pp.TTTT........TTTTTT.wwww.....TTT
TTTTT.pp.TTTTTTTTTTTTTTTTTT.wwww.....TTT
TTTTT.pp.TTTTTTTTTTTTTTTTTT.wwww.....TTT
TTTTT.pp.TTTTTTTTTTTTTTTTTTT........TTTT
TTTT..pp......fTTTTTTTTTTTTTTTTTT...TTTT
TTT.w.pp.wwwww..TTTT.......TTTTTT...TTTT
TTT.w.pp.wwwww..TTT.........TTTTTwwwTTTT
TTT...pp.wwwww..TTT.....www.TTTTTwwwTTTT
TTT...ppppppppppppppppp.www.TTTTTwwwTTTT
TTT.f...ppppppppppppppp.www.TTTTT...TTTT
TTT......wwwww.......pp.www.TTTTT...TTTT
TTT......wwwww..TTT..pp.www.TTTTT...TTTT
TTT............TTTT.fpp.....TTTTTf..TTTT
TTTwwwTTTTTTTTTTTTTT.pp....TTTTTT...TTTT
TTTwwwTTTTTTTTTTTTTTTpp.TTTTTTTTT...TTTT
TTTwwwTTTTTTTTTTTTTTTpp.TTTTTT......TTTT
TTTwwwTTTTTTTTTTTTTTTpp.TTTTT.www....TTT
TTT...TTTTTTTTTTTTTTTpp.TTTTT.www..f.TTT
TTT.......TTTTTTTT...pp...TTT.www....TTT
TTT.....f..TTTTTT....pp.ww.TT.www....TTT
TTT........TTTTTT.f..pp.ww...........TTT
TTTT......TTTTTTT....pp.ww..........TTTT
TTTTTTTTTTTTTTTTT.ww.pp....TTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTT...pp...TTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTTTT.pp.TTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTTTT.pp.TTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTTTT.pp.TTTTTTTTTTTTTTTT`,
  joins: [{ side: "down", to: "fold4", by: 12 }],
  ways: {
    waxham: { at: [16, 0], to: "waxham/pulpwood", front: [16, 1] },
    waxham2: { at: [17, 0], to: "waxham/pulpwood2", front: [17, 1] },
  },
  people: {
    nell: {
      at: [10, 21],
      who: "netter",
      dir: "down",
      says: [["My net has a hole in it.", "That explains the week."]],
      trainer: {
        id: "pulpwood-nell",
        name: "Nell",
        skill: "able",
        says: [["Shh! I’m hunting bugs.", "Oh. Now I’m hunting you."]],
        team: [
          { who: "cocoil", level: 10 },
          { who: "webwick", level: 11 },
        ],
      },
    },
    orla: {
      at: [36, 18],
      who: "mystic",
      dir: "left",
      says: [["The trees say well done.", "They say that to everyone."]],
      trainer: {
        id: "pulpwood-orla",
        name: "Orla",
        skill: "able",
        says: [["The trees said you’d come.", "They’re never this punctual."]],
        team: [{ who: "toadstub", level: 12 }],
      },
    },
    dag: {
      at: [17, 36],
      who: "camper",
      dir: "right",
      says: [["Left at the pale tree, then.", "They’re all pale trees."]],
      trainer: {
        id: "pulpwood-dag",
        name: "Dag",
        skill: "able",
        says: [["I’ve been lost since Tuesday.", "A battle will cheer me up!"]],
        team: [
          { who: "nibbin", level: 11 },
          { who: "snoutruff", level: 12 },
        ],
      },
    },
    grower: {
      at: [34, 36],
      who: "mushroom-grower",
      dir: "down",
      says: [
        ["Toadstubs come up at night.", "I tuck them in at dawn."],
        ["This way is longer, but it", "has much better mushrooms."],
      ],
    },
  },
  items: {
    "pulpwood-north-east": [30, 3, "fine-capsule"],
    "pulpwood-short-stub": [13, 16, "tea-bag"],
    "pulpwood-south-west": [9, 37, "big-bandage"],
    "pulpwood-by-grower": [35, 37, "dried-plum"],
  },
  signs: [
    {
      at: [19, 6],
      says: [
        ["Pulpwood", "North: Waxham"],
        ["For the day care, stay on", "the trail. It knows the way."],
      ],
    },
  ],
  wild: {
    grass: [
      { who: "hoardle", levels: [10, 12], chance: 40, when: ["day"] },
      { who: "cocoil", levels: [9, 10], chance: 25, when: ["day"] },
      { who: "puffseed", levels: [10, 12], chance: 20, when: ["day"] },
      { who: "thimbuzz", levels: [10, 11], chance: 15, when: ["day"] },
      { who: "hoardle", levels: [10, 12], chance: 55, when: ["morning"] },
      { who: "snoutruff", levels: [10, 12], chance: 45, when: ["morning"] },
      { who: "hoardle", levels: [10, 12], chance: 20, when: ["night"] },
      { who: "webwick", levels: [10, 12], chance: 25, when: ["night"] },
      { who: "toadstub", levels: [10, 12], chance: 25, when: ["night"] },
      { who: "mothball", levels: [10, 12], chance: 20, when: ["night"] },
      { who: "ringcap", levels: [12, 13], chance: 10, when: ["night"] },
    ],
  },
} satisfies ZoneFile;
