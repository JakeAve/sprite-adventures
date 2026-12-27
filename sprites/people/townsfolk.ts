import { BODIES, SKIN, walker } from "../figure.ts";
import { INK } from "../lib.ts";

export const SHEETS = {
  professor: () =>
    walker({
      body: BODIES.coat,
      colours: {
        h: "#c4bcb0",
        H: "#948c88",
        s: SKIN.fair,
        j: "#fffaf0",
        J: "#d8b890",
        y: "#4c90dc",
      },
      swing: true,
      front: `
        ....hhhh....
        ...hhhhhH...
        ....HHHH....
        ..hhhhhhhh..
        .hhhhhhhhhH.
        .hhhhhhhhhh.
        .hHssssssHh.
        .hgegssgegh.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ....hhhh....
        ...hhhhhH...
        ....HHHH....
        ..hhhhhhhh..
        .hhhhhhhhhH.
        .hhhhhhhhhH.
        .hhhhhhhhhH.
        .hhhhhhhhHH.
        ..HhhhhhHH..
        ...sHHHHs...`,
      side: `
        ............
        ........hh..
        .......hhhh.
        .......hhhH.
        ..hhhhhhhh..
        .hhhhhhhhhh.
        .sssHhhhhhh.
        .gegssHhhhH.
        ..sssssHhH..
        ..sssssss...`,
    }),
  rival: () =>
    walker({
      body: BODIES.plain,
      colours: {
        h: "#4c2c34",
        H: "#341c28",
        s: SKIN.deep,
        c: "#48a460",
        C: "#2c7c54",
        j: "#2858a8",
        J: INK,
        y: "#ff9068",
      },
      swing: true,
      front: `
        ............
        ............
        ............
        ..cccccccC..
        .ccccccccCC.
        .CCCCwwCCCC.
        .hHssssssHh.
        .HsessssesH.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ............
        ............
        ............
        ..cccccccC..
        .ccccccccCC.
        .CCCCCCCCCC.
        .hccccccCCh.
        .HhCCCCCChH.
        ..HHhhhhHH..
        ...sHHHHs...`,
      side: `
        ............
        ............
        ............
        ...cccccC...
        ..ccccccCC..
        .wCCCCCCCCCC
        .sssHhhhhhh.
        .sesssHhhhH.
        ..sssssHhH..
        ..sssssss...`,
    }),
  mom: () =>
    walker({
      body: BODIES.dress,
      colours: {
        h: "#8a4a34",
        H: "#683428",
        s: SKIN.fair,
        j: "#ff9068",
        J: "#ee6444",
        y: "#fff0d4",
      },
      swing: true,
      front: `
        ............
        ....hhhh....
        ...hhhhhH...
        ..hhhhhhhh..
        .hhhhhhhhhh.
        .hhhhhhhhhH.
        .hHssssssHh.
        .HsessssesH.
        .HsessssesH.
        .HssssssssH.`,
      back: `
        ............
        ....hhhh....
        ...hhhhhH...
        ....HHHH....
        ..hhhhhhhh..
        .hhhhhhhhhH.
        .hhhhhhhhhH.
        .hhhhhhhhhH.
        .HhhhhhhhHH.
        .HHsHHHHsHH.`,
      side: `
        ............
        .......hhhh.
        ......hhhhhH
        ...hhhhhHHH.
        ..hhhhhhhhh.
        .hhhhhhhhhh.
        .sssHhhhhhh.
        .sesssHhhhH.
        ..sssssHhHH.
        ..sssssssHH.`,
    }),
  healer: () =>
    walker({
      body: BODIES.apron,
      colours: {
        h: "#5c3c3c",
        H: "#40282c",
        s: SKIN.tan,
        c: "#fffaf0",
        C: "#d8b890",
        k: "#48a460",
        j: "#7cc870",
        J: "#48a460",
        y: "#fffaf0",
      },
      swing: true,
      front: `
        ............
        ....cccc....
        ..ccckkccC..
        ..cckkkkcC..
        ..CCCCCCCC..
        .hhhhhhhhhh.
        .hHssssssHh.
        .HsessssesH.
        .hsessssesh.
        ..ssssssss..`,
      back: `
        ............
        ....cccc....
        ..ccccccCC..
        ..ccccccCC..
        ..CCCCCCCC..
        .hhhhhhhhhh.
        .hhhhhhhhhH.
        .hhhhhhhhhH.
        ..HhhhhhHH..
        ...sHHHHs...`,
      side: `
        ............
        ....cccc....
        ..kkccccCC..
        ..kkccccCC..
        ..CCCCCCCC..
        .hhhhhhhhhh.
        .sssHhhhhhh.
        .sesssHhhhH.
        ..sssssHhH..
        ..sssssss...`,
    }),
  shopkeeper: () =>
    walker({
      body: BODIES.apron,
      colours: {
        h: "#683428",
        H: "#4c2c34",
        s: SKIN.fair,
        j: "#4c90dc",
        J: "#3470c4",
        y: "#4c90dc",
      },
      swing: true,
      front: `
        ............
        ............
        ....ssss....
        ..ssssssss..
        .ssssssssss.
        .hssssssssh.
        .hHssssssHh.
        .HsessssesH.
        ..shhhhhhs..
        ..hhssssHh..`,
      back: `
        ............
        ............
        ....ssss....
        ..ssssssss..
        .ssssssssss.
        .ssssssssss.
        .hhssssssHH.
        .hhhhhhhhhH.
        ..HhhhhhHH..
        ...ssssss...`,
      side: `
        ............
        ............
        ....ssss....
        ..ssssssss..
        .ssssssssss.
        .ssssssssss.
        .sssssshhhh.
        .sesssshhhH.
        .hhhhssHhH..
        ..ssssss....`,
    }),
  child: () =>
    walker({
      body: BODIES.child,
      colours: {
        h: "#5c3c3c",
        H: "#40282c",
        s: SKIN.tan,
        j: "#f0b430",
        J: "#c88820",
        y: "#fff0d4",
      },
      swing: true,
      front: `
        ...hhhhhh...
        ..hhhhhhhh..
        .hhhhhhhhhh.
        .hhhhhhhhhH.
        .hhhhhhhhHH.
        .HsessssesH.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ...hhhhhh...
        ..hhhhhhhh..
        .hhhhhhhhhh.
        .hhhhhhhhhH.
        .hhhhhhhhHH.
        .hhhhhhhhHH.
        .HhhhhhhHHH.
        ...sHHHHs...`,
      side: `
        ...hhhhhh...
        ..hhhhhhhh..
        .hhhhhhhhhh.
        .hhhhhhhhhH.
        .sssshhhhHH.
        .sesssshhHH.
        ..ssssssHH..
        ..sssssss...`,
    }),
  elder: () =>
    walker({
      body: BODIES.plain,
      colours: {
        h: "#e8e4ec",
        H: "#b8b4c8",
        s: SKIN.fair,
        j: "#7a4c94",
        J: "#5c3878",
        y: "#fff0d4",
        p: "#5c3c3c",
      },
      swing: true,
      front: `
        ...hhhhhh...
        ..hhhhhhhh..
        .hhhhhhhhhh.
        .hhhhhhhhhh.
        .hHssssssHh.
        .HsessssesH.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ...hhhhhh...
        ..hhhhhhhh..
        .hhhhhhhhhh.
        .hhhhhhhhhh.
        .hhhhhhhhhh.
        .HhhhhhhhhH.
        ..HHhhhhHH..
        ...sHHHHs...`,
      side: `
        ...hhhhhh...
        ..hhhhhhhh..
        .hhhhhhhhhh.
        .hhhhhhhhhh.
        .sssHhhhhhh.
        .sesssHhhhH.
        ..sssssHhH..
        ..sssssss...`,
    }),
  "grown-up": () =>
    walker({
      body: BODIES.plain,
      colours: {
        h: "#341c28",
        H: "#22182c",
        s: SKIN.deep,
        j: "#3470c4",
        J: "#2858a8",
        y: "#a8d4f4",
        p: "#7c5044",
        b: INK,
      },
      swing: true,
      front: `
        ............
        ............
        ...hhhhhh...
        ..hhhhhhhh..
        .hhhhshhhhh.
        .hhhsshhhhH.
        .hHssssssHh.
        .HsessssesH.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ............
        ............
        ...hhhhhh...
        ..hhhhhhhh..
        .hhhhhhhhhh.
        .hhhhhhhhhH.
        .hhhhhhhhhH.
        .HhhhhhhhHH.
        ..HHhhhhHH..
        ...sHHHHs...`,
      side: `
        ............
        ............
        ....hhhhhh..
        ..hhhhhhhhh.
        .hhhhhhhhhh.
        .hhhhhhhhhH.
        .sssHhhhhhh.
        .sesssHhhhH.
        ..sssssHhH..
        ..sssssss...`,
    }),
  netter: () =>
    walker({
      body: BODIES.child,
      colours: {
        h: "#8a4a34",
        H: "#683428",
        s: SKIN.fair,
        c: SKIN.tan,
        C: "#a87050",
        j: "#fffaf0",
        J: "#3c8c50",
        y: "#ee6444",
      },
      swing: true,
      front: `
        ............
        ...cccccc...
        ...cccccC...
        cyyyyyyyyyyc
        .CCCCCCCCCC.
        .HsessssesH.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ............
        ...cccccc...
        ...cccccC...
        cyyyyyyyyyyc
        .CCCCCCCCCC.
        .hhhhhhhhhh.
        ..HhhhhhHH..
        ...sHHHHs...`,
      side: `
        ............
        ...cccccc...
        ...cccccC...
        cyyyyyyyyyyc
        .CCCCCCCCCC.
        .sesssHhhhH.
        ..sssssHhH..
        ..sssssss...`,
    }),
  hiker: () =>
    walker({
      body: BODIES.plain,
      colours: {
        h: "#683428",
        H: "#4c2c34",
        s: SKIN.tan,
        c: "#cc4030",
        C: "#a83030",
        j: "#a87050",
        J: "#7c5044",
        y: "#683428",
        p: "#5c3c3c",
        b: INK,
      },
      swing: true,
      front: `
        ............
        ....cccc....
        ...ccccCC...
        ..cccccCCC..
        .CCCCCCCCCC.
        .hssssssssh.
        .hsessssesh.
        .hseshhsesh.
        .hhhhhhhhhH.
        ..hhhhhhHH..`,
      back: `
        ............
        ....cccc....
        ...ccccCC...
        ..cccccCCC..
        .CCCCCCCCCC.
        .hhhhhhhhhH.
        .hhhhhhhhhH.
        .hhhhhhhhhH.
        .HhhhhhhhHH.
        ..HHHHHHHH..`,
      side: `
        ............
        ....cccc....
        ...ccccCC...
        ..cccccCCC..
        .CCCCCCCCCC.
        .sssssshhhh.
        .sessssshhH.
        .hsshhsHhH..
        .hhhhhhhH...
        ..hhhhhH....`,
    }),
  swimmer: () =>
    walker({
      body: BODIES.swim,
      colours: {
        h: "#5c3c3c",
        H: "#40282c",
        s: SKIN.tan,
        c: "#ee6444",
        C: "#cc4030",
        j: "#ee6444",
        J: "#cc4030",
        y: SKIN.tan,
      },
      front: `
        ............
        ....cccc....
        ..ccccccCC..
        .ccccccccCC.
        .kggkkkkggk.
        .cssssssssC.
        .ssssssssss.
        .ssessssess.
        ..sesssses..
        ..ssssssss..`,
      back: `
        ............
        ....cccc....
        ..ccccccCC..
        .ccccccccCC.
        .kkkkkkkkkk.
        .cccccccccC.
        .ssssssssss.
        .ssssssssss.
        ..ssssssss..
        ..ssssssss..`,
      side: `
        ............
        ....cccc....
        ..ccccccCC..
        .ccccccccCC.
        .ggkkkkkkkk.
        .sssccccccC.
        .ssssssssss.
        .sessssssss.
        ..sssssss...
        ..sssssss...`,
    }),
  camper: () =>
    walker({
      body: BODIES.dress,
      colours: {
        h: "#c86830",
        H: "#984830",
        s: SKIN.fair,
        c: "#3c8c50",
        C: "#1c5c48",
        j: "#4c90dc",
        J: "#2858a8",
        y: "#cc4030",
      },
      swing: true,
      front: `
        ............
        ....cccc....
        ...ccccCC...
        ..ccccccCC..
        cccccccccCCC
        .hhhhhhhhhh.
        hhHssssssHhh
        hHsessssesHh
        Hhsesssses.h
        ..ssssssss..`,
      back: `
        ............
        ....cccc....
        ...ccccCC...
        ..ccccccCC..
        cccccccccCCC
        .hhhhhhhhhh.
        hhhhhHHhhhhh
        hHhhhHHhhhHh
        Hh.hhhhhh.hH
        ...sHHHHs...`,
      side: `
        ............
        ....cccc....
        ...ccccCC...
        ..ccccccCC..
        cccccccccCCC
        .hhhhhhhhhh.
        .sssHhhhhhh.
        .sesssHhhhhh
        ..sssssHhHhh
        ..sssssss.HH`,
    }),
};
