import { SKIN, walker, type Body } from "../figure.ts";
import { INK } from "../lib.ts";

const ski: Body = {
  front: `
    a..yyyyyy..a
    a.jjyyyyjj.a
    asjjjwwjjjsa
    a.jjjwwjjj.a
    A.JJJJJJJJ.A
    ...pp..pp...
    ...bb..bb...`,
  back: `
    a..yyyyyy..a
    .aajjjjjjaa.
    .saajjjjaas.
    ..jaajjaaj..
    ..JJAAJJAA..
    ...AA..pp...
    ...bb..bb...`,
  side: `
    ...yyyyyyaa.
    ...jjjjjjaa.
    ...jjjJjjaa.
    ...jjjsjjaa.
    ...JJJJJJaa.
    ....pppp.AA.
    ....bbbb....`,
  hem: true,
};

const board: Body = {
  front: `
    ...yyyyyy.aa
    ..jjyyyyjjww
    .jjjjJJjjjaa
    .sjjjJJjjsaA
    ..JJJJJJJJww
    ..ppp..ppp..
    ..bbb..bbb..`,
  back: `
    ...yaaaay...
    ..jjaaaajj..
    .jjjwwwwjjj.
    .sjjaaaajjs.
    ..JJwwwwJJ..
    ...ppAApp...
    ..bbb..bbb..`,
  side: `
    ...yyyyyaa..
    ...jjjjjww..
    ...jjjJjaa..
    ...jjjsjaA..
    ...JJJJJww..
    ....ppppAA..
    ....bbbb....`,
  hem: true,
};

const tails: Body = {
  front: `
    ...wwrrww...
    ..jjwrrwjj..
    .sjjjwwjjjsk
    ..jjjjjjjj.k
    ..JJJppJJJ.k
    ..JJ.pp.JJ.k
    ...bb..bb...`,
  back: `
    ...wwwwww...
    ..jjjjjjjj..
    ksjjjjjjjjs.
    k.jjjJJjjj..
    k.JJJJJJJJ..
    k.JJ.pp.JJ..
    ...bb..bb...`,
  side: `
    ...wrjjjj...
    ...rjjjjj...
    ..kjjjJjj...
    ..ksjjJjjj..
    ..k.jjjJJJ..
    ..k..pp.JJ..
    ....bbbb....`,
  hem: true,
};

const gown: Body = {
  front: `
    ...yssssy...
    ..jjyyyyjj..
    .wwjjjjjjww.
    ..wjyyyyjw..
    ..jjjjjjJJ..
    .jjjjjjjJJJ.
    jjjbbjjbbJJJ`,
  back: `
    ...yssssy...
    ..jjjjjjjj..
    .wwjjjjjjww.
    ..wjyyyyjw..
    ..jjjjjjJJ..
    .jjjjjjjJJJ.
    jjjbbjjbbJJJ`,
  side: `
    ...ssjjj....
    ...jjjjjj...
    ...jjwwjj...
    ...yywwyy...
    ...jjjjjjJ..
    ..jjjjjjjJJ.
    ..jjbbbbJJJJ`,
  hem: true,
};

const overall: Body = {
  front: `
    ...jjjjjj...
    ..jjojjojj..
    .sjjooooojs.
    ..ooooooOO..
    ...oo..OO...
    ...bb..bb...`,
  back: `
    ...jjjjjj...
    ..jjojjojj..
    .sjjjoojjjs.
    ..ooooooOO..
    ...oo..OO...
    ...bb..bb...`,
  side: `
    ...jjjjj....
    ...jojJj....
    ...oooso....
    ...ooooOO...
    ....oooo....
    ....bbbb....`,
};

