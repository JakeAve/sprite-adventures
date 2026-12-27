import { FACING } from "../contract.ts";
import { fromRows, INK, sheet } from "../lib.ts";

const COLOURS: Record<string, string> = {
  h: "#5c3c3c",
  H: "#40282c",
  s: "#f4bc90",
  c: "#2c8c88",
  C: "#1c6870",
  w: "#fff0d4",
  e: INK,
  j: "#e04c3c",
  J: "#b03838",
  y: "#f0b430",
  k: "#a87050",
  K: "#7c5044",
  p: INK,
  b: INK,
};

const HAT = ".....ww..... ....cccc.... ...ccccCC... ..ccccccCC.. .cccccccCCC. .wwwwwwwwww.";
/** Under the hat. The girl's hair hangs over the top two rows of the body. */
const HEADS = {
  boy: {
    down: ".hHssssssHh. .HsessssesH. ..sesssses.. ..ssssssss..",
    up: ".hhhhhhhhhh. .HhhhhhhhhH. ..HHhhhhHH.. ...sHHHHs...",
    left: ".sssHhhhhhh. .sesssHhhhH. ..sssssHhH.. ..sssssss...",
  },
  girl: {
    down: "hhHssssssHhh hHsessssesHh hHsesssseshh hHssssssssHh hh........hh Hh........hH",
    up: "hhhhhhhhhhhh hhhhhhhhhhhh hhhhhhhhhhhh hhhhhhhhhhhh HhhHhhhhHhhH .HHHHHHHHHH.",
    left: ".sssHhhhhhh. .sesssHhhhhh ..ssssHhhhhh ..ssssHhhhhH ......Hhhhhh .......HHHH.",
  },
};
const BODIES = {
  down: "...yyyyyy... ..jjyyyyjj.. .sjjjyyjjjs. ..jjjjjjjj.. ..JJJJJJJJ.. ...pp..pp... ...bb..bb...",
  up: "...yyyyyy... ..jjjjjjjj.. .sjkkkkkkJs. ..jkkkkkkJ.. ..JKKKKKKJ.. ...pp..pp... ...bb..bb...",
  left: "...yyyyyy... ...jjjjjkk.. ...jjJJjkkk. ...jjJsjkkk. ...JJJJJKK.. ....pppp.... ....bbbb....",
};

/** Pushing: rows that replace the standing body, from its third row down. Arms out, legs driving. */
const PUSHES = {
  down: [
    ".sjjjyyjjjs. .sjjjjjjjjs. ..JJJJJJJJ.. ...pp..pp... ...bb.......",
    ".sjjjyyjjjs. .sjjjjjjjjs. ..JJJJJJJJ.. ...pp..pp... .......bb...",
  ],
  up: [
    "sjjkkkkkkJJs .jjkkkkkkJJ. ..JKKKKKKJ.. ...pp..pp... ..bb........",
    "sjjkkkkkkJJs .jjkkkkkkJJ. ..JKKKKKKJ.. ...pp..pp... ........bb..",
  ],
  left: [
    "ssssJJjjkkk. ...jjjjjkkk. ...JJJJJKK.. ..pp...ppp.. .bb......bb.",
    "ssssJJjjkkk. ...jjjjjkkk. ...JJJJJKK.. ....pp.pp... ....bb..bb..",
  ],
};

/** Frame 0 stands, 1 and 2 step, 3 and 4 push. */
function rowsFor(who: keyof typeof HEADS, dir: (typeof FACING)[number], frame: number): string[] {
  const view = dir === "right" ? "left" : dir;
  const body = BODIES[view].split(" ");
  if (frame > 2) body.splice(2, 5, ...PUSHES[view][frame - 3].split(" "));
  else if (frame && view === "left") {
    body[5] = "...pp..pp...";
    body[6] = "..bb....bb..";
    if (frame === 2) {
      body[2] = "...jJJjjkkk.";
      body[3] = "...sJjjjkkk.";
    }
  } else if (frame === 1) {
    body[5] = "...pp..bb...";
    body[6] = "...bb.......";
  } else if (frame === 2) {
    body[5] = "...bb..pp...";
    body[6] = ".......bb...";
  }
  const head = [...HAT.split(" "), ...HEADS[who][view].split(" ")];
  const rows = [...Array<string>(10).fill("............"), ...body].map((row, y) =>
    (head[y] ?? row)
      .split("")
      .map((c, x) => (c === "." ? row[x] : c))
      .join(""),
  );
  if (dir !== "right") return rows;
  return rows.map((row) => {
    const flipped = row.split("").reverse();
    // Light stays upper left, so the hat's shade goes back to the right side.
    const hat = flipped.flatMap((c, i) => (c === "c" || c === "C" ? [i] : []));
    const lit = hat.filter((i) => flipped[i] === "c").length;
    hat.forEach((at, i) => (flipped[at] = i < lit ? "c" : "C"));
    return flipped.join("");
  });
}

const hero = (who: keyof typeof HEADS) =>
  sheet(
    "people",
    FACING.map((dir) =>
      [0, 1, 2, 3, 4].map((frame) => fromRows(rowsFor(who, dir, frame), COLOURS)),
    ),
  );

export const SHEETS = { boy: () => hero("boy"), girl: () => hero("girl") };
