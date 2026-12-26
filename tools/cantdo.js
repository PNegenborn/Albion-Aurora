// Builds IT CAN'T DO THAT, the demo of Roarrr!! (2023): draws the
// logo, the towers and the letters, works out the tables that a Z80 has no time
// for, and assembles tapes/cantdo/demo.asm. That is how it is done nowadays: a
// big computer thinks beforehand, and the Aurora only has to be quick.
// Usage: node tools/cantdo.js [--pictures folder] [--no-tape]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const { png, writeTape, glyph } = require('./spaceattack.js');
const OUT = path.join(__dirname, '..', 'tapes', 'cantdo'), DIR = OUT, ORG = 0x5000;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const dbs = (a) => { const o = []; for (let i = 0; i < a.length; i += 32) o.push('        db ' + Array.from(a.slice(i, i + 32)).join(',')); return o.join('\n') + '\n'; };
const dws = (a) => '        dw ' + Array.from(a).join(',') + '\n';
const col = (r, g, b) => Math.round(r) << 4 | Math.round(g) << 2 | Math.round(b);
let inc = '; Made by tools/cantdo.js. Do not change by hand.\n';
const part = (name, a) => { inc += name + ':\n' + dbs(a); };
// Pictures are packed: what is in the video RAM already is only pointed at. One
// "vram" for each part of the demo, for they are unpacked in the same order there
class Vram {
  constructor() { this.v = new Uint8Array(0x4000); this.known = new Uint8Array(0x4000); this.at = new Map(); }
  put(a, b) { this.v[a] = b; this.known[a] = 1; if (a > 2 && this.known[a - 1] && this.known[a - 2] && this.known[a - 3]) { const k = this.v[a - 3] | this.v[a - 2] << 8 | this.v[a - 1] << 16 | b * 0x1000000; if (!this.at.has(k)) this.at.set(k, []); this.at.get(k).push(a - 3); } }
  pack(dest, bytes) {
    const out = []; let lit = []; const flush = () => { while (lit.length) { const n = lit.splice(0, 127); out.push(n.length, ...n); } };
    for (let i = 0; i < bytes.length;) {
      let best = 0, from = 0; const k = bytes[i] | bytes[i + 1] << 8 | bytes[i + 2] << 16 | bytes[i + 3] * 0x1000000;
      if (i + 3 < bytes.length) for (const a of this.at.get(k) || []) { let n = 0; while (n < 64 && i + n < bytes.length && a + n < 0x4000 && this.known[a + n] && this.v[a + n] === bytes[i + n]) n++; if (n > best) { best = n; from = a; if (n === 64) break; } }
      if (best >= (lit.length ? 5 : 4)) { flush(); out.push(128 | best, from & 255, from >> 8); for (let n = 0; n < best; n++) this.put(dest + i + n, bytes[i + n]); i += best; } else { lit.push(bytes[i]); this.put(dest + i, bytes[i]); i++; }
    }
    flush(); out.push(0); return out;
  }
}
const packed = (name, vram, dest, bytes) => { const z = vram.pack(dest, bytes); saved += bytes.length - z.length; part(name, z); }; let saved = 0;
const LETS = 145;
const equ = (name, v) => { inc += `${name} equ ${v}\n`; };

// A picture of palette numbers cut up in tiles, every tile once, mirrored if it can
function cut(get, w, h, first, flips = true) {
  const tiles = [], at = new Map(), map = [];
  const key = (t) => t.join(',');
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const t = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) t.push(get(tx * 8 + x, ty * 8 + y));
    if (!at.has(key(t))) {
      const n = first + tiles.length; tiles.push(t);
      for (const f of flips ? [0, 1, 2, 3] : [0]) { const q = t.map((_, i) => { const x = i & 7, y = i >> 3; return t[(f & 2 ? 7 - y : y) * 8 + (f & 1 ? 7 - x : x)]; }); if (!at.has(key(q))) at.set(key(q), n | f << 9); }
    }
    map.push(at.get(key(t)));
  }
  return { tiles, map, bytes: tiles.flatMap((t) => { const b = []; for (let i = 0; i < 64; i += 2) b.push(t[i] << 4 | t[i + 1]); return b; }) };
}
const mapBytes = (m) => m.flatMap((v) => [v & 255, v >> 8]);

// ---- waves: a sine of 256 steps, and nine of them one page apart ----
const S = Array.from({ length: 256 }, (_, i) => Math.sin(i * Math.PI / 128));

