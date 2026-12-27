import { BODIES, SKIN, walker, type Body } from "../figure.ts";

const boxer: Body = {
  front: `
    ...ssssss...
    .ssjjssjjss.
    .ssjjjjjjss.
    rrrjjjjjjrrr
    rr.yyyyyy.rr
    ...pp..pp...
    ...bb..bb...`,
  back: `
    ...ssssss...
    .ssjjssjjss.
    .ssjjjjjjss.
    rrrjjjjjjrrr
    rr.yyyyyy.rr
    ...pp..pp...
    ...bb..bb...`,
  side: `
    ...ssssss...
    ...jjssjj...
    ...jjssjj...
    .rrrjssjj...
    .rryyyyyy...
    ....pppp....
    ....bbbb....`,
};

const shift: Body = {
  front: `
    ...yyyyyy...
    ..jjjyyjjj..
    .sjjjyyjjjs.
    ..vvvyyvvv..
    ..JJJyyJJJ..
    ...pp..pp...
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..jjjjjjjj..
    .sjjjjjjjjs.
    ..vvvvvvvv..
    ..JJJJJJJJ..
    ...pp..pp...
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...jjjjjj...
    ...jjjJjj...
    ...vvvJvv...
    ...JJJsJJ...
    ....pppp....
    ....bbbb....`,
};

const champion: Body = {
  front: `
    ...yyyyyy...
    aaajyyyyjaaa
    .aajjyyjjaa.
    .sjjjaajjjs.
    ..jjjyyjjj..
    .JJJJppJJJJ.
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    aaajjjjjjaaa
    .aajjaajjaa.
    .sjjjaajjjs.
    ..jjjjjjjj..
    .JJJJJJJJJJ.
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...aaaaaj...
    ...jaaajj...
    ...jjjJjj...
    ...jjjsjj...
    ..JJJJJJJJ..
    ....bbbb....`,
  hem: true,
};

const overall: Body = {
  front: `
    ...yyyyyy...
    ..yjyyyyjy..
    .syjjjjjjys.
    ..yjjaajjy..
    ..JJJJJJJJ..
    ...JJ..JJ...
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..yjyyyyjy..
    .syyjjjjyys.
    ..yjjjjjjy..
    ..JJJJJJJJ..
    ...JJ..JJ...
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...yyyjyy...
    ...jjyyyy...
    ...jjjsyy...
    ...JJJJJJ...
    ....JJJJ....
    ....bbbb....`,
};

const aide: Body = {
  front: `
    ...yyyyyy...
    ..jjyyyyjj..
    .sjkkaakkjs.
    ..skwwwwks..
    ..JkkkkkkJ..
    ...pp..pp...
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..jjjjjjjj..
    .sjjjjjjjjs.
    ..jjjjjjjj..
    ..JJJJJJJJ..
    ...pp..pp...
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...jjjjjj...
    .kkksssJj...
    .kwkjjJjj...
    .kkkJJJJJ...
    ....pppp....
    ....bbbb....`,
};

const guard: Body = {
  front: `
    ...yyyyyy...
    .aajjyyjjaa.
    .sjjjajjjjs.
    ..jjjajjjj..
    ..yyyaayyy..
    ...pp..pp...
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    .aajjjjjjaa.
    .sjjjjjjjjs.
    ..jjjjjjjj..
    ..yyyyyyyy..
    ...pp..pp...
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...jaajjj...
    ...jjjJjj...
    ...jjjsjj...
    ...yyyyyy...
    ....pppp....
    ....bbbb....`,
};

