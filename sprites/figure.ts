// The bodies that people share, and the walk. A figure is a head for each view on top of a body.
import { CELLS, FACING } from "./contract.ts";
import { fromRows, INK, sheet, type Sprite } from "./lib.ts";

/** Rows of letters, separated by white space. With `hem`, the row above the boots stays still. */
export type Body = { front: string; back: string; side: string; hem?: boolean };

/** The three heads sit on top of the body. With `swing`, the hand moves in the side view. */
export type Figure = {
  body: Body;
  colours: Record<string, string>;
  front: string;
  back: string;
  side: string;
  swing?: boolean;
};

export const SKIN = { fair: "#f4bc90", tan: "#d09c70", deep: "#a86850" };

/**
 * A figure's own colors go over these. The other letters: h/H hair, s skin, j/J top, y collar,
 * c/C hat, k/K bag or gear, g glass, w trim, p legs, b boots. A capital is the shade.
 */
const COLOURS: Record<string, string> = {
  e: INK,
  p: INK,
  b: "#5c3c3c",
  w: "#fff0d4",
  g: "#a8d4f4",
  k: "#a87050",
  K: "#7c5044",
};

export const BODIES = {
  plain: {
    front:
      "...yyyyyy... ..jjyyyyjj.. .sjjjyyjjjs. ..jjjjjjjj.. ..JJJJJJJJ.. ...pp..pp... ...bb..bb...",
    back: "...yyyyyy... ..jjjjjjjj.. .sjjjjjjjjs. ..jjjjjjjj.. ..JJJJJJJJ.. ...pp..pp... ...bb..bb...",
    side: "...yyyyyy... ...jjjjjj... ...jjjJjj... ...jjjJjj... ...JJJsJJ... ....pppp.... ....bbbb....",
  },
  coat: {
    front:
      "...yyyyyy... ..jjyyyyjj.. .sjjjyyjjjs. ..jjjyyjjj.. ..jjjyyjjj.. ..JJJppJJJ.. ...bb..bb...",
    back: "...yyyyyy... ..jjjjjjjj.. .sjjjjjjjjs. ..jjjjjjjj.. ..jjjjjjjj.. ..JJJJJJJJ.. ...bb..bb...",
    side: "...yyyyyy... ...yjjjjj... ...jjjJjj... ...jjjJjj... ...jjjsjj... ...JJJJJJ... ....bbbb....",
    hem: true,
  },
  dress: {
    front:
      "...yyyyyy... ..jjyyyyjj.. .sjjjjjjjjs. ..jjjjjjjj.. .JJJJJJJJJJ. ...ss..ss... ...bb..bb...",
    back: "...yyyyyy... ..jjjjjjjj.. .sjjjjjjjjs. ..jjjjjjjj.. .JJJJJJJJJJ. ...ss..ss... ...bb..bb...",
    side: "...yyyyyy... ...jjjjjj... ...jjjJjj... ...jjjsjj... ..JJJJJJJJ.. ....ssss.... ....bbbb....",
  },
  apron: {
    front:
      "...yyyyyy... ..jjwjjwjj.. .sjjwwwwjjs. ..jjwwwwjj.. ..JJwwwwJJ.. ...pp..pp... ...bb..bb...",
    back: "...yyyyyy... ..jjwjjwjj.. .sjjjwwjjjs. ..jjwjjwjj.. ..JwwwwwwJ.. ...pp..pp... ...bb..bb...",
    side: "...yyyyyy... ...wjjjjj... ..wwjjJjj... ..wwjjJjj... ..wwJJsJJ... ....pppp.... ....bbbb....",
  },
  child: {
    front: "...yyyyyy... ..jjyyyyjj.. .sjjjjjjjjs. ..JJJJJJJJ.. ...ss..ss... ...bb..bb...",
    back: "...yyyyyy... ..jjjjjjjj.. .sjjjjjjjjs. ..JJJJJJJJ.. ...ss..ss... ...bb..bb...",
    side: "...yyyyyy... ...jjjJjj... ...jjjsjj... ...JJJJJJ... ....ssss.... ....bbbb....",
  },
  swim: {
    front:
      "...ssssss... ..ssssssss.. .ssjjjjjjss. ..sjjjjjjs.. ...JJJJJJ... ...ss..ss... ...ss..ss...",
    back: "...ssssss... ..ssssssss.. .ssjssssjss. ..sjjjjjjs.. ...JJJJJJ... ...ss..ss... ...ss..ss...",
    side: "...ssssss... ...sssJss... ...jjjsjj... ...jjjsjj... ...JJJJJJ... ....ssss.... ....ssss....",
  },
  cape: {
    front:
      "...yyyyyy... .kkjyyyyjkk. ksjjjyyjjjsk kkjjjjjjjjkk kkJJJJJJJJkk kK.pp..pp.Kk ...bb..bb...",
    back: "...yyyyyy... .kkkkkkkkkk. ksKkkkkkkKsk kkkkkkkkkkkk kkKKKKKKKKkk kK.pp..pp.Kk ...bb..bb...",
    side: "...yyyyyy... ...jjjjkkk.. ...jjjJkkkk. ...jjjsjkkk. ...JJJJJKKk. ....pppp.KK. ....bbbb....",
    hem: true,
  },
  gi: {
    front:
      "...dddddd... ..jjssssjj.. .ssjjssjjss. ..sjjjjjjs.. ..yyyyyyyy.. ..pp....pp.. ..bb....bb..",
    back: "...ssssss... ..jjjjjjjj.. .ssjjjjjjss. ..sjjjjjjs.. ..yyyyyyyy.. ..pp....pp.. ..bb....bb..",
    side: "...dddddd... ...jjssjj... ...jjsJjj... ...jjsjjj... ...yyyyyy... ....pppp.... ....bbbb....",
  },
  robe: {
    front:
      "...yyyyyy... ..jjyyyyjj.. .sjjjjjjjjs. ..jjjjjjjj.. ..jjjjjjjj.. .JJJJJJJJJJ. ...bb..bb...",
    back: "...yyyyyy... ..jjjjjjjj.. .sjjjjjjjjs. ..jjjjjjjj.. ..jjjjjjjj.. .JJJJJJJJJJ. ...bb..bb...",
    side: "...yyyyyy... ...jjjjjj... ...jjjJjj... ...jjjsjj... ...jjjjjj... ..JJJJJJJJ.. ....bbbb....",
    hem: true,
  },
} satisfies Record<string, Body>;

