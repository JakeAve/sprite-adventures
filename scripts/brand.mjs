// Draws the favicon, home screen icon and share image from the title screen's own code.
// Run after changing it: node scripts/brand.mjs
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { runnerImport } from "vite-plus";

const root = new URL("..", import.meta.url).pathname;
const { module } = await runnerImport(`${root}src/play/title.ts`);
const { drawIcon, drawTitle, INTRO } = module;

/** Draw at `w` by `h`, then save with every pixel `scale` across. */
function png(file, w, h, scale, draw) {
  const pixels = Buffer.alloc(w * h * 3);
  const pen = {
    fillStyle: "",
    fillRect(x, y, across, down) {
      const colour = Buffer.from(this.fillStyle.slice(1), "hex");
      for (let j = Math.max(0, Math.round(y)); j < Math.min(h, Math.round(y + down)); j++)
        for (let i = Math.max(0, Math.round(x)); i < Math.min(w, Math.round(x + across)); i++)
          colour.copy(pixels, (j * w + i) * 3);
    },
  };
  draw(pen);

  const [wide, high] = [w * scale, h * scale];
  const raw = Buffer.alloc(high * (wide * 3 + 1));
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++) {
      const from = (Math.floor(y / scale) * w + Math.floor(x / scale)) * 3;
      pixels.copy(raw, y * (wide * 3 + 1) + 1 + x * 3, from, from + 3);
    }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(wide, 0);
  head.writeUInt32BE(high, 4);
  head.set([8, 2], 8); // 8-bit RGB
  writeFileSync(
    `${root}public/${file}`,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", head),
      chunk("IDAT", deflateSync(raw, { level: 9 })),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}

png("favicon.png", 16, 16, 2, (pen) => drawIcon(pen, 16));
png("apple-touch-icon.png", 20, 20, 9, (pen) => drawIcon(pen, 20));
png("og.png", 200, 105, 6, (pen) => drawTitle(pen, 200, 105, { age: INTRO, still: true }));
console.log("public/favicon.png, apple-touch-icon.png and og.png written");
