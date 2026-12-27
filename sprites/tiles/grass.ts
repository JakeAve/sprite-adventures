import { buf, poly, rect, sheet } from "../lib.ts";

function grass(tufts: boolean) {
  const b = buf(16, 16);
  rect(b, 0, 0, 16, 16, "#a4dc7c");
  if (tufts)
    for (const [x, y] of [
      [2, 3],
      [10, 11],
    ])
      poly(
        b,
        [
          [x, y + 4],
          [x + 2, y],
          [x + 4, y + 4],
        ],
        "#c8ec9c",
      );
  return b;
}

export const SHEETS = { grass: () => sheet("tiles", [[grass(false), grass(true)]]) };
