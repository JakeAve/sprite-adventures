import type { Emblem, RoomKind } from "./rooms";

/*
 * One sample room of each kind, and a sample street with a door for each emblem. The letters are
 * listed in rooms.ts, and in outdoors.ts for the street.
 */
const rows = (s: string) => s.trim().split("\n");

export const ROOMS: Record<RoomKind, string[]> = {
  house: rows(`
##o##P##o#
##########
#zbbV..le#
#.......e#
#.tt.....#
#.tt.xxx.#
#....xxx.#
#........#
####mm####`),
  healing: rows(`
##o#a##P#o##
############
####bb..e.e#
####....e.e#
#lVccc.....#
#..........#
#...xx..e.e#
#tt.xx..e.e#
#...xx.....#
####mm######`),
  shop: rows(`
##o##a##o#
##########
#bbbl..bb#
#........#
#.....ccc#
#.tt.....#
#.tt.....#
#........#
###mm#####`),
  gym: rows(`
###a#oo#a###
############
#by.y..y.yb#
#..........#
#...xxxx...#
#...xxxx...#
#...xxxx...#
#...xxxx...#
#...xxxx...#
#..........#
#..........#
#..........#
#..........#
#####mm#####`),
  lab: rows(`
##o##P##o###
############
#bbyyV.bbyl#
#..........#
#.tttt.tt..#
#.tttt.tt..#
#..........#
#..........#
####mm######`),
};

/** Where the healer, the shopkeeper and the gym leader stand. */
export const KEEPER: Record<Emblem, [x: number, y: number]> = {
  healing: [4, 3],
  shop: [8, 3],
  gym: [5, 3],
};

export const STREET: { rows: string[]; doors: Record<Emblem, [x: number, y: number]> } = {
  rows: rows(`
TTTTTTTTTTTTTTTTTTTTTTTT
T......................T
T.33333..11111..222222.T
T.33333..11111..222222.T
T.33333..11111..222222.T
T.HHHHH..HHHHH..HoHHoH.T
T.HoDoH..HoDoH..HoDHoH.T
T.f.pf....fp.S...fp....T
XppppppppppppppppppppppX
XppppppppppppppppppppppX
T..f........www......f.T
T...........www........T
TTTTTTTTTTTTTTTTTTTTTTTT`),
  doors: { healing: [4, 6], shop: [11, 6], gym: [18, 6] },
};
