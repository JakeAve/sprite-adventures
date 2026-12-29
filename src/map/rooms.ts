import { TILE, type When } from "./draw";
import { STACKS, type Stack } from "./outdoors";

/*
 * Picks the finished indoor tiles for a room made of letters. The kind of room picks the floor,
 * the wall color, the rug and what is on the shelves.
 *
 * Ground    . floor  x rug  m exit mat  u stairs up  d stairs down
 * Wall      # wall  o window  P picture  F photo of the lock  + printed panel  * bicycle wheel
 *           a this kind's emblem
 * Standing  c counter  t table  e bed
 * Stacks    h beehive  n paper roll  k hushboard  K hand press, two tiles tall like these, but away from a wall too
 *           & bike rack  Z display case, the same
 * Lever     j up  J pulled. Zones write only j: `roomRows` in src/play/backdrop.ts makes it J
 * Tall      b shelf  V screen  l plant  z stove  y pennant, or a machine in a lab
 *
 * A back wall is two rows, with everything but # on the upper one. A tall piece stands against a wall.
 * A bed is two e, one above the other. A rug is at least 2 by 2. A shop and a lab have no rug, and
 * a house and a lab have no emblem.
 */
export type RoomKind = "house" | "healing" | "shop" | "gym" | "lab";
export type Emblem = Exclude<RoomKind, "house" | "lab">;
export type RoomSheet =
  | "floor"
  | "room-wall"
  | "wall-piece"
  | "rug"
  | "mat"
  | "stairs"
  | "counter"
  | "table"
  | "bed"
  | "furniture"
  | "emblem"
  | "lever"
  | Stack;
/** One 16x16 cell of a sheet, and where it goes in map pixels. */
export type RoomStamp = { sheet: RoomSheet; col: number; row: number; x: number; y: number };

const KINDS: RoomKind[] = ["house", "healing", "shop", "gym", "lab"];
const EMBLEMS: Emblem[] = ["healing", "shop", "gym"];
const RUGS: RoomKind[] = ["house", "healing", "gym"];
const SHELF: Record<RoomKind, number> = { house: 0, shop: 1, healing: 2, gym: 3, lab: 0 };
const WALLS = "#oPF+*a";
/** In the order of the columns of `wall-piece`. */
const PIECES = "oPF+*";
/** Columns 4 to 7 of the furniture sheet. A lab's machine is column 8. */
const TALL = "Vlzy";

/** The ground, and everything on it, each in the order to draw it. */
export function placeRoom(
  rows: string[],
  kind: RoomKind,
): { ground: RoomStamp[]; standing: RoomStamp[] } {
  const ground: RoomStamp[] = [];
  const standing: RoomStamp[] = [];

  const put = (letter: string, tx: number, ty: number) => {
    const x = tx * TILE;
    const y = ty * TILE;
    const near = (dx: number, dy: number, letters: string, edge = false) => {
      const tile = rows[ty + dy]?.[tx + dx];
      return tile === undefined ? edge : letters.includes(tile);
    };
    const fail = (problem: string) => new Error(`${problem} at column ${tx}, row ${ty}`);
    const stand = (sheet: RoomSheet, col: number, row: number) =>
      standing.push({ sheet, col, row, x, y });

    if (WALLS.includes(letter)) {
      const face = !near(0, 1, WALLS, true) ? 2 : !near(0, 2, WALLS, true) ? 1 : 0;
      stand("room-wall", KINDS.indexOf(kind), face);
      if (PIECES.includes(letter)) stand("wall-piece", PIECES.indexOf(letter), 0);
      else if (letter === "a") {
        if (kind === "house" || kind === "lab") throw fail(`No emblem for a ${kind}`);
        stand("emblem", EMBLEMS.indexOf(kind), 0);
      }
      return;
    }

    ground.push({ sheet: "floor", col: KINDS.indexOf(kind), row: (tx + ty) % 2, x, y });
    if (letter === ".") return;
    if (letter === "x") {
      if (!RUGS.includes(kind)) throw fail(`No rug for a ${kind}`);
      const col = !near(-1, 0, "x") ? 0 : near(1, 0, "x") ? 1 : 2;
      const part = !near(0, -1, "x") ? 0 : near(0, 1, "x") ? 1 : 2;
      ground.push({ sheet: "rug", col, row: RUGS.indexOf(kind) * 3 + part, x, y });
    } else if (letter === "m") ground.push({ sheet: "mat", col: 0, row: 0, x, y });
    else if (letter === "u") ground.push({ sheet: "stairs", col: 0, row: 0, x, y });
    else if (letter === "d") ground.push({ sheet: "stairs", col: 1, row: 0, x, y });
    else if (letter === "c" || letter === "t") {
      const right = near(1, 0, letter);
      const col = near(-1, 0, letter) ? (right ? 1 : 2) : right ? 0 : 3;
      stand(letter === "c" ? "counter" : "table", col, near(0, 1, letter) ? 0 : 1);
    } else if (letter === "j" || letter === "J") stand("lever", letter === "J" ? 1 : 0, 0);
    else if (letter === "e") stand("bed", 0, near(0, -1, "e") ? 1 : 0);
    else if (letter === "b" || TALL.includes(letter)) {
      if (!near(0, -1, WALLS)) throw fail(`No wall above "${letter}"`);
      const col =
        letter === "b"
          ? SHELF[kind]
          : 4 + TALL.indexOf(letter) + (kind === "lab" && letter === "y" ? 1 : 0);
      standing.push({ sheet: "furniture", col, row: 0, x, y: y - TILE });
      stand("furniture", col, 1);
    } else if (STACKS[letter]) {
      standing.push({ sheet: STACKS[letter], col: 0, row: 0, x, y: y - TILE });
      stand(STACKS[letter], 0, 1);
    } else throw fail(`No tile for "${letter}"`);
  };

  rows.forEach((row, ty) => row.split("").forEach((letter, tx) => put(letter, tx, ty)));
  return { ground, standing };
}

/** The emblem over a building's door, given the tile of its D. It goes on the eave of the roof. */
export const emblemStamp = (kind: Emblem, doorX: number, doorY: number, when: When): RoomStamp => ({
  sheet: "emblem",
  col: EMBLEMS.indexOf(kind),
  row: when === "night" ? 1 : 0,
  x: doorX * TILE,
  y: (doorY - 2) * TILE,
});
