import { CELLS, FACING, type Kind } from "../../sprites/contract";
import { grade, INK, TILE, type When } from "../map/draw";
import { LAMPS, roofCell, SHADE, STACKS } from "../map/outdoors";
import { drawPerson } from "../map/people";
import { floorAt, isGrassLetter, POSTS, type Dir } from "../map/rules";
import { BADGES, type Badge } from "../map/story";
import { around, landAt, look, onGrid, ZONES, type Zone } from "../map/zones";
import { drawFrame, loadSheet, picture, type Sheet } from "../sheets";
import { makeBackdrop, type Area } from "./backdrop";
import { drawBackdrop } from "./backdrops";
import { arrange, type BattleState, type Room } from "./battle";
import { drawBattle, leanAt, type Stamp } from "./battle-view";
import type { Spot } from "./capsule-view";
import { makeDusk } from "./dusk";
import { HEROES, type Game } from "./game";
import { measure, wrap, write } from "./lettering";
import { drawBugs } from "./bugs";
import { drawStrings } from "./strings";
import { drawNaming } from "./naming";
import { drawList, drawMore, drawPanel, drawText, PICK, type Box } from "./panel";
import type { SpeciesId } from "../creatures/species";
import { drawStage } from "./intro-view";
import { sliderBox, type Screen } from "./screens";
import { drawSmash } from "./smash";
import { drawTitle } from "./title";
import { drawCalming, drawWater } from "./water";
import { WIPES } from "./wipes";

/** The least the screen shows. Menus and dialog are laid out in a frame this size. */
export const VIEW_W = 160;
export const VIEW_H = 144;

const VOID = "#141d30";
const BIKE = "#cc4030";

/**
 * Keep the hero in the middle, stop at the edges, and centre a map smaller than the screen.
 * Always a whole pixel, or the map blurs. `open` keeps the hero in the middle even at the edges, for
 * a map that carries on into the next.
 */
export function camera(hero: number, map: number, view: number, open = false) {
  if (open) return hero + TILE / 2 - Math.floor(view / 2);
  if (map <= view) return Math.floor((map - view) / 2);
  return Math.max(0, Math.min(map - view, hero + TILE / 2 - Math.floor(view / 2)));
}

/** Gives a sheet once it is here. Asks the first time, and again 5 seconds after a failure. */
function makeSheets(kind: Kind) {
  const sheets = new Map<string, Sheet | null>();
  const askFor = (name: string) => {
    sheets.set(name, null);
    loadSheet(kind, name).then(
      (sheet) => sheets.set(name, sheet),
      (error: unknown) => {
        console.error(error);
        setTimeout(askFor, 5000, name);
      },
    );
  };
  return (name: string) => {
    if (!sheets.has(name)) askFor(name);
    return sheets.get(name) ?? undefined;
  };
}

/** The map in one light, kept between frames. */
type Kept = { backdrop: ReturnType<typeof makeBackdrop>; light?: When };

