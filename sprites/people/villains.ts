import { SKIN, walker, type Body } from "../figure.ts";

const grunt: Body = {
  front: `
    ...yyyyyy...
    ..jjyyyyjj..
    .sjjjyyjjjs.
    ..jjjjjjjj..
    ..yyyyyyyy..
    ...pp..pp...
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..jjjjjjjj..
    .sjjjjjjjjs.
    ..jjjjjjjj..
    ..yyyyyyyy..
    ...pp..pp...
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...yjjjjj...
    ...jjjJjj...
    ...jjjsjj...
    ...yyyyyy...
    ....pppp....
    ....bbbb....`,
};

const tunic: Body = {
  front: `
    ...yyyyyy...
    ..jjyyyyjj..
    .sjjjyyjjjs.
    ..yyyyyyyy..
    .JJJJJJJJJJ.
    ...ss..ss...
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..jjjjjjjj..
    .sjjjjjjjjs.
    ..yyyyyyyy..
    .JJJJJJJJJJ.
    ...ss..ss...
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...yjjjjj...
    ...jjjJjj...
    ...yyysyy...
    ..JJJJJJJJ..
    ....ssss....
    ....bbbb....`,
};

const long: Body = {
  front: `
    ...yyyyyy...
    ..jjyyyyjj..
    .sjjjyyjjjs.
    ..jjjyyjjj..
    ..jjjyyjjj..
    .JJJJppJJJJ.
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..jjjyyjjj..
    .sjjjyyjjjs.
    ..jjjjjjjj..
    ..jjjjjjjj..
    .JJJJJJJJJJ.
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...yjjjjj...
    ...yjjJjj...
    ...yjjJjj...
    ...jjjsjj...
    ..JJJJJJJJ..
    ....bbbb....`,
  hem: true,
};

const sash: Body = {
  front: `
    ...yyyyyy...
    ..jjjjjyyy..
    .sjjjjyyjjs.
    ..jjyyyjjj..
    ..yyyJJJJJ..
    ...pp..pp...
    ...bb..bb...`,
  back: `
    ...yyyyyy...
    ..yyyjjjjj..
    .sjjyyjjjjs.
    ..jjjyyyjj..
    ..JJJJJyyy..
    ...pp..pp...
    ...bb..bb...`,
  side: `
    ...yyyyyy...
    ...jjjjyy...
    ...jjjJyj...
    ...jjysjj...
    ...yyJJJJ...
    ....pppp....
    ....bbbb....`,
};

const mantle: Body = {
  front: `
    .yyyyyyyyyy.
    jjjyyyyyyjjj
    sjjjjyyjjjjs
    .jjjjyyjjjj.
    .jjjjyyjjjj.
    .JJJJyyJJJJ.
    ...bb..bb...`,
  back: `
    .yyyyyyyyyy.
    jjjjjjjjjjjj
    sjjjjyyjjjjs
    .jjjjyyjjjj.
    .jjjjjjjjjj.
    .JJJJJJJJJJ.
    ...bb..bb...`,
  side: `
    ..yyyyyyy...
    ..yjjjjjyy..
    ..yjjjJjjj..
    ..yjjjJjjj..
    ..yjjjsjjj..
    ..JJJJJJJJ..
    ....bbbb....`,
  hem: true,
};

