// What a sheet looks like. The game imports this file too, so it must run in a browser and import nothing.

export type Kind = "tiles" | "people" | "creatures";

/** The size of one cell, in pixels. */
export const CELLS = {
  tiles: { w: 16, h: 16 },
  people: { w: 12, h: 17 },
  creatures: { w: 58, h: 56 },
} as const satisfies Record<Kind, { w: number; h: number }>;

/** The rows of a people sheet, from the top. */
export const FACING = ["down", "up", "left", "right"] as const;

/**
 * Reads the pixels of a PNG made by `png()` in lib.ts, and no other: it relies on that file's fixed
 * layout. It doesn't use a canvas because some browsers add noise to what a canvas gives back.
 */
export async function readPng(
  file: Uint8Array<ArrayBuffer>,
): Promise<{ w: number; h: number; data: Uint8ClampedArray<ArrayBuffer> }> {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const w = view.getUint32(16);
  const h = view.getUint32(20);
  const packed = new Blob([file.subarray(41, 41 + view.getUint32(33))]);
  const stream = packed.stream().pipeThrough(new DecompressionStream("deflate"));
  const raw = new Uint8Array(await new Response(stream).arrayBuffer());
  const data = new Uint8ClampedArray(w * h * 4);
  // Each row starts with one extra byte, its filter, which png() always leaves at 0.
  const row = w * 4 + 1;
  for (let y = 0; y < h; y++) data.set(raw.subarray(y * row + 1, (y + 1) * row), y * w * 4);
  return { w, h, data };
}
