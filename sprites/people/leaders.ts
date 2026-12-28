import { BODIES, SKIN, walker } from "../figure.ts";
import { INK } from "../lib.ts";

export const SHEETS = {
  "jar-keeper": () =>
    walker({
      body: BODIES.coat,
      colours: {
        h: "#8c64bc",
        H: "#5c3c8c",
        s: SKIN.tan,
        // The lightning bugs in it.
        l: "#ffdc78",
        j: "#3c5c94",
        J: "#2c4470",
        y: "#ffdc78",
      },
      front: `
        ...h..h.h...
        .hhhhhhhhhh.
        hhhlhhhhhhhH
        .hhhhhhlhhH.
        hlhhhhhhhhhH
        hhhhhhhhhlHH
        hhHssssssHhH
        .HsessssesH.
        hhsesssseshH
        ..ssssssss..`,
      back: `
        ...h..h.h...
        .hhhhhhhhhh.
        hhhhhhlhhhhH
        .hlhhhhhhhH.
        hhhhhhhhlhhH
        hhhlhhhhhhHH
        hhhhhhhhhhhH
        .hhhhlhhhHH.
        hhhhhhhhhHHH
        ..HHhHhHHH..`,
      side: `
        ...h..h.h...
        .hhhhhhhhhh.
        hhhhlhhhhhhH
        .hhhhhhhlhH.
        hhhlhhhhhhhH
        hhhhhhlhhhHH
        .sssHhhhhlhH
        .sesssHhhhH.
        ..sssssHhhHH
        ..ssssssHH..`,
    }),
  "kite-maker": () =>
    walker({
      body: BODIES.coat,
      colours: {
        h: "#f0b430",
        H: "#c88820",
        s: SKIN.fair,
        j: "#4c90dc",
        J: "#3470c4",
        y: "#fffaf0",
      },
      front: `
        ............
        ....hhhh....
        ..hhhhhhhh..
        .hhhhhhhhhH.
        .kggkkkkggk.
        .hhhhhhhhHH.
        .hHssssssHh.
        .HsessssesH.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ............
        ....hhhh....
        ..hhhhhhhh..
        .hhhhhhhhhH.
        .kkkkkkkkkk.
        .hhhhhhhhHH.
        .hhhhhhhhhH.
        .HhhhhhhhHH.
        ..HhhhhhHH..
        ...sHHHHs...`,
      side: `
        ............
        ....hhhh....
        ..hhhhhhhh..
        .hhhhhhhhhH.
        .ggkkkkkkkk.
        .hhhhhhhhHH.
        .sssHhhhhhH.
        .sesssHhhHH.
        ..sssssHHH..
        ..sssssss...`,
    }),
  beekeeper: () =>
    walker({
      body: BODIES.child,
      colours: {
        h: "#341c28",
        H: "#22182c",
        s: SKIN.deep,
        c: "#fffaf0",
        C: "#d8b890",
        j: "#f0b430",
        J: "#c88820",
        y: INK,
      },
      front: `
        ....cccc....
        ...ccccCC...
        cccccccccCCC
        .gssssssssg.
        .gssssssssg.
        .gsessssesg.
        .gsessssesg.
        .gssssssssg.`,
      back: `
        ....cccc....
        ...ccccCC...
        cccccccccCCC
        .gggggggggg.
        .gwggwggwgg.
        .gggggggggg.
        .ggwggwggwg.
        .gggggggggg.`,
      side: `
        ....cccc....
        ...ccccCC...
        cccccccccCCC
        .gsssshhggg.
        .gssssshhgg.
        .gsessshhgg.
        .gsssssHhgg.
        .gsssssgggg.`,
    }),
  baker: () =>
    walker({
      body: BODIES.apron,
      colours: {
        h: "#c86830",
        H: "#984830",
        s: SKIN.fair,
        c: "#fffaf0",
        C: "#d8b890",
        j: "#ee6444",
        J: "#cc4030",
        y: "#fffaf0",
      },
      front: `
        ...cc.cc....
        ..ccccccCC..
        ..ccccccCC..
        ...cccccC...
        ...CCCCCC...
        .hhhhhhhhhh.
        hhHssssssHhh
        hHsessssesHh
        .HsessssesH.
        ..ssssssss..`,
      back: `
        ...cc.cc....
        ..ccccccCC..
        ..ccccccCC..
        ...cccccC...
        ...CCCCCC...
        .hhhhhhhhhh.
        hhhhhhhhhHhh
        hHhhhhhhhhHh
        .HhhhhhhhhHH
        ..HHsssHHH..`,
      side: `
        ...cc.cc....
        ..ccccccCC..
        ..ccccccCC..
        ...cccccC...
        ...CCCCCC...
        .hhhhhhhhhh.
        .sssHhhhhhhh
        .sesssHhhhHh
        ..sssssHhHHH
        ..ssssssHHH.`,
    }),
  "lamp-keeper": () =>
    walker({
      body: BODIES.robe,
      colours: {
        h: "#e8e4ec",
        s: SKIN.fair,
        c: "#3c3c58",
        C: "#282840",
        j: "#3c3c58",
        J: "#282840",
        y: "#ffdc78",
      },
      front: `
        .....cc.....
        ....cccc....
        ...ccccCC...
        ..ccccccCC..
        .ccccccccCC.
        .cchhhhhhCC.
        .chhhhhsshC.
        .csessssesC.
        .csessssesC.
        ..cssssssC..`,
      back: `
        .....cc.....
        ....cccc....
        ...ccccCC...
        ..ccccccCC..
        .ccccccccCC.
        .cccccccCCC.
        .cccccccCCC.
        .cccccccCCC.
        .ccccccCCCC.
        ..cccCCCCC..`,
      side: `
        .....cc.....
        ....cccc....
        ...cccccC...
        ..cccccccC..
        .ccccccccCC.
        .hhhhccccCC.
        .hhsscccccC.
        .sessccccCC.
        .ssssccccCC.
        ..sssCcCCC..`,
    }),
  wrestler: () =>
    walker({
      body: BODIES.gi,
      colours: {
        h: INK,
        H: "#22182c",
        s: SKIN.deep,
        c: "#cc4030",
        C: "#a83030",
        j: "#fffaf0",
        J: "#d8b890",
        y: INK,
        p: "#5c3c3c",
        d: "#7c5044",
      },
      front: `
        ............
        .....hh.....
        ....hhhh....
        ...ssssss...
        ..ssssssss..
        .ccccccccCC.
        .HssssssssH.
        .ssessssess.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ............
        .....hh.....
        ....hhhh....
        ...ssssss...
        ..ssssssss..
        .ccccccccCC.
        .ssssssssss.
        .ssssssssss.
        .HHHHHHHHHH.
        ..HHHHHHHH..`,
      side: `
        ............
        ......hh....
        .....hhhh...
        ...ssssss...
        ..ssssssss..
        .ccccccccCC.
        .ssssssssHcc
        .sesssssHHsc
        ..ssssssHH..
        ..sssssss...`,
    }),
  smith: () =>
    walker({
      body: BODIES.apron,
      colours: {
        h: "#5c3c3c",
        H: "#40282c",
        s: SKIN.fair,
        c: "#948c88",
        C: "#5c5868",
        j: "#3c3c58",
        J: "#282840",
        y: "#3c3c58",
        w: "#a87050",
      },
      front: `
        ............
        ...cccccc...
        ..cccccccC..
        ..ckkkkkkC..
        ..ccccccCC..
        .hCCCCCCCCh.
        .hHssssssHh.
        .HsessssesH.
        .hsessssesh.
        .h.ssssss.h.`,
      back: `
        ............
        ...cccccc...
        ..cccccccC..
        ..cccccccC..
        ..ccccccCC..
        .hCCCCCCCCh.
        .hhhhhhhhHh.
        .HhhhhhhhHH.
        .hhhhhhhhHh.
        .h.HhhhHH.h.`,
      side: `
        ............
        .cccc.......
        .ckccccC....
        .ckcccccC...
        .cccccCCChh.
        .hCCCCCCCCh.
        .sssHhhhhhh.
        .sesssHhhhHh
        ..sssssHhhHh
        ..ssssss.hh.`,
    }),
  "ice-angler": () =>
    walker({
      body: BODIES.coat,
      colours: {
        h: "#e8e4ec",
        H: "#b8b4c8",
        s: SKIN.tan,
        c: "#7c5044",
        C: "#5c3c3c",
        j: "#a8d4f4",
        J: "#4c90dc",
        y: "#fffaf0",
      },
      front: `
        ............
        ....cccc....
        ..ccccccCC..
        .cwwwwwwwwC.
        .ccsssssscC.
        .ccessssecC.
        .ccesssseCC.
        .cshhsshhsC.
        ..hhhhhhhH..
        ...hhhhHH...`,
      back: `
        ............
        ....cccc....
        ..ccccccCC..
        .cwwwwwwwwC.
        .cccccccccC.
        .cccccccccC.
        .cccccccCCC.
        .cchhhhhhCC.
        ..hhhhhhhH..
        ...sssss....`,
      side: `
        ............
        ....cccc....
        ..ccccccCC..
        .wwwwwwccCC.
        .sssscccccC.
        .sesscccccC.
        .sssscccCCC.
        .hhhsscCCh..
        .hhhhhhhHH..
        ..hhhhHH....`,
    }),
  matriarch: () =>
    walker({
      body: BODIES.cape,
      colours: {
        h: "#341c28",
        H: "#22182c",
        s: SKIN.tan,
        c: "#f0b430",
        j: "#2c7c54",
        J: "#1c5c48",
        y: "#f0b430",
        k: "#cc4030",
        K: "#a83030",
      },
      front: `
        ............
        ............
        ...hhwhhH...
        ..hhwhhhhH..
        .hhwhhhhhhH.
        .hccccccccH.
        .hHssssssHh.
        .HsessssesH.
        .hsessssesh.
        .hssssssssh.`,
      back: `
        ............
        ............
        ...hhwhhH...
        ..hhwhhhhH..
        .hhwhhhhhhH.
        .hccccccccH.
        .hhwhhhhhhH.
        .hhhwhhhhHH.
        .hhhwhhhhHH.
        .HhhhhhhhHH.`,
      side: `
        ............
        ............
        ...hhwhhH...
        ..hhwhhhhH..
        .hhwhhhhhhH.
        .cccccccccH.
        .sssHhwhhhH.
        .sesssHwhhH.
        ..sssshwhhH.
        ..ssssHhhhH.`,
    }),
};