// ---------------------------------------------------------------------------
//  1. Plasma: nine colours across, dots in between, 48 times down the picture
// ---------------------------------------------------------------------------
// letters as strokes, so that the edges can be cut like chrome
const arc = (cx, cy, r, a, b) => Array.from({ length: 11 }, (_, i) => { const t = (a + (b - a) * i / 10) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
const LETTER = {
  I: [12, [[5, 0], [5, 40]]], T: [28, [[0, 0], [24, 0]], [[12, 0], [12, 40]]], C: [27, [...arc(12, 12, 12, -20, -180), ...arc(12, 28, 12, 180, 20)]],
  A: [30, [[0, 40], [13, 0], [26, 40]], [[5, 27], [21, 27]]], N: [28, [[1, 40], [1, 0], [23, 40], [23, 0]]], "'": [11, [[4, 0], [2, 9]]],
  D: [28, [[1, 0], [10, 0], ...arc(10, 13, 13, -90, 0), ...arc(10, 27, 13, 0, 90), [1, 40], [1, 0]]], O: [30, [...arc(13, 13, 13, 180, 360), ...arc(13, 27, 13, 0, 180), [0, 13]]],
  H: [28, [[1, 0], [1, 40]], [[23, 0], [23, 40]], [[1, 20], [23, 20]]], ' ': [15],
};
const lines = [];
const word = (s, y) => { let x = 0; const w = [...s].reduce((n, c) => n + LETTER[c][0] + 2, 0) - 6; x = (256 - w) / 2; for (const c of s) { const [adv, ...st] = LETTER[c]; for (const p of st) for (let i = 1; i < p.length; i++) lines.push([p[i - 1][0] + x, p[i - 1][1] + y, p[i][0] + x, p[i][1] + y]); x += adv + 2; } };
word("IT CAN'T", 42); word('DO THAT', 103);
const dist = (x, y) => { let d = 99; for (const [a, b, c, e] of lines) { const dx = c - a, dy = e - b, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / l)) : 0; d = Math.min(d, Math.hypot(x - a - t * dx, y - b - t * dy)); } return d; };
const small = (s, x0, y0, x, y) => { const i = Math.floor((x - x0) / 8); return x >= x0 && i < s.length && y >= y0 && y < y0 + 8 && !!(glyph(s[i])[y - y0] & (0x80 >> ((x - x0) & 7))); };
const by = 'A DEMO BY ROARRR!!', byX = (256 - by.length * 8) / 2;
const scene = Array.from({ length: 192 }, (_, y) => Array.from({ length: 256 }, (_, x) => {
  if (y >= 176) return 0;                                                 // the moving line
  const d = dist(x + 0.5, y + 0.5);
  if (d < 5.2) {
    if (d > 4) return dist(x + 0.5, y - 0.5) > d ? 15 : 10;            // the edge: light from above
    const h = ((y - 36) % 61) / 48 * 4 + 10, f = Math.floor(h); return Math.min(14, f + (h - f > bay(x, y) ? 1 : 0));
  }
  if (d < 6.6 || dist(x - 3.5, y - 4.5) < 5.6) return 0;
  if (small(by, byX, 160, x, y)) return 15;
  if (small(by, byX, 160, x - 1, y - 1) || small(by, byX, 160, x - 1, y) || small(by, byX, 160, x, y - 1)) return 0;
  const f = (x & 31) / 32; return 1 + (x >> 5) + (f > bay(x, y) ? 1 : 0);
}));
const plasma = cut((x, y) => scene[y][x], 32, 24, 0);
// a road through the 64 colours that never jumps: at most one step a time in each
const ROAD = '001 002 003 013 023 033 133 132 131 031 030 130 230 330 331 321 320 310 300 301 311 312 322 323 313 303 203 213 113 103 102 202 201 200 100 101'.split(' ').map((c) => [...c].map(Number));
const road = Array.from({ length: 256 }, (_, i) => { const p = i * ROAD.length / 256, a = ROAD[Math.floor(p)], b = ROAD[Math.floor(p + 1) % ROAD.length], f = p % 1; return col(...a.map((v, k) => v + (b[k] - v) * f)); });

