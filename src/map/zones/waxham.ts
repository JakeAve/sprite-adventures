import type { ZoneFile } from "../zones";

/**
 * A town of beehives and honey stalls. Pulpwood is through the gap at the bottom. The path at the top
 * will go on to the Margin.
 *
 * Closed for now, all with walls that no ability opens:
 * - The trees at the top, columns 15 and 16, and on the right, rows 16 and 17.
 *
 * The hive hall is shut until the mill is settled. The scene `hive-shut` covers the only tile its door
 * opens from. The fence keeps those who walk past off that tile.
 */
export default {
  name: "Waxham",
  kind: "outside",
  grid: `
TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT
#######........ppS............TT
#######.ff.f...pp...2222222...TT
#######......L.pp...2222222.f.TT
#######........pp.f.2222222...TT
####M##...ccc..pp.f.2222222f..TT
TT..pS.........pp...HoHHHoH...TT
TT..ppppppppppppp...HoHDHoHS..TT
TT..ppppppppppppppppBBBpBBB...TT
TT.............pppppppppppp...TT
TT.f....33333..pp..11111......TT
TThLhf..33333..pp..11111..fhLhTT
TT..f...33333..pp..11111....f.TT
TTh.hf..HoHoH..pp..HoHoH..fh.hTT
TT......HoDoHS.pp.SHoDoH....S.TT
TT.pppppppppppppppppppppppppppTT
TT.pppppppppppppppppppppppppppTT
TT..........f..pp.f...........TT
TT...11111.....pp...33333333~~TT
TT.L.11111.ccc.ppLh.33333333~~TT
TT...11111.....pp...33333333QQTT
TT.h.HoHoH.fffLpph.nHoHHHHoHQQTT
TT...HoDoHS....ppSkSHoHDHHoHQQTT
TT.f.pppppppppppppppppppp...~~TT
TT...pppppppppppppppppppp...~~TT
TTTTTTTTTTTTTTTppTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTXXTTTTTTTTTTTTTTT`,
  ways: {
    pinhole: { at: [4, 6], to: "pinhole/waxham" },
    healing: { at: [10, 15], to: "waxham-healing/out", emblem: "healing" },
    shop: { at: [21, 15], to: "waxham-shop/out", emblem: "shop" },
    gym: { at: [23, 8], to: "waxham-gym/out", emblem: "gym" },
    mill: { at: [23, 23], to: "waxham-mill/out" },
    inventor: { at: [7, 23], to: "waxham-inventor/out" },
    pulpwood: { at: [15, 27], to: "pulpwood/waxham", front: [15, 26] },
    pulpwood2: { at: [16, 27], to: "pulpwood/waxham2", front: [16, 26] },
  },
  // Whoever is here always is, so nobody can shut you in. Only what they say and do changes.
  people: {
    honey: {
      at: [11, 5],
      who: "baker",
      dir: "down",
      says: [],
      talks: [
        {
          if: { not: ["mill-clear"] },
          says: [
            ["The bees went quiet when", "those ruffians showed up."],
            ["Dressed for Halloween, all of", "them. This is my last jar."],
          ],
        },
        {
          do: [
            { do: "say", says: [["Fresh honey! The bees are", "back, and very cross."]] },
            { do: "shop", sells: ["honey"] },
            { do: "say", says: [["Mind, it’s sticky."]] },
          ],
        },
      ],
    },
    candles: {
      at: [12, 19],
      who: "grown-up",
      dir: "down",
      says: [
        ["Beeswax candles! This one is", "shaped like a bee."],
        ["The bees say it looks nothing", "like them."],
      ],
    },
    child: {
      at: [8, 18],
      who: "child",
      dir: "down",
      says: [["I put my ear to a hive. Now", "I have one very big ear."]],
      talks: [
        {
          if: { not: ["mill-clear"] },
          says: [["I put my ear to a hive. It", "said nothing. How rude."]],
        },
      ],
      moves: { wander: 1 },
    },
    elder: {
      at: [19, 8],
      who: "elder",
      dir: "down",
      says: [["The beekeeper is back, and so", "are the bees. I wore a net."]],
      talks: [
        {
          if: { not: ["mill-clear"] },
          says: [
            ["The beekeeper runs our gym,", "in the hive hall."],
            ["But today is for shouting at", "the mill, down the road."],
          ],
        },
      ],
    },
    worker: {
      at: [24, 24],
      who: "smith",
      dir: "left",
      says: [["The mill’s stopped. I’m on", "the longest lunch of my life."]],
      talks: [
        {
          if: { not: ["mill-clear"] },
          do: [
            {
              do: "say",
              says: [
                ["Going in? Take your strongest", "team."],
                ["Even Skep is having a hard", "time with them."],
                ["Have some honey toast. Your", "team, too. Then go and win."],
              ],
            },
            { do: "heal", at: [23, 24] },
          ],
        },
      ],
    },
    miller: {
      at: [21, 18],
      who: "gentleman",
      dir: "down",
      says: [["The mill has stopped. I can", "hear myself think. Oh dear."]],
      talks: [
        {
          if: { not: ["mill-clear"] },
          says: [
            ["The mill used to make paper.", "Now it makes hushboard."],
            ["That’s for keeping things", "quiet. It’s a very loud job."],
          ],
        },
      ],
    },
  },
  scenes: {
    "hive-shut": {
      if: { not: ["mill-clear"] },
      at: [[23, 9]],
      do: [
        { do: "turn", who: "hero", to: "up" },
        {
          do: "say",
          says: [["The hive hall is shut. A note", "says “At the mill. Arguing.”"]],
        },
        { do: "walk", who: "hero", to: [23, 10] },
      ],
    },
  },
  signs: [
    { at: [17, 2], says: [["The way north is closed", "for now."]] },
    { at: [17, 23], says: [["South: Pulpwood", "Bushes! You’ll need Cut."]] },
    { at: [28, 15], says: [["The way east is closed", "for now."]] },
    { at: [5, 7], says: [["Waxham. West: Pinhole Cave", "South: Pulpwood"]] },
    { at: [13, 15], says: [["Healing house", "Tired teams, come in."]] },
    { at: [18, 15], says: [["Shop", "Please wipe the honey off."]] },
    {
      at: [27, 8],
      says: [["Hive hall", "Closed for now."]],
      later: {
        if: { has: ["mill-clear"] },
        says: [["Hive hall", "Please don’t wear stripes."]],
      },
    },
    { at: [19, 23], says: [["Pulp Mill", "Please knock loudly."]] },
    { at: [10, 23], says: [["The inventor’s house", "If it hums, don’t touch it."]] },
  ],
} satisfies ZoneFile;
