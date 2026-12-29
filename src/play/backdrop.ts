import { TILE, type When } from "../map/draw";
import { DIRS, groundAt, keyOf, tileAt, type World } from "../map/rules";
import { drawEmblem, drawRoom, loadRooms, type RoomTiles } from "../map/room-scene";
import {
  cutGround,
  drawPicture,
  drawWild,
  loadPictures,
  loadWild,
  type WildTiles,
} from "../map/wild-scene";
import { holds, type Facts } from "../map/story";
import {
  around,
  isLaterAt,
  landAt,
  look,
  signAt,
  ZONES,
  type Spot,
  type ZoneId,
} from "../map/zones";
import type { Game } from "./game";

/** In pixels of the hero's zone. */
export type Area = [left: number, top: number, w: number, h: number];

/** Every finished tile sheet that the map needs. */
export type Sheets = WildTiles & RoomTiles;

/**
 * The land is painted in squares this many tiles wide, each with a margin for what leans into it. How
 * sand meets water depends on tiles three away.
 */
const SQUARE = 16;
const MARGIN = 3;
const SIZE = SQUARE * TILE;
/** A square out of view is painted this many rows of tiles a frame, so that no frame takes long. */
const BAND = 4;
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
  // Items are part of the picture. People are not.
  const still = { ...world, people: {} };
  const across = Array.from({ length: SQUARE + 2 * MARGIN }, (_, i) => i - MARGIN);
  return across.map((dy) => across.map((dx) => tileAt(still, look(zone, x + dx, y + dy))).join(""));
}

/** The letters of a room as its flags have made it, with each lever that has been pulled as a J. */
export const roomRows = (zone: ZoneId, facts: Facts): string[] =>
  ZONES[zone].rows.map((row, y) =>
    row
      .split("")
      .map((_, x) => {
        const tile = groundAt(facts.flags, { zone, x, y });
        const later = tile === "j" && signAt({ zone, x, y })?.later;
        return later && holds(later.if, facts) ? "J" : tile;
      })
      .join(""),
  );

type Square = {
  pen: CanvasRenderingContext2D;
  /** In squares of the land. Infinity when it is free to use again. */
  x: number;
  y: number;
  /** What it shows, with the margin. */
  rows: string[];
  light?: When;
  /** How many of its rows of tiles are painted. */
  done: number;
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
   * `ring`, a band of one square around that. Says whether there was anything to paint.
   */
  draw(ctx: CanvasRenderingContext2D, game: Game, light: When, area: Area, ring?: boolean): boolean;
  /**
   * Copy what goes in front of people inside an area: roofs, in a zone that is a picture with a ground
   * sheet. In the light last drawn.
   */
  front(ctx: CanvasRenderingContext2D, game: Game, area: Area): void;
  /** Paint at most a band of one square, those in view first. Says whether there was none left to paint. */
  ready(game: Game, light: When, area: Area): boolean;
  /** The sheets it draws from, once they are here. */
  sheets(): Sheets | undefined;
};

/** An area without what is beyond a zone that has no joins. Nothing shows there. */
function inside({ at }: Game, [left, top, w, h]: Area): Area {
  const { joins, rows } = ZONES[at.zone];
  if (joins.length) return [left, top, w, h];
  const [l, t] = [Math.max(0, left), Math.max(0, top)];
  return [
    l,
    t,
    Math.min(left + w, rows[0].length * TILE) - l,
    Math.min(top + h, rows.length * TILE) - t,
  ];
}

/** Copy the part of a picture that is in the area. Its corner goes at `x`, `y`. */
function copy(
  ctx: CanvasRenderingContext2D,
  from: HTMLCanvasElement,
  [left, top, w, h]: Area,
  x: number,
  y: number,
) {
  const [l, t] = [Math.max(left, x), Math.max(top, y)];
  const [r, b] = [Math.min(left + w, x + from.width), Math.min(top + h, y + from.height)];
  if (r > l && b > t) ctx.drawImage(from, l - x, t - y, r - l, b - t, l, t, r - l, b - t);
}

