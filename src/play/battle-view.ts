import { INK, partGrade } from "../map/draw";
import { MOVES } from "../creatures/moves";
import type { SpeciesId } from "../creatures/species";
import { drawBack } from "./backs";
import { drawBackdrop, shadowOn, timeIn } from "./backdrops";
import {
  arrange,
  barWidth,
  choiceBox,
  CHOICES,
  TAG_ROW,
  tagOf,
  type BattleState,
  type Layout,
  type Mate,
  type Room,
  type Shown,
} from "./battle";
import { capsuleAt, type Spot } from "./capsule-view";
import { measure, write, type Pen } from "./lettering";
import { drawLook } from "./move-looks";
import { drawList, drawPanel, drawText, PICK, type Box } from "./panel";

/**
 * Draws a creature with its top left corner at `x`, `y`, over its shadow at 3, 2.
 * A back is 50px tall and starts 6px down in its cell, so its cell goes at `y - 6`. `dark` is all ink.
 */
export type Stamp = (
  species: SpeciesId,
  view: "front" | "back",
  x: number,
  y: number,
  dark?: boolean,
) => void;

const EMPTY = "#afa38f";
const SIGNS = { female: "♀", male: "♂", none: "" };

/** Name, level, health, gender and ailments. Yours adds the numbers and the way to the next level. */
function drawStatus(pen: Pen, box: Box, shown: Shown, exp?: number) {
  const { name, level, gender, hp, max } = shown;
  const [x, y, w, h] = box;
  const tag = tagOf(shown);
  drawPanel(pen, exp === undefined && tag ? [x, y, w, h + TAG_ROW] : box);
  const left = x + 6;
  const right = x + w - 4;
  const lv = `L${level}`;
  drawText(pen, [name], left, y + 4);
  drawText(pen, [lv], right - measure(lv), y + 4);

  const wide = w - 18;
  const part = hp / max;
  pen.fillStyle = INK;
  pen.fillRect(left, y + 15, wide, 5);
  pen.fillStyle = EMPTY;
  pen.fillRect(left + 1, y + 16, wide - 2, 3);
  pen.fillStyle = part > 0.5 ? "#40b868" : part > 0.2 ? "#f0a830" : "#cc4030";
  pen.fillRect(left + 1, y + 16, barWidth(hp, max, wide - 2), 3);
  drawText(pen, [SIGNS[gender]], right - 5, y + 14);
  drawText(pen, [tag], left, y + 22);

  if (exp === undefined) return;
  const count = `${Math.ceil(hp)}/${max}`;
  drawText(pen, [count], left + wide - measure(count), y + 22);
  pen.fillStyle = EMPTY;
  pen.fillRect(left, y + h - 5, right - left, 2);
  pen.fillStyle = "#4c90dc";
  pen.fillRect(left, y + h - 5, barWidth(exp, 1, right - left), 2);
}

function drawChoices(pen: Pen, layout: Layout, mate: Mate | null, at: number) {
  const [x] = layout.bottom;
  drawPanel(pen, layout.bottom);
  const [, first, , rowH] = choiceBox(layout, 0);
  const who = mate ? mate.name : "you";
  drawText(pen, ["What will", `${who} do?`], x + 10, first + Math.floor((rowH - 7) / 2), rowH);
  CHOICES.forEach((label, i) => {
    const [cx, cy] = choiceBox(layout, i);
    const row = cy + Math.floor((rowH - 7) / 2);
    write(pen, label, cx + 9, row, INK);
    if (i !== at) return;
    pen.fillStyle = PICK;
    [1, 2, 3, 4, 3, 2, 1].forEach((w, j) => pen.fillRect(cx + 2, row + j, w, 1));
  });
}

/** How far row `y` of a leaning egg moves. It rocks on its base, so only the top goes all the way. */
export const leanAt = (by: number, y: number) =>
  Math.sign(by) * Math.round((Math.abs(by) * (31 - y)) / 30.5);

/**
 * Draws a battle from the frame's corner, as `arrange` measures it. It fills the canvas.
 * `backdrop` can put down a kept picture of the background instead of drawing it again.
 * `drawCapsule` and `drawEgg` draw what needs its own sheet.
 */
export function drawBattle(
  pen: Pen,
  state: BattleState,
  room: Room,
  stamp: Stamp,
  backdrop?: () => void,
  drawCapsule?: (spot: Spot) => void,
  drawEgg?: (frame: number, x: number, y: number, by: number) => void,
): void {
  const { place, when, hero, mate, foe, ask, look, changing, egg } = state;
  const layout = arrange(room);
  if (backdrop) backdrop();
  else drawBackdrop(pen, place, when, room, layout);

  const thrown = state.capsule && capsuleAt(state.capsule, layout);
  if (foe && !thrown?.inside)
    stamp(foe.looks ?? foe.species, "front", layout.foe[0], layout.foe[1]);
  if (changing) {
    stamp(changing.species, "front", layout.foe[0], layout.foe[1], changing.dark);
    // Out of sight, so its sheet is here before its turn.
    stamp(changing.next, "front", -1000, -1000);
  }
  if (egg) {
    stamp(egg.species, "front", -1000, -1000);
    drawEgg?.(egg.frame, layout.foe[0] + 13, layout.foe[1] + 24, egg.by);
  }
  const [x, y] = layout.mate;
  if (mate) stamp(mate.looks ?? mate.species, "back", x, y);
  else drawBack(pen, hero, x, y, (c) => partGrade(c, timeIn(place, when)), shadowOn(place, when));

  if (thrown) drawCapsule?.(thrown);
  if (look) {
    const [from, to] = look.by === "you" ? [layout.mate, layout.foe] : [layout.foe, layout.mate];
    drawLook(pen, look.look, from, to, look.spent, look.calm);
  }

  if (foe) drawStatus(pen, layout.foePanel, foe);
  if (mate) drawStatus(pen, layout.matePanel, mate, mate.exp);
  if (ask?.kind === "moves") {
    const { moves, at } = ask;
    drawList(
      pen,
      layout.moves,
      moves.map(({ id }) => ({ label: MOVES[id].name })),
      at,
    );
    const [ix, iy, , ih] = layout.info;
    const { type, uses } = MOVES[moves[at].id];
    drawPanel(pen, layout.info);
    const name = type[0].toUpperCase() + type.slice(1);
    drawText(pen, [name, `${moves[at].uses}/${uses}`], ix + 6, iy + Math.floor((ih - 23) / 2), 14);
  } else if (ask) drawChoices(pen, layout, mate, ask.at);
  else drawPanel(pen, layout.bottom);
}