// ---------------------------------------------------------------------------
//  2. Towers: one map of 256 lines holds a square tower in every position; each
//     line of the picture picks its own
// ---------------------------------------------------------------------------
const TW = 96, R = 46;
const tower = (px, py) => {
  const x = px + 0.5 - TW / 2, th = (py + 0.5) / 256 * Math.PI;           // half a turn: then it looks the same again
  for (let k = 0; k < 4; k++) {
    const mid = th + k * Math.PI / 2, a = R * Math.sin(mid - Math.PI / 4), b = R * Math.sin(mid + Math.PI / 4);
    if (Math.cos(mid) <= 0 || x < a || x >= b) continue;
    const u = (x - a) / (b - a), light = Math.cos(mid), wide = b - a, base = k & 1 ? 6 : 1;
    if ((x - a < 1 || b - x < 1) && wide > 4) return 11;                  // the edges catch the light
    const panel = Math.abs(u - 0.5) < 0.3, rim = Math.abs(Math.abs(u - 0.5) - 0.3) * wide < 1;
    if (rim && wide > 14) return base;
    const v = light * 4.3 - (panel ? 1.1 : 0), f = Math.floor(v); return base + Math.max(0, Math.min(4, f + (v - f > bay(px < TW / 2 ? px : TW - 1 - px, py < 128 ? py : 255 - py) ? 1 : 0)));
  }
  return 0;
};
const tw = cut(tower, TW / 8, 32, 0);
const BIG = require('./spaceattack.js').BIG, FAT = {
  A: '.###. ##.## ##.## ##### ##.## ##.## ##.##', B: '####. ##.## ##.## ####. ##.## ##.## ####.', C: '.#### ##... ##... ##... ##... ##... .####', D: '####. ##.## ##.## ##.## ##.## ##.## ####.', E: '##### ##... ##... ####. ##... ##... #####',
  F: '##### ##... ##... ####. ##... ##... ##...', G: '.#### ##... ##... ##.## ##.## ##.## .####', H: '##.## ##.## ##.## ##### ##.## ##.## ##.##', I: '.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.', K: '##.## ##.## ####. ###.. ####. ##.## ##.##', L: '##... ##... ##... ##... ##... ##... #####',
  M: '#...# ##.## ##### ##### ##.## ##.## ##.##', N: '#...# ##..# ###.# ##### #.### #..## #...#', O: '.###. ##.## ##.## ##.## ##.## ##.## .###.', P: '####. ##.## ##.## ####. ##... ##... ##...', R: '####. ##.## ##.## ####. ####. ##.## ##.##', S: '.#### ##... ##... .###. ...## ...## ####.',
  T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..', U: '##.## ##.## ##.## ##.## ##.## ##.## .###.', V: '##.## ##.## ##.## ##.## ##.## .###. ..#..', W: '##.## ##.## ##.## ##### ##### ##.## #...#', X: '##.## ##.## .###. ..#.. .###. ##.## ##.##', Y: '##.## ##.## ##.## .###. ..#.. ..#.. ..#..', Z: '##### ...## ..##. ..#.. .##.. ##... #####',
  0: '.###. ##.## ##.## ##.## ##.## ##.## .###.', 1: '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.', 2: '####. ...## ...## .###. ##... ##... #####', 3: '####. ...## ...## .###. ...## ...## ####.', 6: '.#### ##... ##... ####. ##.## ##.## .###.', 4: '##.## ##.## ##.## ##### ...## ...## ...##', 5: '##### ##... ##... ####. ...## ...## ####.', 8: '.###. ##.## ##.## .###. ##.## ##.## .###.', 9: '.###. ##.## ##.## .#### ...## ...## ####.',
  ':': '..... .##.. .##.. ..... .##.. .##.. .....', '(': '..##. .##.. .##.. .##.. .##.. .##.. ..##.', ')': '.##.. ..##. ..##. ..##. ..##. ..##. .##..', J: '..### ...## ...## ...## ...## ##.## .###.', 7: '##### ...## ..##. ..##. .##.. .##.. .##..', Q: '.###. ##.## ##.## ##.## ##.## .###. ...##',
  '.': '..... ..... ..... ..... ..... .##.. .##..', ',': '..... ..... ..... ..... .##.. .##.. ##...', "'": '.##.. .##.. ##... ..... ..... ..... .....', '!': '..##. ..##. ..##. ..##. ..... ..##. ..##.', '-': '..... ..... ..... .###. ..... ..... .....', ' ': '..... ..... ..... ..... ..... ..... .....',
};
// What the moving lines say: how it is done, and with what. Thirty seconds is some 185 letters
const TEXTS = {
  plasma: "      THERE ARE SIXTEEN COLOURS IN AN AURORA. PLEASE COUNT THESE. NINE OF THEM ARE CHANGED 44 TIMES A PICTURE, JUST BEHIND THE BEAM. FORTY T-STATES. FORTY-ONE, AND YOU SEE IT.     ",
  towers: "      EVERY LINE LOOKS SOMEWHERE ELSE IN THE SAME PICTURE. THE CHIP THINKS IT IS SCROLLING. DON'T TELL HER.   THE COLOUR RUNS ON INTO THE BORDER, WHERE THERE IS NOTHING AT ALL.     ",
  tunnel: "      MADE IN 2023 ON A LAPTOP, A THOUSAND TIMES AS FAST AS THIS. OUR OWN CROSS ASSEMBLER AND DRAWING TOOLS ARE IN JAVASCRIPT, AND WE TRIED IT ALL IN AN EMULATOR FIRST.     ",
  solid: "      NOT A FILM: EVERY CORNER, SIDE AND LINE IS WORKED OUT HERE, 25 TIMES A SECOND.   CODE: WET LETTUCE. PIXELS: CUSTARD. NOISE: KETTLE.   HELLO MARK! WE USED YOUR ELEVEN BYTES.     ",
};
const TEXT = [TEXTS.plasma, TEXTS.towers, TEXTS.solid].join('');
const chars = [...new Set(TEXT)];                                         // those of the plasma come first: it has no room for more
 for (const c of chars) if (!FAT[c]) throw new Error('no letter ' + c);
