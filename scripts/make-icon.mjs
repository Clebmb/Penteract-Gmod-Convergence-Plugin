/**
 * Write `plugin/icons/icon.png` (128×128, 8-bit RGBA, stored DEFLATE).
 *
 * The icon is generated, not hand-drawn, so it can be rebuilt byte for byte. Run:
 *   node .plugins/Penteract-Gmod-Convergence/scripts/make-icon.mjs
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SIZE = 128;
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, "plugin", "icons", "icon.png");

const pixels = new Uint8Array(SIZE * SIZE * 4);
const put = (x, y, [r, g, b, a = 255]) => {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  const at = (y * SIZE + x) * 4;
  pixels[at] = r;
  pixels[at + 1] = g;
  pixels[at + 2] = b;
  pixels[at + 3] = a;
};
const fill = (x0, y0, x1, y1, colour) => {
  for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) put(x, y, colour);
};

const background = [20, 24, 29];
const orange = [224, 138, 60];
const teal = [79, 179, 168];
const grey = [138, 148, 158];
const white = [236, 240, 244];

fill(0, 0, SIZE, SIZE, background);
// Three bars that shorten toward the right: content converging into one place.
fill(16, 38, 100, 50, orange);
fill(16, 58, 88, 70, teal);
fill(16, 78, 76, 90, grey);
// The destination.
fill(100, 34, 112, 94, white);
fill(112, 58, 118, 70, white);

const crcTable = new Uint32Array(256);
for (let index = 0; index < 256; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  crcTable[index] = value >>> 0;
}
const crc32 = (bytes) => {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};

const stride = SIZE * 4 + 1;
const raw = Buffer.alloc(stride * SIZE);
for (let row = 0; row < SIZE; row += 1) {
  raw[row * stride] = 0;
  Buffer.from(pixels.subarray(row * SIZE * 4, (row + 1) * SIZE * 4)).copy(raw, row * stride + 1);
}
const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0);
header.writeUInt32BE(SIZE, 4);
header[8] = 8;
header[9] = 6;

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", header),
  chunk("IDAT", deflateSync(raw)),
  chunk("IEND", Buffer.alloc(0)),
]);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
console.log(`Wrote ${out} (${png.length} bytes, ${SIZE}×${SIZE})`);
