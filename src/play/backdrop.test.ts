import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { newWorld, type Dir } from "../map/rules";
import { drawEmblem, drawRoom } from "../map/room-scene";
import { cutGround, drawPicture, drawWild, loadPictures } from "../map/wild-scene";
import { build, SIGHT, ZONES } from "../map/zones";
import { makeBackdrop, roomRows, squareRows } from "./backdrop";
import { Game } from "./game";
import { read, toSave } from "./save";
import { camera } from "./view";

vi.mock("../map/wild-scene", () => ({
  loadWild: async () => ({}),
  loadPictures: vi.fn(async () => ({})),
  drawWild: vi.fn(),
  drawPicture: vi.fn(),
  cutGround: vi.fn(),
}));
vi.mock("../map/room-scene", () => ({
  loadRooms: async () => ({}),
  drawRoom: vi.fn(),
  drawEmblem: vi.fn(),
}));
/** Long enough for the sheets to be here. */
const loaded = () => new Promise((done) => setTimeout(done));

let made: { width: number; height: number }[];
beforeEach(() => {
  made = [];
  for (const drawn of [drawWild, drawPicture, cutGround, drawRoom, drawEmblem])
    vi.mocked(drawn).mockReset();
  vi.stubGlobal("document", {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({ canvas, translate() {}, drawImage() {} }),
      };
      made.push(canvas);
      return canvas;
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  delete ZONES.town;
});

test("both sides of the edge see the same letters, as far as the player can see", () => {
  const world = newWorld();
  // Flyleaf's corner is at 64,-6 in Fold 1. A square's letters start 3 tiles before it.
  const letters = (zone: "flyleaf" | "fold1") => {
    const [x, y] = zone === "flyleaf" ? [-SIGHT, 0] : [64 - SIGHT, -6];
    return [0, 16].flatMap((dy) => {
      const [left, right] = [0, 16].map((dx) => squareRows(world, zone, x + dx, y + dy));
      return left.map((row, i) => (row.slice(3, 19) + right[i].slice(3, 19)).slice(0, 2 * SIGHT));
    });
  };
  expect(letters("flyleaf")).toEqual(letters("fold1"));
  expect(letters("flyleaf").join("")).toContain("p");
});

/** Draws like `view.ts`, and gives where on the screen each picture went. */
async function screen(game: Game, [w, h]: [number, number]) {
  const backdrop = makeBackdrop();
  await loaded();
  return () => {
    const { rows } = ZONES[game.at.zone];
    const left = camera(Math.round(game.spot.x * 16), rows[0].length * 16, w, true);
    const top = camera(Math.round(game.spot.y * 16), rows.length * 16, h, true);
    const at = new Map<unknown, [number, number]>();
    let filled = 0;
    const drawImage = (from: unknown, ...n: number[]) => {
      at.set(from, [n[4] - left - n[0], n[5] - top - n[1]]);
      filled += n[6] * n[7];
    };
    const ctx = { drawImage } as unknown as CanvasRenderingContext2D;
    backdrop.draw(ctx, game, game.when, [left, top, w, h]);
    expect(filled).toBe(w * h);
    return at;
  };
}

test.each([
  [160, 144],
  [360, 800],
  [800, 360],
] as [number, number][])("crossing the edge at %i by %i moves nothing", async (...size) => {
  const game = new Game();
  Object.assign(game, { at: { zone: "fold1", x: 58, y: 8 }, dir: "right", biking: true });
  game.world.flags.add("bike");
  // Or he stops the bike.
  game.world.flags.add("fold1-pip");
  const draw = await screen(game, size);
  const cross = (dir: Dir, to: string) => {
    let last = draw();
    game.hold(dir);
    for (let t = 0; t < 1500; t += 16) {
      game.tick(16);
      const now = draw();
      for (const [square, [x, y]] of last) {
        const [nx, ny] = now.get(square) ?? [];
        // A bike goes 4 pixels a frame.
        if (nx !== undefined) expect(Math.hypot(nx - x, ny! - y)).toBeLessThan(6);
        else expect(x < -250 || y < -250 || x > size[0] - 6 || y > size[1] - 6).toBe(true);
      }
      last = now;
    }
    expect(game.at.zone).toBe(to);
  };
  cross("right", "flyleaf");
  cross("left", "fold1");
  cross("right", "flyleaf");
  expect(made.length).toBeLessThanOrEqual(36);

  // Paint the rest of the ring. The grass is placed by the land's tiles, so each square has its own.
  for (let i = 0; i < 160; i++) draw();
  vi.mocked(drawWild).mockClear();
  draw();
  expect(drawWild).not.toHaveBeenCalled();
  // Getting here some other way starts again.
  game.jump(30);
  draw();
  expect(vi.mocked(drawWild).mock.calls.map((call) => call[5])).toContainEqual([-3, -3]);
});

test("an emblem is over the same door from both sides of the edge", async () => {
  const game = new Game();
  Object.assign(game, { at: { zone: "fold1", x: 58, y: 8 }, dir: "right", biking: true });
  game.world.flags.add("bike");
  // Where each emblem goes in the land, whose first tile is Fold 1's.
  const doors: string[] = [];
  let from: readonly [number, number] = [0, 0];
  vi.mocked(drawWild).mockImplementation((...args) => void (from = args[5]!));
  vi.mocked(drawEmblem).mockImplementation((_, __, kind, x, y) => {
    doors.push(`${kind} ${from[0] + x},${from[1] + y}`);
  });
  const draw = await screen(game, [800, 360]);
  for (let i = 0; i < 160; i++) draw();
  // Flyleaf's corner is at 64,-6, and its healing house has its door at 22,11. Jotterby's is at -28,-4,
  // with doors at 21,10 and 14,7.
  const all = new Set(["healing 86,5", "healing -7,6", "shop -14,3"]);
  expect(new Set(doors)).toEqual(all);

  game.hold("right");
  for (let t = 0; t < 1500; t += 16) game.tick(16);
  expect(game.at.zone).toBe("flyleaf");
  doors.length = 0;
  game.when = "night";
  for (let i = 0; i < 160; i++) draw();
  expect(new Set(doors)).toEqual(all);
});

test("a room is painted once, however the time and the world change", async () => {
  const game = new Game();
  game.at = { zone: "flyleaf-home", x: 4, y: 7 };
  const backdrop = makeBackdrop();
  const ctx = { drawImage() {} } as unknown as CanvasRenderingContext2D;
  const draw = () => backdrop.draw(ctx, game, "day", [0, 0, 160, 144]);
  expect(draw()).toBe(false);
  await loaded();
  expect(draw()).toBe(true);
  game.changes++;
  expect(draw()).toBe(false);
  game.at = { zone: "room", x: 4, y: 6 };
  expect(draw()).toBe(true);
  expect(vi.mocked(drawRoom).mock.calls.map((call) => call[2])).toEqual([
    ZONES["flyleaf-home"].rows,
    ZONES.room.rows,
  ]);
});

test("a picture waits for its sheets, and is painted again only when the light changes", async () => {
  const ways = { door: { at: [1, 0] as [number, number], emblem: "shop" as const } };
  const file = { name: "Town", kind: "outside" as const, picture: "cardstoke" as const, ways };
  Object.assign(ZONES, build({ town: { ...file, grid: "HDH\n.L.\n..." } }));
  let arrive = () => {};
  vi.mocked(loadPictures).mockImplementationOnce(
    () =>
      new Promise((done) => (arrive = () => done({} as Awaited<ReturnType<typeof loadPictures>>))),
  );
  const game = new Game();
  const backdrop = makeBackdrop();
  await loaded();
  const drawImage = vi.fn();
  const ctx = { drawImage } as unknown as CanvasRenderingContext2D;
  const draw = (light: "day" | "night") => backdrop.draw(ctx, game, light, [0, 0, 48, 48]);
  // Other maps don't wait for it.
  game.at = { zone: "flyleaf-home", x: 4, y: 7 };
  expect(draw("day")).toBe(true);

  game.at = { zone: "town", x: 0, y: 2 };
  drawImage.mockClear();
  expect(draw("day")).toBe(false);
  expect(backdrop.ready(game, "day", [0, 0, 48, 48])).toBe(false);
  expect(drawImage).not.toHaveBeenCalled();
  arrive();
  await loaded();
  expect(draw("day")).toBe(true);
  expect(drawImage).toHaveBeenCalledTimes(1);
  game.changes++;
  expect(draw("day")).toBe(false);
  expect(backdrop.ready(game, "day", [0, 0, 48, 48])).toBe(true);
  expect(draw("night")).toBe(true);
  expect(draw("night")).toBe(false);
  expect(vi.mocked(drawPicture).mock.calls.map((call) => call.slice(2))).toEqual([
    [ZONES.town.rows, "day", "cardstoke", expect.any(Function)],
    [ZONES.town.rows, "night", "cardstoke", expect.any(Function)],
  ]);
  expect(drawEmblem).not.toHaveBeenCalled();
});

test("a picture is painted again once when a flag changes it, and not for any other flag", async () => {
  const file = { name: "Town", kind: "outside" as const, picture: "cardstoke" as const };
  const later = [
    { after: "bike" as const, areas: [[1, 0, 2, 1] as [number, number, number, number]] },
  ];
  Object.assign(ZONES, build({ town: { ...file, later, grid: "HHH\n...\n..." } }));
  const game = new Game();
  game.at = { zone: "town", x: 0, y: 2 };
  const backdrop = makeBackdrop();
  await loaded();
  const ctx = { drawImage() {} } as unknown as CanvasRenderingContext2D;
  const draw = () => backdrop.draw(ctx, game, "day", [0, 0, 48, 48]);
  /** Which of the top row's cells were last drawn from the later sheet. */
  const changed = () => [0, 1, 2].map((x) => vi.mocked(drawPicture).mock.lastCall![5]!(x, 0));
  expect(draw()).toBe(true);
  expect(changed()).toEqual([false, false, false]);
  game.world.flags.add("home-map");
  expect(draw()).toBe(false);
  game.world.flags.add("bike");
  expect(draw()).toBe(true);
  expect(draw()).toBe(false);
  expect(changed()).toEqual([false, true, true]);
  expect(drawPicture).toHaveBeenCalledTimes(2);
});

test("what goes in front is cut anew with each painting, and only a picture with a ground sheet has it", async () => {
  const file = { name: "Town", kind: "outside" as const, picture: "cardstoke" as const };
  const later = [
    { after: "bike" as const, areas: [[1, 0, 2, 1] as [number, number, number, number]] },
  ];
  Object.assign(ZONES, build({ town: { ...file, later, grid: "HHH\n...\n..." } }));
  const ground = {};
  vi.mocked(loadPictures).mockImplementationOnce(
    async () => ({ "cardstoke-ground": ground }) as Awaited<ReturnType<typeof loadPictures>>,
  );
  const game = new Game();
  const backdrop = makeBackdrop();
  await loaded();
  const still = { drawImage() {} } as unknown as CanvasRenderingContext2D;
  /** Draws the map, and gives what was then drawn in front in the area. */
  const front = (light: "day" | "night", area: [number, number, number, number]) => {
    backdrop.draw(still, game, light, [0, 0, 48, 48]);
    const drawImage = vi.fn();
    backdrop.front({ drawImage } as unknown as CanvasRenderingContext2D, game, area);
    return drawImage.mock.calls;
  };
  const cuts = vi.mocked(cutGround).mock.calls;
  /** The last canvas that was cut. */
  const last = () => cuts.at(-1)![0].canvas;

  game.at = { zone: "town", x: 0, y: 1 };
  // Only the patch, and only what of it is on the map.
  expect(front("day", [-1, 10, 19, 22])).toEqual([[last(), 0, 10, 18, 22, 0, 10, 18, 22]]);
  expect(cuts[0][1]).toBe(ground);
  front("day", [0, 0, 16, 16]);
  expect(cuts).toHaveLength(1);
  expect(front("night", [0, 0, 16, 16])[0][0]).toBe(last());
  expect(cuts).toHaveLength(2);
  game.world.flags.add("bike");
  expect(front("night", [0, 0, 16, 16])[0][0]).toBe(last());
  expect(cuts).toHaveLength(3);
  expect(new Set(cuts.map(([pen]) => pen.canvas)).size).toBe(3);

  // Open country, a room, and a picture with no ground sheet.
  for (const zone of ["fold4", "flyleaf-home", "cardstoke-wall"]) {
    game.at = { zone, x: 2, y: 2 };
    expect(front("night", [0, 0, 48, 48]), zone).toEqual([]);
    game.at = { zone: "town", x: 0, y: 1 };
    expect(front("night", [0, 0, 16, 16]), zone).toHaveLength(1);
  }
});

test("the next light is painted a band at a time, and then there is nothing left", async () => {
  const game = new Game();
  Object.assign(game, { at: { zone: "fold1", x: 58, y: 8 }, dir: "right", biking: true });
  game.world.flags.add("bike");
  const [now, later] = [makeBackdrop(), makeBackdrop()];
  await loaded();
  const painted = vi.mocked(drawWild).mock.calls;
  const ctx = { drawImage() {} } as unknown as CanvasRenderingContext2D;
  const area = (): [number, number, number, number] => {
    const { rows } = ZONES[game.at.zone];
    const left = camera(Math.round(game.spot.x * 16), rows[0].length * 16, 360, true);
    return [left, camera(Math.round(game.spot.y * 16), rows.length * 16, 800, true), 360, 800];
  };
  /** Gives how many frames it took. */
  const getReady = () => {
    for (let frames = 1; frames < 400; frames++) {
      if (now.draw(ctx, game, "day", area())) continue;
      const before = painted.length;
      const done = later.ready(game, "night", area());
      expect(painted.length - before).toBeLessThanOrEqual(done ? 0 : 1);
      if (done) return frames;
    }
    throw new Error("never ready");
  };
  const nothingLeft = () => {
    const before = painted.length;
    expect(later.draw(ctx, game, "night", area())).toBe(false);
    expect(painted.length).toBe(before);
  };
  expect(getReady()).toBeGreaterThan(10);
  nothingLeft();

  // Across the edge, with only the first one drawn.
  painted.length = 0;
  game.hold("right");
  for (let t = 0; t < 1500; t += 16) {
    game.tick(16);
    now.draw(ctx, game, "day", area());
    later.follow(game);
  }
  expect(game.at.zone).toBe("flyleaf");
  getReady();
  nothingLeft();
  // Both place their grass by the same land, so it does not move as one fades into the other.
  const from = (light: string) =>
    painted.filter((call) => call[3] === light).map((call) => call[5]!.join());
  expect(from("night").length).toBeGreaterThan(0);
  expect(from("day")).toEqual(expect.arrayContaining(from("night")));
  // Something in view changes.
  const { zone, x, y } = game.at;
  game.world.boulders.push({ zone, x: x + 1, y });
  game.changes++;
  painted.length = 0;
  getReady();
  expect(from("night").length).toBeGreaterThan(0);
  nothingLeft();
  expect(made.length).toBeLessThanOrEqual(72);
});

test("a cut in view repaints only what is near it, and nothing beyond a zone with no joins", async () => {
  const game = new Game();
  Object.assign(game, { at: { zone: "valley", x: 3, y: 14 } });
  const backdrop = makeBackdrop();
  await loaded();
  let [right, bottom] = [0, 0];
  const drawImage = (_: unknown, ...n: number[]) => {
    expect(Math.min(n[4], n[5])).toBeGreaterThanOrEqual(0);
    [right, bottom] = [Math.max(right, n[4] + n[6]), Math.max(bottom, n[5] + n[7])];
  };
  const ctx = { drawImage } as unknown as CanvasRenderingContext2D;
  const draw = () => backdrop.draw(ctx, game, "day", [-40, -40, 600, 600]);
  for (let i = 0; i < 160; i++) draw();
  expect([right, bottom]).toEqual([28 * 16, 24 * 16]);

  const painted = vi.mocked(drawWild).mock.calls;
  const letters = () => painted.map((call) => call[2].join("")).join("");
  painted.length = 0;
  game.world.cleared.add("valley,3,15");
  game.changes++;
  expect(draw()).toBe(true);
  // The bush is beside the line between two squares.
  expect(painted).toHaveLength(2);
  expect(letters()).not.toContain("C");
  expect(letters().length).toBeLessThan(22 * 22);
  // An item is part of the picture until it is taken.
  painted.length = 0;
  game.world.taken.add("valley,13,14");
  game.changes++;
  draw();
  expect(letters()).not.toContain("i");
  painted.length = 0;
  game.world.taken.clear();
  game.changes++;
  draw();
  expect(letters()).toContain("i");
});

test("the museum's press is drawn until it is gone, and then bare floor is", () => {
  const game = new Game();
  const press = () => roomRows("cardstoke-museum", game.facts)[4][5];
  expect(press()).toBe("K");
  game.world.flags.add("press-gone");
  expect(press()).toBe(".");
});

test("the mill's lever is drawn up until it is pulled, and pulled from then on", async () => {
  const lever = (game: Game) => roomRows("waxham-mill", game.facts)[2][8];
  const game = new Game();
  game.at = { zone: "waxham-mill", x: 8, y: 3 };
  game.world.flags.add("mill-felt");
  const backdrop = makeBackdrop();
  await loaded();
  const draw = () =>
    backdrop.draw(
      { drawImage() {} } as unknown as CanvasRenderingContext2D,
      game,
      "day",
      [0, 0, 160, 144],
    );
  draw();
  draw();
  expect(lever(game)).toBe("j");
  expect(drawRoom).toHaveBeenCalledTimes(1);

  game.world.flags.add("mill-clear");
  draw();
  draw();
  expect(lever(game)).toBe("J");
  expect(drawRoom).toHaveBeenCalledTimes(2);
  expect(vi.mocked(drawRoom).mock.lastCall![2][2][8]).toBe("J");

  const later = new Game();
  later.load(read(toSave(game)).state);
  expect(lever(later)).toBe("J");
});
