import { drawZone, TILE, type When } from "../map/draw";
import { DIRS, floorAt, keyOf, type World } from "../map/rules";
import { drawEmblem, drawRoom, loadRooms, type RoomTiles } from "../map/room-scene";
import { drawOutdoors, loadTiles, type Tiles } from "../map/scene";
import { around, look, ZONES, type Spot, type ZoneId } from "../map/zones";
import type { Game } from "./game";

/** In pixels of the hero's zone. */
export type Area = [left: number, top: number, w: number, h: number];

/** The land is painted in squares this many tiles wide, each with a margin for what leans into it. */
const SQUARE = 16;
const MARGIN = 2;
const SIZE = SQUARE * TILE;
/** Enough for 513 by 1025 pixels and one ring around it. The game shows less than that. */
const MOST = 36;

/** The world as it looks mid-push: the boulder not yet arrived, and its hole still open. */
function without(world: World, { to, fills }: NonNullable<Game["rolling"]>): World {
  const key = keyOf(to);
  return {
    ...world,
    boulders: world.boulders.filter((b) => keyOf(b) !== key),
    cleared: fills ? new Set([...world.cleared].filter((k) => k !== key)) : world.cleared,
  };
}

/** The letters of the square whose top left tile is here, and of its margin. */
export function squareRows(world: World, zone: ZoneId, x: number, y: number): string[] {
  const across = Array.from({ length: SQUARE + 2 * MARGIN }, (_, i) => i - MARGIN);
  return across.map((dy) =>
    across.map((dx) => floorAt(world, look(zone, x + dx, y + dy))).join(""),
  );
}

type Square = {
  pen: CanvasRenderingContext2D;
  /** In squares of the land. Infinity when it is free to use again. */
  x: number;
  y: number;
  /** What it shows, with the margin. */
  rows: string[];
  light?: When;
  /** When it was last compared with the world. */
  checked: string;
};

function blank(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d")!;
}

type Backdrop = {
  /**
   * Keep up with where the hero is. A backdrop that is not drawn needs this every frame, or its grass
   * would lie differently from the one that is.
   */
  follow(game: Game): void;
  /**
   * Draw the still map inside an area. It paints what is in view and out of date, or else, with
   * `ring`, one square around that. Says whether there was anything to paint.
   */
  draw(ctx: CanvasRenderingContext2D, game: Game, light: When, area: Area, ring?: boolean): boolean;
  /** Paint at most one square, those in view first. Says whether there was none left to paint. */
  ready(game: Game, light: When, area: Area): boolean;
};

