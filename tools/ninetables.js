// Builds Nine Tables: draws the cards, the wheel, the dice, the room and the
// sea front, writes the music, compiles the rules (tables.pen, with penny.js),
// assembles tapes/ninetables/game.asm and makes the tape.
// Usage: node tools/ninetables.js [--pictures folder]
'use strict';
const fs = require('fs'), path = require('path');
const { assemble } = require('./asm.js'), { compile } = require('./penny.js'), K = require('./spaceattack.js');
const DIR = path.join(__dirname, '..', 'tapes', 'ninetables'), { png, glyph, dbs, near, BAYER, PAL } = K;
// . felt or night, k black, W white, r red, y yellow, o gold, b brown, s skin, g grey, d dark grey, u blue, n navy, G green, 1 2 3 light bulbs
const INK = '.kWryobsgdunG123', COL = [0x04, 0x00, 0x3f, 0x30, 0x3c, 0x38, 0x24, 0x39, 0x2a, 0x15, 0x07, 0x01, 0x08, 0x3e, 0x38, 0x14];
const RGB = (c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85];
class Sheet {
  constructor(w, h, c = '.') { this.w = w; this.h = h; this.p = Array.from({ length: h }, () => Array(w).fill(c)); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (c && c !== ' ' && x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y][x] = c; }
  box(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, typeof c === 'function' ? c(x, y) : c); return this; }
  disc(cx, cy, r, c, sy = 1) { for (let y = Math.floor(cy - r * sy); y <= cy + r * sy; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x - cx, (y - cy) / sy) <= r) this.set(x, y, typeof c === 'function' ? c(x, y) : c); return this; }
  line(x0, y0, x1, y1, c) { const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) this.set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); return this; }
  put(x, y, rows) { rows.forEach((r, j) => [...r].forEach((c, i) => c !== '.' && this.set(x + i, y + j, c))); return this; }
  text(x, y, t, c) { [...t].forEach((ch, i) => glyph(ch).forEach((b, j) => { for (let k = 0; k < 8; k++) if (b >> (7 - k) & 1) this.set(x + i * 8 + k, y + j, c); })); return this; }
  tile(tx, ty) { return Array.from({ length: 64 }, (_, i) => INK.indexOf(this.p[ty * 8 + (i >> 3)][tx * 8 + (i & 7)])); }
}
// ---- the four suits, large and small; a crown and an anchor ----
const BIG = {
  S: ['.......##.......', '......####......', '.....######.....', '....########....', '...##########...', '..############..', '.##############.', '################', '################', '################', '.######..######.', '..####.##.####..', '.......##.......', '......####......', '.....######.....'],
  H: ['..####....####..', '.######..######.', '################', '################', '################', '################', '.##############.', '.##############.', '..############..', '...##########...', '....########....', '.....######.....', '......####......', '.......##.......'],
  C: ['......####......', '.....######.....', '....########....', '....########....', '....########....', '.....######.....', '..####.##.####..', '.######..######.', '################', '################', '.######..######.', '..####.##.####..', '.......##.......', '......####......', '.....######.....'],
  D: ['.......##.......', '......####......', '.....######.....', '....########....', '...##########...', '..############..', '.##############.', '################', '.##############.', '..############..', '...##########...', '....########....', '.....######.....', '......####......', '.......##.......'],
  crown: ['.......rr.......', '.......rr.......', 'r.....oooo.....r', 'oo....o..o....oo', 'ooo...oooo...ooo', 'o.oo.oooooo.oo.o', 'oo.oooooooooo.oo', 'oooooooooooooooo', '.oooooooooooooo.', '.oooooooooooooo.', '.orroouuuuoorro.', '.orroouuuuoorro.', '.oooooooooooooo.', '.bbbbbbbbbbbbbb.'],
  anchor: ['......uuuu......', '.....uu..uu.....', '.....uu..uu.....', '......uuuu......', '.......uu.......', '...uuuuuuuuuu...', '...uuuuuuuuuu...', '.......uu.......', 'u......uu......u', 'uu.....uu.....uu', 'uuu....uu....uuu', 'uu.....uu.....uu', '.uuu...uu...uuu.', '..uuuuuuuuuuuu..', '....uuuuuuuu....', '.......uu.......'],
};
const tiny = { S: ['...#...', '..###..', '.#####.', '#######', '#######', '...#...', '..###..'], H: ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'], C: ['..###..', '..###..', '###.###', '#######', '###.###', '...#...', '..###..'], D: ['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'] };
const inked = (rows, c) => rows.map((r) => r.replace(/#/g, c)), SUITS = 'SHCD', suitInk = (s) => ('HD'.includes(s) ? 'r' : 'k');
// ---- the court: a fox, a duck and a hedgehog ----
const court = {
  J: (s) => { s.box(3, 0, 12, 1, 'u').box(1, 2, 14, 3, 'u').set(13, 0, 'y'); s.set(12, 1, 'y'); s.box(2, 4, 4, 6, 'o').box(11, 4, 13, 6, 'o'); s.box(3, 6, 12, 10, 'o').box(4, 11, 11, 12, 'W').box(6, 13, 9, 14, 'W').box(7, 14, 8, 15, 'k'); s.box(5, 8, 5, 9, 'k').box(10, 8, 10, 9, 'k'); s.box(2, 16, 13, 23, 'u').box(6, 16, 9, 23, 'y'); s.set(7, 18, 'r'); s.set(8, 21, 'r'); },
  Q: (s) => { for (const x of [4, 7, 8, 11]) s.box(x, 0, x, 1, 'o'); s.box(4, 2, 11, 3, 'o').set(6, 3, 'r'); s.set(9, 3, 'r'); s.disc(7.5, 8, 4.8, 'W'); s.box(3, 5, 3, 12, 'g'); s.box(5, 7, 5, 8, 'k').box(10, 7, 10, 8, 'k'); s.box(4, 10, 11, 11, 'o').box(5, 12, 10, 12, 'b'); s.box(6, 13, 9, 15, 'W'); s.box(2, 16, 13, 23, 'r').box(5, 15, 10, 16, 'y').box(7, 17, 8, 23, 'y'); },
  K: (s) => { for (const x of [3, 7, 8, 12]) s.box(x, 0, x, 1, 'o'); s.box(3, 2, 12, 3, 'o').set(5, 3, 'u'); s.set(10, 3, 'u'); for (let i = 0; i < 9; i++) { s.line(3, 4 + i, 0 + (i & 1), 5 + i, 'b'); s.line(12, 4 + i, 15 - (i & 1), 5 + i, 'b'); } s.box(3, 4, 12, 5, 'b').box(4, 6, 11, 13, 's'); s.box(5, 8, 5, 9, 'k').box(10, 8, 10, 9, 'k').box(7, 11, 8, 12, 'k'); s.set(6, 14, 's'); s.set(9, 14, 's'); s.box(2, 15, 13, 23, 'b').box(5, 15, 10, 16, 'W').box(6, 17, 9, 23, 'o'); s.set(7, 19, 'r'); s.set(8, 19, 'r'); },
};
const blankCard = (h = 40) => { const s = new Sheet(32, h, 'W'); s.box(0, 0, 31, 0, 'g').box(0, h - 1, 31, h - 1, 'g').box(0, 0, 0, h - 1, 'g').box(31, 0, 31, h - 1, 'g'); for (const [x, y] of [[0, 0], [31, 0], [0, h - 1], [31, h - 1]]) s.p[y][x] = '.'; return s; };
function cardOf(c) {
  const s = blankCard(), r = c % 13, u = SUITS[Math.floor(c / 13)], ink = suitInk(u), name = '23456789TJQKA'[r], q = new Sheet(8, 16, ' ');
  if (name === 'T') { q.box(1, 1, 2, 7, ink); q.box(4, 1, 7, 7, ink).box(5, 2, 6, 6, 'W'); } else glyph(name).forEach((b, j) => { for (let k = 0; k < 7; k++) if (b >> (7 - k) & 1) q.set(1 + k, 1 + j, ink); });
  q.put(1, 9, inked(tiny[u], ink)); q.p.forEach((row, y) => row.forEach((k, x) => { if (k !== ' ') { s.set(x, y, k); s.set(31 - x, 39 - y, k); } }));
  if (court[name]) { const p = new Sheet(16, 24, 'W'); court[name](p); s.put(8, 8, p.p.map((x) => x.join(''))); } else s.put(8, 12, inked(BIG[u], ink)); return s;
}
const back = () => { const s = blankCard(); s.box(2, 2, 29, 37, (x, y) => (x === 2 || y === 2 || x === 29 || y === 37 ? 'r' : ((x + y) % 8 === 0 || (x - y + 40) % 8 === 0) ? 'W' : 'r')); return s; };
const die = (n) => { const s = new Sheet(32, 32); s.box(1, 1, 30, 30, 'W'); s.box(1, 30, 30, 30, 'g').box(30, 1, 30, 30, 'g'); const dot = (x, y) => s.disc(x * 8 - 0.5, y * 8 - 0.5, 3.2, n === 1 ? 'r' : 'k'); if (n & 1) dot(2, 2); if (n > 1) { dot(1, 1); dot(3, 3); } if (n > 3) { dot(3, 1); dot(1, 3); } if (n === 6) { dot(1, 2); dot(3, 2); } return s; };
const SYM = ['crown', 'anchor', 'S', 'H', 'C', 'D'], sym = (n) => (n.length > 1 ? BIG[n] : inked(BIG[n], suitInk(n)));
const cdie = (n) => { const s = new Sheet(32, 32); s.box(1, 1, 30, 30, 'W').box(1, 30, 30, 30, 'g').box(30, 1, 30, 30, 'g'); return s.put(8, 8, sym(n)); };
const square = (n) => blankCard().put(8, 12, sym(n));
// ---- the wheel ----
const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], REDS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
function wheel() {
  const s = new Sheet(80, 80); for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) { const dx = x - 39.5, dy = y - 39.5, r = Math.hypot(dx, dy), a = (Math.atan2(dx, -dy) / 2 / Math.PI + 1) % 1, p = Math.round(a * 37) % 37, n = WHEEL[p];
    let c = null; if (r < 39.8) c = r > 38.3 ? 'o' : 'b'; if (r < 33) c = 'o'; if (r < 32) c = n === 0 ? 'G' : REDS.includes(n) ? 'r' : 'k'; if (r < 22) c = 'o'; if (r < 21) c = 'b'; if (r < 14) c = 'o'; if (r < 13) c = 'b'; const w = Math.min(Math.abs(dx), Math.abs(dy)); if (r < 18 && w < 1.6) c = 'y'; if (r < 5) c = 'y'; if (r < 2.5) c = 'W'; s.set(x, y, c); } return s;
}
const NUMBG = (n) => (n === 0 ? 'G' : REDS.includes(n) ? 'r' : 'k');
function grid() {
  const s = new Sheet(28 * 8, 48); s.box(0, 0, 15, 47, 'G').text(4, 12, '0', 'W');
  for (let n = 1; n < 37; n++) { const x = 16 + Math.floor((n - 1) / 3) * 16, y = 32 - (n - 1) % 3 * 16; s.box(x, y, x + 15, y + 15, NUMBG(n)); s.text(n < 10 ? x + 8 : x, y, String(n), 'W'); s.box(x, y + 15, x + 15, y + 15, 'o').box(x, y + 8, x, y + 14, 'o'); }
  for (let r = 0; r < 3; r++) s.text(208, r * 16, '2:', 'y'), s.text(216, r * 16 + 8, '1', 'y'); return s;
}
const chip = (bg) => { const s = new Sheet(8, 8, bg); s.disc(3.5, 3.5, 3.6, (x, y) => ((x + y) % 3 === 0 ? 'W' : 'u')); s.disc(3.5, 3.5, 1.5, 'y'); return s; };
// ---- small things ----
const arrow = (d) => new Sheet(8, 8).put(0, 0, d ? ['........', '...yy...', '...yy...', '.yyyyyy.', '..yyyy..', '...yy...', '........'] : ['.y......', '.yyy....', '.yyyyy..', '.yyyyyy.', '.yyyyy..', '.yyy....', '.y......']);
const bulb = (n) => { const s = new Sheet(8, 8); s.disc(3.5, 3.5, 2.7, String(n)); s.set(2, 2, 'W'); return s; };
const fly = () => { const s = new Sheet(16, 16); s.box(0, 0, 15, 15, 'W').box(1, 1, 14, 14, (x, y) => ((x + y) % 4 === 0 || (x - y + 16) % 4 === 0 ? 'W' : 'r')); return s; };
const ballS = () => { const s = new Sheet(16, 16); s.disc(7.5, 7.5, 2.6, 'W'); s.set(9, 9, 'g'); s.set(8, 9, 'g'); return s; };
const hand = () => new Sheet(16, 16).put(0, 0, ['..kk............', '.kWWk...........', '.kWWk...........', '.kWWkkk.........', '.kWWWWWkk.......', '.kWWWWWWWkk.....', 'kkWWWWWWWWWk....', 'kWWWWWWWWWWk....', 'kWWWWWWWWWWk....', '.kWWWWWWWWWk....', '..kWWWWWWWk.....', '...kWWWWWWk.....', '...kuuuuuuk.....', '...kuuuuuuk.....', '....kkkkkk......']);
// ---- the nine signs in the room ----
const mini = (s, x, y, r, u) => { const c = suitInk(u); s.box(x, y, x + 14, y + 21, 'g').box(x + 1, y + 1, x + 13, y + 20, 'W'); s.text(x + 1, y + 2, r, c).put(x + 5, y + 12, inked(tiny[u], c)); };
const icon = {
  0: (s) => { mini(s, 3, 1, 'A', 'S'); mini(s, 19, 1, 'K', 'H'); }, 1: (s) => { mini(s, 2, 1, 'J', 'C'); mini(s, 11, 1, 'A', 'S'); s.disc(33, 16, 5.5, 'k'); s.disc(33, 16, 4, 'y'); },
  2: (s) => { s.disc(19.5, 11.5, 11.6, 'o'); for (let i = 0; i < 700; i++) { const a = i / 700 * 2 * Math.PI, k = Math.floor(i / 50) & 1; s.line(19.5 + 6 * Math.cos(a), 11.5 + 6 * Math.sin(a), 19.5 + 10 * Math.cos(a), 11.5 + 10 * Math.sin(a), k ? 'r' : 'k'); } s.disc(19.5, 11.5, 5, 'b'); s.disc(19.5, 11.5, 2, 'y'); s.disc(27, 7, 1.6, 'W'); },
  3: (s) => { s.text(4, 3, '9', 'y').text(13, 8, '9', 'W').text(22, 3, '9', 'y'); s.box(3, 19, 32, 20, 'o'); }, 4: (s) => { for (const [x, y, n] of [[3, 7, 5], [21, 2, 2]]) { s.box(x, y, x + 14, y + 14, 'W'); s.disc(x + 3, y + 3, 1.6, 'k'); s.disc(x + 11, y + 11, 1.6, 'k'); if (n === 5) { s.disc(x + 7, y + 7, 1.6, 'k'); s.disc(x + 11, y + 3, 1.6, 'k'); s.disc(x + 3, y + 11, 1.6, 'k'); } } },
  5: (s) => [...'TJQKA'].forEach((r, i) => { s.box(i * 6 + 2, 2, i * 6 + 13, 21, 'g').box(i * 6 + 3, 3, i * 6 + 12, 20, 'W'); if (i === 4) s.text(29, 5, 'A', 'r').put(29, 13, inked(tiny.H, 'r')); else s.box(i * 6 + 5, 6, i * 6 + 6, 15, 'r'); }),
  6: (s) => { s.put(8, 1, ['.....bbbbbbb......', '....bbbbbbbbb.....', '....bbbbbbbbb.....', '....bbbbbbbbb.....', '....bbbbbbbbb.....', '....rrrrrrrrr.....', 'bb..rrrrrrrrr..bb.', 'bbbbbbbbbbbbbbbbb.', '.bbbbbbbbbbbbbbb..', '...bbbbbbbbbbb....']); s.box(6, 14, 30, 21, 'G').box(6, 14, 30, 14, 'o').disc(12, 18, 2, 'r'); s.disc(18, 18, 2, 'u'); s.disc(24, 18, 2, 'y'); },
  7: (s) => { [...SUITS].forEach((u, i) => { s.box(i * 9 + 1, 3, i * 9 + 9, 20, 'W'); s.put(i * 9 + 2, 8, inked(tiny[u], suitInk(u))); }); }, 8: (s) => { s.put(2, 5, BIG.crown).put(21, 4, BIG.anchor.map((r) => r.replace(/u/g, 'W'))); },
};
const frame = () => { const s = new Sheet(88, 56), b = [1, 2, 3].map(bulb); let k = 0; const at = (x, y) => s.put(x * 8, y * 8, b[k++ % 3].p.map((r) => r.join(''))); for (let x = 0; x < 11; x++) at(x, 0); for (let y = 1; y < 7; y++) at(10, y); for (let x = 9; x >= 0; x--) at(x, 6); for (let y = 5; y > 0; y--) at(0, y); return s; };
const tea = () => { const s = new Sheet(64, 48); s.disc(31, 40, 27, 'W', 0.2); s.disc(31, 41, 17, 'g', 0.15); s.disc(50, 25, 8, 'W'); s.disc(50, 25, 4.5, '.'); s.box(12, 16, 50, 24, 'W'); s.disc(31, 24, 19.5, (x, y) => (y >= 24 ? (x > 44 ? 'g' : 'W') : null), 0.85); s.disc(31, 16, 19.5, 'W', 0.22); s.disc(31, 16, 17, 'b', 0.16); s.box(13, 27, 49, 28, 'r'); for (const x of [22, 31, 40]) for (let y = 1; y < 11; y++) s.set(x + 2 * Math.sin(y / 1.8 + x), y, 'g'); return s; };
// ---- the title: the sea front at night, with the name in light bulbs ----
const LET = { N: ['#..#', '##.#', '##.#', '#.##', '#.##', '#..#'], I: ['###.', '.#..', '.#..', '.#..', '.#..', '###.'], E: ['####', '#...', '###.', '#...', '#...', '####'], T: ['####', '.#..', '.#..', '.#..', '.#..', '.#..'], A: ['.##.', '#..#', '#..#', '####', '#..#', '#..#'], B: ['###.', '#..#', '###.', '#..#', '#..#', '###.'], L: ['#...', '#...', '#...', '#...', '#...', '####'], S: ['.###', '#...', '.##.', '...#', '...#', '###.'] };
function title() {
  const s = new Sheet(256, 152), b = [1, 2, 3].map((n) => bulb(n).p.map((r) => r.join(''))); let q = 7; const rnd = (n) => { q = (q * 1103515245 + 12345) & 0x7fffffff; return (q >>> 8) % n; };
  for (let i = 0; i < 26; i++) s.set(rnd(32) * 8 + 3, rnd(14) * 8 + 5, i & 1 ? 'g' : 'W');
  const word = (t, x0, y0) => [...t].forEach((c, i) => LET[c].forEach((r, y) => [...r].forEach((d, x) => { if (d === '#') { s.box((x0 + i * 5 + x) * 8, (y0 + y) * 8, (x0 + i * 5 + x) * 8 + 7, (y0 + y) * 8 + 7, '.'); s.put((x0 + i * 5 + x) * 8, (y0 + y) * 8, b[(x + y + i) % 3]); } }))); word('NINE', 6, 1); word('TABLES', 1, 8);
  // the pier: a deck on legs, a hall with a dome, lamps, and all of it in the water
  const lamp = (x) => { s.box(x + 3, 116, x + 3, 127, 'd'); s.disc(x + 3.5, 114.5, 2.2, String(1 + (x >> 3) % 3)); }; for (let x = 0; x < 256; x += 16) if (x < 88 || x > 160) lamp(x);
  s.box(96, 114, 159, 127, (x, y) => (x % 8 > 1 && x % 8 < 6 && y > 117 && y < 125 ? 'y' : 'b')); s.box(94, 113, 161, 113, 'o'); s.disc(127.5, 113, 9, (x, y) => (y < 113 ? 'u' : null)); s.box(127, 104, 128, 106, 'o'); s.box(0, 128, 255, 129, 'o').box(0, 130, 255, 131, 'b'); for (let x = 0; x < 256; x += 16) { s.box(x + 6, 132, x + 8, 141, 'b'); s.line(x + 8, 132, x + 15, 137, 'd'); s.line(x + 6, 132, x, 137, 'd'); }
  for (let y = 142; y < 152; y++) for (let x = 0; x < 256; x++) s.set(x, y, (x * 3 + y * 5) % 16 < 4 && y % 3 === 0 ? (x % 16 < 8 ? '12'[(x >> 4) & 1] : 'u') : y === 142 ? 'u' : 'k'); return s;
}

// ===========================================================================
//  Pictures become tiles; the same tile, also turned round, is kept only once
// ===========================================================================
function draw() {
  const base = [], pics = [], names = {}, sets = []; let list = base, seen = new Map();
  const flips = (t) => { const o = [t.join()]; for (const f of [1, 2, 3]) o.push(t.map((_, i) => { const x = i & 7, y = i >> 3; return t[(f & 2 ? 7 - y : y) * 8 + (f & 1 ? 7 - x : x)]; }).join()); return o; };
  let first = 0; const tile = (t, force) => { const f = flips(t); if (!force) for (let i = 0; i < 4; i++) { const n = seen.get(f[i]); if (n !== undefined) return n | i << 9; } const n = first + list.length; list.push(t); if (!seen.has(f[0])) seen.set(f[0], n); return n; };
  const pic = (name, s, holes) => { if (name && names[name] === undefined) names[name] = pics.length; const w = []; for (let y = 0; y < s.h >> 3; y++) for (let x = 0; x < s.w >> 3; x++) { const t = s.tile(x, y); w.push(holes && !t.some(Boolean) ? 0xffff : tile(t)); } pics.push([s.w >> 3, s.h >> 3, w]); };
  const one = (name, s) => { names[name] = first + list.length; for (let y = 0; y < s.h >> 3; y++) for (let x = 0; x < s.w >> 3; x++) tile(s.tile(x, y), true); };
  tile(Array(64).fill(0)); names.T_FONT = list.length; for (const c of 'Wy') for (let i = 0; i < 64; i++) { const ch = String.fromCharCode(32 + i), s = new Sheet(8, 8); if (ch === '#') s.put(0, 0, ['..####..', '.##..##.', '.##.....', '#####...', '.##.....', '.##.....', '#######.'].map((r) => r.replace(/#/g, c))); else s.text(0, 0, ch, c); tile(s.tile(0, 0), true); }
  for (let c = 0; c < 52; c++) pic('P_CARD', cardOf(c)); pic('P_BACK', back()); for (let n = 1; n < 7; n++) pic('P_DIE', die(n)); for (const n of SYM) pic('P_CDIE', cdie(n)); for (const n of SYM) pic('P_SYM', square(n));
  one('T_ARROW', arrow(0)); one('T_ARROWD', arrow(1)); one('T_BAR', bulb(1)); one('T_FLY', fly()); one('T_BALL', ballS()); one('T_HAND', hand()); const common = new Map(seen); sets.push([0, base]);
  const more = (name, f) => { list = []; first = base.length; seen = new Map(common); names[name] = sets.length; f(); sets.push([first, list]); if (first + list.length > 448) throw new Error(name + ' has too many tiles: ' + (first + list.length)); };
  more('S_WHEEL', () => { pic('P_WHEEL', wheel()); pic('P_GRID', grid()); one('T_CHIPG', chip('.')); one('T_CHIPR', chip('r')); one('T_CHIPB', chip('k')); });
  more('S_ROOM', () => { for (let i = 0; i < 9; i++) { const s = new Sheet(40, 24); icon[i](s); pic('P_ICON', s); } pic('P_FRAME', frame(), true); pic('P_TEA', tea()); }); more('S_TITLE', () => pic('P_TITLE', title()));
  return { sets, pics, names };
}
function pack(bytes) { // 1-127 bytes as they are, 128+n: n+2 bytes from so far back, 0 the end
  const out = [], heads = new Map(); let lit = -1, i = 0; const learn = (p) => { const k = bytes[p] << 16 | bytes[p + 1] << 8 | bytes[p + 2]; if (!heads.has(k)) heads.set(k, []); heads.get(k).push(p); };
  while (i < bytes.length) { let best = 0, from = 0; for (const p of (heads.get(bytes[i] << 16 | bytes[i + 1] << 8 | bytes[i + 2]) || []).slice(-400)) { let l = 0; while (l < 129 && i + l < bytes.length && bytes[i + l] === bytes[p + l]) l++; if (l > best) { best = l; from = i - p; } } const n = best > 3 ? best : 1; if (best > 3) { out.push(128 + best - 2, from & 255, from >> 8); lit = -1; } else { if (lit < 0 || out[lit] === 127) { lit = out.length; out.push(0); } out[lit]++; out.push(bytes[i]); } for (let k = 0; k < n; k++) learn(i++); } return [...out, 0];
}
// ===========================================================================
//  Music of our own: a swing for the front door and something slow for the room.
//  Twelve steps to the bar, three to the beat.
// ===========================================================================
const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }, per = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return Math.round(109375 / (440 * 2 ** ((NOTE[m[1]] - 9 + (+m[2] - 4) * 12) / 12))); };
const CH = { F: 'F A C D', D7: 'F# A C D', Gm: 'G A# D F', C7: 'E G A# C', F7: 'F A C D#', Bb: 'A# D F G', Bbm: 'A# C# F G', A7: 'G A C# E', G7: 'F G B D', Dm: 'D F A C', C: 'E G B C', Fm: 'F G# C D#', Bb7: 'F G# A# D', Eb: 'D# G A# D', Ab: 'D# G G# C' }, ROOT = { F: 'F', D7: 'D', Gm: 'G', C7: 'C', F7: 'F', Bb: 'A#', Bbm: 'A#', A7: 'A', G7: 'G', Dm: 'D', C: 'C', Fm: 'F', Bb7: 'A#', Eb: 'D#', Ab: 'G#' };
const A1 = 'C5 2 A4 1 F4 3 - 3 A4 2 C5 1|D5 3 C5 2 A4 1 F#4 3 - 3|A#4 2 G4 1 D4 3 - 3 G4 2 A#4 1|C5 2 C5 1 A#4 3 G4 2 E4 1 C4 3|C5 2 A4 1 F4 3 - 2 F4 1 A4 2 C5 1|D5 2 D#5 1 D5 2 C5 1 A4 3 F#4 3|G4 2 A#4 1 D5 3 C5 2 A#4 1 G4 3|E4 2 G4 1 F4 6 - 3';
const B1 = 'F5 3 D#5 2 C5 1 A4 6|D5 2 C5 1 A#4 3 F4 6|C#5 3 A#4 2 F4 1 C#5 6|C5 2 A4 1 C5 3 - 6|C#5 3 E5 2 C#5 1 A4 6|D5 2 C5 1 A4 3 F#4 6|B4 3 D5 2 B4 1 G4 3 F4 3|E4 2 G4 1 A#4 2 C5 1 E5 3 C5 3';
const SLOW = 'F4 6 A4 3 C5 3|B4 9 - 3|E5 6 D5 3 B4 3|C#5 9 - 3|A4 3 C5 3 F5 6|D5 3 B4 3 G4 6|E4 12|- 6 G4 3 C5 3|D#5 6 C5 3 G#4 3|A#4 9 - 3|G4 6 A#4 3 D#5 3|C5 9 - 3|A4 6 F4 3 D4 3|F4 6 B4 6|C5 9 - 3|- 12';
const cA = 'F D7 Gm C7 F D7 Gm C7', SONGS = [[7, [A1, B1, A1].join('|'), `${cA} F7 Bb Bbm F A7 D7 G7 C7 ${cA}`], [10, SLOW, 'Dm G7 C A7 Dm G7 C C Fm Bb7 Eb Ab Dm G7 C A7']];
function song([step, mel, chords]) {
  const bars = mel.split('|'), ch = chords.split(' '); if (bars.length !== ch.length) throw new Error('bars and chords'); const M = [], S = [], B = [], up = (r, o) => r + o;
  bars.forEach((b, i) => { const w = b.split(' '); let n = 0; for (let k = 0; k < w.length; k += 2) { n += +w[k + 1]; M.push([w[k + 1] * step, w[k] === '-' ? 0 : per(w[k])]); } if (n !== 12) throw new Error('bar ' + i + ': ' + b);
    const t = CH[ch[i]].split(' '), stab = (steps) => { let left = steps * step; for (let k = 0; k < 6; k++) { S.push([3, per(t[k % 4] + (NOTE[t[k % 4]] < 4 ? 4 : 3))]); left -= 3; } S.push([left, 0]); }; stab(5); stab(4); stab(3);
    const r = NOTE[ROOT[ch[i]]], nx = NOTE[ROOT[ch[(i + 1) % ch.length]]], third = /m$/.test(ch[i]) ? 3 : 4, nm = (x) => Object.keys(NOTE)[(x + 24) % 12] + (2 + Math.floor((x + 24) / 12) - 2); for (const x of [r, r + third, r + 7, nx + (nx > r ? -1 : 1)]) B.push([3 * step, per(nm(x))]); });
  return [step, M, S, B];
}
const f = (n, g) => Array.from({ length: n }, (_, i) => g(i)), arp = (notes, n) => f(n, (i) => [per(notes[Math.min(notes.length - 1, i >> 2)]), Math.max(0, 13 - (i >> 2)), 0]);
const NOISES = [f(5, (i) => [0, 11 - i * 2, 4 + i * 3]), f(6, (i) => [i < 3 ? 90 : 70, 11 - i * 2, 0]), arp(['F4', 'A4', 'C5', 'F5'], 26), f(26, (i) => [600 + i * 16, 10 - (i >> 2), 0]), f(3, (i) => [0, 12 - i * 3, 2 + i * 4]), f(2, (i) => [60, 9 - i * 5, 0]), f(3, (i) => [240, 7 - i * 2, 0]), arp(['C5', 'E5', 'G5', 'C5', 'E5', 'G5', 'C6', 'G5', 'C6'], 44)];

function build() {
  const d = draw(), path2 = []; for (const r of [36, 27]) for (let i = 0; i < 37; i++) { const a = i / 37 * 2 * Math.PI; path2.push(Math.round(47.5 + r * Math.sin(a) - 7.5), Math.round(47.5 - r * Math.cos(a) - 7.5)); }
  const src = `byte bpath[] = { ${path2.join(', ')} };\n`.replace(/\n/g, ' ') + fs.readFileSync(path.join(DIR, 'tables.pen'), 'utf8'), R = compile(src, { consts: d.names, vars: 0xf080 }); if (R.end > 0xfd00) throw new Error('too many variables');
  for (const s of R.strings) if (s.length > 32) throw new Error('too long for the screen: ' + s); fs.writeFileSync(path.join(DIR, 'rules.inc'), '; Made by tools/penny.js from tables.pen. Do not edit.\n' + R.asm);
  let inc = '; Made by tools/ninetables.js. Do not edit.\n'; const sect = (n, b, w = 24) => { inc += `${n}:\n${dbs(b, w)}\n`; }; const rom = fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.sym'), 'utf8'); inc += `KB_SCAN equ &${/^([0-9A-F]{4}) kb_scan$/m.exec(rom)[1]}\nT_FONT equ ${d.names.T_FONT}\n`;
  const sizes = {}; inc += 'sets:   dw ' + d.sets.map((_, i) => 'set' + i).join(',') + '\n'; d.sets.forEach(([at, t], i) => { const b = t.flatMap((q) => Array.from({ length: 32 }, (_, k) => q[k * 2] << 4 | q[k * 2 + 1])), p = pack(b); sizes['set' + i] = [t.length, p.length]; inc += `set${i}:   dw ${at * 32},${b.length}\n`; inc += dbs(p, 32) + '\n'; });
  inc += 'pictures:\n' + d.pics.map((_, i) => '        dw pic' + i).join('\n') + '\n'; d.pics.forEach(([w, h, m], i) => sect('pic' + i, [w, h, ...m.flatMap((x) => [x & 255, x >> 8])], 32));
  const T = SONGS.map(song); inc += 'tunes:\n' + T.map((t, i) => `        dw ${t[0]},t${i}a,t${i}b,t${i}c`).join('\n') + '\n'; T.forEach((t, i) => 'abc'.split('').forEach((c, j) => { sect(`t${i}${c}`, [...t[j + 1].flatMap(([n, p]) => [n, p & 255, p >> 8]), 0], 24); inc += `        dw t${i}${c}\n`; }));
  inc += 'noises:\n' + NOISES.map((_, i) => '        dw x' + i).join('\n') + '\n'; NOISES.forEach((n, i) => sect('x' + i, [...n.flatMap(([p, v, h]) => [p >> 8, p & 255, v, h]), 255])); fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc);
  const asm = fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8').replace(/^ +PALETTE$/m, '        db ' + COL.map((c, i) => `${16 + i},${c}`).join(', ')); const { image, symbols } = assemble(asm, { baseDir: DIR, fileName: 'game.asm', fill: 0 }), end = symbols.get('codeend'); return { code: image.slice(0x5000, end), end, symbols, sizes, d };
}
// ---- the loading screen: a fan of cards over the pier ----
function painting() {
  const px = new Uint8Array(128 * 192), set = (a, y, c) => { if (a < 0 || y < 0 || a > 127 || y > 191) return; const t = (BAYER[(y & 3) * 4 + (a & 3)] / 16 - 0.47) * 60; px[y * 128 + a] = near(c[0] + t, c[1] + t, c[2] + t); };
  for (let y = 0; y < 168; y++) for (let a = 0; a < 128; a++) { const g = y / 168; set(a, y, y < 132 ? [10 + 60 * g * g, 8, 40 + 90 * g] : [10, 14, 50 + ((a + y * 5) % 9 < 3 ? 60 : 0)]); }
  const lights = [[255, 220, 90], [255, 90, 150], [90, 220, 255]]; for (let a = 0; a < 128; a++) { for (let y = 124; y < 128; y++) set(a, y, [140, 80, 40]); if (a % 8 === 3) { for (let y = 112; y < 140; y++) set(a, y, [80, 60, 60]); const c = lights[(a >> 3) % 3]; for (let y = 107; y < 113; y++) for (let x = a - 1; x < a + 2; x++) set(x, y, c); for (let y = 140; y < 166; y += 2) if ((y * 7 + a) % 5 < 3) { set(a + (y % 4 ? 0 : 1), y, c); set(a - 1, y, c); } } }
  const fan = [[9 + 0, -0.5], [12, -0.17], [38, 0.17], [51, 0.5]].map(([c, a], i) => [cardOf([9, 23, 37, 12][i]), a]); for (const [s, a] of fan) for (let y = 20; y < 165; y++) for (let x = 0; x < 128; x++) { const X = x * 2 - 128, Y = y - 190, u = (X * Math.cos(a) + Y * Math.sin(a)) / 2.15 + 16, v = (-X * Math.sin(a) + Y * Math.cos(a)) / 2.15 + 71; if (u >= 0 && v >= 0 && u < 32 && v < 40) { const c = s.p[Math.floor(v)][Math.floor(u)]; if (c !== '.') set(x, y, c === 'g' ? [90, 90, 100] : RGB(COL[INK.indexOf(c)])); } }
  const name = 'NINE TABLES'; let x = 5; for (const ch of name) { if (ch === ' ') { x += 5; continue; } LET[ch].forEach((r, j) => [...r].forEach((q, i) => { if (q === '#') for (let b = 0; b < 3; b++) for (let e = 0; e < 2; e++) set(x + i * 2.5 + e | 0, 4 + j * 4 + b, lights[(i + j) % 3]); })); x += 11.3; } return px;
}
function main() {
  const b = build(); if (b.end > 0xf000) throw new Error('too long: up to &' + b.end.toString(16)); fs.writeFileSync(path.join(DIR, 'game.bin'), b.code); fs.writeFileSync(path.join(DIR, 'game.sym'), [...b.symbols].filter(([, v]) => typeof v === 'number').sort((x, y) => x[1] - y[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const px = painting(), vram = new Uint8Array(12288); for (let i = 0; i < px.length; i += 2) vram[i >> 1] = px[i] << 4 | px[i + 1]; const pic = process.argv.indexOf('--pictures'); if (pic > 0) png(path.join(process.argv[pic + 1], 'nt-loading.png'), 512, 384, (x, y) => PAL[px[(y >> 1) * 128 + (x >> 2)]]);
  const t = K.writeTape(path.join(DIR, '..', 'ninetables'), DIR, 'NINE TABLES', vram, b.code, 0x5000); console.log(`${b.code.length} bytes, up to &${b.end.toString(16).toUpperCase()}; ${JSON.stringify(b.sizes)}; tape ${t.toFixed(0)} s`);
}
module.exports = { build, Sheet, pack, per, RGB, f, arp };
if (require.main === module) main();
