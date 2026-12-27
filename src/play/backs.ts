import type { Pen } from "./lettering";

/** Both heroes seen from behind, 58 by 50, as approved for battles. */
export const COLOURS: Record<string, string> = {
  a: "#fff0d4",
  b: "#d8b890",
  c: "#2c8c88",
  d: "#1c6870",
  e: "#5c3c3c",
  f: "#f4bc90",
  g: "#d89c70",
  h: "#22304c",
  i: "#40282c",
  j: "#c88820",
  k: "#f0b430",
  l: "#e04c3c",
  m: "#7c5044",
  n: "#a87050",
  o: "#b03838",
};

export const BACKS = {
  boy: [
    ".........................aaaaaa...........................",
    "........................aaaaaaab..........................",
    ".....................cccbaaaaaabccc.......................",
    "...................cccccbaaaaabbccccc.....................",
    ".................ccccccccbbbbbbcccccccc...................",
    "................ccccccccccccdccccccccccc..................",
    "...............cccccdcccccccdcccccccdcccc.................",
    "..............ccccccdcccccccdcccccccdccccd................",
    "..............cccccdccccccccdccccccccdcccd................",
    ".............ccccccdccccccccdccccccccdcccdd...............",
    ".............ccccccdccccccccdccccccccdcccdd...............",
    ".............ccaaaaaaaaaaaaaaaaaaaaaabbbcdd...............",
    "............aaaaaaaaaaaaaaaaaaaaaaaaabbbbbbd..............",
    "...........aaaabaaabaaabaaabaaabaaababbbbbbbb.............",
    "...........aaaabaaabaaabaaabaaabaaababbbbbbbb.............",
    "...........aaaabaaabaaabaaabaaabaaababbbbbbbb.............",
    "...........aaaaeeeeeeeeeeeeeeeeeeeeeeeeebbbbb.............",
    "...........a..eeeeeeeeeeeeeeeeeeeeeeeeeffffbb.............",
    "..............eeeeeeeeeeeeeeeeeeeeeeeeffffff..............",
    "..............eeeeeeeeeeeeeeeeeeeeeegggfffhh..............",
    "..............eeeeeeeeeeeeeeeeeeeeeegfgfffhh..............",
    "..............eeeeeeeeeeeeeeeeeeeeeegfgfffhh..............",
    "...............eeeeeeeeeeeeeeeeeeeeigggffffg..............",
    "...............eeeeeeeeeeeeeeeeeeeiigfgffffg..............",
    "................eeeeeeeeeeeeeeeeiiiigggfffgg..............",
    ".................eeeeeeeeeeeeeeeeeeiiiffffgg..............",
    ".................eeeeejjjjjjjjjjjjiiii.gggg...............",
    "..................jjjjkkkkkkkkkkkkjjjj..gg................",
    "................kkkkkkkkkkkkkkkkkkkkkkkk..................",
    "...............kkkkkkkkkkkkkkkkkkkkkkkkkj.................",
    "..............kkkkkkkkkkkkkkkkkkkkkkkkkjjj................",
    "..............kkkkkkkkkkkkkkkkkkkkkkkkjjjj................",
    "...............kkkkkkkkkkkkkkkkkkkkjjkkkj.................",
    "...........l....jjkkkkkkkkkkkkkkjjjjjjkkkkk.l.............",
    ".........lllll.llljjjjkkkkjjjjjjjjjjjjkkkjjklll...........",
    "........lllllllllllmmmjjjjjjjjjjjjlleekkkjjjllll..........",
    ".......llllllllllllmmmlllllllllllllleeekkkjjkllll.........",
    "......llllllllllllmmmmlllllllllllllleeekkkjjjlllll........",
    "......llllllllllllmmnnnnnnnnnnnnnnnmeeekkkkjjlllll........",
    ".....lllllllolllllmnnnnnnnnnnnnnnnnmmeeekkkjjjlllll.......",
    ".....lllllllolllllnnnnnnnnnnnnnnnnnmmmeekkkkjjlllll.......",
    "....llllllllollllmnnnnnnnnnnnnnnnnnmmmmekkkkjjjllllo......",
    "....llllllllollllmnnnnnnnnnnnnnnnnnmmmmeekkkojjllllo......",
    "....llllllllollllmnnnnnnnnnnnnnnnnnmmmmeeoooojjlllll......",
    "...lllllllllollllmnnnnnnnnkkkkknnnnmmmmeeooooollllllo.....",
    "...lllllllllollllmmmmmmmmmkeeekmmmmmmmmeeooooollllllo.....",
    "...lllllllllolllllnnnnnnnnkeeeknnnnmmmmllooooollllllo.....",
    "...lllllllllolllllnnnnnnnnkkkkknnnnmmmmllooooollllloo.....",
    "...lllllllloolllllnnnnnnnnnnnnnnnnnmmmmllooooollllloo.....",
    "...lllllllooolllllnnnnnnnnnnnnnnnnnmmmmllooooollllloo.....",
  ],
  girl: [
    ".........................aaaaaa...........................",
    "........................aaaaaaab..........................",
    ".....................cccbaaaaaabccc.......................",
    "...................cccccbaaaaabbccccc.....................",
    ".................ccccccccbbbbbbcccccccc...................",
    "................ccccccccccccdccccccccccc..................",
    "...............cccccdcccccccdcccccccdcccc.................",
    "..............ccccccdcccccccdcccccccdccccd................",
    "..............cccccdccccccccdccccccccdcccd................",
    ".............ccccccdccccccccdccccccccdcccdd...............",
    ".............ccccccdccccccccdccccccccdcccdd...............",
    ".............ccaaaaaaaaaaaaaaaaaaaaaabbbcdd...............",
    "............aaaaaaaaaaaaaaaaaaaaaaaaabbbbbbd..............",
    "...........aaaabaaabaaabaaabaaabaaababbbbbbbb.............",
    "...........aaaabaaabaaabaaabaaabaaababbbbbbbb.............",
    "...........aaaabaaabaaabaaabaaabaaababbbbbbbb.............",
    "...........aaaaeeeeeeeeeeeeeeeeeeeeeeeeebbbbb.............",
    "...........a..eeeeeeeeeeeeeeeeeeeeeeeeeffffbb.............",
    "..............eeeeeeeeeeeeeeeeeeeeeeeeffffff..............",
    "..............eeeeeeeeeeeeeeeeeeeeeeeggfffhh..............",
    "..............eeeeeeeeeeeeeeeeeeeeeeefgfffhh..............",
    "..............eeeieeeeeeeeeeeeeeeeeeefgfffhh..............",
    "..............eeeieeeeeeeeeeeeeeeeeeeggffffg..............",
    "..............eeeieeeeeeeeeeeeeeeiieefgffffg..............",
    ".............eeeeieeeeeeeieeeeeeeiieeggfffgg..............",
    ".............eeeeieeeeeeeieeeeeeeiieeiffffgg..............",
    ".............eeeieeeeeeeeieeeeeeeiieei.gggg...............",
    ".............eeeieeeeeeeeieeeeeeeiiiek..gg................",
    ".............eeeieeeeeeeieeeeeeeeeiiekkk..................",
    ".............eeeieeeeeeeieeeeeeeeeiiekkkj.................",
    ".............eeeieeeeeeeieeeeeeeeeiieekjjj................",
    ".............eeeieeeeeeeieeeeeeeeeiieejjjj................",
    ".............eeeieeeeeeeieeeeeeeeeiieekkj.................",
    "...........leeeeieeeeeeeieeeeeeeeeiieeekkkk.l.............",
    ".........llleeeieeeeeeeeieeeeeeeeeiiieekkjjklll...........",
    "........lllleeeieeeeeeeieeeeeeeeeeeiieekkjjjllll..........",
    ".......llllleeeieeeeeeeieeeeeeeeeeeiieeekkjjkllll.........",
    "......lllllleeeieeeeeeeieeeeeeeeeeeiieekkkjjjlllll........",
    "......lllllleellleeeeeeieeeeeeeeneeiieekkkkjjlllll........",
    ".....lllllllollllleeeeeenneeeeennneeeeeekkkjjjlllll.......",
    ".....lllllllolllllneeennnnneeennnnnemmeekkkkjjlllll.......",
    "....llllllllollllmnnennnnnnnennnnnnmmmmekkkkjjjllllo......",
    "....llllllllollllmnnnnnnnnnnnnnnnnnmmmmeekkkojjllllo......",
    "....llllllllollllmnnnnnnnnnnnnnnnnnmmmmeeoooojjlllll......",
    "...lllllllllollllmnnnnnnnnkkkkknnnnmmmmeeooooollllllo.....",
    "...lllllllllollllmmmmmmmmmkeeekmmmmmmmmeeooooollllllo.....",
    "...lllllllllolllllnnnnnnnnkeeeknnnnmmmmllooooollllllo.....",
    "...lllllllllolllllnnnnnnnnkkkkknnnnmmmmllooooollllloo.....",
    "...lllllllloolllllnnnnnnnnnnnnnnnnnmmmmllooooollllloo.....",
    "...lllllllooolllllnnnnnnnnnnnnnnnnnmmmmllooooollllloo.....",
  ],
};

/** A hero from behind, with a hard shadow. `tint` shifts each colour for the time of day. */
export function drawBack(
  pen: Pen,
  who: keyof typeof BACKS,
  x: number,
  y: number,
  tint: (colour: string) => string,
  shadow: string,
): void {
  // Mixed once, not per pixel.
  const tinted = Object.fromEntries(Object.entries(COLOURS).map(([key, c]) => [key, tint(c)]));
  for (const [dx, dy, shaded] of [
    [3, 2, true],
    [0, 0, false],
  ] as const)
    BACKS[who].forEach((row, j) => {
      // A run of one colour is one rectangle.
      let from = 0;
      for (let i = 1; i <= row.length; i++) {
        if (row[i] === row[from]) continue;
        if (row[from] !== ".") {
          pen.fillStyle = shaded ? shadow : tinted[row[from]];
          pen.fillRect(x + from + dx, y + j + dy, i - from, 1);
        }
        from = i;
      }
    });
}
