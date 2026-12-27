import type { Land } from "./wild";

const rows = (s: string) => s.trim().split("\n");

/*
 * Three sample places that between them use every letter in wild.ts. A tree leans over the row
 * above it and half a tile to each side, so only open ground, path, water and cliff go there.
 */
export const WILDS: Record<"cave" | "forest" | "shore", { land: Land; rows: string[] }> = {
  cave: {
    land: "cave",
    rows: rows(`
######################
###u..###i______######
##.....###_____r#..0##
##..r..###r_____#...##
###...####______##..##
####R#####__r___##g###
####.####.______.#.###
###....#.........#O###
####...r............##
####~~~~....##....r.##
#..~~~~~~...###...%.##
#q.~~~~~~~..####....##
####~~~~~~...####..###
#####~~~~..r..########
##########....########
###########mm#########`),
  },
  forest: {
    land: "forest",
    rows: rows(`
TTTTTTTTTT~~~TTTTTTTTT
T.......>..~~..<.....T
T..f....>..~~..<..f..T
T...i...>.~~~..<...i.T
T##E##vv#.~~...#ss###T
T.........~~.........T
T.ww......~~.....ww..T
T.www..TT.~~.TT..www.T
T.........~~.........T
Xppppppppp==pppppppppX
Xppppppppp==pppppppppX
T.........~~.........T
TTTTTT...T~~..##C####T
T........T~~..#......T
T.f......T~~..#..i...T
T........T~~..#......T
T...TTTTTT~~..#######T
T.......ww~~..f......T
T......www~~.........T
TTTTTTTTTT~~TTTTTTTTTT`),
  },
  shore: {
    land: "grass",
    rows: rows(`
TTTT#####~~#########TT
T...#####~~.....####.T
T...#####~~..i..####.T
T...#####YY#########.T
T.f.#####YY###M####..T
T....,,,,~~,,,,,,,...T
Xpppp,,,,~~,,,,,,,,..T
Xpppp,,,~~~~,,,,,,,..T
T...,,,~~~~~~~,,,,,..T
T..,,~~~~~~~~~~~,,,,.T
T.,,~~~~r~~~~~~~~,,,,T
,,,~~~~~~~~~~r@rr~~~,,
~~~~~r~~~~~~r~~~~r~~~~
~~~~~~~~~~~r~~,,~~r~~~
~~~~~~~r~~~r~,,i,~r~~~
~~~~~~~~~~~r~~~~~~r~~~`),
  },
};
