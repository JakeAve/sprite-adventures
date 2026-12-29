import type { Cond } from "../story";
import type { ZoneFile } from "../zones";

/** Tam rides past, once. */
const ARRIVAL: Cond = { not: ["rival-bike"] };

/**
 * A walled city of canals and a market. Fold 4's gatehouse is at the bottom, and two flights of steps go up
 * to the top of the wall.
 *
 * It is drawn from a picture, `sprites/tiles/cardstoke.ts`. A tile here says only what it does, so change both.
 * `H` is anything solid. `#` is only for the outer edge, as more of it would be hills on the in-game map.
 *
 * Only the healing house and the shop are open. Every other door is an `S` that says why it is shut:
 * - The bike shop [23,39], the bakery [35,33] and the museum [9,13] open with Chapter 5's wheels story.
 * - The wrestling hall [23,14] opens with the gym's story.
 * - The north gate, [23,3] and [24,3], stays shut until the road past it is built.
 * - The houses have no insides.
 *
 * To open a door, make it a `D`, take its words out of `signs` and add a way.
 */
export default {
  name: "Cardstoke",
  kind: "outside",
  picture: "cardstoke",
  grid: `
################################################
#HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH#
#HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH#
#HHHHHHHHHHHHHHHHHHuuHHSSHHHHHHHHHHHHHHHHHHHHHH#
#HH................................~H~~.....HHH#
#HH................................~HH~.....HHH#
#HH................................~HH~.....HHH#
#HH..HHHHHHHHH.L.HHHHHHHHHHHHH.....~HH~.....HHH#
#HH..HHHHHHHHH...HHHHHHHHHHHHH.....~HH~.HHHHHHH#
#HH..HHHHHHHHH...HHHHHHHHHHHHH...L.~~H~.HHHHHHH#
#HH..HHHHHHHHH...HHHHHHHHHHHHH.....====.HHHHHHH#
#HH..HHHHHHHHH...HHHHHHHHHHHHH.....====.HHHHHHH#
#HH..HHHHHHHHH...HHHHHHHHHHHHH.....~H~~.HHSHHHH#
#HH..HHHHSHHHH.L.HHHHHHHHHHHHH.....~H~~......HH#
#HH..............HHHHHHSHHHHHH.L...~H~~......HH#
#HH............................H...~H~~......HH#
#HH.....HHH....H..HHH..........HHH.HHHHHL....HH#
#HH.HHH.HHH....H..HHH...........HH.~~~~HH....HH#
#HH.HHH.HHH.HHHHH.HHH........HHH...~~~~HH....HH#
#HH.HHH.HHH.HHHHH.HHH........HHH...~~~~......HH#
#HH.HSH.HSH.HHHHH.HSH........HHH..HHHHH......HH#
#HH.........HHSHH............HSH...~~~~......HH#
#HHL......L......L.........L.....L.~~~~L.....HH#
#HH~~ppp~~~~~~~~~~~~~~pppp~~~~~~~~~~~~~~~ppp~HH#
#HH~~ppp~~~~HHHHH~~~~~pppp~~~~~~~~~~~~~~~ppp~HH#
#HH~~ppp~~~~~~~~~~~~~~pppp~~~~HHHHH~~~~~~ppp~HH#
#HH~~ppp~~~~~~~~~~~~~~pppp~~~~~~~~~~~~~~~ppp~HH#
#HH.....~~~..................................HH#
#HH.....~~~...H.....L......L...H.....L.......HH#
#HH.L...~~~...H.......HHHH.....H.HHHHH......LHH#
#HH.HHH.~~~.HHH.HHH...HHHH.HHH...HHHHH.HHHHH.HH#
#HH.HHH.~~~.HHH.HHH...HHHH.HHH...HHHHH.HHHHH.HH#
#HH.HHH.~~~.HHH..................HHHHH.HHHHH.HH#
#HH.HSH.~~~.HSH.HHH..............HHSHH.HHSHH.HH#
#HH.....===.....HHH.HHHHHHH..................HH#
#HH.....===........HHHHHHHH.....H......HHHHH.HH#
#HH.....~~~.....HHHHHHHHHHH..HHHH......HHHHH.HH#
#HH.....~~~.....HHH.HHHHHHH..HHH.......HHHHH.HH#
#HH.HHH.~H~.........HHHHHHH..HHHHHHH...HHSHH.HH#
#HH.HHH.~H~..HHHHHHHHHHSHHH..HHHHHHH.....HHH.HH#
#HH.HHH.~H~L.HHHHHHHH.....H..HHHHHHHLHHH.HHH.HH#
#HH.HHH.~H~..HHHHHHH.L....L..HHHHHHH.HHH.HHH.HH#
#HH.HSH.~~~..HHHHHHH.........HHHHHHH.HHH.HHH.HH#
#HH.....~~~..HHHDHHH.HH..HH..HHHDHHH.HSH.HSH.HH#
#HH.....~~~..........HH..HH..................HH#
#HHHHHHHHHHHHHHHHHHHHHHXXHHuuHHHHHHHHHHHHHHHHHH#
#HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH#
################################################`,
  ways: {
    south: { at: [23, 45], to: "fold4/cardstoke", front: [23, 44] },
    south2: { at: [24, 45], to: "fold4/cardstoke", front: [24, 44] },
    healing: { at: [16, 43], to: "cardstoke-healing/out", emblem: "healing" },
    shop: { at: [32, 43], to: "cardstoke-shop/out", emblem: "shop" },
    "north-steps": { at: [19, 3], to: "cardstoke-wall/north", front: [19, 4] },
    "north-steps2": { at: [20, 3], to: "cardstoke-wall/north2", front: [20, 4] },
    "south-steps": { at: [27, 45], to: "cardstoke-wall/south", front: [27, 44] },
    "south-steps2": { at: [28, 45], to: "cardstoke-wall/south2", front: [28, 44] },
  },
  people: {
    rival: {
      at: [28, 38],
      who: "rival",
      dir: "down",
      rides: true,
      if: ARRIVAL,
      says: [["You’re walking?", "Aw. That’s cute."]],
    },
    market: {
      at: [17, 32],
      who: "shopkeeper",
      dir: "down",
      says: [["The last of the lemons. The", "rest are stuck on a barge."]],
    },
    shopper: {
      at: [29, 32],
      who: "grown-up",
      dir: "up",
      says: [["I came for a carrot. I’ve", "been choosing since nine."]],
    },
    child: {
      at: [28, 34],
      who: "child",
      dir: "left",
      says: [["The fountain’s for looking,", "not for feet. I asked."]],
    },
    elder: {
      at: [10, 15],
      who: "elder",
      dir: "down",
      says: [["The museum’s full of things", "I remember buying."]],
    },
    netter: {
      at: [15, 27],
      who: "netter",
      dir: "up",
      says: [["You can fish anywhere here,", "if you don’t hit a barge."]],
    },
    gentleman: {
      at: [26, 19],
      who: "gentleman",
      dir: "down",
      says: [["Nothing sails. The canal has", "backed up to the wall."]],
    },
    cyclist: {
      at: [43, 34],
      who: "cyclist",
      dir: "left",
      says: [["Guards get bikes. I get a", "helmet. I’m saving up."]],
    },
    girl: {
      at: [26, 42],
      who: "girl",
      dir: "left",
      says: [["Straight up from the gate is", "the bike shop. Big red roof."]],
    },
    sailor: {
      at: [33, 13],
      who: "sailor",
      dir: "right",
      says: [["That’s my barge. We’ve been", "arriving for two weeks."]],
    },
    "guard-left": {
      at: [22, 41],
      who: "gate-guard",
      dir: "right",
      rides: true,
      says: [["Welcome to Cardstoke. Mind", "the bikes. Ours, mostly."]],
    },
    "guard-right": {
      at: [25, 41],
      who: "gate-guard",
      dir: "left",
      rides: true,
      says: [["The steps go up to the wall.", "Anyone can walk it."]],
    },
    "guard-north": {
      at: [26, 5],
      who: "gate-guard",
      dir: "left",
      rides: true,
      says: [["The north gate’s shut. The", "road past it isn’t finished."]],
    },
  },
  scenes: {
    "rival-bike": {
      if: ARRIVAL,
      at: [
        [23, 44],
        [24, 44],
      ],
      do: [
        { do: "walk", who: "rival", to: "hero" },
        { do: "turn", who: "rival", to: "hero" },
        { do: "turn", who: "hero", to: "rival" },
        {
          do: "say",
          says: [
            ["Look what I’ve got!", "The very last one."],
            ["You’re walking?", "Aw. That’s cute."],
          ],
        },
        { do: "set", flag: "rival-bike" },
        { do: "walk", who: "rival", to: [28, 33] },
        { do: "leave", who: "rival" },
      ],
    },
  },
  signs: [
    { at: [23, 14], says: [["The wrestling hall is shut.", "“Holding the lock. Sorry.”"]] },
    { at: [9, 13], says: [["The Pressing House is shut.", "Nothing is being pressed."]] },
    { at: [23, 39], says: [["The bike shop is shut.", "“Back soon. On foot.”"]] },
    { at: [35, 33], says: [["The bakery is shut. It still", "smells of buns."]] },
    { at: [23, 3], says: [["The north gate is shut. The", "bar is thicker than you."]] },
    { at: [24, 3], says: [["The north gate is shut. The", "bar is thicker than you."]] },
    { at: [42, 12], says: [["A brass tube runs from the", "roof into the wall. It hums."]] },
    { at: [13, 33], says: [["There’s a capsule on the", "sign, and nobody in."]] },
    { at: [5, 20], says: [["You knock. Somebody inside", "knocks back."]] },
    { at: [9, 20], says: [["“No barges, no post, no", "comment.”"]] },
    { at: [14, 21], says: [["Locked. The doormat says", "“Mind the canal.”"]] },
    { at: [19, 20], says: [["A curtain moves. The door", "doesn’t."]] },
    { at: [30, 21], says: [["“Gone to look at the lock.", "Everyone has.”"]] },
    { at: [41, 33], says: [["It smells of somebody else’s", "lunch."]] },
    { at: [41, 38], says: [["“Please don’t lean bikes on", "the door.”"]] },
    { at: [5, 33], says: [["“Fishing. Back when it", "bites.”"]] },
    { at: [5, 42], says: [["The wall keeps this house in", "the shade. It’s asleep."]] },
    { at: [38, 43], says: [["Too narrow for visitors,", "says the note."]] },
    { at: [42, 43], says: [["“Beware of the aunt.”"]] },
  ],
  wild: {
    rod: [
      { who: "minnet", levels: [10, 14], chance: 95 },
      { who: "minnarch", levels: [14, 15], chance: 5 },
    ],
  },
} satisfies ZoneFile;