/** The still map in one light. Keeps its pictures, and repaints only what has changed. */
export function makeBackdrop(): Backdrop {
  let tiles: Sheets | undefined;
  let pictures: Awaited<ReturnType<typeof loadPictures>> | undefined;
  /** Load something, trying again until it is here. */
  const ask = (load: () => Promise<void>) => {
    load().catch((error: unknown) => {
      console.error(error);
      setTimeout(ask, 5000, load);
    });
  };
  ask(async () => {
    const [land, rooms] = await Promise.all([loadWild(), loadRooms()]);
    tiles = { ...land, ...rooms };
  });
  ask(async () => void (pictures = await loadPictures()));

  let whole: HTMLCanvasElement;
  let painted = "";
  /** What of `whole` goes in front of people. */
  let cut: { zone: ZoneId; canvas: HTMLCanvasElement } | undefined;
  const squares: Square[] = [];
  /** Where a part of a square is painted, before it is copied in. */
  const part = blank(1, 1);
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
   * Paint all that is in view now, or else a band of one square that is not, or not yet. "view" leaves
   * that one out, and "one" stops after any band. Says whether there was anything to do.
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
        square = { pen: blank(SIZE, SIZE), x, y, rows: [], done: 0, checked: "" };
        squares.push(square);
      }
      if (!far(x, y, 0)) square ??= squares.find((s) => far(s.x, s.y, 0));
      return square && Object.assign(square, { x, y, rows: [], light: undefined, checked: "" });
    };
    const rowsAt = (x: number, y: number) =>
      squareRows(world, zone, x * SQUARE - origin[0], y * SQUARE - origin[1]);
    const matches = (square: Square, rows: string[]) =>
      square.light === light && square.done === SQUARE && square.rows.join() === rows.join();
    /** Paint the tiles of a square from `l`, `t` up to `r`, `b`. They need their own margin. */
    const patch = (square: Square, l: number, t: number, r: number, b: number) => {
      const { canvas } = part;
      canvas.width = (r - l) * TILE;
      canvas.height = (b - t) * TILE;
      part.translate(-MARGIN * TILE, -MARGIN * TILE);
      const from: Spot = [square.x * SQUARE + l - MARGIN, square.y * SQUARE + t - MARGIN];
      const rows = square.rows.slice(t, b + 2 * MARGIN).map((row) => row.slice(l, r + 2 * MARGIN));
      const landOf = (x: number, y: number) =>
        landAt(look(zone, from[0] + x - origin[0], from[1] + y - origin[1]));
      drawWild(part, tiles!, rows, light, ZONES[zone].land, from, landOf);
      for (const near of around(zone))
        for (const { at, emblem } of Object.values(ZONES[near.zone].ways)) {
          const [x, y] = [near.x + at[0] + origin[0], near.y + at[1] + origin[1]];
          if (emblem) drawEmblem(part, tiles!, emblem, x - from[0], y - from[1], light);
        }
      square.pen.drawImage(canvas, l * TILE, t * TILE);
    };
    /** Bring a square up to date: what has changed, and then the rest of it or only the next band. */
    const paint = (square: Square, rows: string[], all: boolean) => {
      const { rows: old } = square;
      const fresh = square.light !== light;
      Object.assign(square, { rows, light });
      if (fresh) square.done = 0;
      else {
        const spots = rows.flatMap((row, y) =>
          row.split("").flatMap((tile, x): Spot[] => (tile === old[y][x] ? [] : [[x, y]])),
        );
        const [xs, ys] = [spots.map(([x]) => x), spots.map(([, y]) => y)];
        // A tile changes how those within a margin of it look.
        const first = (n: number[]) => Math.max(0, Math.min(...n) - 2 * MARGIN);
        const end = (n: number[]) => Math.min(SQUARE, Math.max(...n) + 1);
        if (spots.length) patch(square, first(xs), first(ys), end(xs), end(ys));
      }
      while (square.done < SQUARE) {
        patch(square, 0, square.done, SQUARE, square.done + BAND);
        square.done += BAND;
        if (!all) break;
      }
      square.checked = square.done < SQUARE ? "" : now;
    };
    /** Whether a tile that is now different, or anything leaning out of it, is in view. */
    const shows = (square: Square, rows: string[]) => {
      if (square.light !== light || square.done < SQUARE) return true;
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
            if (square) paint(square, rows, paints !== "one");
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
    if (square) paint(square, rowsAt(x, y), false);
    return !!square;
  }

  /** A zone that is painted all in one go: a room or a picture. */
  const isWhole = ({ at }: Game) => !!(ZONES[at.zone].room || ZONES[at.zone].picture);
  /** Whether the sheets for where the hero is are here. */
  const isHere = ({ at }: Game) => !!tiles && (!ZONES[at.zone].picture || !!pictures);

  /** Paint a room or a picture. Says whether it had to. */
  function prepareWhole({ at: { zone }, facts }: Game, light: When) {
    const { room, picture, later } = ZONES[zone];
    // Only a lever and the tiles in `later` change how a room looks, and only the light and the areas in
    // `later` how a picture does.
    const rows = room ? roomRows(zone, facts) : ZONES[zone].rows;
    const set = later.filter(({ after }) => facts.flags.has(after)).map(({ after }) => after);
    const now = [zone, ...(room ? [] : [light, ...set]), ...rows].join();
    if (now === painted) return false;
    const pen = blank(rows[0].length * TILE, rows.length * TILE);
    if (room) drawRoom(pen, tiles!, rows, room);
    else if (picture) {
      const isLater = isLaterAt(ZONES[zone], facts.flags);
      drawPicture(pen, { ...tiles!, ...pictures! }, rows, light, picture, isLater);
    }
    whole = pen.canvas;
    cut = undefined;
    const ground = picture === "cardstoke" && pictures?.["cardstoke-ground"];
    if (ground) {
      const over = blank(whole.width, whole.height);
      over.drawImage(whole, 0, 0);
      cutGround(over, ground);
      cut = { zone, canvas: over.canvas };
    }
    painted = now;
    return true;
  }

  function draw(...[ctx, game, light, area, ring = true]: Parameters<Backdrop["draw"]>) {
    follow(game);
    const shown = inside(game, area);
    if (!isHere(game)) return false;
    if (isWhole(game)) {
      const busy = prepareWhole(game, light);
      copy(ctx, whole, shown, 0, 0);
      return busy;
    }
    const [ox, oy] = [origin[0] * TILE, origin[1] * TILE];
    // The strip over someone's feet is part of a view that is ready.
    const busy = shown[2] > TILE && prepare(game, light, shown, ring ? "all" : "view");
    for (const { pen, x, y } of squares) copy(ctx, pen.canvas, shown, x * SIZE - ox, y * SIZE - oy);
    return busy;
  }

  function front(...[ctx, { at }, area]: Parameters<Backdrop["front"]>) {
    // Squares leave the last picture as it was, so it may be of another zone.
    if (cut?.zone === at.zone) copy(ctx, cut.canvas, area, 0, 0);
  }

  function ready(game: Game, light: When, area: Area) {
    follow(game);
    if (!isHere(game)) return false;
    if (isWhole(game)) return !prepareWhole(game, light);
    return !prepare(game, light, inside(game, area), "one");
  }

  return { follow, draw, front, ready, sheets: () => tiles };
}