const fat = (c, x, y) => { const r = FAT[c].split(' '), i = Math.floor((x - 1) / 3), j = Math.floor((y - 1) / 2); return x >= 1 && i < 5 && y >= 1 && j < 7 && r[j][i] === '#'; };
const letter = (px, py) => { const c = chars[py >> 4], x = px; py &= 15; if (fat(c, x, py)) return fat(c, x, py - 1) ? 12 + Math.min(2, py >> 2 >> 1) : 15; return fat(c, x - 1, py - 1) ? 1 : 0; };
const lets = cut(letter, 2, chars.length * 2, LETS), LETN = lets.tiles.length;
const PLETN = Math.max(...lets.map.slice(0, new Set(TEXTS.plasma).size * 4).map((e) => e & 511)) + 1 - LETS;
if (tw.tiles.length > LETS || LETS + LETN > 256) throw new Error('towers: ' + tw.tiles.length + ' and ' + LETN);
equ('LETS', LETS); equ('LETN', LETN); equ('PLETN', PLETN);
{ const v = new Vram(); part('z_lets', v.pack(LETS * 32, lets.bytes.slice(0, PLETN * 32))); part('z_lets2', v.pack((LETS + PLETN) * 32, lets.bytes.slice(PLETN * 32))); }
{ // plasma: its tiles lie around the letters
  const v = new Vram(), n = plasma.tiles.length, to = (e) => { const t = e & 511; return (t < LETS ? t : t + PLETN) | (e & ~511); };
  if (n + PLETN > 444) throw new Error('plasma: ' + n + ' tiles and ' + PLETN);
  packed('z_plas0', v, 0, plasma.bytes.slice(0, LETS * 32)); packed('z_plas1', v, (LETS + PLETN) * 32, plasma.bytes.slice(LETS * 32)); packed('z_pmap', v, 0x3800, mapBytes(plasma.map.map(to))); packed('z_cover', v, 444 * 32, Array(128).fill(0x11));
}
const towersV = new Vram(); packed('z_towers', towersV, 0, tw.bytes);
// the map: a tower on the left, its mirror on the right, which turns the other way
const wide = []; for (let r = 0; r < 32; r++) { const l = tw.map.slice(r * 12, r * 12 + 12); wide.push(0, 0, ...l, 0, 0, 0, 0, ...l.slice().reverse().map((v) => v ^ 0x200), 0, 0); }
const blank = tw.tiles.findIndex((t) => t.every((v) => v === 0)); equ('T_BLANK', blank);
packed('z_tmap', towersV, 0x3000, mapBytes(wide.map((v, i) => { const c = i & 31; return (c < 2 || c > 29 || (c > 13 && c < 18)) ? blank : v; })));
part('t_lets', chars.flatMap((_, i) => [0, 1, 0, 1].map((dx, k) => lets.map[i * 4 + (k >> 1) * 2 + dx]).flatMap((v) => [v & 255, v >> 8])));
for (const k of ['plasma', 'towers', 'solid']) part('x_' + k, [...[...TEXTS[k]].map((c) => chars.indexOf(c)), 255]);
// how far they lean over: never a fine scroll of 7, or a chip of October 1984 shows its fault
const sway = (S.map((s) => { const v = Math.round(9 * s) & 255; return (v & 7) === 7 ? (v - 1) & 255 : v; }));
// the sky behind them: ropes of light in copper, turquoise and violet on a night that gets lighter
const sky = Array.from({ length: 256 }, (_, i) => {
  const ropes = [[24, 13, [3, 1.6, 0.3]], [70, 9, [0.4, 2.6, 2.8]], [106, 13, [2.4, 0.4, 3]], [150, 9, [3, 2.7, 0.4]], [190, 13, [0.3, 1.5, 3]], [232, 9, [3, 0.5, 1.5]]];
  let c = [0, 0, 0.55 + 0.45 * Math.sin(i * Math.PI / 64)]; for (const [at, w, k] of ropes) { const d = (i - at) / w; if (Math.abs(d) < 1) { const l = Math.sqrt(1 - d * d), hi = Math.max(0, 1 - Math.abs(d + 0.35) * 3); c = k.map((v) => Math.min(3, v * l + hi * 1.6)); } }
  const t = i & 1 ? 0.62 : 0.38; return c.map((v) => Math.min(3, Math.floor(v + t))).reduce((a, v) => a << 2 | v, 0);
});

// ---------------------------------------------------------------------------
//  3. Tunnel: blocks of 4 x 4 dots, 64 x 40 of them. A tile is two blocks, so
//     256 tiles are every pair of colours there is
// ---------------------------------------------------------------------------
const CW = 80, CH = 52; const far = [];
for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
  const dx = x - CW / 2 + 0.5, dy = y - CH / 2 + 0.5, r = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) / (2 * Math.PI) + 1) % 1, v = 260 / (r + 1.6);
  far.push((16 * Math.floor(v - 4 * a + 64) + Math.floor(64 * a)) & 255);
}
// the wall: tiles in two colours with a dark joint and a light from one side
const wall = Array.from({ length: 256 }, (_, i) => { const u = i & 15, v = i >> 4, a = u & 7, b = v & 7, k = (u >> 3) ^ (v >> 3); if (a === 0 || b === 0) return 1; const l = 5 - Math.round(Math.hypot(a - 3, b - 3)); return (k ? 9 : 2) + Math.max(0, Math.min(6, l + 1)); });

