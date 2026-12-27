import { buf, fromRows, get, set, sheet, type Sprite } from "../lib.ts";

/*
 * capsule  5x1  shut, open, leaning left, leaning right, squashed on landing
 *
 * An upright paper canister. It stands on the bottom edge of the cell, with its middle at x 7.
 */
const COLOURS = {
  w: "#fff6e4",
  s: "#d8b890",
  m: "#f0b840",
  n: "#c88820",
  c: "#2c8c8c",
  d: "#1c6470",
  i: "#22304c",
};

const shut = () =>
  fromRows(
    [
      "................",
      "................",
      "...ccccccdd.....",
      "...ccccccddcc...",
      "...ccccccddcc...",
      "...dddddddd.....",
      "...wwwwwwsn.....",
      "...wwwwwwnn.....",
      "...wwwwwmnn.....",
      "...wwwwmmns.....",
      "...wwwmmmss.....",
      "...wwmmmwss.....",
      "...wmmmwwss.....",
      "...mmmwwwss.....",
      "...mmwwwwss.....",
      "...mwwwwwss.....",
    ],
    COLOURS,
  );

const open = () =>
  fromRows(
    [
      ".cc.............",
      "cccdi...........",
      "cccdi...........",
      ".cccdi..........",
      ".cccdi..........",
      "..cccdi.........",
      "...ccdiiiis.....",
      "...wiiiiiis.....",
      "...wwwwwmnn.....",
      "...wwwwmmns.....",
      "...wwwmmmss.....",
      "...wwmmmwss.....",
      "...wmmmwwss.....",
      "...mmmwwwss.....",
      "...mmwwwwss.....",
      "...mwwwwwss.....",
    ],
    COLOURS,
  );

const squashed = () =>
  fromRows(
    [
      "..cccccccddd....",
      "..cccccccdddcc..",
      "..ddddddddddcc..",
      "..wwwwwwwsnn....",
      "..wwwwwwmnns....",
      "..wwwwwmmnss....",
      "..wwwwmmmsss....",
      "..wwwmmmwsss....",
      "..wmmmwwwsss....",
      "..mmmwwwwsss....",
      "..mwwwwwwsss....",
    ],
    COLOURS,
  );

/** Rocks it about its foot: the far half lifts, then each row slides. `way` is -1 for left. */
function lean(way: -1 | 1): Sprite {
  const from = shut();
  const out = buf(16, 16);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const at = x - way * Math.round(((15 - y) * 4) / 13 - 2);
      const lift = (at - 6.5) * way < 0 ? 1 : 0;
      set(out, x, y, get(from, at, y + lift));
    }
  return out;
}

export const SHEETS = {
  capsule: () => sheet("tiles", [[shut(), open(), lean(-1), lean(1), squashed()]]),
};
