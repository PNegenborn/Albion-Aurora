// Helpers around the DP-1 for the tests: a printer without a web page, the
// paper read back into letters, and the paper as a picture.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const Printer = require('../emu/js/printer.js');
const FONT = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'font.bin')));

function printerOf() { const p = new Printer(FONT); p.dots = []; p.strike = (y, x, pins, bold) => p.dots.push([y, x, pins, bold]); return p; }
// Every page as lines of text: looks each letter up in the font by its dots
const LOOK = new Map(Array.from({ length: 95 }, (_, c) => [Array.from({ length: 6 }, (_, i) => { let p = 0; for (let r = 0; r < 8; r++) if (FONT[c * 8 + r] & 0x80 >> i) p |= 1 << r; return p; }).join(), String.fromCharCode(c + 32)]));
function read(p) {
  const pages = [], lines = new Map();
  for (const [y, x, pins] of p.dots) { if (!lines.has(y)) lines.set(y, new Map()); lines.get(y).set(Math.round(x / 2), pins & 255); }
  for (const [y, cols] of lines) {
    let s = ''; const wide = [...cols].filter(([x, v]) => x % 2 === 0 && cols.get(x + 1) === v).length > cols.size * 0.45, w = wide ? 2 : 1;
    for (let c = 0; c < 80 / w; c++) s += LOOK.get(Array.from({ length: 6 }, (_, i) => cols.get((c * 6 + i) * w) || 0).join()) || '?';
    const n = Math.floor(y / Printer.PAGE), l = Math.floor(y % Printer.PAGE / 12); while (pages.length <= n) pages.push(Array(66).fill('')); pages[n][l] = s.trimEnd();
  }
  return pages;
}
// One page as a picture, 1140 x 1320, grey
function picture(p, page, file) {
  const W = 1140, H = 1320, g = new Uint8Array(W * H).fill(245);
  for (const [y, x, pins, bold] of p.dots) for (let i = 0; i < 9; i++) if (pins & 1 << i) { const at = y + i - page * Printer.PAGE; if (at < 0 || at >= Printer.PAGE) continue; const py = Math.round((at + 1) * 120 / 72), px = Math.round(90 + x + 1); for (let a = 0; a < (bold ? 3 : 2); a++) for (let b = 0; b < 2; b++) g[Math.min(H - 1, py + b) * W + px + a] = 40; }
  const raw = Buffer.alloc((W + 1) * H); for (let y = 0; y < H; y++) raw.set(g.subarray(y * W, y * W + W), y * (W + 1) + 1);
  const crc = (b) => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(8 + b.length); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc(b), 4 + b.length); return o; };
  const h = Buffer.alloc(13); h.writeUInt32BE(W); h.writeUInt32BE(H, 4); h[8] = 8;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
module.exports = { printerOf, read, picture, Printer };