// ---- into the machine: tables that must begin at a whole page ----
inc += '        align 256\n';
part('waves', Array.from({ length: 9 }, (_, c) => S.map((_, a) => Math.round(72 * Math.sin((a + c * 13) * Math.PI / 128)) & 255)).flat());
part('road', road); part('sky', sky); part('sine', S.map((s) => Math.round(127 * s) & 255)); part('t_sway', sway);
part('wall_l', wall.map((v) => v << 4)); part('wall_r', wall);
part('far', Array.from({ length: Math.ceil(CH / 3) * 256 }, (_, i) => (i & 255) < 240 ? far[(i >> 8) * 240 + (i & 255)] || 0 : 0)); equ('CW', CW); equ('CH', CH);
const TROWS = 38; equ('TROWS', TROWS);
const t1 = `64 BY ${TROWS} BLOCKS IN 16 COLOURS`, fnt = [...new Set(t1 + TEXTS.tunnel)].sort(), code8 = (c) => { const i = fnt.indexOf(c); return i < 24 ? i : i + 4; };
if (fnt.length > 56) throw new Error('tunnel: too many letters');
const f8 = fnt.map((c) => { const g = glyph(c), b = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x += 2) b.push((g[y] & (0x80 >> x) ? 0xf0 : 0) | (g[y] & (0x40 >> x) ? 15 : 0)); return b; });
const tunV = new Vram(); packed('z_font0', tunV, 0x3800, f8.slice(0, 24).flat()); packed('z_font1', tunV, 476 * 32, f8.slice(24).flat());
const caption = (s) => { const p = (32 - s.length) >> 1; return mapBytes(Array.from({ length: 32 }, (_, i) => 448 + code8(s[i - p] || ' '))); };
packed('z_ctext', tunV, 0x3440, caption(t1)); part('x_tunnel', [...[...TEXTS.tunnel].map(code8), 255]);

// the tunnel: 32 pairs of blocks without a loop, 90 T-states each
fs.writeFileSync(path.join(DIR, 'pairs.inc'), '; Made by tools/cantdo.js\n' + `        ld a,(hl)
        inc l
        add a,c
        ld e,a
        ld a,(de)
        ld b,a
        ld a,(hl)
        inc l
        add a,c
        ld e,a
        inc d
        ld a,(de)
        dec d
        or b
        out (VDATA),a
        in a,(VDATA)            ; reading steps on as well: the high byte stays
`.repeat(32));
// what the interrupt has to know: where the map changes, and how far the scroll
// is from the line. A picture of 40 rows lies over two maps of 32
fs.writeFileSync(path.join(DIR, 'show.inc'), showInc());
function showInc() {
  // the interrupt is too long for one blanking, so it comes a line early: at the end of line L-2 for a row that
  // begins on line L. The scroll is 8 r - L with r = first + (L - 16) / 4, and i_at holds L + 2 by then
  const off = (p) => ((p ? 8 : 0) * 8 - 32 - 2) & 255, turn = (p) => 16 + (p ? 24 : 32) * 4 + 2, end = 16 + TROWS * 4 + 2;
  const list = (p) => dbs([18, off(p), p ? 0x28 : 0x20, turn(p), off(p), p ? 0x30 : 0x28, end, off(p), 0x30, 0, (244 - end) & 255]);
  return '; Made by tools/cantdo.js\nc_show0:\n' + list(0) + 'c_show1:\n' + list(1);
}
{ const rows = []; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) rows.push(Math.hypot(x - 7.5, y - 7.5) < 4.2 + 4 * bay(x, y) ? 1 : 0);
  packed('z_hole', tunV, 472 * 32, [0, 1, 2, 3].flatMap((q) => { const b = []; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x += 2) { const at = (dx) => rows[(y + (q >> 1) * 8) * 16 + x + dx + (q & 1) * 8]; b.push(at(0) << 4 | at(1)); } return b; })); }

