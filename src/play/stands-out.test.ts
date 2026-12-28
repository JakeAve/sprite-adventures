import { expect, test } from "vite-plus/test";
import { CELLS, readPng } from "../../sprites/contract";
import { SPECIES } from "../creatures/species";
import type { When } from "../map/draw";
import { drawBackdrop } from "./backdrops";
import { arrange, BACKDROPS, FRAME, type Backdrop, type Room } from "./battle";
import { drawBattle } from "./battle-view";
import type { Pen } from "./lettering";
import { EXCEPTIONS, lostEdge, MOST_LOST, shaded } from "./stands-out";

const SHEETS = import.meta.glob<string>("../../sprites/creatures/*.png", {
  eager: true,
  query: "?inline",
  import: "default",
});
const ROOMS: Room[] = [
  FRAME,
  { w: 168, h: 362, x: 4, y: 160, right: 0 },
  { w: 317, h: 147, x: 78, y: 3, right: 73 },
  { w: 160, h: 284, x: 0, y: 84, right: 0 },
  { w: 284, h: 160, x: 62, y: 16, right: 80 },
];
/** Caves and rooms look the same all day. */
const timesOf = (place: Backdrop): When[] =>
  place === "cave" || place === "indoors" ? ["day"] : ["morning", "day", "night"];
const VIEWS = ["front", "back"] as const;

/** One cell of a sheet. A back sits 6px down in its cell. */
async function cut(url: string, view: (typeof VIEWS)[number]) {
  const file = Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));
  const sheet = await readPng(file);
  const { w } = CELLS.creatures;
  const [col, top, h] = view === "front" ? [0, 0, 56] : [1, 6, 50];
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const from = ((y + top) * sheet.w + col * w) * 4;
    data.set(sheet.data.subarray(from, from + w * 4), y * w * 4);
  }
  return { w, h, data };
}

/** The colour at each pixel of a background, measured from the frame's corner. */
function paint(room: Room, draw: (pen: Pen) => void) {
  const pixels: string[] = Array(room.w * room.h).fill("");
  const pen: Pen = {
    fillStyle: "",
    fillRect(x, y, w, h) {
      const from = Math.max(0, x + room.x);
      const to = Math.min(room.w, x + room.x + w);
      for (let j = Math.max(0, y + room.y); j < Math.min(room.h, y + room.y + h); j++)
        if (to > from) pixels.fill(pen.fillStyle as string, j * room.w + from, j * room.w + to);
    },
  };
  draw(pen);
  const inside = (n: number, size: number) => Math.max(0, Math.min(size - 1, n));
  return {
    pixels,
    at: (x: number, y: number) =>
      pixels[inside(y + room.y, room.h) * room.w + inside(x + room.x, room.w)],
  };
}

test("lostEdge is the share of the outline that can’t be told from the background", () => {
  const data = [0, 1, 2, 3].flatMap(() => [164, 220, 124, 255]);
  const square = { w: 2, h: 2, data };
  expect(lostEdge(square, () => "#a4dc7c")).toBe(1);
  expect(lostEdge(square, () => "#22304c")).toBe(0);
  expect(lostEdge(square, (x) => (x < 1 ? "#a4dc7c" : "#22304c"))).toBe(0.5);
  // The shadow is part of what is behind: here it covers the pixel at 3, 2.
  expect(shaded(square, () => "#ffffff")(3, 2)).not.toBe("#ffffff");
  expect(shaded(square, () => "#ffffff")(2, 2)).toBe("#ffffff");
});

test("caves and rooms look the same all day, the hero too", () => {
  const seen = (place: Backdrop, when: When) =>
    paint(FRAME, (pen) =>
      drawBattle(
        pen,
        { place, when, hero: "girl", mate: null, foe: null, ask: null },
        FRAME,
        () => {},
      ),
    ).pixels.join();
  for (const place of BACKDROPS) {
    const same = seen(place, "night") === seen(place, "day");
    expect(same, place).toBe(place === "cave" || place === "indoors");
  }
});

// Its time grows with each batch of creatures, so it gets longer than the usual 5 seconds.
test("backgrounds fill the canvas, and every creature stands out on them", async () => {
  const creatures = await Promise.all(
    Object.entries(SHEETS).flatMap(([path, url]) =>
      VIEWS.map(async (view) => ({
        id: path.split("/").at(-1)!.replace(".png", ""),
        view,
        picture: await cut(url, view),
      })),
    ),
  );
  const ids = creatures.filter(({ view }) => view === "front").map(({ id }) => id);
  expect(ids.sort()).toEqual(Object.keys(SPECIES).sort());
  const lost = new Set<string>();
  for (const place of BACKDROPS)
    for (const when of timesOf(place))
      for (const room of ROOMS) {
        const layout = arrange(room);
        const { pixels, at } = paint(room, (pen) => drawBackdrop(pen, place, when, room, layout));
        expect([...new Set(pixels)].every((colour) => /^#[0-9a-f]{6}$/.test(colour))).toBe(true);
        for (const { id, view, picture } of creatures) {
          const [x, y] = view === "front" ? layout.foe : layout.mate;
          const behind = shaded(picture, (i, j) => at(x + i, y + j));
          if (lostEdge(picture, behind) > MOST_LOST) lost.add(`${id} ${view} ${place} ${when}`);
        }
      }
  expect([...lost].filter((key) => !EXCEPTIONS.includes(key))).toEqual([]);
}, 120_000);
