import { BODIES, SKIN, walker, type Body } from "../figure.ts";
import { INK } from "../lib.ts";

const pinafore: Body = {
  front: `
    ...yyyyyy...
    ..jjyyyyjj..
    .sjkkyykkjs.
    ..kkkkkkkk..
    .KKKKKKKKKK.
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..jjaaaajj..
    .sjaaaaaajs.
    ..kaaaaaak..
    .KKKKKKKKKK.
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...jkkjaaa..
    ...kkjJaaa..
    ...kkksaaa..
    ..KKKKKKKK..
    ....bbbb....`,
  hem: true,
};

const waders: Body = {
  front: `
    ..yyyyyyyy..
    .jjkyyyykjj.
    jjjkjjjjkjjj
    sjkkkkkkkkjs
    .kkkkkkkkkk.
    ..KKK..KKK..
    ..bbb..bbb..`,
  back: `
    ..yyyyyyyy..
    .jjkjjjjkjj.
    jjjjkjjkjjjj
    sjjjjkkjjjjs
    .kkkkkkkkkk.
    ..KKK..KKK..
    ..bbb..bbb..`,
  side: `
    ...yyyyyy...
    ..jjjjkjj...
    ..kjjjJkjj..
    ..kkkjJkkk..
    ..kkkksKkk..
    ....KKKK....
    ....bbbb....`,
};

const sailor: Body = {
  front: `
    ..yywwwwyy..
    jjyyywwyyyjj
    jjjyyyyyyjjj
    ss.jjyyjj.ss
    ...JJJJJJ...
    ...pp..pp...
    ...bb..bb...`,
  back: `
    ..yyyyyyyy..
    jjyyyyyyyyjj
    jjjwwwwwwjjj
    ss.jjjjjj.ss
    ...JJJJJJ...
    ...pp..pp...
    ...bb..bb...`,
  side: `
    ...wwyyyy...
    ...jjjjyyy..
    ...jjjJjyy..
    ...jjsJjj...
    ...JJsJJJ...
    ....pppp....
    ....bbbb....`,
};

const labcoat: Body = {
  front: `
    ...yyyyyy...
    ..jjyyyyjj..
    .jjjjyyjjjj.
    .oojjyyjmoo.
    ..jjjyyjjj..
    ..JJJppJJJ..
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..jjjjjjjj..
    .jjjjjjjjjj.
    .oojjjjjjoo.
    ..jjjJJjjj..
    ..JJJJJJJJ..
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...yjjjjj...
    ...jjjJjj...
    ...jjjJjj...
    ...jjoojj...
    ...JJJJJJ...
    ....bbbb....`,
  hem: true,
};

const torch: Body = {
  front: `
    f..yyyyyy..f
    F.jjyyyyvv.F
    ksjjjyyvvvsk
    k.jjjjvvvv.k
    ..yyyyyyyy..
    ...vv..jj...
    ...bb..bb...`,
  back: `
    f..yyyyyy..f
    F.vvvvvvjj.F
    ksvvvvvjjjsk
    k.vvvvjjjj.k
    ..yyyyyyyy..
    ...jj..vv...
    ...bb..bb...`,
  side: `
    f..yyyyyy...
    F..jjjjvv...
    k..jjjJvv...
    ksssjjJvv...
    ...yyyyyy...
    ....vvvv....
    ....bbbb....`,
};

const police: Body = {
  front: `
    ...yyyyyy...
    ..jjyyyyjj..
    .jjjjyyjwjj.
    .sjjjyyjjjs.
    ..eeeooeee..
    ...pp..pp...
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..jjjjjjjj..
    .jjjjjjjjjj.
    .sjjjjjjjjs.
    ..eeeeeeee..
    ...pp..pp...
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...jjjjjj...
    ...jjjJjj...
    ...jjjsjj...
    ...eeeeee...
    ....pppp....
    ....bbbb....`,
};

