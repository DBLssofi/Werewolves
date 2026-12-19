/**
 * Draws the placeholder home-screen icons for the web app: the blood moon from src/ui/kit.tsx (Moon)
 * on the night background. Pure Node, no packages. Replace with the final artwork before release.
 *
 *   node scripts/make-icons.mjs   → public/icons/icon-180.png, icon-192.png, icon-512.png
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');

// Colours from src/ui/theme.ts.
const BG = [0x12, 0x12, 0x1a];
const ACCENT = [0xcb, 0x35, 0x30];
const DEEP = [0x71, 0x1a, 0x1f];
const LIGHT = [0xe0, 0x60, 0x5a];

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const over = (dst, src, alpha) => mix(dst, src, alpha);

/** Colour of one point (x, y in 0..1 of the icon). Same layout as Moon: face, glow 1.6× its size, three craters. */
function shade(x, y) {
  const c = 0.5;
  const face = 0.58; // moon diameter as a share of the icon
  const r = face / 2;
  const glowR = (face * 1.6) / 2;
  const d = Math.hypot(x - c, y - c);
  let col = BG;

  // Glow: accent at 45% up to 55% of its radius, fading to nothing at the edge.
  if (d < glowR) {
    const t = d / glowR;
    const a = t <= 0.55 ? 0.45 : 0.45 * (1 - (t - 0.55) / 0.45);
    col = over(col, ACCENT, a);
  }
  if (d > r) return col;

  // Face: radial gradient centred at 40% / 38% of the face box, radius 65% of its size.
  const fx = c - r + 0.4 * face;
  const fy = c - r + 0.38 * face;
  const t = Math.min(1, Math.hypot(x - fx, y - fy) / (0.65 * face));
  col = t < 0.7 ? mix(LIGHT, ACCENT, t / 0.7) : mix(ACCENT, DEEP, (t - 0.7) / 0.3);

  const craters = [
    [-0.15, -0.1, 0.09, 0.35],
    [0.18, 0.12, 0.13, 0.3],
    [0.05, -0.25, 0.05, 0.35],
  ];
  for (const [dx, dy, cr, a] of craters) {
    if (Math.hypot(x - (c + dx * face), y - (c + dy * face)) < cr * face) col = over(col, DEEP, a);
  }
  return col;
}

function render(size) {
  const S = 4; // 4×4 samples per pixel for smooth edges
  const px = Buffer.alloc(size * (size * 3 + 1));
  for (let j = 0; j < size; j++) {
    const row = j * (size * 3 + 1);
    px[row] = 0; // PNG filter: none
    for (let i = 0; i < size; i++) {
      let acc = [0, 0, 0];
      for (let sj = 0; sj < S; sj++)
        for (let si = 0; si < S; si++) {
          const col = shade((i + (si + 0.5) / S) / size, (j + (sj + 0.5) / S) / size);
          acc = acc.map((v, k) => v + col[k]);
        }
      for (let k = 0; k < 3; k++) px[row + 1 + i * 3 + k] = Math.round(acc[k] / (S * S));
    }
  }
  return png(size, px);
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function png(size, raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB (iOS fills transparency with black anyway)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(OUT, { recursive: true });
for (const size of [180, 192, 512]) {
  writeFileSync(join(OUT, `icon-${size}.png`), render(size));
  console.log(`public/icons/icon-${size}.png`);
}
