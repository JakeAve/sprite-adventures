import type { Cond, Talk } from "../story";
import type { ZoneFile } from "../zones";

/** Tam rides past, once. */
const ARRIVAL: Cond = { not: ["rival-bike"] };

/** Two Shushers wheel the museum's press past the wrestling hall, once. */
const HEIST: Cond = { has: ["badge-3"], not: ["press-gone"] };

const FIXED: Cond = { has: ["lock-fixed"] };
/** Has heard Sam and seen the museum's photo, in either order. */
const KNOWS: Cond = { has: ["heard-sam", "seen-photo"] };

/** What Sam says at first. */
const SAM = [
  ["Oh! Hello. Sorry.", "I can’t shake hands."],
  ["The wheels broke. If", "I let go, whoosh."],
  ["New ones take weeks.", "I can’t. Sorry."],
];

/** The bike shop's sign is a wheel of the lock. It can be read on both sides of the door. */
const SIGN_WHEEL: { says: string[][]; talks: Talk[] } = {
  says: [["A big old iron wheel,", "swallowed by ivy."]],
  talks: [
    { if: { has: ["wheel-shop"] }, says: [["No sign now. Just a round,", "clean patch of wall."]] },
    {
      if: KNOWS,
      do: [
        { do: "say", says: [["It’s the wheel from", "the photo!"]] },
        { do: "set", flag: "wheel-shop" },
        {
          do: "say",
          says: [
            ["You cut the ivy away."],
            ["You took the iron wheel.", "It’s heavier than it looks."],
          ],
        },
      ],
    },
  ],
};

/**
 * A walled city of canals and a market. Fold 4's gatehouse is at the bottom, and two flights of steps go up
 * to the top of the wall.
 *
 * It is drawn from a picture, `sprites/tiles/cardstoke.ts`. A tile here says only what it does, so change both.
 * `H` is anything solid. `#` is only for the outer edge, which the map checker asks for. The top row of a
 * house, and of the fountain, is open: people walk behind it, and the `cardstoke-ground` sheet says what
 * goes in front of them.
 *
 * The canal is stuck until Sam has both of the lock's old wheels: the bike shop's sign, [22,39] and
 * [24,39], and the bakery's hoist, [37,33]. `later` is what each changes.
 *
 * Every door that is an `S` says why it is shut:
 * - The north gate, [23,3] and [24,3], stays shut until the road past it is built.
 * - The houses have no insides.
 *
 * To open a door, make it a `D`, take its words out of `signs` and add a way.
 */