// ---------------------------------------------------------------------------
//  4. Solid: a cuboctahedron, a skyline and a floor
// ---------------------------------------------------------------------------
const TURNS = 256, RAD = 25, FAR = 3.5, UNIT = 64 * Math.SQRT2, SQ = 85, LOW = [];        // LOW: the file TABLES, for the RAM behind the ROM
const lowPage = (name, a) => { while (LOW.length & 255) LOW.push(0); equ(name, LOW.length); LOW.push(...Array.from(a, (v) => v & 255)); };
const turns = Array.from({ length: TURNS }, (_, i) => {
  const t = i / TURNS * 2 * Math.PI, [a, b, c] = [2 * t, 3 * t + 0.4, t], ro = (p, q, w) => (v) => { const o = [...v]; o[p] = v[p] * Math.cos(w) - v[q] * Math.sin(w); o[q] = v[p] * Math.sin(w) + v[q] * Math.cos(w); return o; };
  const f = (v) => ro(0, 1, c)(ro(0, 2, b)(ro(1, 2, a)(v))), ax = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(f), L = [-0.45, -0.6, 0.66];
  return [0, 1, 2].flatMap((k) => ax.map((v) => Math.round(64 * v[k]))).concat(ax.map((v) => Math.round(64 * (v[0] * L[0] + v[1] * L[1] + v[2] * L[2]))));
});
lowPage('o_turn', turns.flat()); equ('o_turnend', LOW.length);
const s8 = (v) => (v & 255) > 127 ? (v & 255) - 256 : v & 255, table = (f) => Array.from({ length: 256 }, (_, i) => f(s8(i)));
const persp = table((z) => Math.min(37, Math.round(RAD / UNIT * SQ * FAR / (FAR - Math.max(-UNIT, Math.min(UNIT, z)) / UNIT)))), square = table((n) => Math.round(n * n / SQ)), round = table((v) => 32 + Math.round(v / 4));
lowPage('o_persp', persp); lowPage('o_square', square); lowPage('o_round', round);
const shades = (first, n, top) => { const mixes = []; for (let i = 0; i < n; i++) { mixes.push([first + i, first + i]); if (i < n - 1) mixes.push([first + i, first + i + 1]); } return (v) => mixes[Math.max(0, Math.min(mixes.length - 1, Math.round((v / top + 0.25) / 1.2 * (mixes.length - 1))))]; };
const sqShade = shades(5, 4, 64), triShade = shades(9, 3, 111);
for (const [n, f] of [['o_shsq', sqShade], ['o_shtri', triShade]]) lowPage(n, [...table((v) => { const [a, b] = f(v); return a << 4 | b; }), ...table((v) => { const [a, b] = f(v); return (a ^ b) * 17; })]);
lowPage('sides', Array.from({ length: 256 }, (_, i) => i < 128 ? 0 : i < 192 ? (i & 7) << 5 : 0x38 + ((i & 63) >> 3)));
const SHADOW = 448, bounce = (b) => { const u = b / 48; return 4 * u * (1 - u); };
lowPage('o_bounce', Array.from({ length: 128 }, (_, i) => i < 48 ? 47 - Math.round(44 * bounce(i)) : i >= 64 && i < 112 ? SHADOW - 256 + 4 * Math.min(3, Math.floor(bounce(i - 64) * 4)) : 0));
// which corner is one axis plus or minus another; the same order as in solid.asm
const corner = (i, si, j, sj) => { if (i > j) [i, si, j, sj] = [j, sj, i, si]; return (i + j - 1) * 4 + (si === sj ? (si > 0 ? 0 : 1) : si > 0 ? 2 : 3); };
const at = (m, k) => { const p = k >> 2, [i, j] = [[0, 1], [0, 2], [1, 2]][p], [a, b] = [[1, 1], [-1, -1], [1, -1], [-1, 1]][k & 3]; return [0, 3, 6].map((o) => a * m[o + i] + b * m[o + j]); };
const proj = (m, k) => { const [x, y, z] = at(m, k), f = persp[z & 255]; return [x, y].map((v) => round[(square[(v + f) & 255] - square[(v - f) & 255]) & 255]); };
const facesOf = []; for (const s of [1, -1]) { for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, k = (i + 2) % 3; facesOf.push({ sq: i, s, v: [corner(i, s, j, 1), corner(i, s, k, 1), corner(i, s, j, -1), corner(i, s, k, -1)] }); } }
for (let b = 0; b < 8; b++) { const g = [b & 1 ? -1 : 1, b & 2 ? -1 : 1, b & 4 ? -1 : 1]; facesOf.push({ g, v: [corner(0, g[0], 1, g[1]), corner(1, g[1], 2, g[2]), corner(2, g[2], 0, g[0])] }); }
for (const f of facesOf) { // clockwise when seen from the front, or it would have its left on the right
  let turn = 0; for (const m of turns) { const nz = f.g ? f.g[0] * m[6] + f.g[1] * m[7] + f.g[2] * m[8] : f.s * m[6 + f.sq]; if (nz < (f.g ? 60 : 40)) continue; const [a, b, c] = f.v.map((k) => at(m, k)); turn += Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); }
  if (!turn) throw new Error('a face never seen'); if (turn < 0) f.v.reverse();
}
let steep = 0; for (const m of turns) for (const f of facesOf) f.v.forEach((k, i) => { const a = proj(m, k), b = proj(m, f.v[(i + 1) % f.v.length]); steep = Math.max(steep, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])); if (Math.min(...a) < 1 || Math.max(...a) > 63) throw new Error('out of the buffer ' + a); });
const SLOPES = (steep >> 2) + 1, slope = []; for (let d = 0; d < SLOPES * 4; d++) for (let y = 0; y < 64; y++) slope.push(y ? Math.round(d * 256 / y) : 0);
if (steep > 47) throw new Error('too steep: ' + steep); equ('SLOPES', SLOPES);
lowPage('o_slope', slope.map((v) => v & 255)); LOW.push(...slope.map((v) => v >> 8));
fs.writeFileSync(path.join(DIR, 'walk.inc'), '        ld a,h\n        ld (bc),a\n        inc c\n        add hl,de\n'.repeat(48));
fs.writeFileSync(path.join(DIR, 'run.inc'), '        ld (de),a\n        inc e\n'.repeat(32));
fs.writeFileSync(path.join(DIR, 'faces.inc'), '; Made by tools/cantdo.js: can this face be seen, how much light, its sides\n' + facesOf.map((f, n) => {
  const sum = (o) => f.g ? `        ld hl,mat+${o}\n        xor a\n` + f.g.map((g, i) => `        ${g > 0 ? 'add a,' : 'sub '}(hl)\n${i < 2 ? '        inc l\n' : ''}`).join('') : `        ld a,(mat+${o + f.sq})\n${f.s < 0 ? '        neg\n' : ''}`;
  return sum(6) + `        or a\n        jp m,o_f${n}\n        cp ${f.g ? 26 : 13}\n        jp c,o_f${n}\n` + sum(9) + `        ld l,a\n        ld h,${f.g ? 'o_shtri' : 'o_shsq'}/256\n        ld c,(hl)\n        inc h\n        ld a,(hl)\n        ld (o_fill.mix+1),a\n        ld (o_fill.mix2+1),a\n        ld a,c\n        ld (o_c${n}+1),a\n        ld ix,&00FF\n`
    + f.v.map((k, i) => `        ld hl,(vtx+${k * 2})\n        ld de,(vtx+${f.v[(i + 1) % f.v.length] * 2})\n        call o_edge\n`).join('') + `o_c${n}:  ld c,0\n        call o_fill\no_f${n}:\n`;
}).join(''));
// The copy goes on in one breath, for to choose an address IRIS must not be disturbed, and then the sky would tremble.
// Of the four sprites at the corners only one tile is used. They share the empty ones: three tiles of nothing at most
const PLACE = [5, 9, 13, 0, 17, 21, 25, 29, 33, 37, 41, 45, 3, 49, 53, 57];
{
  const tile = Array(61).fill(null); PLACE.forEach((n, s) => { for (let q = 0; q < 4; q++) { const c = (s & 3) * 2 + (q & 1), r = (s >> 2) * 2 + (q >> 1), near = (v) => Math.max(0, v * 8 - 32, 24 - v * 8); if (Math.hypot(near(c), near(r)) < RAD * 1.045 + 0.5) { if (tile[n + q]) throw new Error('two in one tile'); tile[n + q] = [r, c]; } } });
  const from = tile.findIndex((t) => t), to = tile.findLastIndex((t) => t); if (from !== 2) throw new Error('first tile ' + from);
  let o = '; Made by tools/cantdo.js\n'; for (let t = from; t <= to; t++) o += tile[t] ? `        ld hl,BUF+${tile[t][0] * 256 + tile[t][1] * 4}\n` + Array.from({ length: 8 }, (_, y) => (y ? `        ld l,${y * 32 + tile[t][1] * 4}\n` : '') + '        outi\n'.repeat(4)).join('') : '        in a,(VDATA)\n'.repeat(32);
  fs.writeFileSync(path.join(DIR, 'copy.inc'), o); part('o_tiles', PLACE); console.log(`solid: ${tile.filter(Boolean).length} of 64 tiles, sides of at most ${steep}`);
}
equ('BUF', 0x3800); equ('OBJ', 256); equ('SHADOW', SHADOW);
// floor: wide squares, running to one point; the other floor is this one mirrored
const flo = (x, y) => { const w = 1.7 * (y + 1.5), c = Math.floor((x - 127.5) / w) & 1, fog = (13 - y) / 11; return fog > bay(x, y) ? 4 : c ? 3 : 2; };
// Ancoats by night: mills, chimneys and here and there somebody still at work
const roofs = Array(256).fill(20), lamps = new Set();
[[0, 34, 12, 0], [34, 22, 15, 1], [60, 40, 9, 0], [104, 24, 16, 1], [130, 46, 11, 0], [180, 28, 15, 1], [212, 44, 8, 0]].forEach(([x, w, h, saw], k) => { for (let i = 0; i < w; i++) roofs[x + i] = saw ? h - (i % 8 >> 1) : h; if (!saw) for (let wx = x + 3; wx < x + w - 3; wx += 5) for (let wy = h + 3; wy < 22; wy += 5) if ((wx * wx + wy * 3 + k) % 7 === 1) lamps.add(wx + ',' + wy).add(wx + 1 + ',' + wy).add(wx + ',' + (wy + 1)).add(wx + 1 + ',' + (wy + 1)); });
for (const [x, h] of [[24, 0], [88, 2], [150, 0], [168, 4], [246, 1]]) for (let i = 0; i < 4; i++) roofs[x + i] = h; for (const [x, h] of [[23, 0], [87, 2], [149, 0], [167, 4], [245, 1]]) { roofs[x] = roofs[x + 5] = Math.max(h, 8); }
const land = (x, y) => y < 24 ? (y < roofs[x] ? 0 : lamps.has(x + ',' + y) ? 13 : 1) : flo(x, y - 24);
const lnd = cut(land, 32, 11, 0), solV = new Vram(), moved = (e) => { const t = e & 511; return (t < LETS ? t : t - LETS + LETS + LETN) | (e & ~511); };
if (lnd.tiles.length + LETN > 256) throw new Error('solid: ' + lnd.tiles.length + ' tiles');
{ const blank = moved(lnd.map[0]); if (lnd.tiles[lnd.map[0] & 511].some((v) => v)) throw new Error('no empty sky');
  const m = [...Array(13 * 32).fill(blank), ...lnd.map.map(moved)]; for (let r = 0; r < 8; r++) for (let c = 0; c < 32; c++) m.push(m[(16 + r) * 32 + 31 - c] ^ 0x200);
  packed('z_floor', solV, 0, lnd.bytes.slice(0, LETS * 32));
  // the rest of the floor goes behind the letters; then the shadow, in four sizes
  const rest = lnd.bytes.slice(LETS * 32), sh = []; for (let k = 0; k < 4; k++) for (let q = 0; q < 4; q++) for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x += 2) { const dot = (i) => Math.hypot((q * 8 + i + 0.5 - 32) / (28 - k * 5), (y - 3.5) / (3.6 - k * 0.5)) < 1 && (k < 2 || (i + y) & 1) ? 1 : 0; sh.push(dot(x) << 4 | dot(x + 1)); }
  part('z_rest', solV.pack((LETS + LETN) * 32, rest)); part('z_stile', solV.pack(SHADOW * 32, sh)); part('z_smap', solV.pack(0x3000, mapBytes(m))); }
