/*
 * A sample home town, until the real one is laid out from the region map. The letters are listed
 * in outdoors.ts.
 *
 * Its two exits are provisional. To move one, swap the T tiles in its way for p, end it with X on
 * the edge of the map, and fill the old gap with T. Make it two tiles wide, because the trees
 * beside it lean over it. The border is trees two deep, and nothing but trees, grass and path is
 * within two tiles of it.
 */
export const TOWN = `
TTTTTTTTTTTTTTTTTTTTTTTTTTTT
TTTTTTTTTTTTTTTTTTTTTTTTTTTT
TTT......T............f..TTT
TT........................TT
TT..11111....2222222......TT
TT..11111..f.2222222..T...TT
TT..HoHoH....2222222......TT
TT..HoDoH....HoHHHoH....f.TT
TT....p......HoHDHoH......TT
TT.f..p.....pppppp........TT
TT....ppppppp~~~~pp.3333..TT
TT........pp~~~~~~p.3333..TT
TT..BBBBB.p~~~~~~~p.HHoH..TT
TT..BfffB.p~~~~~~~p.HDoH.TTT
TT..Bf..pppp~~~~~pp..p....TT
TT..BfffB..ppppppppppp....TT
TT..BBBBB....p.S.....p....TT
TTT........ppp.....f.ppppppX
TT....f....pp........ppppppX
TT.........pp....T......TTTT
TTTTTTTTTTTppTTTTTTTTTTTTTTT
TTTTTTTTTTTXXTTTTTTTTTTTTTTT`
  .trim()
  .split("\n");