export default {
  name: "Cardstoke",
  kind: "outside",
  picture: "cardstoke",
  later: [
    { after: "wheel-shop", areas: [[21, 34, 5, 5]] },
    { after: "wheel-bakery", areas: [[36, 30, 3, 3]] },
    {
      after: "lock-fixed",
      areas: [
        [31, 3, 11, 19],
        [3, 22, 42, 6],
        [7, 28, 5, 18],
      ],
      // The barges: water where they were, then where they are now.
      tiles: [
        ["~", 36, 4, 1, 5],
        ["~", 37, 5, 1, 5],
        ["~", 36, 12, 1, 4],
        ["~", 12, 24, 5, 1],
        ["~", 30, 25, 5, 1],
        ["~", 9, 38, 1, 4],
        ["H", 37, 5, 1, 5],
        ["H", 12, 26, 5, 1],
        ["H", 28, 26, 5, 1],
        ["H", 29, 23, 5, 1],
        ["H", 10, 38, 1, 4],
        ["H", 10, 29, 1, 4],
      ],
    },
  ],
  grid: `
################################################
#HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH#
#HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH#
#HHHHHHHHHHHHHHHHHHuuHHSSHHHHHHHHHHHHHHHHHHHHHH#
#HH................................~H~~.....HHH#
#HH................................~HH~.....HHH#
#HH................................~HH~.....HHH#
#HH............L...................~HH~.....HHH#
#HH..HHHHHHHHH...HHHHHHHHHHHHH.....~HH~......HH#
#HH..HHHHHHHHH...HHHHHHHHHHHHH...L.~~H~.HHHHHHH#
#HH..HHHHHHHHH...HHHHHHHHHHHHH.....====.HHHHHHH#
#HH..HHHHHHHHH...HHHHHHHHHHHHH.....====.HHHHHHH#
#HH..HHHHHHHHH...HHHHHHHHHHHHH.....~H~~.HHSHHHH#
#HH..HHHHDHHHH.L.HHHHHHHHHHHHH.....~H~~......HH#
#HH..............HHHHHHDHHHHHH.L...~H~~......HH#
#HH............................H...~H~~......HH#
#HH............H...............HHH.HHHHHL....HH#
#HH.....HHH....H..HHH...........HH.~~~~HH....HH#
#HH.HHH.HHH.......HHH..............~~~~HH....HH#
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
#HH.L...~~~...H................H............LHH#
#HH.....~~~.....HHH...HHHH.HHH...HHHHH.......HH#
#HH.HHH.~~~.HHH.HHH...HHHH.HHH...HHHHH.HHHHH.HH#
#HH.HHH.~~~.HHH..................HHHHH.HHHHH.HH#
#HH.HSH.~~~.HSH.HHH..............HHDHS.HHSHH.HH#
#HH.....===.....HHH..........................HH#
#HH.....===.........HHHHHHH..................HH#
#HH.....~~~.....HHH.HHHHHHH............HHHHH.HH#
#HH.....~~~.....HHH.HHHHHHH............HHHHH.HH#
#HH.....~H~.........HHHHHHH............HHSHH.HH#
#HH.HHH.~H~.........HHSDSHH..HHHHHHH.........HH#
#HH.HHH.~H~L.HHHHHHHL.....L..HHHHHHHL.....HHHHH#
#HH.HHH.~H~..HHHHHHH.........HHHHHHH.HHH..HHHHH#
#HH.HSH.~~~..HHHHHHH.........HHHHHHH.HHH..HHHHH#
#HH.....~~~..HHHDHHH.........HHHDHHH.HSH..HSHHH#
#HH.....~~~..........HH..HH..................HH#
#HHHHHHHHHHHHHHHHHHHHHHXXHHuuHHHHHHHHHHHHHHHHHH#
#HHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHHH#
################################################`,
  ways: {
    south: { at: [23, 45], to: "fold4/cardstoke", front: [23, 44] },
    south2: { at: [24, 45], to: "fold4/cardstoke2", front: [24, 44] },
    healing: { at: [16, 43], to: "cardstoke-healing/out", emblem: "healing" },
    shop: { at: [32, 43], to: "cardstoke-shop/out", emblem: "shop" },
    bikes: { at: [23, 39], to: "cardstoke-bikes/out" },
    bakery: { at: [35, 33], to: "cardstoke-bakery/out" },
    gym: { at: [23, 14], to: "cardstoke-gym/out" },
    museum: { at: [9, 13], to: "cardstoke-museum/out" },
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
      talks: [{ if: FIXED, says: [["Lemons! Crates of lemons!", "Please buy a lemon."]] }],
      says: [["The last of the lemons. The", "rest are stuck on a barge."]],
    },
    shopper: {
      at: [29, 32],
      who: "grown-up",
      dir: "up",
      says: [["I came for a carrot. I’ve", "been choosing since nine."]],
    },
    child: {
      at: [21, 31],
      who: "child",
      dir: "right",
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
      talks: [{ if: FIXED, says: [["The barges moved. So did", "the fish."]] }],
      says: [["You can fish anywhere here,", "if you don’t hit a barge."]],
    },
    gentleman: {
      at: [26, 19],
      who: "gentleman",
      dir: "down",
      talks: [{ if: FIXED, says: [["The canal’s running! I may", "have clapped. Quietly."]] }],
      says: [["Nothing sails. The canal has", "backed up to the wall."]],
    },
    cyclist: {
      at: [38, 35],
      who: "cyclist",
      dir: "left",
      says: [["Guards get bikes. I get a", "helmet. I’m saving up."]],
    },
    sailor: {
      at: [33, 13],
      who: "sailor",
      dir: "right",
      talks: [{ if: FIXED, says: [["We’ve arrived! The last bit", "took two weeks."]] }],
      says: [["That’s my barge. We’ve been", "arriving for two weeks."]],
    },
    sam: {
      at: [33, 20],
      who: "wrestler",
      dir: "right",
      if: { not: ["lock-fixed"] },
      says: [],
      talks: [
        {
          if: { has: ["wheel-shop", "wheel-bakery"] },
          do: [
            { do: "say", says: [["Turn... turn... there!"]] },
            { do: "set", flag: "lock-fixed" },
            { do: "wait", ms: 600 },
            {
              do: "say",
              says: [
                ["I can let go!", "I can’t feel my arms."],
                ["Come to the hall.", "I’ll be gentle."],
              ],
            },
            { do: "walk", who: "sam", to: [28, 22] },
            { do: "leave", who: "sam" },
          ],
        },
        {
          if: { any: ["wheel-shop", "wheel-bakery"] },
          says: [["Oh, that fits!", "Just one more. Please."]],
        },
        {
          if: { has: ["seen-photo"] },
          sets: "heard-sam",
          says: [...SAM, ["Wait... the photo!", "The bike shop’s sign!"]],
        },
        { sets: "heard-sam", says: SAM },
      ],
    },
    // In a line, so they can walk in one. The row above stays free, so they shut nobody in.
    "press-cart": { at: [14, 15], who: "handcart", dir: "right", if: HEIST, says: [] },
    "shusher-two": { at: [13, 15], who: "grunt-bunches", dir: "right", if: HEIST, says: [] },
    "shusher-one": { at: [12, 15], who: "grunt-cap", dir: "right", if: HEIST, says: [] },
    "guard-right": {
      at: [26, 43],
      who: "gate-guard",
      dir: "down",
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
    // Where the hall's door puts you, so it starts as you come out.
    "press-heist": {
      if: HEIST,
      at: [[23, 15]],
      do: [
        { do: "walk", who: "press-cart", to: [23, 16], behind: ["shusher-two", "shusher-one"] },
        { do: "turn", who: "press-cart", to: "hero" },
        { do: "turn", who: "shusher-two", to: "hero" },
        { do: "turn", who: "shusher-one", to: "hero" },
        { do: "turn", who: "hero", to: "press-cart" },
        {
          do: "say",
          says: [
            ["Shh! Walk softly.", "This is only a..."],
            ["...a cake."],
            ["A very heavy cake.", "Please don’t knock."],
            ["You looked at the cake!", "Nobody looks at the cake."],
          ],
        },
        { do: "set", flag: "press-gone" },
        { do: "say", says: [["Tiptoe! With the cake!"], ["...WAS THAT LOUD?"]] },
        // Over the bridge and behind the fountain. The last one ends just out of the hero's sight.
        { do: "walk", who: "press-cart", to: [26, 32], behind: ["shusher-two", "shusher-one"] },
        { do: "leave", who: "shusher-one" },
        { do: "leave", who: "shusher-two" },
        { do: "leave", who: "press-cart" },
      ],
    },
    "hall-shut": {
      if: { not: ["lock-fixed"] },
      at: [[23, 15]],
      push: "up",
      do: [{ do: "say", says: [["The wrestling hall is shut.", "“Holding the lock. Sorry.”"]] }],
    },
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
    { at: [22, 39], ...SIGN_WHEEL },
    { at: [24, 39], ...SIGN_WHEEL },
    {
      at: [37, 33],
      says: [["The sack hoist. No", "barges, so no flour."]],
      talks: [
        {
          if: { has: ["wheel-bakery"] },
          says: [["No wheel, no hoist. The sack", "looks relieved."]],
        },
        {
          if: KNOWS,
          do: [
            { do: "say", says: [["That’s a lock wheel", "on the sack hoist!"]] },
            { do: "set", flag: "wheel-bakery" },
            { do: "say", says: [["You unhook the wheel. The", "sack sways, but stays put."]] },
          ],
        },
      ],
    },
    { at: [23, 3], says: [["The north gate is shut. The", "bar is thicker than you."]] },
    { at: [24, 3], says: [["The north gate is shut. The", "bar is thicker than you."]] },
    { at: [42, 12], says: [["A brass tube runs from the", "roof into the wall. It hums."]] },
    { at: [13, 33], says: [["There’s a capsule on the", "sign, and nobody in."]] },
    { at: [5, 20], says: [["You knock. Somebody inside", "knocks back."]] },
    {
      at: [9, 20],
      says: [["“No barges, no post, no", "comment.”"]],
      later: { if: FIXED, says: [["“Post is back. So are the", "bills. No comment.”"]] },
    },
    { at: [14, 21], says: [["Locked. The doormat says", "“Mind the canal.”"]] },
    { at: [19, 20], says: [["A curtain moves. The door", "doesn’t."]] },
    {
      at: [30, 21],
      says: [["“Gone to look at the lock.", "Everyone has.”"]],
      later: { if: FIXED, says: [["“Back from the lock. Still", "talking about it.”"]] },
    },
    { at: [41, 33], says: [["It smells of somebody else’s", "lunch."]] },
    { at: [41, 38], says: [["“Please don’t lean bikes on", "the door.”"]] },
    { at: [5, 33], says: [["“Fishing. Back when it", "bites.”"]] },
    { at: [5, 42], says: [["The wall keeps this house in", "the shade. It’s asleep."]] },
    { at: [38, 43], says: [["Too narrow for visitors,", "says the note."]] },
    { at: [43, 43], says: [["“Beware of the aunt.”"]] },
  ],
  wild: {
    rod: [
      { who: "minnet", levels: [10, 14], chance: 95 },
      { who: "minnarch", levels: [14, 15], chance: 5 },
    ],
  },
} satisfies ZoneFile;