// where a row of squares begins, for each of the 48 steps
const floors = Array.from({ length: 48 }, (_, p) => { const l = []; for (let k = 7; k >= 1; k--) { const y = Math.round(66 / (k - p / 48) - 1.5); if (y < 63) l.push(127 + Math.max(2 + (7 - k), y)); } while (l.length < 8) l.push(255); return l; }).flat();
part('o_floor', floors);
const sunset = [[40, 0x01], [54, 0x02], [66, 0x12], [76, 0x22], [85, 0x21], [92, 0x31], [99, 0x35], [106, 0x34], [112, 0x38], [118, 0x3d], [125, 0x00]];
const ev = [[14, 0, 0x7d], [15, 6, 0], [31, 6, 0], [33, 0, 0x75], ...sunset.map(([l, c]) => [l, 16, c])]; part('o_sky', ev.flat()); equ('O_SKY', ev.length * 3); equ('O_HS', 5);
part('o_pots', [0x00, 0x11, 0x3b, 0x34, 0x10, 0x24, 0x39, 0x3e, 0x06, 0x0b, 0x2f, 0x3f, 0x3d, 0x38, 0x3f]);

// ---- the music, wherever there is room ----
const tune = require('./cantdo-music.js');
for (const [n, a] of [['m_a', tune.voices[0]], ['m_c', tune.voices[2]], ['m_bars', tune.bars], ['m_b', tune.voices[1]], ['m_song', tune.song]]) { if (n === 'm_bars') while (LOW.length & 15) LOW.push(0); if (LOW.length + a.length < 0x37c0) { equ(n, LOW.length); LOW.push(...a); } else part(n, a); }