/** What stands in front of people: the still map, and what is two tiles tall, from its sheets. */
type Front = {
  backdrop: Kept["backdrop"];
  light: When;
  sheets?: ReturnType<Kept["backdrop"]["sheets"]>;
};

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
  const keep = (): Kept => ({ backdrop: makeBackdrop() });
  /** The light that shows, and the one that is coming or has gone. */
  let [kept, other] = [keep(), keep()];
  const dusk = makeDusk();
  let ready: When | undefined;
  /** The map in the light that is coming, while it fades in. */
  const over = document.createElement("canvas").getContext("2d")!;
  const figures = makeSheets("people");
  const tiles = makeSheets("tiles");
  HEROES.forEach(figures);
  const stamp = makeStamp(ctx);
  const drawFight = makeBattleView(ctx, stamp);
  const drawBadge = makeBadges(ctx);

  /** The map and all that stands on it. Says whether there was a square to paint. */
  function drawMap(
    ctx: CanvasRenderingContext2D,
    kept: Kept,
    light: When,
    area: Area,
    ring: boolean,
  ) {
    const { at } = game;
    kept.light = light;
    const { backdrop } = kept;
    const sheets = backdrop.sheets();
    const front: Front = { backdrop, light, sheets };
    const { x, y, lift, lean, frame } = game.spot;
    const [hx, hy] = [Math.round(x * TILE), Math.round(y * TILE)];
    const [cx, cy, width, height] = area;

    ctx.fillStyle = VOID;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(-cx, -cy);
    const busy = backdrop.draw(ctx, game, light, area, ring);
    if (sheets) drawWater(ctx, sheets, game, light, area);
    const land = around(at.zone);
    for (const effect of game.effects) {
      const near = land.find(({ zone }) => zone === effect.at.zone);
      if (!near || !sheets) continue;
      const shown = { ...effect, at: { ...at, x: effect.at.x + near.x, y: effect.at.y + near.y } };
      if (effect.kind !== "whirl") drawSmash(ctx, sheets, shown, light);
      else if (!game.calm) drawCalming(ctx, sheets, shown, light, game.clock);
    }
    const { rolling } = game;
    if (rolling && sheets) {
      const [bx, by] = [Math.round(rolling.x * TILE), Math.round(rolling.y * TILE)];
      // As it stands in the still map, so nothing jumps when it stops.
      ctx.globalAlpha = SHADE;
      drawFrame(ctx, sheets.boulder, 0, 0, bx + 2, by + 1, light, true);
      ctx.globalAlpha = 1;
      drawFrame(ctx, sheets.boulder, 0, 0, bx, by, light);
      treesInFront(ctx, game, front, bx, by);
    }
    const { boarding } = game;
    if (boarding) raft(ctx, boarding.x * TILE, boarding.y * TILE, game.dir);

    const inView: { y: number; draw: () => void }[] = [];
    for (const one of game.people) {
      // Asked for before they come into view.
      const sheet = figures(one.who);
      const [px, py] = [Math.round(one.x * TILE), Math.round(one.y * TILE)];
      const seen = px < cx + width && px + TILE > cx && py - TILE < cy + height && py + TILE > cy;
      if (!sheet || !seen) continue;
      const draw = () => {
        // A rider sits higher, and takes no steps.
        if (one.rides) drawPerson(ctx, sheet, one.dir, 0, px, py - 2, light);
        else drawPerson(ctx, sheet, one.dir, one.frame, px, py, light);
        drawRide(ctx, one, px, py, light);
        cover(ctx, game, front, px, py);
      };
      inView.push({ y: py, draw });
    }
    const drawPlayer = () => {
      // The raft gives a little as he lands on it.
      const dip = game.surfing && game.effects.some((e) => e.kind === "splash" && e.spent < 100);
      const [px, py] = [hx + Math.round(lean[0]), hy + Math.round(lean[1]) + (dip ? 1 : 0)];
      drawHero(ctx, figures(game.hero), game, px, py, Math.round(lift), frame, light);
      if (!lift) cover(ctx, game, front, px, py);
    };
    inView.push({ y: hy, draw: drawPlayer });
    // From the top, so whoever is nearer goes in front.
    for (const { draw } of inView.sort((a, b) => a.y - b.y)) draw();
    drawStrings(ctx, game, light);
    ctx.restore();
    // By the tile, not by where the hero stands, or a step into the light would show the whole cave.
    const boxes = game.lamp ? [] : unlitBoxes(ZONES[at.zone], cx, cy);
    if (boxes.length) {
      ctx.save();
      ctx.beginPath();
      for (const box of boxes) ctx.rect(...box);
      ctx.clip();
      darken(ctx, [[hx + TILE / 2 - cx, hy + TILE / 2 - cy]]);
      ctx.restore();
    }
    // Their light shows in the dark too.
    ctx.save();
    ctx.translate(-cx, -cy);
    drawBugs(ctx, game, light);
    ctx.restore();
    return busy;
  }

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
        prompt: top.waiting()
          ? "Begin"
          : top.open()
            ? undefined
            : touch()
              ? "Tap to start"
              : "Press Enter",
        begin: top.waiting(),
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
    const { stage } = game;
    if (stage) {
      const age = game.calm ? Infinity : game.clock - stage.since;
      const art = {
        people: figures,
        tiles,
        creature: (species: SpeciesId, x: number, y: number) => stamp(species, "front", x, y),
      };
      drawStage(ctx, stage, age, corner(), game.top?.b === "Skip", art);
      drawScreens(ctx, game, game.screens, corner(), [2, 104, 156, 38], stamp, drawBadge);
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
      drawScreens(ctx, game, above, [room.x, room.y], arrange(room).bottom, stamp, drawBadge);
      dim(ctx, game.darkness);
      return;
    }
    const { at, when, entries, clock, calm, spot } = game;
    const { kind, joins, rows } = ZONES[at.zone];
    const open = joins.length > 0;
    const area: Area = [
      camera(Math.round(spot.x * TILE), rows[0].length * TILE, width, open),
      camera(Math.round(spot.y * TILE), rows.length * TILE, height, open),
      width,
      height,
    ];
    const want = kind === "outside" ? when : "day";
    const { light, next, part } = dusk({ want, entries, clock, calm, ready });
    if (light !== kept.light && light === other.light) [kept, other] = [other, kept];
    other.backdrop.follow(game);
    const busy = drawMap(ctx, kept, light, area, true);
    if (next && part) {
      const { canvas } = over;
      if (canvas.width !== width || canvas.height !== height)
        Object.assign(canvas, { width, height });
      // Only one of the two paints ahead in a frame.
      drawMap(over, other, next, area, !busy);
      ctx.globalAlpha = part;
      ctx.drawImage(canvas, 0, 0);
      ctx.globalAlpha = 1;
    }
    ready = undefined;
    if (next && !part && !busy) {
      other.light = next;
      if (other.backdrop.ready(game, next, area)) ready = next;
    }

    drawScreens(ctx, game, game.screens, corner(), [2, 104, 156, 38], stamp, drawBadge);
    const { wipe } = game;
    if (wipe) {
      const middle = (at: number, from: number) => Math.round(at * TILE) - from + TILE / 2;
      const reach = game.unlit ? LIGHT : undefined;
      ctx.fillStyle = VOID;
      const hero = { x: middle(spot.x, area[0]), y: middle(spot.y, area[1]), reach };
      WIPES[wipe.shape].draw(ctx, wipe.part, hero);
    }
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
  stamp: Stamp,
  drawBadge: ReturnType<typeof makeBadges>,
) {
  ctx.save();
  ctx.translate(...corner);
  const over = screens.at(-1)?.kind === "say" ? talk : undefined;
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
      drawList(ctx, screen.frame, labels, screen.at(), over);
      const [x, y] = sliderBox(0);
      drawText(ctx, [screen.rows[0].value!()], x, y);
      for (const { row, least, value } of screen.sliders)
        slider(ctx, sliderBox(row), value(), least);
      help(ctx, screen);
    } else if (screen.kind === "name") drawNaming(ctx, screen);
    else if (screen.kind !== "title" && screen.kind !== "battle" && screen.kind !== "map") {
      drawList(ctx, screen.frame, screen.rows, screen.at(), over, drawBadge);
      help(ctx, screen);
      if (screen.page) {
        const { species, facts, about } = screen.page;
        stamp(species, "front", 8, 5);
        drawText(ctx, facts, 74, 10);
        drawText(ctx, wrap(about, 140), 10, 66);
        drawText(ctx, wrap(screen.rows[screen.at()]?.help ?? "", 140), 10, 90);
      }
    }
  }
  ctx.restore();
}

