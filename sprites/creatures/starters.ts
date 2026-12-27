import { buf, ell, eye, INK, line, poly, rect, set, sheet, type Sprite } from "../lib.ts";
const OAK = {
  main: ["#94603c", "#c08450"],
  cap: ["#1c6870", "#2c8c88"],
  pale: ["#ecd4ac", "#fff0d4"],
  leaf: ["#c88820", "#f0b430"],
};

/* Oak line: the acorn cap grows into a canopy */
function caps(b: Sprite, cx: number, cy: number, rx: number, ry: number, cut: number) {
  const r = OAK.cap;
  ell(b, cx, cy, rx, ry, r, { clip: (_, y) => y < cut });
  for (let y = (cy - ry + 3) | 0; y < cut - 2; y += 4)
    for (let x = (cx - rx + 4) | 0; x < cx + rx - 4; x += 5)
      rect(b, x + (y % 8 < 4 ? 2 : 0), y, 2, 2, r[0]);
  rect(b, cx - 1, cy - ry - 5, 3, 6, OAK.main[0]);
  poly(
    b,
    [
      [cx + 2, cy - ry - 2],
      [cx + 7, cy - ry - 7],
      [cx + 14, cy - ry - 6],
      [cx + 9, cy - ry],
    ],
    OAK.leaf[1],
  );
}
function oakub() {
  const b = buf(),
    r = OAK;
  ell(b, 20, 51, 7, 4, r.main);
  ell(b, 37, 51, 7, 4, r.main);
  ell(b, 28, 42, 14, 11, r.main);
  ell(b, 28, 44, 8, 8, r.pale);
  ell(b, 14, 41, 4, 7, r.main, { rot: 0.5 });
  ell(b, 43, 41, 4, 7, r.main, { rot: -0.5 });
  ell(b, 12, 19, 5, 5, r.main);
  ell(b, 45, 19, 5, 5, r.main);
  ell(b, 28, 26, 17, 12, r.main);
  ell(b, 28, 31, 6, 5, r.pale);
  caps(b, 28, 18, 18, 11, 20);
  eye(b, 18, 25);
  eye(b, 36, 25);
  rect(b, 27, 28, 3, 2, INK);
  set(b, 28, 31, INK);
  line(b, 26, 33, 30, 33, INK);
  return b;
}

/* Backs, for the player's side in battle: 58x50, cropped at the waist, facing away and to the right */
const back = () => buf(58, 50);
function oakubBack() {
  const b = back(),
    r = OAK;
  ell(b, 26, 50, 21, 16, r.main);
  ell(b, 5, 46, 5, 9, r.main, { rot: 0.4 });
  ell(b, 47, 46, 5, 9, r.main, { rot: -0.4 });
  ell(b, 6, 22, 6, 6, r.main);
  ell(b, 46, 22, 6, 6, r.main);
  ell(b, 26, 28, 20, 14, r.main);
  caps(b, 26, 21, 21, 13, 25);
  ell(b, 26, 48, 5, 4, r.pale);
  return b;
}

export const SHEETS = { oakub: () => sheet("creatures", [[oakub(), oakubBack()]]) };
