import { CELLS, FACING } from "../../sprites/contract";
import { drawBoulder, drawTree, drawZone, INK, TILE } from "../map/draw";
import { drawPeople, loadPeople, PEOPLE, type Cast } from "../map/people";
import { isTallGrass, keyOf, tileAt, type World } from "../map/rules";
import { ZONES } from "../map/staging";
import { drawFrame, loadSheet, type Sheet } from "../sheets";
import { HEROES, type Game, type Hero } from "./game";
import { measure, write } from "./lettering";
import {
  MENU,
  menuRow,
  OPTIONS,
  optionRow,
  SLIDER,
  titleMenu,
  titleRow,
  type Box,
} from "./screens";
import { FAINTEST } from "./settings";
import { drawSmash } from "./smash";
import { drawTitle } from "./title";
import { drawCalming, drawWater } from "./water";

/** The least the screen shows. Menus and dialog are laid out in a frame this size. */
export const VIEW_W = 160;
export const VIEW_H = 144;

const PAPER = "#fff6e4";
const EDGE = "#ee6444";
const PICK = "#cc4030";
const DROP = "#25447a";
const VOID = "#141d30";

function picture(image: ImageData) {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext("2d")!.putImageData(image, 0, 0);
  return canvas;
}

/**
 * Keep the hero in the middle, stop at the edges, and centre a map smaller than the screen.
 * Always a whole pixel, or the map blurs.
 */
export function camera(hero: number, map: number, view: number) {
  if (map <= view) return Math.floor((map - view) / 2);
  return Math.max(0, Math.min(map - view, hero + TILE / 2 - Math.floor(view / 2)));
}

/** The world as it looks mid-push: the boulder not yet arrived, and its hole still open. */
function without(world: World, { to, fills }: NonNullable<Game["rolling"]>): World {
  const key = keyOf(to);
  return {
    ...world,
    boulders: world.boulders.filter((b) => keyOf(b) !== key),
    cleared: fills ? new Set([...world.cleared].filter((k) => k !== key)) : world.cleared,
  };
}

/**
 * Draws the game, filling the canvas. `corner` is where the frame for menus and dialog goes.
 * Keeps its pictures between frames and repaints them only on a change.
 */
export function makeView(
  ctx: CanvasRenderingContext2D,
  game: Game,
  corner: () => [x: number, y: number],
  touch: () => boolean = () => false,
) {
  let zone: HTMLCanvasElement;
  let tree: HTMLCanvasElement;
  let boulder: HTMLCanvasElement;
  let painted = "";
  const heroes: Partial<Record<Hero, Sheet>> = {};
  const askFor = (hero: Hero) => {
    loadSheet("people", hero).then(
      (sheet) => (heroes[hero] = sheet),
      (error: unknown) => {
        console.error(error);
        setTimeout(askFor, 5000, hero);
      },
    );
  };
  HEROES.forEach(askFor);
  let cast: Cast = new Map();
  const askForPeople = async () => {
    cast = await loadPeople();
    painted = "";
    if (cast.size < Object.keys(PEOPLE).length) setTimeout(askForPeople, 5000);
  };
  void askForPeople();

  return () => {
    const { width, height } = ctx.canvas;
    const { top } = game;
    if (top?.kind === "title") {
      // On a wide screen the choices reach down to the heroes' hats.
      const [, y, , tall] = titleMenu(top.rows.length);
      const hats = height - 50;
      drawTitle(ctx, width, height, {
        duck: top.open() ? Math.max(0, corner()[1] + y + tall - hats) : 0,
        age: top.age(),
        prompt: top.open() ? undefined : touch() ? "Tap to start" : "Press Enter",
        still: game.calm,
      });
      if (top.open()) {
        ctx.save();
        ctx.translate(...corner());
        panel(ctx, titleMenu(top.rows.length));
        top.rows.forEach(({ label }, i) => {
          const [left, row] = titleRow(i);
          if (i === top.at()) cursor(ctx, left, row + 3);
          write(ctx, label, left + 9, row + 3, INK);
        });
        ctx.restore();
      }
      dim(ctx, game.darkness);
      return;
    }
    const { at, when } = game;
    const light = at.zone === "valley" ? when : "day";
    const key = `${at.zone} ${light} ${game.changes}`;
    if (key !== painted) {
      const world = game.rolling ? without(game.world, game.rolling) : game.world;
      zone = picture(drawZone(world, at.zone, when));
      drawPeople(zone.getContext("2d")!, world, at.zone, when, cast);
      boulder = picture(drawBoulder(at.zone, when));
      tree = picture(drawTree(light));
      painted = key;
    }
    const { x, y, lift, lean, frame } = game.spot;
    const [hx, hy] = [Math.round(x * TILE), Math.round(y * TILE)];
    const cx = camera(hx, zone.width, width);
    const cy = camera(hy, zone.height, height);

    ctx.fillStyle = VOID;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(-cx, -cy);
    ctx.drawImage(zone, 0, 0);
    drawWater(ctx, game, light);
    for (const effect of game.effects)
      (effect.kind === "whirl" ? drawCalming : drawSmash)(ctx, effect, light);
    const { rolling } = game;
    if (rolling) {
      const [bx, by] = [Math.round(rolling.x * TILE), Math.round(rolling.y * TILE)];
      ctx.drawImage(boulder, bx, by);
      treesInFront(ctx, game, tree, bx, by);
    }
    const { boarding } = game;
    if (boarding) raft(ctx, boarding.x * TILE, boarding.y * TILE, game.dir);
    // The raft gives a little as he lands on it.
    const dip = game.surfing && game.effects.some((e) => e.kind === "splash" && e.spent < 100);
    const [px, py] = [hx + Math.round(lean[0]), hy + Math.round(lean[1]) + (dip ? 1 : 0)];
    drawHero(ctx, heroes[game.hero], game, px, py, Math.round(lift), frame, light);
    if (!lift) cover(ctx, game, zone, tree, px, py);
    ctx.restore();
    if (game.unlit) darken(ctx, hx + TILE / 2 - cx, hy + TILE / 2 - cy);

    ctx.save();
    ctx.translate(...corner());
    for (const screen of game.screens) {
      if (screen.kind === "say") {
        panel(ctx, [2, 104, 156, 38]);
        screen.lines().forEach((line, i) => write(ctx, line, 12, 111 + i * 14, INK));
        if (screen.full() && (game.calm || game.clock % 900 < 600)) nextMark(ctx, 144, 132);
      } else if (screen.kind === "options") {
        panel(ctx, OPTIONS);
        screen.rows.forEach(({ label }, i) => {
          const [left, top] = optionRow(i);
          if (i === screen.at()) cursor(ctx, left, top + 6);
          write(ctx, label, left + 9, top + 6, INK);
        });
        write(ctx, screen.rows[0].value!(), SLIDER[0], optionRow(0)[1] + 6, INK);
        slider(ctx, game.settings.buttons);
        panel(ctx, [2, 118, 156, 24]);
        write(ctx, screen.rows[screen.at()].help, 12, 125, INK);
      } else if (screen.kind === "menu") {
        panel(ctx, MENU);
        screen.rows.forEach(({ label }, i) => {
          const [left, top] = menuRow(i);
          if (i === screen.at()) cursor(ctx, left, top + 3);
          write(ctx, label, left + 9, top + 3, INK);
        });
        panel(ctx, [2, 118, 156, 24]);
        write(ctx, screen.rows[screen.at()].help, 12, 125, INK);
      }
    }
    ctx.restore();
    dim(ctx, game.darkness);
  };
}

