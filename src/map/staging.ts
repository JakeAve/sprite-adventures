/*
 * The staging map: every obstacle in one small place, for building the controls.
 *
 * Ground   . plain  f flowers  p path  w tall grass  = bridge, open at its ends only
 *          E steps  s slope  _ ice
 * Water    ~ water  @ whirlpool  Y waterfall
 * Solid    T tree  # cliff or wall  B fence  r rock  H house  c counter
 * Ledges   v < > hop over in that direction
 * Cleared  C bush  R cracked rock  O boulder  g hole a boulder fills
 * Ways     D door  M cave mouth  X map edge  m exit mat  u stairs  q ladder  % hole  0 warp panel
 * Answers  S sign  i item  N W K L people  b shelf  V screen  t table
 */
export type ZoneId = "valley" | "room" | "cave";
export type Place = { zone: ZoneId; x: number; y: number };

const rows = (s: string) => s.trim().split("\n");

export const ZONES: Record<ZoneId, string[]> = {
  valley: rows(`
TTTTTTTTTTTTTTTTTT##########
T........>.<...#TT##i~~.####
T........>.<...#TT##.~~.####
T........#.##E##TT###YY#####
T#####vvE.......TT###YY#####
T##M##....f........~~~~r~~~T
T..p.......HHHH....~~~~r~i~T
T..p...N...HHHH....~~~~@~~~T
T..p......SHDHH....~~~~rrrrT
Tpppppppppppppppppp========X
T.f.............p..~~~~~~~~T
Twwwww....W.....p..~~~~~~~~T
Twwwww..........p..~~~~~~~~T
Twwwwww.L.......p...~~~~~~.T
Twwwwww......i..p..........T
TTTCTTTBBBBBBBBBp.#####sss#T
T.....TBppppppppp.#.i.#sss#T
T.i...TBpBBBBBBBp.O...#sss#T
T.....TBpppppppBp.#...#sss#T
TTRTTTTBBBBBBBpBp.#####sss#T
T.....TBpppppppBp......sss.T
T..i..TBpBBBBBBBp..........T
T.....TBppppppppp..........T
TTTTTTTTTTTTTTTTXTTTTTTTTTTT`),
  // Shorter than the 10 by 9 screen on purpose.
  room: rows(`
##########
#bbV..cK.#
#.....c..#
#.tt..ccc#
#.tt.....#
#..N....u#
#........#
####mm####`),
  cave: rows(`
################
#u..#______#..0#
#...#______#...#
#....___r__....#
#...#r____r#...#
#q..#r____r#.%.#
################
#q.....#...#..0#
#......O...#...#
#...#..##g##...#
#...#..#...R...#
#...#..#.i.#...#
###m############`),
};

export const START: Place = { zone: "valley", x: 8, y: 9 };

/** Where each way leads, by the place you step onto. */
export const WAYS: Record<string, Place> = {
  "valley,12,8": { zone: "room", x: 4, y: 7 },
  "room,4,7": { zone: "valley", x: 12, y: 9 },
  "room,5,7": { zone: "valley", x: 12, y: 9 },
  "room,8,5": { zone: "cave", x: 1, y: 2 },
  "cave,1,1": { zone: "room", x: 7, y: 5 },
  "valley,3,5": { zone: "cave", x: 3, y: 12 },
  "cave,3,12": { zone: "valley", x: 3, y: 6 },
  "cave,1,5": { zone: "cave", x: 2, y: 7 },
  "cave,1,7": { zone: "cave", x: 2, y: 5 },
  "cave,13,5": { zone: "cave", x: 13, y: 8 },
  "cave,14,1": { zone: "cave", x: 14, y: 7 },
  "cave,14,7": { zone: "cave", x: 14, y: 1 },
  // With no next map yet, each edge leads to the other one.
  "valley,27,9": { zone: "valley", x: 16, y: 22 },
  "valley,16,23": { zone: "valley", x: 26, y: 9 },
};

/**
 * Every item, by an id that save files use. An item can move, but never rename its id or
 * give it to another item, or a player who picked it up loses track of it.
 */
export const ITEMS: Record<string, string> = {
  "valley-above-waterfall": "valley,20,1",
  "valley-lake": "valley,25,6",
  "valley-by-path": "valley,13,14",
  "valley-behind-boulder": "valley,20,16",
  "valley-behind-bush": "valley,2,17",
  "valley-behind-rock": "valley,3,21",
  "cave-behind-hole": "cave,9,11",
};

/** The part of the cave you cannot see until you light it. */
export const isDark = ({ zone, x, y }: Place) => zone === "cave" && x < 7 && y > 6;

/** Numbered test spots. */
export const SPOTS: [name: string, zone: ZoneId, x: number, y: number][] = [
  ["Long straight", "valley", 14, 9],
  ["One-tile path", "valley", 8, 18],
  ["Slope", "valley", 24, 17],
  ["Tall grass", "valley", 3, 12],
  ["Ledges", "valley", 7, 4],
  ["Steps", "valley", 13, 3],
  ["Water’s edge", "valley", 19, 11],
  ["Bridge with rails", "valley", 22, 9],
  ["Whirlpool", "valley", 23, 7],
  ["Waterfall", "valley", 21, 3],
  ["Small bush", "valley", 3, 15],
  ["Cracked rock", "valley", 2, 19],
  ["Boulder", "valley", 18, 17],
  ["Sign", "valley", 10, 8],
  ["People", "valley", 7, 7],
  ["Trainer’s view", "valley", 8, 13],
  ["Item on the ground", "valley", 13, 14],
  ["House door", "valley", 12, 8],
  ["Cave mouth", "valley", 3, 5],
  ["Map edge", "valley", 27, 9],
  ["Exit mat", "room", 4, 7],
  ["Counter", "room", 6, 2],
  ["Furniture", "room", 2, 1],
  ["Stairs", "room", 8, 5],
  ["Ice", "cave", 7, 2],
  ["Ladder", "cave", 1, 5],
  ["Hole", "cave", 13, 5],
  ["Warp panel", "cave", 14, 1],
  ["Boulder hole", "cave", 9, 9],
  ["Dark area", "cave", 5, 10],
];