/** The still map in one light. Keeps its pictures, and repaints only what has changed. */
export function makeBackdrop(): Backdrop {
  let tiles: (Tiles & RoomTiles) | undefined;
  const ask = () => {
    Promise.all([loadTiles(), loadRooms()]).then(
      ([land, rooms]) => (tiles = { ...land, ...rooms }),
      (error: unknown) => {
        console.error(error);
        setTimeout(ask, 5000);
      },
    );
  };
  ask();

  let whole: HTMLCanvasElement;
  let painted = "";
  const squares: Square[] = [];
  let zone: ZoneId = "";
  let entries = -1;
  /** The land's first tile is the corner of the zone last entered by a way. This is the hero's zone's corner. */
  let origin: Spot = [0, 0];

  function follow(game: Game) {
    if (zone === game.at.zone && entries === game.entries) return;
    const over = around(zone || game.at.zone).find((near) => near.zone === game.at.zone);
    if (entries === game.entries && over) origin = [origin[0] + over.x, origin[1] + over.y];
    else {
      origin = [0, 0];
      for (const square of squares) square.x = Infinity;
    }
    zone = game.at.zone;
    entries = game.entries;
  }

  /**
   * Paint all that is in view now, or else one square that is not, or not yet. "view" leaves that one
   * out, and "one" stops after any square. Says whether there was anything to do.
   */
  function prepare(game: Game, light: When, area: Area, paints: "all" | "view" | "one") {
    const [left, top] = [area[0] + origin[0] * TILE, area[1] + origin[1] * TILE];
    const [, , w, h] = area;
    const now = `${light} ${game.changes}`;
    const world = game.rolling ? without(game.world, game.rolling) : game.world;
    const [x0, y0] = [Math.floor(left / SIZE), Math.floor(top / SIZE)];
    const [x1, y1] = [Math.floor((left + w - 1) / SIZE), Math.floor((top + h - 1) / SIZE)];
    const far = (x: number, y: number, by: number) =>
      x < x0 - by || x > x1 + by || y < y0 - by || y > y1 + by;
    const find = (x: number, y: number) => squares.find((s) => s.x === x && s.y === y);

    const take = (x: number, y: number) => {
      let square = squares.find((s) => far(s.x, s.y, 1));
      if (!square && squares.length < MOST) {
        const pen = blank(SIZE, SIZE);
        pen.translate(-MARGIN * TILE, -MARGIN * TILE);
        square = { pen, x, y, rows: [], checked: "" };
        squares.push(square);
      }
      if (!far(x, y, 0)) square ??= squares.find((s) => far(s.x, s.y, 0));
      return square && Object.assign(square, { x, y, rows: [], light: undefined, checked: "" });
    };
    const rowsAt = (x: number, y: number) =>
      squareRows(world, zone, x * SQUARE - origin[0], y * SQUARE - origin[1]);
    const matches = (square: Square, rows: string[]) =>
      square.light === light && square.rows.join() === rows.join();
    const paint = (square: Square, rows: string[]) => {
      const from: Spot = [square.x * SQUARE - MARGIN, square.y * SQUARE - MARGIN];
      if (!matches(square, rows)) {
        drawOutdoors(square.pen, tiles!, rows, light, from);
        for (const near of around(zone))
          for (const { at, emblem } of Object.values(ZONES[near.zone].ways)) {
            const [x, y] = [near.x + at[0] + origin[0], near.y + at[1] + origin[1]];
            if (emblem) drawEmblem(square.pen, tiles!, emblem, x - from[0], y - from[1], light);
          }
      }
      Object.assign(square, { rows, light, checked: now });
    };
    /** Whether a tile that is now different, or anything leaning out of it, is in view. */
    const shows = (square: Square, rows: string[]) => {
      if (square.light !== light) return true;
      const near = (tile: number, start: number, size: number) =>
        (tile + 1 + MARGIN) * TILE > start && (tile - MARGIN) * TILE < start + size;
      return rows.some(
        (row, j) =>
          near(square.y * SQUARE - MARGIN + j, top, h) &&
          row
            .split("")
            .some(
              (tile, i) =>
                tile !== square.rows[j][i] && near(square.x * SQUARE - MARGIN + i, left, w),
            ),
      );
    };

    const [dx, dy] = DIRS[game.dir];
    let next: Spot | undefined;
    let busy = false;
    for (let y = y0 - 1; y <= y1 + 1; y++)
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        let square = find(x, y);
        if (square?.checked === now) continue;
        if (!far(x, y, 0)) {
          const rows = rowsAt(x, y);
          if (square && matches(square, rows)) {
            square.checked = now;
            continue;
          }
          if (!square || shows(square, rows)) {
            square ??= take(x, y);
            if (square) paint(square, rows);
            busy = true;
            if (paints === "one") return true;
            continue;
          }
        }
        // The way the hero is facing first.
        if (!next || x * dx + y * dy > next[0] * dx + next[1] * dy) next = [x, y];
      }
    if (!next || busy || paints === "view") return busy;
    const [x, y] = next;
    const square = find(x, y) ?? take(x, y);
    if (square) paint(square, rowsAt(x, y));
    return !!square;
  }

  /** Paint a room or a stand-in zone, all in one go. Says whether it had to. */
  function prepareWhole({ at, changes, rolling, world }: Game, light: When) {
    const { rows, room } = ZONES[at.zone];
    // Nothing in a room changes how it looks.
    const now = room ? at.zone : `${at.zone} ${light} ${changes}`;
    if (now === painted) return false;
    const pen = blank(rows[0].length * TILE, rows.length * TILE);
    if (room) drawRoom(pen, tiles!, rows, room);
    else
      pen.putImageData(drawZone(rolling ? without(world, rolling) : world, at.zone, light), 0, 0);
    whole = pen.canvas;
    painted = now;
    return true;
  }

  function draw(...[ctx, game, light, area, ring = true]: Parameters<Backdrop["draw"]>) {
    follow(game);
    const [left, top, w, h] = area;
    /** Copy the part of a picture that is in the area. Its corner goes at `x`, `y`. */
    const copy = (from: HTMLCanvasElement, x: number, y: number) => {
      const [l, t] = [Math.max(left, x), Math.max(top, y)];
      const [r, b] = [Math.min(left + w, x + from.width), Math.min(top + h, y + from.height)];
      if (r > l && b > t) ctx.drawImage(from, l - x, t - y, r - l, b - t, l, t, r - l, b - t);
    };

    const { standIn, room } = ZONES[game.at.zone];
    if (!standIn && !tiles) return false;
    if (standIn || room) {
      const busy = prepareWhole(game, light);
      copy(whole, 0, 0);
      return busy;
    }
    const [ox, oy] = [origin[0] * TILE, origin[1] * TILE];
    // The strip over someone's feet is part of a view that is ready.
    const busy = w > TILE && prepare(game, light, area, ring ? "all" : "view");
    for (const { pen, x, y } of squares) copy(pen.canvas, x * SIZE - ox, y * SIZE - oy);
    return busy;
  }

  function ready(game: Game, light: When, area: Area) {
    follow(game);
    const { standIn, room } = ZONES[game.at.zone];
    if (!standIn && !tiles) return false;
    if (standIn || room) return !prepareWhole(game, light);
    return !prepare(game, light, area, "one");
  }

  return { follow, draw, ready };
}