/** The dip to black between places. */
function dim(ctx: CanvasRenderingContext2D, darkness: number) {
  if (!darkness) return;
  ctx.globalAlpha = darkness;
  ctx.fillStyle = VOID;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.globalAlpha = 1;
}

/** Cover everything but a circle around the hero. */
function darken(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = "#101424";
  for (let row = 0; row < height; row++) {
    const dy = row + 0.5 - y;
    const half = Math.abs(dy) < 26 ? Math.round(Math.sqrt(26 * 26 - dy * dy)) : 0;
    ctx.fillRect(0, row, x - half, 1);
    ctx.fillRect(x + half, row, width - x - half, 1);
  }
}

/** The hero and their ride. Until the hero's sheet arrives, only the ride. */
function drawHero(
  ctx: CanvasRenderingContext2D,
  sheet: Sheet | undefined,
  game: Game,
  hx: number,
  hy: number,
  lift: number,
  frame: number,
  light: Game["when"],
) {
  const { dir, biking, surfing } = game;
  const pose = biking || surfing ? 0 : frame;
  const facing = FACING.indexOf(dir);
  const left = hx + 2;
  const top = hy + 14 - CELLS.people.h - lift - (biking ? 2 : surfing ? 3 : 0);
  // The shadow stays on the ground.
  ctx.globalAlpha = 0.3;
  if (lift) {
    ctx.fillStyle = INK;
    ctx.fillRect(hx + 4, hy + 11, 9, 3);
    ctx.fillRect(hx + 3, hy + 12, 11, 1);
  } else if (sheet && !surfing) drawFrame(ctx, sheet, pose, facing, left + 2, top + 1, light, true);
  ctx.globalAlpha = 1;
  if (sheet) drawFrame(ctx, sheet, pose, facing, left, top, light);
  const side = dir === "left" || dir === "right";
  if (surfing) raft(ctx, hx, hy, dir);
  else if (biking && side) sideBike(ctx, hx, hy - lift, dir === "right");
  else if (biking) {
    ctx.fillStyle = INK;
    ctx.fillRect(hx + 7, hy + 9 - lift, 2, 7);
    ctx.fillStyle = PICK;
    ctx.fillRect(hx + 3, hy + 8 - lift, 10, 1);
  }
}

