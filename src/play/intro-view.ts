import type { SpeciesId } from "../creatures/species";
import { INK } from "../map/draw";
import { picture, type Sheet } from "../sheets";
import { SKIP, type Stage } from "./intro";
import { write, type Pen } from "./lettering";
import { drawPanel } from "./panel";

const PAPER = "#f4e4c4";
const FLOOR = "#d8b890";
const GOLD = "#f0b840";
const EMPTY = "#fff6e4";
/** The final four, then the champion. */
const LEAGUE = ["mystic", "mushroom-grower", "martial-artist", "night-shift", "champion"];

type Art = {
  people: (name: string) => Sheet | undefined;
  tiles: (name: string) => Sheet | undefined;
  creature: (species: SpeciesId, x: number, y: number) => void;
};

/** Draws the intro's pictures, from the frame's corner. `age` is Infinity when nothing should move. */
export function drawStage(
  ctx: CanvasRenderingContext2D,
  { scene }: Stage,
  age: number,
  corner: [number, number],
  skippable: boolean,
  art: Art,
) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = FLOOR;
  ctx.fillRect(0, corner[1] + 64, ctx.canvas.width, ctx.canvas.height);
  ctx.save();
  ctx.translate(...corner);
  // People and the capsule are drawn bigger than their pixels.
  ctx.imageSmoothingEnabled = false;

  /** A person facing us, bigger than on the map, standing at `feet`. */
  const person = (name: string, x: number, feet: number, size = 3, shadow = false) => {
    const sheet = art.people(name);
    const [w, h] = [12 * size, 17 * size];
    if (sheet) ctx.drawImage(picture(sheet, "day", shadow), 0, 0, 12, 17, x, feet - h, w, h);
  };
  /** A capsule's cell, at twice its size. */
  const capsule = (frame: number, x: number, y: number) => {
    const sheet = art.tiles("capsule");
    if (sheet) ctx.drawImage(picture(sheet, "day"), frame * 16, 0, 16, 16, x, y, 32, 32);
  };
  const badge = (x: number, y: number, won: boolean) => {
    const disc = (colour: string, r: number) => {
      ctx.fillStyle = colour;
      for (let row = -r; row <= r; row++) {
        const half = r - Math.max(0, Math.abs(row) - Math.ceil(r / 2));
        ctx.fillRect(x - half, y + row, half * 2 + 1, 1);
      }
    };
    disc(INK, 7);
    disc(won ? GOLD : EMPTY, 6);
    if (won) disc(EMPTY, 2);
  };

  if (scene === "professor" || scene === "bye") person("professor", 62, 90);
  else if (scene === "capsule") {
    person("professor", 30, 90);
    const fall = Math.min(1, age / 300);
    capsule(0, 94, Math.round(-32 + 90 * fall * fall));
  } else if (scene === "creature") {
    // It leans each way, then opens and the creature is out. Only the first time does it take long.
    if (age < 900) capsule(age < 300 ? 2 : age < 600 ? 3 : 0, 64, 58);
    else {
      capsule(1, 26, 58);
      art.creature("nibbin", 64, 34);
    }
  } else if (scene === "gym") person("kite-maker", 62, 90);
  else if (scene === "badge") {
    person("kite-maker", 34, 90);
    badge(108, Math.round(Math.min(58, -10 + age / 5)), true);
  } else if (scene === "league") {
    for (let i = 0; i < 8; i++) badge(24 + i * 16, 30, age >= i * 150);
    // The champion stands a little apart, and higher.
    const at = (i: number) => (i === 4 ? 128 : 10 + i * 28);
    if (age >= 1500) LEAGUE.forEach((name, i) => person(name, at(i), i === 4 ? 84 : 92, 2, true));
  } else {
    person("boy", 36, 68);
    person("girl", 88, 68);
  }

  if (skippable) {
    drawPanel(ctx, SKIP);
    write(ctx as Pen, "Skip", SKIP[0] + 8, SKIP[1] + 3, INK);
  }
  ctx.restore();
}