const fan: Body = {
  front: `
    ..kyyyyyyk..
    .jkjwwwwjkj.
    sjkwewwewkjs
    sjjwwwwwwjjs
    .JJJwwwwJJJ.
    ...pp..pp...
    ...bb..bb...`,
  back: `
    ...kkkkkk...
    .jkkkkkkkkj.
    sjkKKKKKKkjs
    sjkkkwwkkkjs
    .JKKKKKKKKJ.
    ...pp..pp...
    ...bb..bb...`,
  side: `
    ..yyyyyykk..
    ..wwjjjkkkk.
    ..wwjJjkKKk.
    ..wwjsjkkkk.
    ..JJJJJKKK..
    ....pppp....
    ....bbbb....`,
};

const cycle: Body = {
  front: `
    ...yyyyyy...
    ..jjyyyyjj..
    .sjwwwwwwjs.
    .ejjjjjjjje.
    ...pppppp...
    ...ss..ss...
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..jjjjjjjj..
    .sjwwwwwwjs.
    .ejJJJJJJje.
    ...pppppp...
    ...ss..ss...
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...jjjjjj...
    ...wwwJww...
    ...jjesjj...
    ...pppppp...
    ....ssss....
    ....bbbb....`,
};

const broad: Body = {
  front: `
    ..yyyyyyyy..
    yyjjwwwwjjyy
    jjjjjwwjjjjj
    sjJkkkkkkJjs
    .jjjjyyjjjj.
    .JJJJppJJJJ.
    ..bbb..bbb..`,
  back: `
    ..yyyyyyyy..
    yyjjjjjjjjyy
    jjjjjjjjjjjj
    sjJkkkkkkJjs
    .jjjjJJjjjj.
    .JJJJJJJJJJ.
    ..bbb..bbb..`,
  side: `
    ...yyyyyy...
    ..jjyyyyjj..
    ..jjjJJjjj..
    ..kkkJskkk..
    ..jjjjjjjj..
    ..JJJJJJJJ..
    ...bbbbbb...`,
  hem: true,
};

const poncho: Body = {
  front: `
    ...yjjjjy...
    ..jjjjjjjj..
    .jjjjjjjjJJ.
    tttttttttttt
    sJJJJJJJJJJs
    ...pp..pp...
    ...bb..bb...`,
  back: `
    ...jjjjjj...
    ..jjjjjjjj..
    .jjjjjjjjJJ.
    tttttttttttt
    .JJJJJJJJJJ.
    ...pp..pp...
    ...bb..bb...`,
  side: `
    ...yjjjj....
    ...jjjjjj...
    ..jjjjjjjJ..
    ..ttttttttt.
    ..JJJsJJJJ..
    ....pppp....
    ....bbbb....`,
};

const basket: Body = {
  front: `
    ...yyyyyy...
    ..jwyyyywj..
    .sjwjwjwjs..
    ..wjwjwjwskk
    .jwjwjwjwrrr
    ...ss..sskKk
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..jwjwjwjw..
    ..sjwjwjwjs.
    kkswjwjwjw..
    rrrjwjwjwjw.
    kKkss..ss...
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...jwjwjw...
    ..wjwsjwj...
    .kkkwjwjw...
    .rrrjwjwjw..
    .kKkssss....
    ....bbbb....`,
  hem: true,
};