export const SHEETS = {
  "grunt-cap": () =>
    walker({
      body: grunt,
      colours: {
        j: "#6c3470",
        J: "#48204c",
        y: "#d0ec48",
        c: "#6c3470",
        C: "#48204c",
        p: "#341c38",
        b: "#22182c",
        h: "#341c28",
        H: "#22182c",
        s: SKIN.fair,
      },
      front: `
        ............
        ...y....y...
        ...y....y...
        ...cccccC...
        ..ccccccCC..
        .yyyyyyyyyy.
        .hHssssssHh.
        .HsessssesH.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ............
        ...y....y...
        ...y....y...
        ...cccccC...
        ..ccccccCC..
        .yyyyyyyyyy.
        .hhhhhhhhhH.
        .HhhhhhhhHH.
        ..HHhhhHHH..
        ...sssss....`,
      side: `
        ............
        ....y..y....
        ....y..y....
        ...cccccC...
        ..ccccccCC..
        yyyyyyyyyyy.
        .sssHhhhhhH.
        .sesssHhhHH.
        ..sssssHHH..
        ..sssssss...`,
    }),
  "grunt-bunches": () =>
    walker({
      body: tunic,
      colours: {
        j: "#6c3470",
        J: "#48204c",
        y: "#d0ec48",
        c: "#6c3470",
        C: "#48204c",
        b: "#22182c",
        h: "#e87828",
        H: "#b85018",
        s: SKIN.deep,
      },
      front: `
        ............
        ...y....y...
        ...y....y...
        ...cccccC...
        ..ccccccCC..
        .yyyyyyyyyy.
        hhHssssssHhh
        hhsessssesHH
        HHsessssesHH
        ..ssssssss..`,
      back: `
        ............
        ...y....y...
        ...y....y...
        ...cccccC...
        ..ccccccCC..
        .yyyyyyyyyy.
        hhhhhhhhhhhh
        hhHhhhhhhHHH
        HH.HhhhhH.HH
        ....ssss....`,
      side: `
        ............
        ....y..y....
        ....y..y....
        ...cccccC...
        ..ccccccCC..
        yyyyyyyyyyy.
        .sssHhhhhhh.
        .sesssHhhhhh
        ..sssssHhhHH
        ..sssssssHH.`,
    }),
  "officer-visor": () =>
    walker({
      body: long,
      colours: {
        j: "#6c3470",
        J: "#48204c",
        y: "#d0ec48",
        p: "#341c38",
        b: "#22182c",
        h: "#e8e4ec",
        H: "#b8b4c8",
        s: SKIN.tan,
      },
      front: `
        ............
        .......hhh..
        ....hhhhhhH.
        ..hhhhhhhhH.
        .hhhhhhhhHH.
        .hhhhhhhHHH.
        .hHssssssHh.
        .yeeyyyyeey.
        ..ssssssss..
        ..ssssssss..`,
      back: `
        ............
        ..hhh.......
        .hhhhhhhh...
        .hhhhhhhhhH.
        .hhhhhhhhHH.
        .hhhhhhhHHH.
        .hhhhhhhhHH.
        .yyyyyyyyyy.
        ..HHhhhHHH..
        ...sssss....`,
      side: `
        ............
        ........hhh.
        ...hhhhhhhH.
        ..hhhhhhhhH.
        .hhhhhhhhHH.
        .hhhhhhhHHH.
        .sssHhhhhhH.
        .eeyyyyyyHH.
        ..sssssHHH..
        ..sssssss...`,
    }),
  "officer-sash": () =>
    walker({
      body: sash,
      colours: {
        j: "#6c3470",
        J: "#48204c",
        y: "#d0ec48",
        p: "#341c38",
        b: "#22182c",
        h: "#3c3c58",
        H: "#282840",
        s: SKIN.fair,
      },
      front: `
        ............
        ..y......y..
        ...y....y...
        ...hhhhhH...
        ..hhhhhhhH..
        .hhhhhhhhhH.
        .hhhhhhhhHH.
        .hsessssesH.
        .hsessssesH.
        .hHssssssHH.`,
      back: `
        ............
        ..y......y..
        ...y....y...
        ...hhhhhH...
        ..hhhhhhhH..
        .hhhhhhhhhH.
        .hhhhhhhhhH.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .HHHHHHHHHH.`,
      side: `
        ............
        ...y....y...
        ....y..y....
        ...hhhhhH...
        ..hhhhhhhH..
        .hhhhhhhhhH.
        .hhhhhhhhhH.
        .sesssHhhHH.
        .sssssHhhHH.
        ..ssssHHHHH.`,
    }),
  boss: () =>
    walker({
      body: mantle,
      colours: {
        j: "#6c3470",
        J: "#48204c",
        y: "#d0ec48",
        b: "#22182c",
        h: "#a8c8b8",
        H: "#789c90",
        s: SKIN.fair,
      },
      front: `
        .y...yy...y.
        .y...yy...y.
        .yy..yy..yy.
        ..yyyyyyyy..
        .hhhhhhhhhH.
        hhhhhhhhhhHH
        hhHssssssHhh
        hHsessssesHH
        hHssssssssHH
        hH.ssssss.HH`,
      back: `
        .y...yy...y.
        .y...yy...y.
        .yy..yy..yy.
        ..yyyyyyyy..
        .hhhhhhhhhH.
        hhhhhhhhhhHH
        hhhhhhhhhhHH
        hhhhhhhhhHHH
        hhhhhhhhhHHH
        HhhhhhhhHHHH`,
      side: `
        ..y..yy..y..
        ..y..yy..y..
        ..yy.yy.yy..
        ..yyyyyyyy..
        .hhhhhhhhhH.
        .hhhhhhhhhhH
        .sssHhhhhhHH
        .sesssHhhhHH
        ..sssssHhhHH
        ..sssssHhhHH`,
    }),
};
