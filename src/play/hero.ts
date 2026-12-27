import { INK, partGrade, type When } from "../map/draw";
import type { Dir } from "../map/rules";

/** The boy in the approved beanie. 12 by 17, facing any way, standing (0), stepping (1, 2) or pushing (3, 4). */
export const HERO_W = 12;
export const HERO_H = 17;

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
const HEADS = {
  down: ".hHssssssHh. .HsessssesH. ..sesssses.. ..ssssssss..",
  up: ".hhhhhhhhhh. .HhhhhhhhhH. ..HHhhhhHH.. ...sHHHHs...",
  left: ".sssHhhhhhh. .sesssHhhhH. ..sssssHhH.. ..sssssss...",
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

function rowsFor(dir: Dir, frame: number): string[] {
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
  const rows = [...HAT.split(" "), ...HEADS[view].split(" "), ...body];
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

const cache = new Map<string, HTMLCanvasElement>();

/** The hero, or with `shadow` just the shape in ink. */
export function heroPicture(dir: Dir, frame: number, when: When, shadow = false) {
  const key = `${dir} ${frame} ${when} ${shadow}`;
  const made = cache.get(key);
  if (made) return made;
  const canvas = document.createElement("canvas");
  canvas.width = HERO_W;
  canvas.height = HERO_H;
  const ctx = canvas.getContext("2d")!;
  rowsFor(dir, frame).forEach((row, y) =>
    row.split("").forEach((c, x) => {
      if (c === ".") return;
      ctx.fillStyle = shadow ? INK : partGrade(COLOURS[c], when);
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  cache.set(key, canvas);
  return canvas;
}
