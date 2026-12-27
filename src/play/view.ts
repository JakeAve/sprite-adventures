import { CELLS, FACING } from "../../sprites/contract";
import { drawBoulder, drawTree, drawZone, INK, TILE } from "../map/draw";
import { drawPeople, everyone, loadPeople, type Cast } from "../map/people";
import { isTallGrass, keyOf, tileAt, type World } from "../map/rules";
import { ZONES } from "../map/zones";
import type { SpeciesId } from "../creatures/species";
import { drawFrame, loadSheet, type Sheet } from "../sheets";
import { drawBackdrop } from "./backdrops";
import { arrange, type BattleState, type Room } from "./battle";
import { drawBattle, type Stamp } from "./battle-view";
import { HEROES, type Game, type Hero } from "./game";
import { measure, wrap, write } from "./lettering";
import { drawList, drawMore, drawPanel, drawText, PICK, type Box } from "./panel";
import { sliderBox, type Screen } from "./screens";
import { drawSmash } from "./smash";
import { drawTitle } from "./title";
import { drawCalming, drawWater } from "./water";

/** The least the screen shows. Menus and dialog are laid out in a frame this size. */
export const VIEW_W = 160;
export const VIEW_H = 144;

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
    if (cast.size < everyone().size) setTimeout(askForPeople, 5000);
  };
  void askForPeople();
  const drawFight = makeBattleView(ctx);

  return () => {
    const { width, height } = ctx.canvas;
    const { top } = game;
    if (top?.kind === "title") {
      // On a wide screen the choices reach down to the heroes' hats.
      const [, y, , tall] = top.frame.panel;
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
        drawList(ctx, top.frame, top.rows, top.at());
        ctx.restore();
      }
      dim(ctx, game.darkness);
      return;
    }
    const under = game.screens.findIndex(({ kind }) => kind === "battle");
    const screen = game.screens[under];
    if (screen?.kind === "battle") {
      const { room } = game;
      const above = game.screens.slice(under + 1);
      const state = screen.state();
      // The moves are taller than a message on short screens, and would show above it.
      drawFight(above.length ? { ...state, ask: null } : state, room);
      drawScreens(ctx, game, above, [room.x, room.y], arrange(room).bottom);
      dim(ctx, game.darkness);
      return;
    }
    const { at, when } = game;
    const light = ZONES[at.zone].kind === "outside" ? when : "day";
    const key = `${at.zone} ${light} ${game.changes}`;
    if (key !== painted) {
      const world = game.rolling ? without(game.world, game.rolling) : game.world;
      zone = picture(drawZone(world, at.zone, when));
      drawPeople(zone.getContext("2d")!, at.zone, when, cast);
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
    for (const effect of game.effects.filter((e) => e.at.zone === at.zone))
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

    drawScreens(ctx, game, game.screens, corner(), [2, 104, 156, 38]);
    dim(ctx, game.darkness);
  };
}

/** Menus and messages, from the frame's corner. `talk` is the panel that messages go in. */
function drawScreens(
  ctx: CanvasRenderingContext2D,
  game: Game,
  screens: Screen[],
  corner: [x: number, y: number],
  talk: Box,
) {
  ctx.save();
  ctx.translate(...corner);
  for (const screen of screens) {
    if (screen.kind === "say") {
      const [x, y, , h] = talk;
      drawPanel(ctx, talk);
      drawText(ctx, screen.lines(), x + 10, y + 7, 14);
      if (screen.full() && (game.calm || game.clock % 900 < 600))
        drawMore(ctx, x + 142, y + h - 10);
    } else if (screen.kind === "options") {
      // Its values line up with the slider, not the right edge.
      const labels = screen.rows.map(({ label }) => ({ label }));
      drawList(ctx, screen.frame, labels, screen.at());
      const [x, y] = sliderBox(0);
      drawText(ctx, [screen.rows[0].value!()], x, y);
      for (const { row, least, value } of screen.sliders)
        slider(ctx, sliderBox(row), value(), least);
      help(ctx, screen);
    } else if (screen.kind !== "title" && screen.kind !== "battle") {
      drawList(ctx, screen.frame, screen.rows, screen.at());
      help(ctx, screen);
    }
  }
  ctx.restore();
}

/** Draws battles. It keeps the background, which takes thousands of rectangles at night. */
function makeBattleView(ctx: CanvasRenderingContext2D) {
  const sheets = new Map<SpeciesId, Sheet | null>();
  const askFor = (species: SpeciesId) => {
    sheets.set(species, null);
    loadSheet("creatures", species).then(
      (sheet) => sheets.set(species, sheet),
      (error: unknown) => {
        console.error(error);
        setTimeout(askFor, 5000, species);
      },
    );
  };
  const stamp: Stamp = (species, view, x, y) => {
    const sheet = sheets.get(species);
    if (sheet === undefined) askFor(species);
    if (!sheet) return;
    const [col, top] = view === "front" ? [0, y] : [1, y - 6];
    ctx.globalAlpha = 0.3;
    drawFrame(ctx, sheet, col, 0, x + 3, top + 2, "day", true);
    ctx.globalAlpha = 1;
    drawFrame(ctx, sheet, col, 0, x, top, "day");
  };
  const ground = document.createElement("canvas");
  let painted = "";
  return (state: BattleState, room: Room) => {
    const { place, when } = state;
    const key = JSON.stringify([place, when, room]);
    if (key !== painted) {
      ground.width = room.w;
      ground.height = room.h;
      const pen = ground.getContext("2d")!;
      pen.translate(room.x, room.y);
      drawBackdrop(pen, place, when, room, arrange(room));
      painted = key;
    }
    ctx.save();
    ctx.translate(room.x, room.y);
    drawBattle(ctx, state, room, stamp, () => ctx.drawImage(ground, -room.x, -room.y));
    ctx.restore();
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
      const behind = place.y * TILE > hy && place.y < ZONES[id].rows.length;
      if (behind && tileAt(game.world, place) === "T")
        ctx.drawImage(tree, place.x * TILE - 2, place.y * TILE - 11);
    }
  ctx.restore();
}

/** What the picked row does, in the middle of its own panel. */
function help(ctx: CanvasRenderingContext2D, screen: Exclude<Screen, { kind: "say" | "battle" }>) {
  const box = screen.frame.help;
  if (!box) return;
  const [x, y, w, h] = box;
  drawPanel(ctx, box);
  const lines = wrap(screen.rows[screen.at()]?.help ?? "", w - 20);
  drawText(ctx, lines, x + 10, y + Math.floor((h + 2 - lines.length * 11) / 2));
}
function slider(ctx: CanvasRenderingContext2D, [x, y, w, h]: Box, percent: number, least: number) {
  const at = Math.round(((percent - least) / (100 - least)) * w);
  ctx.fillStyle = INK;
  ctx.fillRect(x, y + 2, w, 3);
  ctx.fillStyle = PICK;
  ctx.fillRect(x, y + 2, at, 3);
  ctx.fillRect(x + at - 2, y - 1, 5, h + 2);
}

/** A word in the game's lettering, for the buttons around the screen. */
export function wordPicture(text: string, colour: string) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, measure(text));
  canvas.height = 9;
  write(canvas.getContext("2d")!, text, 0, 0, colour);
  return canvas;
}
