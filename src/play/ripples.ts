/*
 * The moving light on still water and the fountain, as plain rectangles in map pixels over the still
 * map. Clock 0, which is what less motion gets, has none.
 */
export type Dab = [x: number, y: number, w: number, h: number];

const TILE = 16;

/**
 * A glint drifting across each `~` tile, clear for half of its turn. `left`, `top` is the zone's tile
 * that the rows start at, so a tile keeps its turn as the view moves. It stays inside x 5-10 and y 7-11
 * of the tile, which is plain water under any shore, quay or bridge.
 */
export function glints(rows: string[], clock: number, [left, top]: [number, number]): Dab[] {
  if (!clock) return [];
  const step = Math.floor(clock / 350);
  return rows.flatMap((row, j) =>
    row.split("").flatMap((tile, i): Dab[] => {
      const turn = (left + i) * 3 + (top + j) * 5;
      const at = (step + turn) % 8;
      if (tile !== "~" || at > 3) return [];
      const wide = at === 0 || at === 3 ? 2 : 3;
      return [[i * TILE + 5 + at, j * TILE + (turn % 2 ? 9 : 8), wide, 2]];
    }),
  );
}

/** Cardstoke's fountain, from its corner: drops off the jet and down both streams, and rings below. */
export function fountain(clock: number): Dab[] {
  if (!clock) return [];
  const step = Math.floor(clock / 130);
  const spread = step % 4;
  return [
    // Off the top of the jet, out and down to each side.
    [29 - spread * 2, 1 + spread * spread, 2, 2],
    [33 + spread * 2, 1 + spread * spread, 2, 2],
    // Down the two streams.
    ...[20, 42].flatMap((x, side): Dab[] => {
      const fall = (step + side * 2) % 4;
      return [0, 4, 8].map((gap): Dab => [x, 15 + gap + fall, 2, 2]);
    }),
    // A ring going out where each lands.
    ...[21, 43].flatMap((x): Dab[] => [
      [x - 3 - spread * 2, 28, 2, 1],
      [x + 1 + spread * 2, 28, 2, 1],
    ]),
  ];
}