export const SHEETS = {
  "mushroom-grower": () =>
    walker({
      body: BODIES.apron,
      colours: {
        h: "#e8e4ec",
        H: "#b8b4c8",
        s: SKIN.tan,
        c: "#b078d0",
        C: "#8450a8",
        a: "#f4e4ff",
        j: "#686090",
        J: "#484470",
        y: "#686090",
        w: "#ecc090",
      },
      front: `
        ............
        ....cccc....
        ..cacccaCC..
        .cccccccCCC.
        ccaccccacCCC
        CCCCCCCCCCCC
        .hHssssssHh.
        .HsessssesH.
        .hsessssesh.
        .h.ssssss.h.`,
      back: `
        ............
        ....cccc....
        ..cacccaCC..
        .cccccccCCC.
        ccaccccacCCC
        CCCCCCCCCCCC
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .HhhhhhhhHH.
        .H.sHHHHs.H.`,
      side: `
        ............
        .....cccc...
        ...cacccaCC.
        ..cccccccCCC
        .ccaccccacCC
        .CCCCCCCCCCC
        .sssHhhhhhh.
        .sesssHhhhH.
        ..sssssHhHH.
        ..sssssssHH.`,
    }),
  boxer: () =>
    walker({
      body: boxer,
      colours: {
        h: "#c86830",
        H: "#984830",
        s: SKIN.fair,
        c: "#4c90dc",
        C: "#3470c4",
        j: "#fffaf0",
        y: "#f0b430",
        r: "#e04c3c",
        p: "#3c3c58",
      },
      front: `
        ............
        ............
        ...ccwwcc...
        ..cccwwcCC..
        .cccccccCCC.
        .cchhhhhhCC.
        cccssssssCCC
        ccsessssesCC
        .csessssesC.
        ..ssssssss..`,
      back: `
        ............
        ............
        ...ccwwcc...
        ..cccwwcCC..
        .ccccwwcCCC.
        .cccccccCCC.
        cccccccccCCC
        cccCCCCCCCCC
        .CCHhhhhHCC.
        ...sHHHHs...`,
      side: `
        ............
        ............
        ....wwcccc..
        ..wwccccCCC.
        .wwcccccCCCC
        .hhccccccCCC
        .ssscccccCC.
        .sessscccCC.
        ..ssssschCh.
        ..sssssss...`,
    }),
  "night-shift": () =>
    walker({
      body: shift,
      colours: {
        h: "#4c3458",
        H: "#341c40",
        s: SKIN.fair,
        c: "#948c88",
        a: "#fff0b0",
        v: "#c8ec9c",
        j: "#5c5868",
        J: "#444054",
        y: "#282840",
      },
      front: `
        ............
        ....hhhh....
        ..hhhhhhhh..
        .hhhaaaahhH.
        .cccaaaaccc.
        .hhhhhhhhhH.
        .hhhhhhssHH.
        .hsesssseHH.
        ..sesssseH..
        ..ssssssss..`,
      back: `
        ............
        ....hhhh....
        ..hhhhhhhh..
        .hhhhhhhhhH.
        .cccccccccc.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        ..HhhhhhHH..
        ...sHHHHs...`,
      side: `
        ............
        .....hhhh...
        ...hhhhhhhh.
        .aahhhhhhhH.
        .aacccccccc.
        .hhhhhhhhhh.
        .sshhhhhhhh.
        .sesssHhhhH.
        ..sssssHhH..
        ..sssssss...`,
    }),
  champion: () =>
    walker({
      body: champion,
      colours: {
        h: "#48486c",
        H: "#30304c",
        s: SKIN.deep,
        c: "#fff6e4",
        C: "#d8b890",
        a: "#ffdc78",
        j: "#e88830",
        J: "#b86020",
        y: "#fffaf0",
      },
      front: `
        .c........C.
        .cc......CC.
        ..cchhhhCC..
        ..hcchhCCh..
        .hhhaaaahhH.
        .hhhhhhhhHH.
        hhHssssssHhh
        hHsessssesHh
        hHsessssesHh
        hHssssssssHh`,
      back: `
        .c........C.
        .cc......CC.
        ..cchhhhCC..
        ..hcchhCCh..
        .hhhaaaahhH.
        .hhhhhhhhHH.
        hhhhhhhhhhHH
        hhhhhhhhhHHH
        hhhhhhhhhHHH
        .HhhhhhhHHH.`,
      side: `
        ........cc..
        .......ccC..
        ....hhccC...
        ...hhccChh..
        .aaaahhhhhh.
        .hhhhhhhhhhh
        .sssHhhhhhhh
        .sesssHhhhhH
        ..sssssHhhhH
        ..ssssssHhHH`,
    }),
  "capsule-maker": () =>
    walker({
      body: BODIES.apron,
      colours: {
        h: "#e8e4ec",
        H: "#b8b4c8",
        s: SKIN.deep,
        a: "#f0b430",
        j: "#8c9440",
        J: "#687030",
        y: "#fff0d4",
        w: "#c86830",
      },
      front: `
        ............
        ...hh..hh...
        ..hhhhhhhH..
        .hhhhhhhhhH.
        hhhhhhhhhhHH
        hhhssssaaaHH
        .HssssaggaH.
        .HsessaegaH.
        ..sesssaaa..
        ..ssssssss..`,
      back: `
        ............
        ...hh..hh...
        ..hhhhhhhH..
        .hhhhhhhhhH.
        hhhhhhhhhhHH
        hhhhhhhhhhHH
        .hhhhhhhhHH.
        .HhhhhhhHHH.
        ..HHhhhhHH..
        ...sHHHHs...`,
      side: `
        ............
        ....hh..hh..
        ...hhhhhhhh.
        ..hhhhhhhhhH
        .hhhhhhhhhHH
        .aaashhhhhHH
        aggasHhhhhH.
        aegasssHhhH.
        .aaasssHhH..
        ..sssssss...`,
    }),
  "box-inventor": () =>
    walker({
      body: overall,
      colours: {
        h: "#683428",
        H: "#4c2c34",
        s: SKIN.tan,
        c: "#ffd83c",
        C: "#e0a020",
        a: "#fff6e4",
        j: "#4c90dc",
        J: "#3470c4",
        y: "#ee6444",
      },
      front: `
        ............
        ............
        ....ccaC....
        ..cccaaCCC..
        .ccccaaCCCC.
        cccccccccCCC
        .hHssssssHh.
        hHsessssesHh
        h.sesssses.h
        ..ssssssss..`,
      back: `
        ............
        ............
        ....ccaC....
        ..cccaaCCC..
        .ccccaaCCCC.
        cccccccccCCC
        .hhhhhhhhHH.
        hhhhhhhhhhHH
        h.HhhhhhHH.H
        ...sHHHHs...`,
      side: `
        ............
        ............
        .....ccaC...
        ...cccaaCCC.
        ..ccccaaCCCC
        ccccccccccCC
        .sssHhhhhhh.
        .sesssHhhhHh
        ..sssssHhHhh
        ..sssssss...`,
    }),
  aide: () =>
    walker({
      body: aide,
      colours: {
        h: "#341c28",
        H: "#22182c",
        s: SKIN.fair,
        a: "#5c5868",
        j: "#78d0b0",
        J: "#48a088",
        y: "#fffaf0",
        w: "#fffaf0",
      },
      front: `
        ............
        ............
        ...hhhhhh...
        ..hhhhhhhH..
        .hhhhhhhhhH.
        .hhhhhhhhHH.
        .hhssssssHH.
        .hsessssesH.
        .hsessssesH.
        .HHssssssHH.`,
      back: `
        ............
        ............
        ...hhhhhh...
        ..hhhhhhhH..
        .hhhhhhhhhH.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .hhhhhhhHHH.
        .HHHHHHHHHH.`,
      side: `
        ............
        ............
        ....hhhhhh..
        ..hhhhhhhhH.
        .hhhhhhhhhhH
        .hhhhhhhhhhH
        .sssshhhhhhH
        .sessshhhhhH
        ..ssssshhhHH
        ..ssssssHHH.`,
    }),
  "radio-host": () =>
    walker({
      body: BODIES.plain,
      colours: {
        h: "#4c3458",
        H: "#341c40",
        s: SKIN.deep,
        c: "#ff9838",
        C: "#d86820",
        a: "#c4bcb0",
        j: "#38c0b8",
        J: "#209090",
        y: "#fff0d4",
        p: "#3c3c58",
      },
      front: `
        ............
        ...aaaaaa...
        ..ahhhhhha..
        .ahhhhhhhhH.
        hahhhhhhhhaH
        cchhhhhhhhCC
        ccHssssssHCC
        ccsessssesCC
        .CsessssesC.
        ..ssssssss..`,
      back: `
        ............
        ...aaaaaa...
        ..ahhhhhha..
        .ahhhhhhhhH.
        hahhhhhhhhaH
        cchhhhhhhhCC
        cchhhhhhhHCC
        cchhhhhhHHCC
        .CHhhhhhHHC.
        ...sHHHHs...`,
      side: `
        ............
        .....aaa....
        ...hhhaahh..
        ..hhhhhaahhH
        .hhhhhhaahhH
        .hhhhhhcchhH
        .sssHhccCChH
        .sesssccCCH.
        ..sssssHhH..
        ..sssssss...`,
    }),
  "gate-guard": () =>
    walker({
      body: guard,
      colours: {
        h: "#683428",
        H: "#4c2c34",
        s: SKIN.tan,
        c: "#2c7c54",
        C: "#1c5c48",
        a: "#ffdc78",
        j: "#2c7c54",
        J: "#1c5c48",
        y: "#30304c",
      },
      front: `
        ............
        ............
        ..cccccccC..
        ..cccaacCC..
        ..CCCaaCCC..
        .yyyyyyyyyy.
        .hHssssssHh.
        .HsessssesH.
        ..sehhhhes..
        ..ssssssss..`,
      back: `
        ............
        ............
        ..cccccccC..
        ..ccccccCC..
        ..CCCCCCCC..
        .CCCCCCCCCC.
        .hhhhhhhhHH.
        .HhhhhhhHHH.
        ..HHhhhhHH..
        ...sHHHHs...`,
      side: `
        ............
        ............
        ...cccccccC.
        ...caacccCC.
        ...CaaCCCCC.
        yyyyyyyyyyC.
        .sssHhhhhhh.
        .sesssHhhhH.
        .hhhsssHhH..
        ..sssssss...`,
    }),
};
