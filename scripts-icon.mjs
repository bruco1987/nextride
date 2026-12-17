// Icon 24×24: opaque #F4F4F4 pixels in 2×2 blocks, the rest transparent.
// The front of a bus. Run: node scripts-icon.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
const G = [
  '............',
  '..########..',
  '.#........#.',
  '.#.######.#.',
  '.#.######.#.',
  '.#.######.#.',
  '.#........#.',
  '.#.##..##.#.',
  '.#........#.',
  '..########..',
  '..##....##..',
  '............',
];
const px = (x, y) => G[y >> 1][x >> 1] === '#';
const raw = Buffer.alloc(24 * (1 + 24 * 4));
for (let y = 0; y < 24; y++) {
  raw[y * 97] = 0;
  for (let x = 0; x < 24; x++) {
    const o = y * 97 + 1 + x * 4;
    if (px(x, y)) raw.set([0xf4, 0xf4, 0xf4, 0xff], o);
  }
}
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(24, 0); ihdr.writeUInt32BE(24, 4); ihdr[8] = 8; ihdr[9] = 6;
mkdirSync('assets', { recursive: true });
writeFileSync('assets/icon.png', Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