export const SHEETS = {
  youngster: () =>
    walker({
      body: BODIES.child,
      colours: {
        h: "#c86830",
        H: "#984830",
        s: SKIN.fair,
        j: "#48a460",
        J: "#2858a8",
        y: "#fffaf0",
      },
      front: `
        ......hh....
        .....hh.....
        ...hhhhhh...
        ..hhhhhhhH..
        .hhhhhhhhHH.
        .hhsshsshHH.
        .ssessssess.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ......hh....
        .....hh.....
        ...hhhhhh...
        ..hhhhhhhH..
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .shhhhhhHHs.
        ..hhhhhHHH..
        ...sssssss..`,
      side: `
        ....hh......
        .....hh.....
        ...hhhhhh...
        ..hhhhhhhH..
        .hhhhhhhhHH.
        .hsshhhhhHH.
        .sesssshhHH.
        ..ssssssHH..
        ..sssssss...`,
    }),
  schoolgirl: () =>
    walker({
      body: pinafore,
      colours: {
        h: "#341c28",
        H: "#22182c",
        s: SKIN.deep,
        r: "#f0b430",
        j: "#7a4c94",
        J: "#5c3878",
        k: "#4c90dc",
        K: "#3470c4",
        a: "#cc4030",
        y: "#fffaf0",
      },
      front: `
        ............
        ............
        ...hhhhhh...
        .rhhhhhhhHr.
        hhhhhhhhhhHH
        hhhhssssshHH
        hHsessssesHH
        H.sesssses.H
        ..ssssssss..`,
      back: `
        ............
        ............
        ...hhhhhh...
        .rhhhhhhhHr.
        hhhhhhhhhhHH
        hhhhhhhhhhHH
        hHhhhhhhhhHH
        H.hhhhhhHH.H
        ...ssssss...`,
      side: `
        ............
        ............
        ...hhhhhh...
        ..hhhhhrhH..
        .hhhhhhhhhhh
        .sssshhhhhHH
        .sesssshhHHH
        ..sssssshHH.
        ..ssssss....`,
    }),
  angler: () =>
    walker({
      body: waders,
      colours: {
        c: "#f0b430",
        C: "#c88820",
        h: "#c4bcb0",
        H: "#948c88",
        s: SKIN.tan,
        j: "#cc4030",
        J: "#a83030",
        y: "#cc4030",
        k: "#5c6c3c",
        K: "#44502c",
        b: INK,
      },
      front: `
        ............
        ............
        ....cccc....
        ...ccccCC...
        ..cccccCCC..
        cccccccccCCC
        .hhssssssHH.
        hhsessssesHH
        hHsesssseshH
        .hssssssssH.`,
      back: `
        ............
        ............
        ....cccc....
        ...ccccCC...
        ..cccccCCC..
        .ccccccccCC.
        cccccccccCCC
        cccccccccCCC
        hHhhhhhhhhHH
        .hHhhhhhhHH.`,
      side: `
        ............
        ............
        ....cccc....
        ...ccccCC...
        ..cccccCCC..
        ccccccccCCC.
        .sssshhhCCCC
        .sessshhhCCC
        ..ssssshhHH.
        ..ssssshHH..`,
    }),
  sailor: () =>
    walker({
      body: sailor,
      colours: {
        c: "#fffaf0",
        C: "#d8b890",
        h: "#341c28",
        H: "#22182c",
        s: SKIN.deep,
        j: "#fff0d4",
        J: "#d8b890",
        y: "#2858a8",
        w: "#fffaf0",
        p: INK,
      },
      front: `
        ............
        ............
        ...cccccc...
        .cccccccCCC.
        .CCCCCCCCCC.
        ..yyyyyyyy..
        .hssssssssh.
        .ssessssess.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ............
        ............
        ...cccccc...
        .cccccccCCC.
        .CCCCCCCCCC.
        ..yyyyyyyy..
        .hhhhhhhhhH.
        .shhhhhhHHs.
        ..hhhhhHHH..
        ...ssssss...`,
      side: `
        ............
        ............
        ...cccccc...
        .cccccccCCC.
        .CCCCCCCCCC.
        ..yyyyyyyyy.
        .sssshhhhHy.
        .sesssshhH..
        ..ssssshHH..
        ..sssssss...`,
    }),
  "bird-keeper": () =>
    walker({
      body: BODIES.cape,
      colours: {
        h: "#8a4a34",
        H: "#683428",
        s: SKIN.fair,
        r: "#4c90dc",
        R: "#2858a8",
        o: "#f0b430",
        j: "#fff0d4",
        J: "#d8b890",
        y: "#cc4030",
        k: "#2c7c54",
        K: "#1c5c48",
        p: "#3c3c58",
      },
      front: `
        ....rrrR....
        ....ererR...
        ....rooRR...
        ..hhhooHhh..
        .hhhhhhhhHH.
        .hhhhhsshHH.
        .hHssssssHH.
        .HsessssesH.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ....rrrR....
        ....rrrrR...
        .....RRRR...
        ..hhhhRHhh..
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .hhhhhhhHHH.
        ..HHhyyhHH..
        ....hhhH....`,
      side: `
        ....rrr.....
        ...errrRRR..
        ..oorrRRR...
        ...hhoohhh..
        ..hhhhhhhhH.
        .hhhhhhhhhH.
        .sssHhhhhyhh
        .sesssHhhhhH
        ..sssssHH.hH
        ..sssssss.H.`,
    }),
  mystic: () =>
    walker({
      body: BODIES.robe,
      colours: {
        c: "#a04878",
        C: "#783058",
        h: "#341c28",
        H: "#22182c",
        s: SKIN.tan,
        o: "#f0b430",
        j: "#2c8c88",
        J: "#1c6870",
        y: "#f0b430",
      },
      front: `
        ....cccC....
        ...ccccCC...
        ..cccccCCC..
        ..cccooCCC..
        .CCCCooCCCC.
        .hHssssssHh.
        .HsessssesH.
        .osesssseso.
        .ssssssssss.
        ..ssssssss..`,
      back: `
        ....cccC....
        ...ccccCC...
        ..cccccCCC..
        ..cccccCCC..
        .CCCCCCCCCC.
        .hhccccccHH.
        .hhhccccHHH.
        .ohhhccHHHo.
        ..hhhhhHHH..
        ...ssssss...`,
      side: `
        ....cccC....
        ...ccccCC...
        ..cccccCCC..
        .occcccCCC..
        .CCCCCCCCCC.
        .sssHhhhhccc
        .sesssHhhccC
        ..ssssoHhCC.
        ..ssssssHH..
        ..sssssss...`,
    }),
  "martial-artist": () =>
    walker({
      body: BODIES.gi,
      colours: {
        h: "#e8e4ec",
        H: "#b8b4c8",
        s: SKIN.deep,
        j: "#e87828",
        J: "#b85420",
        y: INK,
        d: "#b85420",
        p: "#e87828",
      },
      front: `
        ............
        ............
        ....ssss....
        ..ssssssss..
        h.ssssssss.H
        hhhhsssshhHH
        hhessssessHH
        .hsehhhhesH.
        ..hhsssshH..
        ..hssssssH..`,
      back: `
        ............
        ............
        ....ssss....
        ..ssssssss..
        h.ssssssss.H
        hhsssssssshH
        hhssssssssHH
        .hhssssssHH.
        ..hhhhhhHH..
        ...ssssss...`,
      side: `
        ............
        ............
        ....ssss....
        ..ssssssss..
        .sssssssshh.
        .hhhsssshhHH
        .sessssshhHH
        .hhhssssshH.
        ..hhsssshH..
        ..hsssssHH..`,
    }),
  scientist: () =>
    walker({
      body: labcoat,
      colours: {
        h: "#341c28",
        H: "#22182c",
        s: SKIN.tan,
        g: "#a8d4f4",
        k: "#5c5868",
        j: "#c8ecdc",
        J: "#8cc0b0",
        y: "#3c3c58",
        o: "#f0b430",
        m: "#cc4030",
        p: "#3c3c58",
      },
      front: `
        ............
        ............
        ...hhhhhH...
        ..hhhhhhHH..
        .hhhhhhhhHH.
        .hHssssssHh.
        .kkkkkkkkkk.
        .kgeggggegk.
        ..ssssssss..
        ..ssssssss..`,
      back: `
        ............
        ............
        ...hhhhhH...
        ..hhhhhhHH..
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .kkkkkkkkkk.
        .hhhhhhhhHH.
        ..hhhhhhHH..
        ...ssssss...`,
      side: `
        ............
        ............
        ...hhhhhH...
        ..hhhhhhhH..
        .hhhhhhhhHH.
        .ssshhhhhHH.
        .kkkkkkkkkH.
        .gegsshhHH..
        ..sssssshH..
        ..sssssss...`,
    }),
  "fire-juggler": () =>
    walker({
      body: torch,
      colours: {
        h: "#ee6444",
        H: "#cc4030",
        s: SKIN.fair,
        f: "#ffdc78",
        F: "#ee6444",
        v: "#7a4c94",
        j: "#f0b430",
        J: "#c88820",
        y: INK,
        k: "#5c5868",
      },
      front: `
        .....hh.....
        ....hhhH....
        ....hhhH....
        ...shhhHs...
        ..sshhhHss..
        .sssshHssss.
        .ssssssssss.
        .ssessssess.
        ..sesssses..
        ..ssssssss..`,
      back: `
        .....hh.....
        ....hhhH....
        ....hhhH....
        ...shhhHs...
        ..sshhhHss..
        .ssshhhHsss.
        .ssshhhHsss.
        .sssshHssss.
        ..ssssssss..
        ...ssssss...`,
      side: `
        ....hhhh....
        ...hhhhhhH..
        ..hhhhhhhHH.
        ...sssshhHH.
        ..ssssssshHH
        .ssssssssshH
        .ssssssssss.
        .sesssssss..
        ..ssssssss..
        ..sssssss...`,
    }),
  "police-officer": () =>
    walker({
      body: police,
      colours: {
        c: "#2858a8",
        C: INK,
        h: "#341c28",
        H: "#22182c",
        s: SKIN.fair,
        o: "#f0b430",
        w: "#f0b430",
        j: "#4c90dc",
        J: "#3470c4",
        y: INK,
        p: INK,
      },
      front: `
        ............
        ...cccccc...
        .cccccccCCC.
        cccccooCCCCC
        .CCCCCCCCCC.
        .eeeeeeeeee.
        .hHssssssHh.
        .HsessssesH.
        .hsessssesh.
        ..ssssssss..`,
      back: `
        ............
        ...cccccc...
        .cccccccCCC.
        cccccccCCCCC
        .CCCCCCCCCC.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        ..hhhhhhHH..
        ...hhhhHH...
        ....HHHH....`,
      side: `
        ............
        ...cccccc...
        .cccccccCCC.
        occcccccCCCC
        .CCCCCCCCCC.
        eeeehhhhhhH.
        .sssHhhhhhH.
        .sesssHhhHHH
        ..sssssHhHHH
        ..sssssss...`,
    }),
};
