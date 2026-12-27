import { CELLS, readPng, type Kind } from "../sprites/contract";
import { grade, INK, partGrade, type Light } from "./map/draw";

export type Sheet = {
  kind: Kind;
  cols: number;
  rows: number;
  /** In pixels. */
  w: number;
  h: number;
  data: Uint8ClampedArray<ArrayBuffer>;
};

// Without `no-inline`, Vite puts every PNG under 4 KB inside the main script.
const URLS = import.meta.glob<string>("../sprites/*/*.png", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});

const named = (kind: Kind) =>
  Object.keys(URLS)
    .filter((path) => path.startsWith(`../sprites/${kind}/`))
    .map((path) => path.slice(`../sprites/${kind}/`.length, -".png".length))
    .sort();

/** Every sheet there is, in name order. */
export const NAMES: Record<Kind, string[]> = {
  tiles: named("tiles"),
  people: named("people"),
  creatures: named("creatures"),
};

async function fetchSheet(kind: Kind, name: string): Promise<Sheet> {
  const url = URLS[`../sprites/${kind}/${name}.png`];
  if (!url) throw new Error(`No sheet called ${kind}/${name}`);
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${kind}/${name} did not load: ${answer.status}`);
  const png = await readPng(new Uint8Array(await answer.arrayBuffer()));
  return { kind, cols: png.w / CELLS[kind].w, rows: png.h / CELLS[kind].h, ...png };
}

const loads = new Map<string, Promise<Sheet>>();

/** Asks for each sheet once. A failure is forgotten, so the next call tries again. */
export function loadSheet(kind: Kind, name: string): Promise<Sheet> {
  const key = `${kind}/${name}`;
  let load = loads.get(key);
  if (!load) {
    load = fetchSheet(kind, name).catch((error: unknown) => {
      loads.delete(key);
      throw error;
    });
    loads.set(key, load);
  }
  return load;
}

/** Lamplight. On a tile it stays bright, like a lit window, but someone may wear it. */
const GLOW = "#fff0b0";

/** The one place that says which kind takes which colour shift. */
export function recolour(kind: Kind, colour: string, when: Light): string {
  if (kind === "tiles") return colour === GLOW ? colour : grade(colour, when);
  return kind === "people" ? partGrade(colour, when) : colour;
}

const pictures = new WeakMap<Sheet, Map<string, HTMLCanvasElement>>();

/** The whole sheet, or with `shadow` just its shape in ink. Kept, so it is safe to call every frame. */
export function picture(sheet: Sheet, when: Light, shadow = false): HTMLCanvasElement {
  let made = pictures.get(sheet);
  if (!made) pictures.set(sheet, (made = new Map()));
  const key = shadow ? "shadow" : when;
  const kept = made.get(key);
  if (kept) return kept;

  const { kind, w, h, data } = sheet;
  const image = new ImageData(w, h);
  const shifted = new Map<number, number>();
  const from = new DataView(data.buffer, data.byteOffset);
  const to = new DataView(image.data.buffer);
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const rgb = from.getUint32(i) >>> 8;
    let pixel = shifted.get(rgb);
    if (pixel === undefined) {
      const colour = shadow ? INK : recolour(kind, `#${rgb.toString(16).padStart(6, "0")}`, when);
      pixel = parseInt(`${colour.slice(1)}ff`, 16);
      shifted.set(rgb, pixel);
    }
    to.setUint32(i, pixel);
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.putImageData(image, 0, 0);
  made.set(key, canvas);
  return canvas;
}

/** Draws one cell of a sheet with its top left corner at `x`, `y`. */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  sheet: Sheet,
  col: number,
  row: number,
  x: number,
  y: number,
  when: Light,
  shadow = false,
): void {
  const { w, h } = CELLS[sheet.kind];
  ctx.drawImage(picture(sheet, when, shadow), col * w, row * h, w, h, x, y, w, h);
}