export const SHEETS = {
  skier: () =>
    walker({
      body: ski,
      colours: {
        h: "#c86830",
        H: "#984830",
        s: SKIN.fair,
        c: "#fffaf0",
        C: "#d8b890",
        j: "#8a54a8",
        J: "#643880",
        y: "#fffaf0",
        a: "#4c90dc",
        A: "#2858a8",
        p: "#3c3c58",
      },
      front: `
        .....cc.....
        a....cc....a
        a..cccccC..a
        a.cccccccC.a
        a.kggkkggk.a
        ahCCCCCCCChA
        ahHssssssHha
        ahsessssesha
        a.sesssses.a
        a.ssssssss.a`,
      back: `
        .....cc.....
        a....cc....a
        a..cccccC..a
        a.cccccccC.a
        a.kkkkkkkk.a
        aaCCCCCCCCaa
        aahhhhhhhhaa
        .aahhhhhhaa.
        .haahhhhaaH.
        ..aassssaa..`,
      side: `
        ........cc..
        ........cc..
        ...cccccCaa.
        ..ccccccccaa
        ..kggkkkkkaa
        ..CCCCCCCCaa
        ..sssshhhhaa
        ..sessshhhaa
        ..sessshhHaa
        ..ssssssHaa.`,
    }),
  snowboarder: () =>
    walker({
      body: board,
      colours: {
        h: "#341c28",
        s: SKIN.deep,
        c: "#f0b430",
        C: "#c88820",
        j: "#f0b430",
        J: "#c88820",
        y: "#c88820",
        a: "#4c90dc",
        A: "#2858a8",
        p: "#3c3c58",
        w: "#fffaf0",
      },
      front: `
        ............
        ....cccc....
        ...ccccCC.aa
        ..cccccccCaa
        ..kggkkggkww
        ..chhhhhhCaa
        ..chhhsshCaa
        ..cessssecaa
        ..cesssseCww
        ...cssssC.aa`,
      back: `
        ............
        ....cccc....
        ..ccccccCC..
        .cccccccccC.
        .ckkkkkkkkC.
        .cccccccCCC.
        .ccccaaCCCC.
        .cccaaaaCCC.
        .cccwwwwCCC.
        ..CCaaaaCC..`,
      side: `
        ............
        ....cccc....
        ...ccccccaa.
        ..cccccccaa.
        .kggkkkkkww.
        ..hhhhccaaC.
        ..shssccaaC.
        ..sesscCaa..
        ..sesscCww..
        ..sssscCaa..`,
    }),
  gentleman: () =>
    walker({
      body: tails,
      colours: {
        h: "#e8e4ec",
        H: "#b8b4c8",
        s: SKIN.deep,
        c: "#7c5044",
        C: "#5c3c3c",
        j: "#948c88",
        J: "#5c5868",
        y: "#fffaf0",
        r: "#cc4030",
        p: INK,
        k: "#f0b430",
        b: INK,
      },
      front: `
        ...cccccC...
        ...cccccC...
        ...cccccC...
        ...yyyyyy...
        .ccccccccCC.
        .hHssssssHh.
        .hsessssekh.
        ..sesssssk..
        ..shhhhhhs..
        ..hhssssHH..`,
      back: `
        ...cccccC...
        ...cccccC...
        ...cccccC...
        ...yyyyyy...
        .ccccccccCC.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        ..hhhhhhHH..
        ..sHhhhhHs..
        ...ssssss...`,
      side: `
        ...cccccC...
        ...cccccC...
        ...cccccC...
        ...yyyyyy...
        .ccccccccCC.
        ..ssssshhH..
        ..sessshhH..
        ..sekssshH..
        .hhhhsssH...
        ..hsssss....`,
    }),
  socialite: () =>
    walker({
      body: gown,
      colours: {
        h: "#341c28",
        H: "#22182c",
        s: SKIN.fair,
        c: "#b0487c",
        C: "#843060",
        j: "#b0487c",
        J: "#843060",
        y: "#f0b430",
        b: INK,
      },
      front: `
        ........ww..
        .......www..
        ...ccccwwC..
        ..ccccccCC..
        ..yyyyyyyy..
        cccccccccCCC
        CCCCCCCCCCCC
        .hsessssesh.
        .hsesssseshh
        .hssssssssH.`,
      back: `
        ..ww........
        ..www.......
        ..CwwccccC..
        ..ccccccCC..
        ..yyyyyyyy..
        cccccccccCCC
        CCCCCCCCCCCC
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        ..HhhhhhHH..`,
      side: `
        .........ww.
        ........www.
        ...ccccwwC..
        ..cccccccC..
        ..yyyyyyyy..
        cccccccccCCC
        CCCCCCCCCCCC
        ..sessshhh..
        ..sessshhhh.
        ..ssssssHHH.`,
    }),
  "twin-a": () =>
    walker({
      body: overall,
      colours: {
        h: "#8a4a34",
        H: "#683428",
        s: SKIN.tan,
        j: "#f0b430",
        J: "#c88820",
        o: "#4c90dc",
        O: "#3470c4",
        t: "#4c90dc",
      },
      front: `
        ............
        .hh.........
        hhhhhhhhh...
        htthhhhhhh..
        hhhhhhhhhhh.
        .hhhhhhhhHH.
        .hHssssssHH.
        .HsessssesH.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ............
        .........hh.
        ...hhhhhhhhh
        ..hhhhhhhtth
        .hhhhhhhhhhh
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        ..HhhhhhHH..
        ...ssssss...`,
      side: `
        ............
        .........hh.
        ...hhhhhhhh.
        ..hhhhhhhtt.
        .hhhhhhhhhH.
        .hhhhhhhhhH.
        .ssssshhhH..
        .sessshhhH..
        .sesssshH...
        ..sssssH....`,
    }),
  "twin-b": () =>
    walker({
      body: overall,
      colours: {
        h: "#8a4a34",
        H: "#683428",
        s: SKIN.tan,
        j: "#4c90dc",
        J: "#3470c4",
        o: "#f0b430",
        O: "#c88820",
        t: "#f0b430",
      },
      front: `
        ............
        .........hh.
        ...hhhhhhhhh
        ..hhhhhhhtth
        .hhhhhhhhhhh
        .hhhhhhhhHH.
        .hHssssssHH.
        .HsessssesH.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ............
        .hh.........
        hhhhhhhhh...
        htthhhhhhh..
        hhhhhhhhhhh.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        ..HhhhhhHH..
        ...ssssss...`,
      side: `
        ............
        ............
        ...hhhhhh...
        ..hhhhhhhh..
        .hhhhhhhhhH.
        .hhhhhhhthhh
        .sssshhhthhH
        .sessshhhhH.
        .sessssHhH..
        ..sssssH....`,
    }),
  "creature-fan": () =>
    walker({
      body: fan,
      colours: {
        h: "#c86830",
        H: "#984830",
        s: SKIN.fair,
        c: "#a884d0",
        C: "#7c5ca8",
        j: "#7cc870",
        J: "#48a460",
        y: "#fffaf0",
        p: "#3470c4",
      },
      front: `
        .cc......CC.
        .cwc....CwC.
        .cccccccCCC.
        ..ccccccCC..
        .ccwecccweC.
        .CCCCCCCCCC.
        .hHssssssHh.
        .HsessssesH.
        ..sesssses..
        ..ssssssss..`,
      back: `
        .cc......CC.
        .ccc....CCC.
        .cccccccCCC.
        ..ccccccCC..
        .ccccccccCC.
        .CCCCCCCCCC.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        ..HhhhhhHH..
        ...ssssss...`,
      side: `
        ......cc....
        .....cwcCC..
        ...cccccCC..
        ..cccccccC..
        .cwecccccCC.
        .CCCCCCCCCC.
        ..ssssshhH..
        ..sessshhH..
        ..sessshH...
        ..sssssH....`,
    }),
  cyclist: () =>
    walker({
      body: cycle,
      colours: {
        h: "#341c28",
        H: "#22182c",
        s: SKIN.tan,
        c: "#fffaf0",
        C: "#d8b890",
        j: "#f060a0",
        J: "#c03c7c",
        y: INK,
        p: INK,
        b: "#f0b430",
      },
      front: `
        ............
        ....cccc....
        ..ccjccjCC..
        .cccjccjCCC.
        .ccjccccjCC.
        .hCCCCCCCCh.
        .hkkkkkkkkh.
        ..sesssses..
        ..sesssses..
        ..ssssssss..`,
      back: `
        ............
        ....cccc....
        ..ccjccjCC..
        .cccjccjCCC.
        .ccjccccjCC.
        .hCCCCCCCCh.
        .hhhhhhhhhH.
        ..hhhhhhHH..
        ...shhhHs...
        ....shHs....`,
      side: `
        ............
        ....ccccc...
        ..ccjcjcjC..
        .ccjcjcjcCC.
        .cccccccccCC
        ..CCCCCCChh.
        .kkkkshhhhhh
        ..sessshh.hH
        ..sessssH.HH
        ..sssssH....`,
    }),
  "veteran-man": () =>
    walker({
      body: broad,
      colours: {
        h: "#c4bcb0",
        H: "#948c88",
        s: SKIN.tan,
        j: "#687c40",
        J: "#485c2c",
        y: "#d8b890",
        w: INK,
        k: INK,
        p: INK,
        b: "#22182c",
      },
      front: `
        ............
        ............
        ..hhhhhhhH..
        ..hhhhhhHH..
        .hhhhhhhhHH.
        .hHsssssyHh.
        .HsessssyeH.
        ..sesssses..
        ..sHHssHHs..
        ..ssHHHHss..`,
      back: `
        ............
        ............
        ..hhhhhhhH..
        ..hhhhhhHH..
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .hhhhhhhHHH.
        ..hhhhhhHH..
        ..sHHHHHHs..
        ..ssssssss..`,
      side: `
        ............
        ............
        ..hhhhhhH...
        ..hhhhhhhH..
        .hhhhhhhhH..
        .sssssshhH..
        .sessssshH..
        .sesssshH...
        .sHHsssH....
        ..HHHsss....`,
    }),
  "veteran-woman": () =>
    walker({
      body: poncho,
      colours: {
        h: "#e8e4ec",
        H: "#b8b4c8",
        s: SKIN.deep,
        c: "#cc4030",
        C: "#a83030",
        j: "#565098",
        J: "#3c3874",
        y: "#e8e4ec",
        t: "#f0b430",
        p: "#3c3c58",
        b: "#22182c",
      },
      front: `
        ............
        ............
        ....hhhh....
        ..hhhhhhhh..
        .hhhhhhhhhH.
        .ccccccccCC.
        .hHssssssHh.
        .HsessssesHh
        .hsesssseshH
        .HssssssssHh`,
      back: `
        ............
        ............
        ....hhhh....
        ..hhhhhhhh..
        .hhhhhhhhhH.
        .ccccccccCC.
        .hhhhHHhhHH.
        .hhhhhhhhHH.
        ..hhHhhHhH..
        ...shhhHs...`,
      side: `
        ............
        ............
        ....hhhh....
        ..hhhhhhhh..
        .hhhhhhhhhH.
        .ccccccccCC.
        ..sssshhhH..
        ..sessshhhh.
        ..sessssHhH.
        ..sssss..hh.`,
    }),
  picnicker: () =>
    walker({
      body: basket,
      colours: {
        h: "#f0b430",
        H: "#c88820",
        s: SKIN.fair,
        c: "#cc4030",
        C: "#a83030",
        j: "#4c90dc",
        w: "#fffaf0",
        y: "#fffaf0",
        r: "#cc4030",
      },
      front: `
        ............
        ............
        ....cccc....
        ..cccwccCC..
        .ccwcccwcCC.
        .ChhhhhhhhC.
        hhHssssssHhh
        hHsessssesHh
        Hhsesssseshh
        ..ssssssss..`,
      back: `
        ............
        ............
        ....cccc....
        ..cccwccCC..
        .ccwcccwcCC.
        .ccccwccCCC.
        hhhCCccCChhh
        hHhhCCCChhHh
        Hhhhhcchhhhh
        ...ssCCss...`,
      side: `
        ............
        ............
        ....cccc....
        ..cccwccCC..
        .ccwcccwcCC.
        .hhhhhhhcCCC
        .sssshhhhhC.
        .sessshhhhh.
        .sesssshHhH.
        ..sssss.....`,
    }),
};