/** Stand-in for the creature that carries you. */
function raft(ctx: CanvasRenderingContext2D, x: number, y: number, dir: string) {
  ctx.fillStyle = "#34466c";
  ctx.fillRect(x, y + 10, 16, 5);
  ctx.fillRect(x + 2, y + 15, 12, 1);
  ctx.fillStyle = "#4c6490";
  ctx.fillRect(x + 1, y + 8, 14, 4);
  if (dir === "up") return;
  ctx.fillStyle = INK;
  if (dir !== "right") ctx.fillRect(x + 3, y + 10, 1, 2);
  if (dir !== "left") ctx.fillRect(x + 12, y + 10, 1, 2);
}

/** Stand-in for the bike. */
function sideBike(ctx: CanvasRenderingContext2D, x: number, y: number, right: boolean) {
  ctx.fillStyle = INK;
  for (const wheel of [x, x + 10]) {
    ctx.fillRect(wheel + 1, y + 10, 4, 1);
    ctx.fillRect(wheel + 1, y + 15, 4, 1);
    ctx.fillRect(wheel, y + 11, 1, 4);
    ctx.fillRect(wheel + 5, y + 11, 1, 4);
  }
  ctx.fillStyle = PICK;
  ctx.fillRect(x + 3, y + 12, 10, 1);
  ctx.fillRect(right ? x + 13 : x + 2, y + 7, 1, 6);
}

/** Put back what stands in front of the hero: grass over the feet, treetops from the row below. */
function cover(
  ctx: CanvasRenderingContext2D,
  game: Game,
  zone: HTMLCanvasElement,
  tree: HTMLCanvasElement,
  hx: number,
  hy: number,
) {
  const { zone: id } = game.at;
  const [tx, ty] = [Math.floor(hx / TILE), Math.floor(hy / TILE)];
  const near = [0, 1].flatMap((dy) => [0, 1].map((dx) => ({ zone: id, x: tx + dx, y: ty + dy })));
  for (const place of near) {
    const x = place.x * TILE;
    const y = place.y * TILE;
    // Only the strip of this tile that the feet are in.
    const from = Math.max(y, hy + 9);
    const to = Math.min(y + TILE, hy + TILE);
    const left = Math.max(x, hx);
    const right = Math.min(x + TILE, hx + TILE);
    if (to > from && right > left && isTallGrass(game.world, place))
      ctx.drawImage(zone, left, from, right - left, to - from, left, from, right - left, to - from);
  }
  treesInFront(ctx, game, tree, hx, hy);
}

/** Put the treetops from the rows below back over something drawn at these pixels. */
function treesInFront(
  ctx: CanvasRenderingContext2D,
  game: Game,
  tree: HTMLCanvasElement,
  hx: number,
  hy: number,
) {
  const { zone: id } = game.at;
  const [tx, ty] = [Math.floor(hx / TILE), Math.floor(hy / TILE)];
  // Only that patch: a whole tree put back would show its trunk over the tree below it.
  ctx.save();
  ctx.beginPath();
  ctx.rect(hx - 1, hy - 6, TILE + 3, TILE + 6);
  ctx.clip();
  for (const dy of [1, 2])
    for (const dx of [-1, 0, 1, 2]) {
      const place = { zone: id, x: tx + dx, y: ty + dy };
      const behind = place.y * TILE > hy && place.y < ZONES[id].length;
      if (behind && tileAt(game.world, place) === "T")
        ctx.drawImage(tree, place.x * TILE - 2, place.y * TILE - 11);
    }
  ctx.restore();
}

function panel(ctx: CanvasRenderingContext2D, [x, y, w, h]: Box) {
  ctx.fillStyle = DROP;
  ctx.fillRect(x + 2, y + 2, w - 2, h - 2);
  ctx.fillStyle = PAPER;
  ctx.fillRect(x, y, w - 2, h - 2);
  ctx.fillStyle = EDGE;
  ctx.fillRect(x, y, 3, h - 2);
}
function cursor(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = PICK;
  [1, 2, 3, 4, 3, 2, 1].forEach((w, i) => ctx.fillRect(x, y + i, w, 1));
}
function slider(ctx: CanvasRenderingContext2D, percent: number) {
  const [x, y, w, h] = SLIDER;
  const at = Math.round(((percent - FAINTEST) / (100 - FAINTEST)) * w);
  ctx.fillStyle = INK;
  ctx.fillRect(x, y + 2, w, 3);
  ctx.fillStyle = PICK;
  ctx.fillRect(x, y + 2, at, 3);
  ctx.fillRect(x + at - 2, y - 1, 5, h + 2);
}
function nextMark(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = PICK;
  [7, 5, 3, 1].forEach((w, i) => ctx.fillRect(x + i, y + i, w, 1));
}

/** A word in the game's lettering, for the buttons around the screen. */
export function wordPicture(text: string, colour: string) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, measure(text));
  canvas.height = 9;
  write(canvas.getContext("2d")!, text, 0, 0, colour);
  return canvas;
}
