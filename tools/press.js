// The printing press of the manual: black, one spot colour and dots, as a
// printer in 1984 would have done the inside of a book.
//   press(svg, name, widthMm)  a colour drawing -> two plates with halftones
//   photo(frame, w, h, file)   a screen -> a photograph of a television, 1 bit
//   plate(frame, w, h, file)   the same in full colour: four inks, four screens
//   matrix(text)               a listing -> the dots of a matrix printer
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { INK, CASE, CASE2, CASE3, KEY, LIGHT, BOARD, NORTH, shade } = require('./manual-ink.js');
const SPOT = process.env.AURORA_SPOT || '#00848f',     // Volume 2 has its own
  PAPER = 'var(--paper,#f5edd8)';
const rgb = (h) => { if (h.length === 4) h = '#' + [...h.slice(1)].map((c) => c + c).join(''); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const TONES = [12, 25, 40, 55, 70];
// where each colour goes: 'ink', 'paper', 'spot', k<percent> or s<percent>
const FIXED = { [BOARD]: 's40', [CASE]: 'k40', [CASE2]: 'k70', [CASE3]: 'k12', [shade(KEY, 1.16)]: 'paper', [shade(KEY, 1)]: 'k12', [shade(KEY, 0.75)]: 'k55', [shade(KEY, 0.7)]: 'k55', [shade(KEY, 0.6)]: 'k55' };
for (const c of NORTH) FIXED[shade(c, 1.16)] = 'paper';
function toPlate(hex) {
  if (FIXED[hex]) return FIXED[hex];
  const [r, g, b] = rgb(hex), hi = Math.max(r, g, b), lo = Math.min(r, g, b), sat = hi ? (hi - lo) / hi : 0;
  if (sat > 0.3 && hi === g && g - r > 30 || sat > 0.3 && hi === b && b - lo > 40) return 'spot';
  if (sat > 0.6 && hi === r && g > 150) return 'paper';                  // brass
  if (sat > 0.55 && hi === r) return 'ink';                              // red
  const t = 1 - (0.3 * r + 0.59 * g + 0.11 * b) / 255;
  if (t < 0.07) return 'paper'; if (t > 0.8) return 'ink';
  return 'k' + TONES.reduce((a, c) => (Math.abs(c - t * 65) < Math.abs(a - t * 65) ? c : a));
}
function press(svg, name, widthMm) {
  const vw = +/viewBox="0 0 ([\d.]+)/.exec(svg)[1], mm = vw / widthMm, p = 0.62 * mm, used = new Set();
  const paint = (hex) => { const k = toPlate(hex); if (k === 'ink') return INK; if (k === 'paper') return PAPER; if (k === 'spot') return SPOT; used.add(k); return `url(#${name}-${k})`; };
  let s = svg.replace(/<defs>.*?<\/defs>/, '@DEFS@')
    .replace(/fill="#fff"( font-weight="600")/g, `fill="${INK}"$1`)                        // on the keys
    .replace(/fill="#fff"(><text font-size="\.95")/g, `fill="${INK}"$1`)                   // the name on the ridge
    .replace(/style="fill:#fff" letter-spacing="\.8"/g, `font-weight="700" letter-spacing=".5" stroke="${PAPER}" stroke-width="4" paint-order="stroke"`)
    .replace(/url\(#n\)/g, SPOT).replace(/fill:#fff/g, 'fill:' + PAPER)
    .replace(/(fill|stroke)="(#[0-9a-f]{3,6})"/gi, (all, a, h) => (h === INK || h === SPOT ? all : `${a}="${paint(h)}"`));
  // the second plate never lies quite right: shift the colour under the lines
  const isSpot = (v) => v === SPOT || v.includes('-s');
  s = s.replace(/<(polygon|rect|circle|path)\b[^>]*\/>/g, (el) => {
    const f = /fill="([^"]*)"/.exec(el), st = /stroke="([^"]*)"/.exec(el); const move = (x) => `<g transform="translate(${(0.22 * mm).toFixed(2)} ${(-0.16 * mm).toFixed(2)})">${x}</g>`;
    if (f && isSpot(f[1])) return move(el.replace(/ stroke="[^"]*"/, '')) + (st ? el.replace(/fill="[^"]*"/, 'fill="none"') : '');
    return st && isSpot(st[1]) ? move(el) : el; });
  const defs = [...used].map((k) => { const t = +k.slice(1) / 100, c = k[0] === 's' ? SPOT : INK, dark = t > 0.5, r = p * Math.sqrt((dark ? 1 - t : t) / Math.PI);
    return `<pattern id="${name}-${k}" width="${p.toFixed(2)}" height="${p.toFixed(2)}" patternUnits="userSpaceOnUse" patternTransform="rotate(${k[0] === 's' ? 15 : 45})"><rect width="${p.toFixed(2)}" height="${p.toFixed(2)}" fill="${dark ? c : PAPER}"/><circle cx="${(p / 2).toFixed(2)}" cy="${(p / 2).toFixed(2)}" r="${r.toFixed(2)}" fill="${dark ? PAPER : c}"/></pattern>`; }).join('');
  return s.replace('@DEFS@', `<defs>${defs}</defs>`);
}

// ---- photographs ----
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function png1(file, w, h, ink) {
  const row = (w + 7) >> 3, raw = Buffer.alloc((row + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!ink(x, y)) raw[y * (row + 1) + 1 + (x >> 3)] |= 128 >> (x & 7);
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 1;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
// Full colour, as a printer did it: cyan, magenta, yellow and black, each with
// its own screen at its own angle. A dot is ink or no ink, so there are only
// sixteen possible colours on the paper, and they are the palette of the PNG.
const MIX = Array.from({ length: 16 }, (_, i) => { const c = [250, 247, 240]; [[0, 150, 214], [214, 20, 120], [250, 226, 20], [34, 32, 36]].forEach((p, k) => { if (i >> k & 1) for (let j = 0; j < 3; j++) c[j] = c[j] * p[j] / 255; }); return c.map(Math.round); });
function plates(frame, fw, fh, file) {
  const w = 1800, h = 1350, cell = 5.2, row = w >> 1, raw = Buffer.alloc((row + 1) * h);
  const at = (x, y, s) => (x < 0 || y < 0 || x >= fw || y >= fh ? 0 : (frame[y * fw + x] >> s) & 255) / 255;
  const soft = (x, y, s) => { const X = Math.floor(x - 0.5), Y = Math.floor(y - 0.5), a = x - 0.5 - X, b = y - 0.5 - Y; return (at(X, Y, s) * (1 - a) + at(X + 1, Y, s) * a) * (1 - b) + (at(X, Y + 1, s) * (1 - a) + at(X + 1, Y + 1, s) * a) * b; };
  const ang = [15, 75, 0, 45].map((d) => [Math.cos(d * Math.PI / 180), Math.sin(d * Math.PI / 180)]);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const u = px / w * 2 - 1, v = py / h * 2 - 1, edge = Math.pow(Math.abs(u) / 0.965, 9) + Math.pow(Math.abs(v) / 0.955, 9); let rgb3;
    if (edge > 1) rgb3 = [0.07, 0.065, 0.07];
    else { const r = u * u + v * v, k = 1 + 0.035 * r, x = (u * k * 0.5 / 0.985 + 0.5) * fw, y = (v * k * 0.5 / 0.985 + 0.5) * fh, lit = (0.94 + 0.06 * Math.cos((y % 1 - 0.5) * 2 * Math.PI)) * (1 - 0.13 * r);
      rgb3 = [0, 8, 16].map((s) => Math.pow(soft(x, y, s), 0.85) * lit + 0.03 + 0.05 * Math.exp(-((u - 0.66) ** 2 + (v + 0.66) ** 2) * 16)); }
    const c = rgb3.map((x) => 1 - Math.min(1, x)), black = Math.min(...c), ink = [c[0] - black * 0.5, c[1] - black * 0.5, c[2] - black * 0.5, Math.pow(black, 1.4)]; let i = 0;
    for (let n = 0; n < 4; n++) { const [co, si] = ang[n], a = (px * co + py * si) / cell * 2 * Math.PI, b = (py * co - px * si) / cell * 2 * Math.PI; if (ink[n] > 0.03 && ink[n] > 0.5 + 0.24 * (Math.cos(a) + Math.cos(b))) i |= 1 << n; }
    raw[py * (row + 1) + 1 + (px >> 1)] |= px & 1 ? i : i << 4;
  }
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 4; head[9] = 3;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from(MIX.flat())), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
function photo(frame, fw, fh, file) {
  const w = 2400, h = 1800, cell = 6.2;
  const grey = new Float32Array(fw * fh); for (let i = 0; i < grey.length; i++) { const p = frame[i]; grey[i] = Math.pow((0.3 * (p & 255) + 0.59 * ((p >> 8) & 255) + 0.11 * ((p >> 16) & 255)) / 255, 0.5); }
  const get = (x, y) => (x < 0 || y < 0 || x >= fw || y >= fh ? 0 : grey[y * fw + x]);
  const soft = (x, y) => { const X = Math.floor(x - 0.5), Y = Math.floor(y - 0.5), a = x - 0.5 - X, b = y - 0.5 - Y; return (get(X, Y) * (1 - a) + get(X + 1, Y) * a) * (1 - b) + (get(X, Y + 1) * (1 - a) + get(X + 1, Y + 1) * a) * b; };
  png1(file, w, h, (px, py) => {
    const u = px / w * 2 - 1, v = py / h * 2 - 1; let L;
    const edge = Math.pow(Math.abs(u) / 0.965, 9) + Math.pow(Math.abs(v) / 0.955, 9);              // the shape of the tube
    if (edge > 1) L = Math.abs(u) > 0.992 || Math.abs(v) > 0.989 ? 0 : 0.1;
    else { const r = u * u + v * v, k = 1.0 + 0.035 * r, x = (u * k * 0.5 / 0.985 + 0.5) * fw, y = (v * k * 0.5 / 0.985 + 0.5) * fh;
      const line = 0.92 + 0.08 * Math.cos((y % 1 - 0.5) * 2 * Math.PI), glow = 0.07 * (soft(x - 2, y) + soft(x + 2, y)); // picture lines, and the bloom
      L = (Math.max(0, soft(x, y) * 1.3 - 0.24) + glow) * line * (1 - 0.16 * r) + 0.035 + 0.1 * Math.exp(-((u - 0.66) ** 2 + (v + 0.66) ** 2) * 16); } // the window behind the camera
    const a = (px + py) / Math.SQRT2 / cell * Math.PI * 2, b = (px - py) / Math.SQRT2 / cell * Math.PI * 2;
    return Math.min(0.97, L) < 0.5 + 0.25 * (Math.cos(a) + Math.cos(b)); });
}

// ---- the matrix printer, with the letters of the Aurora ROM ----
const FONT = fs.readFileSync(path.join(__dirname, '..', 'rom', 'font.bin'));
const DOT = 0.36, LINE = 4.3;
function matrix(text) {
  const lines = text.split('\n'), cols = Math.max(...lines.map((l) => l.length)); let d = '', seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  lines.forEach((l, r) => [...l].forEach((c, i) => { const j = (rnd() - 0.5) * 0.07; for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) if (FONT[(c.charCodeAt(0) - 32) * 8 + y] & (128 >> x)) d += `M${((i * 6 + x + 0.5) * DOT).toFixed(2)} ${(r * LINE + (y + 0.7) * DOT + j).toFixed(2)}h0`; }));
  const w = cols * 6 * DOT, h = lines.length * LINE - 1;
  return `<svg viewBox="0 0 ${w.toFixed(2)} ${h.toFixed(2)}" style="width:${w.toFixed(2)}mm;height:${h.toFixed(2)}mm" aria-hidden="true"><path d="${d}" stroke="${INK}" stroke-width=".45" stroke-linecap="round"/></svg>`;
}
module.exports = { press, photo, plate: plates, matrix, SPOT };