const VIEWS = { down: "front", up: "back", left: "side", right: "side" } as const;

function split(text: string): string[] {
  const rows = text.trim().split(/\s+/);
  for (const row of rows)
    if (row.length !== CELLS.people.w)
      throw new Error(`Row "${row}" is ${row.length} wide, not ${CELLS.people.w}`);
  return rows;
}

/** Frame 0 stands, 1 and 2 step. */
function rowsFor(figure: Figure, dir: (typeof FACING)[number], frame: number): string[] {
  const view = VIEWS[dir];
  const body = split(figure.body[view]);
  const feet = body.length - 1;
  const legs = feet - 1;
  const boots = body[feet];
  const boot = boots[4];
  if (frame && view === "side") {
    if (figure.body.hem) {
      // Only the boots move, so skis and baskets stay put.
      body[feet] =
        boots.slice(0, 2) +
        boots.slice(2, 4).replaceAll(".", boot) +
        boots.slice(4, 8).replaceAll(boot, ".") +
        boots.slice(8, 10).replaceAll(".", boot) +
        boots.slice(10);
    } else {
      const leg = body[legs][4].repeat(2);
      body[legs] = `...${leg}..${leg}...`;
      body[feet] = `..${boot.repeat(2)}....${boot.repeat(2)}..`;
    }
    if (figure.swing && frame === 2)
      for (let y = 1; y < legs; y++)
        body[y] = body[y].slice(0, 3) + body[y].slice(3).replace(/(.)s/, "s$1");
  } else if (frame && figure.body.hem) {
    const from = frame === 1 ? 6 : 3;
    body[feet] =
      boots.slice(0, from) +
      boots.slice(from, from + 3).replaceAll(boot, ".") +
      boots.slice(from + 3);
  } else if (frame === 1) {
    // One foot lifts, so its boot moves up a row.
    body[legs] = body[legs].slice(0, 6) + boots.slice(6);
    body[feet] = boots.slice(0, 6) + "......";
  } else if (frame === 2) {
    body[legs] = boots.slice(0, 6) + body[legs].slice(6);
    body[feet] = "......" + boots.slice(6);
  }
  const rows = [...split(figure[view]), ...body];
  if (dir !== "right") return rows;
  // Light stays upper left, so the shade of a hat or hair goes back to the right side.
  return rows.map((row) =>
    row
      .split("")
      .reverse()
      .join("")
      .replace(/[cC]+/g, (run) => run.replaceAll("C", "").padEnd(run.length, "C"))
      .replace(/[hH]+/g, (run) => run.replaceAll("H", "").padEnd(run.length, "H")),
  );
}

/** Draws a figure in all four directions: standing, step 1 and step 2. */
export function walker(figure: Figure): Sprite {
  const colours = { ...COLOURS, ...figure.colours };
  return sheet(
    "people",
    FACING.map((dir) => [0, 1, 2].map((frame) => fromRows(rowsFor(figure, dir, frame), colours))),
  );
}