function main() {
  fs.writeFileSync(path.join(DIR, 'data.inc'), inc);
  console.log(`tiles: plasma ${plasma.tiles.length}, towers ${tw.tiles.length} + ${LETN} letters, tunnel 256 + ${f8.length}, solid ${lnd.tiles.length}; packing saves ${saved} bytes`);
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) { const G = [0, 0x01, 0x06, 0x0b, 0x1b, 0x2f, 0x34, 0x38, 0x20, 0x31, 0x15, 0x2a, 0x3f, 0x3d, 0x38, 0x3f].map((c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85]); png(path.join(process.argv[pic + 1], 'el-tower.png'), 96 * 3, 256 * 3, (x, y) => G[tower(x / 3 | 0, y / 3 | 0)]); }
  const { image, written, symbols } = assemble(fs.readFileSync(path.join(DIR, 'demo.asm'), 'utf8'), { baseDir: DIR, fileName: 'demo.asm', fill: 0 });
  let end = 0xf000; while (!written[end - 1]) end--; if (written[0xf000]) throw new Error('the demo runs into its variables');
  const code = image.slice(ORG, end); fs.writeFileSync(path.join(DIR, 'demo.bin'), code);
  fs.writeFileSync(path.join(DIR, 'demo.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  console.log(`code and pictures ${code.length} bytes, up to &${end.toString(16)}`);
  fs.writeFileSync(path.join(DIR, 'tables.bin'), Buffer.from(LOW)); console.log(`tables ${LOW.length} bytes, up to &${LOW.length.toString(16)}`);
  if (process.argv.includes('--no-tape')) return;
  // The disc drive will not load below &4000, and uses the RAM behind the ROM up to &1DFF itself. So the tables bring a
  // few instructions along: the top goes behind the ROM, the rest waits in the video RAM until everything is loaded.
  const m = assemble(`        org &8780
        ld hl,&6E00
        ld de,&1E00
        ld bc,&1980
        ldir
        di
        xor a
        out (&11),a
        ld a,&40
        out (&11),a
        ld hl,&5000
        ld bc,&0010
        ld d,&1E
wait:   otir
        dec d
        jr nz,wait
        ei
        ret
`); let mEnd = 0x8780; while (m.written[mEnd]) mEnd++;
  const mover = Buffer.from(m.image.slice(0x8780, mEnd));
  const moved = Buffer.concat([Buffer.concat([Buffer.from(LOW), Buffer.alloc(0x3780)]).subarray(0, 0x3780), mover]);
  if (LOW.length > 0x3780) throw new Error('too many tables');
  console.log(`tape ${writeTape(OUT, DIR, "CAN'T", null, moved, ORG, [['DEMO', code, ORG]], 'TABLES').toFixed(0)} s`);
}
module.exports = { ORG };
if (require.main === module) main();