/** Draws creatures, for battles and pages. */
function makeStamp(ctx: CanvasRenderingContext2D): Stamp {
  const creatures = makeSheets("creatures");
  return (species, view, x, y, dark) => {
    const sheet = creatures(species);
    if (!sheet) return;
    const [col, top] = view === "front" ? [0, y] : [1, y - 6];
    ctx.globalAlpha = 0.3;
    drawFrame(ctx, sheet, col, 0, x + 3, top + 2, "day", true);
    ctx.globalAlpha = 1;
    drawFrame(ctx, sheet, col, 0, x, top, "day", dark);
  };
}

/** Draws badges, always by day. The sheet has them in the order of `BADGES`. */
function makeBadges(ctx: CanvasRenderingContext2D) {
  const tiles = makeSheets("tiles");
  // Asked for at the start, so it is here before the Player screen opens.
  tiles("badge");
  return (badge: Badge, x: number, y: number) => {
    const sheet = tiles("badge");
    if (sheet) drawFrame(ctx, sheet, Object.keys(BADGES).indexOf(badge), 0, x, y, "day");
  };
}

/** Draws battles. It keeps the background, which takes thousands of rectangles at night. */
function makeBattleView(ctx: CanvasRenderingContext2D, stamp: Stamp) {
  const tiles = makeSheets("tiles");
  // Always by day, like the creatures. Each mark above it is a shake, for less motion.
  const drawCapsule = ({ frame, x, y, marks }: Spot) => {
    const sheet = tiles("capsule");
    if (!sheet) return;
    ctx.globalAlpha = 0.3;
    drawFrame(ctx, sheet, frame, 0, x + 3, y + 2, "day", true);
    ctx.globalAlpha = 1;
    drawFrame(ctx, sheet, frame, 0, x, y, "day");
    for (let i = 0; i < marks; i++) {
      const left = x - 1 + i * 6;
      ctx.fillStyle = INK;
      ctx.globalAlpha = 0.3;
      ctx.fillRect(left + 1, y - 5, 4, 4);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#f0b840";
      ctx.fillRect(left, y - 6, 4, 4);
    }
  };
  /** One of the three 32x32 pictures, row by row so that it can lean. */
  const drawEgg = (frame: number, x: number, y: number, by: number) => {
    const sheet = tiles("egg");
    if (!sheet) return;
    const rows = (from: HTMLCanvasElement, left: number, top: number) => {
      for (let row = 0; row < 32; row++)
        ctx.drawImage(from, frame * 32, row, 32, 1, left + leanAt(by, row), top + row, 32, 1);
    };
    ctx.globalAlpha = 0.3;
    rows(picture(sheet, "day", true), x + 3, y + 2);
    ctx.globalAlpha = 1;
    rows(picture(sheet, "day"), x, y);
  };
  const ground = document.createElement("canvas");
  let painted = "";
  return (state: BattleState, room: Room) => {
    // Asked for as the battle opens, so it is here before a throw.
    tiles("capsule");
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
    const backdrop = () => ctx.drawImage(ground, -room.x, -room.y);
    drawBattle(ctx, state, room, stamp, backdrop, drawCapsule, drawEgg);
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

/**
 * The `dark` and `gloom` of a zone, in pixels of the canvas. One that reaches an edge of the map
 * goes on past it.
 */
export function unlitBoxes(
  { dark, gloom, rows }: Pick<Zone, "dark" | "gloom" | "rows">,
  cx: number,
  cy: number,
): [x: number, y: number, w: number, h: number][] {
  const far = 1e5;
  return [...dark, ...gloom].map(([x, y, w, h]) => {
    const left = x ? x * TILE - cx : -far;
    const top = y ? y * TILE - cy : -far;
    const right = x + w < rows[0].length ? (x + w) * TILE - cx : far;
    const bottom = y + h < rows.length ? (y + h) * TILE - cy : far;
    return [left, top, right - left, bottom - top];
  });
}

/** How far the light reaches in the dark. */
const LIGHT = 26;

/** Cover everything but a circle around each of these, in pixels of the canvas. */
export function darken(ctx: CanvasRenderingContext2D, middles: number[][]) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = "#101424";
  for (let row = 0; row < height; row++) {
    let from = 0;
    // By where each starts in this row: of two that overlap, the wider one can have its middle further on.
    const lit = middles.flatMap(([x, y]) => {
      const dy = row + 0.5 - y;
      if (Math.abs(dy) >= LIGHT) return [];
      const half = Math.round(Math.sqrt(LIGHT * LIGHT - dy * dy));
      return [[x - half, x + half]];
    });
    for (const [left, right] of lit.sort((a, b) => a[0] - b[0])) {
      if (left > from) ctx.fillRect(from, row, left - from, 1);
      from = Math.max(from, right);
    }
    if (from < width) ctx.fillRect(from, row, width - from, 1);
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
  if (surfing) raft(ctx, hx, hy, dir);
  else if (biking) drawRide(ctx, { rides: true, dir }, hx, hy - lift, light);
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

/** The letter of a tile, also across a join. Nothing beyond a zone that has no joins. */
function letter({ world, at: { zone } }: Game, x: number, y: number) {
  const here = { zone, x, y };
  if (onGrid(here)) return floorAt(world, here);
  return ZONES[zone].joins.length ? floorAt(world, look(zone, x, y)) : "";
}

/** Put back what stands in front of someone: grass over the feet, treetops and lamps from the row below. */
function cover(ctx: CanvasRenderingContext2D, game: Game, front: Front, px: number, py: number) {
  const [tx, ty] = [Math.floor(px / TILE), Math.floor(py / TILE)];
  for (const dy of [0, 1])
    for (const dx of [0, 1]) {
      const [x, y] = [(tx + dx) * TILE, (ty + dy) * TILE];
      // Only the strip of this tile that the feet are in.
      const from = Math.max(y, py + 9);
      const to = Math.min(y + TILE, py + TILE);
      const left = Math.max(x, px);
      const right = Math.min(x + TILE, px + TILE);
      if (to > from && right > left && isGrassLetter(letter(game, tx + dx, ty + dy)))
        front.backdrop.draw(ctx, game, front.light, [left, from, right - left, to - from]);
    }
  treesInFront(ctx, game, front, px, py);
}

/** Put roofs, and the treetops, lamps, signs and stacks from the rows below, back over something drawn at these pixels. */
function treesInFront(
  ctx: CanvasRenderingContext2D,
  game: Game,
  { backdrop, light, sheets }: Front,
  px: number,
  py: number,
) {
  const [tx, ty] = [Math.floor(px / TILE), Math.floor(py / TILE)];
  // Only that patch: a whole tree put back would show its trunk over the tree below it.
  ctx.save();
  ctx.beginPath();
  const patch: Area = [px - 1, py - 6, TILE + 3, TILE + 6];
  ctx.rect(...patch);
  ctx.clip();
  backdrop.front(ctx, game, patch);
  for (const y of [ty - 1, ty, ty + 1, ty + 2])
    for (const x of [tx - 1, tx, tx + 1, tx + 2]) {
      const tall = letter(game, x, y);
      // Nobody is ever in front of a roof: its last row is solid, and so is the wall below.
      const roof = roofCell((dx, dy) => letter(game, x + dx, y + dy));
      if (roof && sheets)
        drawFrame(ctx, sheets.roof, roof.col, roof.row, x * TILE, y * TILE, light);
      // Someone on a post's own tile is behind it. Anything else on their row is beside them.
      if (tall && POSTS.includes(tall) ? y * TILE < py : y * TILE <= py) continue;
      if (tall === "S" && sheets) drawFrame(ctx, sheets.sign, 0, 0, x * TILE, y * TILE, light);
      const land = landAt(look(game.at.zone, x, y));
      const tree =
        sheets?.[land === "murk" ? "murk-tree" : land === "forest" ? "pale-tree" : "tree"];
      if (tall === "T" && tree)
        ctx.drawImage(picture(tree, light), x * TILE - TILE / 2, (y - 1) * TILE);
      const sheet = sheets?.[LAMPS[tall] ?? STACKS[tall]];
      const col = LAMPS[tall] && light === "night" ? 1 : 0;
      if (sheet)
        // Only a lamp has someone on its own tile, behind its bottom half as well.
        for (const row of LAMPS[tall] ? [0, 1] : [0])
          drawFrame(ctx, sheet, col, row, x * TILE, (y - 1 + row) * TILE, light);
    }
  ctx.restore();
}

/** The bike under someone who `rides`, or under the hero, on the tile at these pixels. */
export function drawRide(
  ctx: CanvasRenderingContext2D,
  { rides, dir }: { rides?: true; dir: Dir },
  px: number,
  py: number,
  light: When,
) {
  if (!rides) return;
  const box = (x: number, y: number, w: number, h: number, colour: string) => {
    ctx.fillStyle = grade(colour, light);
    ctx.fillRect(px + x, py + y, w, h);
  };
  if (dir === "up" || dir === "down") {
    // A pedal out under each foot, then the wheel seen edge on, between the legs.
    for (const x of [3, 11]) box(x, 12, 2, 1, INK);
    box(6, 12, 4, 3, INK);
    box(7, 11, 2, 5, INK);
    if (dir === "down") {
      for (const x of [5, 10]) box(x, 10, 1, 4, BIKE);
      box(6, 10, 4, 1, BIKE);
      box(3, 9, 10, 1, "#bcbcc8");
      box(7, 8, 2, 2, "#fff0d4");
    } else {
      box(6, 9, 4, 3, BIKE);
      box(7, 11, 2, 1, "#f05040");
    }
    for (const x of [1, 13]) box(x, 8, 2, 2, INK);
    return;
  }
  for (const wheel of [0, 10]) {
    box(wheel + 1, 10, 4, 1, INK);
    box(wheel + 1, 15, 4, 1, INK);
    box(wheel, 11, 1, 4, INK);
    box(wheel + 5, 11, 1, 4, INK);
  }
  box(3, 12, 10, 1, BIKE);
  box(dir === "right" ? 13 : 2, 7, 1, 6, BIKE);
  box(dir === "right" ? 12 : 1, 7, 3, 1, INK);
}

/** What the picked row does, in the middle of its own panel. */
function help(
  ctx: CanvasRenderingContext2D,
  screen: Exclude<Screen, { kind: "say" | "battle" | "name" | "map" }>,
) {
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
