// Builds Night Shift: draws the machines, the mill and the loading screen,
// works out the sounds and the music, assembles tapes/nightshift/game.asm and
// puts it all on one tape (tapes/nightshift.atb and .wav).
// Usage: node tools/nightshift.js [--pictures folder]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const { png, writeTape, glyph, tileOf, PAL, BAYER, near, per, tone, hiss, fade, dbs } = require('./spaceattack.js');
const OUT = path.join(__dirname, '..', 'tapes', 'nightshift'), DIR = OUT, ORG = 0x6000;

// ---------------------------------------------------------------------------
//  Colours. b brick, d iron, n the night in the windows, k dark wood, W white,
//  y yellow, o orange, r red, t light wood, w wood, g green, c cyan, p pink,
//  s steel, f the one that flickers
// ---------------------------------------------------------------------------
const INK = '.bdnkWyortwgcpsf';
const POTS = [0x00, 0x10, 0x15, 0x01, 0x14, 0x3f, 0x3d, 0x38, 0x34, 0x39, 0x24, 0x1d, 0x1f, 0x37, 0x2a, 0x3c];
const ink = (ch) => { const i = INK.indexOf(ch); if (i < 0) throw new Error('no such ink: ' + ch); return i; };
const RGB = POTS.map((c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85]);
let seed = 1985; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; };

// ---- a sheet of paper to draw on ----
class Sheet {
  constructor(w, h) { this.w = w; this.h = h; this.p = Array.from({ length: h }, () => Array(w).fill('.')); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y][x] = c; }
  get(x, y) { return (this.p[y] || '')[x] || '.'; }
  box(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, typeof c === 'function' ? c(x, y) : c); return this; }
  disc(cx, cy, r, c, sy = 1) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot(x - cx, (y - cy) / sy); if (d <= r) this.set(x, y, typeof c === 'function' ? c(d / r, Math.atan2((y - cy) / sy, x - cx), x, y) : c); } return this; }
  line(x0, y0, x1, y1, c, w = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) * 2 || 1; for (let i = 0; i <= n; i++) for (let k = 0; k < w; k++) this.set(x0 + (x1 - x0) * i / n + k, y0 + (y1 - y0) * i / n, c); return this; }
  rows() { return this.p.map((r) => r.join('')); }
  tile(tx, ty) { return tileOf((x, y) => ink(this.get(tx * 8 + x, ty * 8 + y))); }
}
const centre = (rows) => { const w = Math.max(...rows.map((r) => r.length)), l = (16 - w) >> 1, t = (16 - rows.length) >> 1; return Array.from({ length: 16 }, (_, y) => ('.'.repeat(l) + (rows[y - t] || '')).padEnd(16, '.')); };

// ---------------------------------------------------------------------------
//  Sprites
// ---------------------------------------------------------------------------
const SHIP = ['......W......', '.....sWs.....', '.....sWs.....', '....wtttw....', '....wtttw....', '...wttttww...'.replace('ttttww', 'tttttw').slice(0, 13), '...wtdddtw...', '...wtrrrtw...', '...wtWWWtw...', '.W.wtrrrtw.W.', '.s.wtWWWtw.s.', 'sWswtrrrtwsWs', 'sWswtdddtwsWs', '.s..wtttw..s.', '.....sss.....', '.....fff.....'];
const flame = (r) => r.map((l, i) => (i === 15 ? '......f......' : l));
const lean = (r) => r.map((l, y) => { const k = y < 5 ? 1 : 0; return ('.'.repeat(k) + l).slice(0, 13); });
function bobbin(f, a, b, eyes) {
  const s = new Sheet(13, 14);
  s.box(1, 0, 11, 2, (x, y) => (y === 1 ? 't' : 'w')).box(1, 11, 11, 13, (x, y) => (y === 12 ? 't' : 'w'));
  s.box(2, 3, 10, 10, (x, y) => ((x + y + f * 2) % 6 < 3 ? a : b));
  s.box(5, 0, 7, 0, 'k'); s.box(5, 13, 7, 13, 'k');
  if (eyes) for (const x of [3, 7]) { s.box(x, 5, x + 2, 7, 'W'); s.set(x + (f === 1 ? 2 : 1), 6, '.'); s.set(x + (x === 3 ? 2 : 0), 4, '.'); }
  return s.rows();
}
const MOTH = ['.tt.........tt.', 'twyt..s.s..tywt', 'tyoyt..s..tyoyt', 'twyoyt.s.tyoywt', '.twyyttWttyywt.', '..ttttWsWtttt..', '..twytsstyywt..'.replace('sst', 'tst').slice(0, 15), '..twy.tst.ywt..', '..tt..tst..tt..', '......tst......', '.......t.......'].map((r) => { const h = r.slice(0, 7); return h + r[7] + [...h].reverse().join(''); });
const squeeze = (rows, k) => rows.map((r) => Array.from({ length: 15 }, (_, x) => { const d = x - 7, u = Math.abs(d) < 2 ? d : Math.sign(d) * (1 + (Math.abs(d) - 1) / k); return r[Math.round(7 + u)] || '.'; }).join(''));
const NEEDLE = ['..rr', '.srsr', '.s.s.', '.s.s.', '.srs.', '.sWs.', '.sWs.', '..Ws.', '..Ws.', '..Ws.', '..Ws.', '..Ws.', '..W..', '..W..', '..W..', '..W..'];
const tilt = (rows) => { const s = new Sheet(16, 16); rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') s.set(x + 2 + y * 0.5, y, c); })); return s.rows(); };
const button = (sy) => { const s = new Sheet(15, 15); s.disc(7, 7, 7, (d) => (d > 0.86 ? 'W' : d > 0.62 ? 'g' : 'd'), sy); s.disc(7, 7, 4.4, 'g', sy); if (sy > 0.4) for (const x of [5, 9]) for (const y of [-2, 2]) { s.set(x, 7 + y * sy, '.'); s.set(x + (x < 7 ? 1 : -1), 7 + y * sy, '.'); } return s.rows(); };
const wool = (f, head) => { const s = new Sheet(14, 14); s.disc(6.5, 6.5, 6.8, (d, a, x, y) => (d > 0.88 ? 'n' : (x + 2 * y + f * 4) % 7 < 2 ? 'W' : (2 * x - y + 28 + f * 3) % 8 < 2 ? 'n' : 'c')); if (head) { for (const x of [2, 8]) { s.box(x, 4, x + 3, 7, 'W'); s.box(x + 1, 6, x + 2, 7, 'r'); } s.box(4, 10, 9, 10, '.'); s.set(5, 11, 'W'); s.set(8, 11, 'W'); } return s.rows(); };
const scissors = (open) => { const s = new Sheet(16, 16), k = open ? 1 : 0; for (const m of [0, 1]) { const X = (x) => (m ? 15 - x : x); s.disc(X(4 - k), 3, 3.2, (d) => (d > 0.55 ? 'o' : '.')); s.line(X(5 - k), 6, X(8), 8, 'o', 1); s.line(X(8), 8, X(open ? 13 : 9), 15, 's', 1); s.line(X(7), 8, X(open ? 12 : 8), 14, 'W', 1); } s.box(7, 7, 8, 8, 'r'); return s.rows(); };
const blade = (a) => { const s = new Sheet(16, 16), dx = Math.cos(a), dy = Math.sin(a); s.disc(7.5 - dx * 5, 7.5 - dy * 5, 2.9, (d) => (d > 0.5 ? 'o' : '.')); s.line(7.5 - dx * 2, 7.5 - dy * 2, 7.5 + dx * 8, 7.5 + dy * 8, 's', 2); s.line(7.5 - dx, 7.5 - dy, 7.5 + dx * 7, 7.5 + dy * 7, 'W', 1); return s.rows(); };
const LET = { T: ['WWWWW', '..W..', '..W..', '..W..', '..W..'], S: ['.WWWW', 'W....', '.WWW.', '....W', 'WWWW.'], R: ['WWWW.', 'W...W', 'WWWW.', 'W..W.', 'W...W'], U: ['..W..', '..W..', 'WWWWW', '..W..', '..W..'] };
const gift = (l, c) => { const s = new Sheet(13, 13); s.box(0, 0, 12, 12, 'W').box(1, 1, 11, 11, c); for (const x of [0, 12]) for (const y of [0, 12]) s.p[y][x] = '.'; LET[l].forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'W') { s.set(x + 4, y + 4, 'W'); s.set(x + 4, y + 5, s.get(x + 4, y + 5) === 'W' ? 'W' : '.'); } })); return s.rows(); };
const boom = (r0, r1, cols, n) => { const g = new Sheet(16, 16); for (let i = 0; i < n; i++) { const a = rnd(628) / 100, r = r0 + rnd(100) / 100 * (r1 - r0); g.set(7.5 + r * Math.cos(a), 7.5 + r * Math.sin(a), cols[rnd(cols.length)]); } return g.rows(); };
const SPR = {
  NONE: [], SHIP: SHIP, SHIPB: flame(SHIP), SHIPL: lean(SHIP),
  BOBBIN: bobbin(0, 'p', 'r', 1), BOBBIN1: bobbin(1, 'p', 'r', 1), BOBBIN2: bobbin(2, 'p', 'r', 1),
  MOTH: MOTH, MOTH1: squeeze(MOTH, 0.7), MOTH2: squeeze(MOTH, 0.42),
  NEEDLE: NEEDLE, NEEDLE1: tilt(NEEDLE), BUTTON: button(1), BUTTON1: button(0.62), BUTTON2: button(0.25),
  YARN: wool(0), YARN1: wool(1), YARNH: wool(0, 1), SCISS: scissors(1), SCISS1: scissors(0),
  BLADE: blade(Math.PI / 2), BLADE1: blade(Math.PI / 4), BLADE2: blade(0), BLADE3: blade(-Math.PI / 4),
  SPOOL: bobbin(0, 'y', 'o', 0), SPOOL1: bobbin(1, 'y', 'o', 0),
  LINT: ['.s.s.', 'sWWWs', '.WWW.', 'sWWWs', '.s.s.'], LINT1: ['s.s.s', '.WWW.', 'sWWWs', '.WWW.', 's.s.s'], PIN: ['.rr.', 'rrrr', 'rrrr', '.rr.', '.sW.', '.sW.', '.sW.', '..W.', '..W.'],
  G_T: gift('T', 'r'), G_S: gift('S', 'n'), G_R: gift('R', 'o'), G_U: gift('U', 'g'),
  BANG1: boom(0, 3.4, 'WWy', 90), BANG2: boom(1, 5.6, 'Wyyo', 120), BANG3: boom(3, 7, 'yoor', 90), BANG4: boom(5, 7.5, 'ord', 34),
};
const names = Object.keys(SPR), tiles = [];
for (const n of names) { const s = new Sheet(16, 16); s.p = centre(SPR[n]).map((r) => [...r]); for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) tiles.push(s.tile(x, y)); }
// ---- little things: the thread you shoot (four places in a tile), and the signs on the bar ----
const first = {}, add = (name, rows) => { first[name] = tiles.length; tiles.push(tileOf((x, y) => ink((rows[y] || '')[x] || '.'))); };
for (let i = 0; i < 4; i++) add('THREAD' + i, Array.from({ length: 8 }, (_, y) => '.'.repeat(i * 2) + (y < 6 ? (y < 2 ? 'WW' : y % 2 ? 'Wp' : 'pW') : '..')));
add('LIFE', ['...W....', '..tWt...', '..trt...', '..tWt...', '.strts..', '.stWts..', '..ttt...']);
add('REEL', ['.wwwww..', '..ppp...', '..rrr...', '..ppp...', '..rrr...', '..ppp...', '.wwwww..']);
add('STEAM', ['..WW....', '.WWWWW..', 'WWWWWWW.', '.WWWWW..', '...s....', '...s....', '.sssss..']);
add('SCRAP', ['d..o.d..', '.d.dd..o', 'dd..d.d.', '.o.d..dd', 'd..dd.o.', '.dd..d..', 'o..d..dd', '.d..od..']);
add('SCRAP2', ['.dd..d..', 'd..od..d', '..d..dd.', 'do..d..o', '.d.d.d..', 'd..o..dd', '.dd..d..', '..d.o..d']);
const T_FONT = tiles.length; for (let i = 0; i < 64; i++) { const g = glyph(String.fromCharCode(32 + i)); tiles.push(tileOf((x, y) => (g[y] >> (7 - x) & 1 ? (y < 4 ? 5 : 6) : 0))); }

// ---------------------------------------------------------------------------
//  Pictures to tiles: the same tile, also mirrored, is used again
// ---------------------------------------------------------------------------
const px = (t) => t.flatMap((b) => [b >> 4, b & 15]), un = (p) => { const b = []; for (let i = 0; i < 64; i += 2) b.push(p[i] << 4 | p[i + 1]); return b; };
const flips = (t) => { const p = px(t), h = p.map((_, i) => p[(i & 56) | (7 - (i & 7))]), v = (q) => q.map((_, i) => q[(56 - (i & 56)) | (i & 7)]); return [p, h, v(p), v(h)].map((q) => un(q).join()); };
function cut(sheet, place, start) {   // place(n) = the number of new tile n
  const w = sheet.w >> 3, h = sheet.h >> 3, seen = new Map(), out = [], map = [];
  start.forEach(([k, v]) => seen.set(k, v));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = sheet.tile(x, y), f = flips(t); let hit;
    if (t.every((b) => !b)) { map.push(0); continue; }
    for (let i = 0; i < 4 && hit === undefined; i++) if (seen.has(f[i])) hit = seen.get(f[i]) | i << 9;
    if (hit === undefined) { hit = place(out.length); seen.set(f[0], hit); out.push(t); }
    map.push(hit);
  }
  return { map, out };
}

// ---- the mill: 256 x 256, and then it starts again ----
const wall = new Sheet(256, 256);
wall.box(0, 0, 255, 255, (x, y) => { const row = y >> 3, u = (x + (row & 1 ? 8 : 0)) & 15; return (y & 7) === 7 || u === 15 ? '.' : (y & 7) === 0 || u === 0 ? 'b' : (x + y) & 1 ? 'b' : '.'; });
function pane(x0, y0, moon, boards) {      // 48 x 96, with a round top
  wall.box(x0, y0, x0 + 47, y0 + 95, (x, y) => {
    const u = x - x0, v = y - y0, top = 24 - Math.sqrt(Math.max(0, 576 - (u - 23.5) ** 2)); if (v < top) return null;
    if (v < top + 2 || u < 2 || u > 45 || v > 92) return 'd'; if ((u + 1) % 16 < 1 || (v + 1) % 16 < 1) return 'd';
    if (moon && Math.hypot(u - 31, v - 38) < 9) return Math.hypot(u - 27, v - 35) < 8 ? 'd' : 's';
    if (boards && (v >> 4) % 3 === 1) return (v & 15) === 2 || (v & 15) === 13 ? '.' : 'k';
    return 'n'; });
}
pane(40, 16, 0, 0); pane(168, 16, 0, 1); pane(40, 144, 0, 0); pane(168, 144, 1, 0);
for (const x0 of [0, 120]) wall.box(x0, 0, x0 + 15, 255, (x, y) => { const u = x - x0, v = y & 31; return u === 0 || u === 15 ? '.' : u < 3 || u > 12 ? 'd' : v < 3 ? 'd' : v === 5 && (u === 5 || u === 10) ? 's' : (u === 4 ? 'd' : '.'); });
for (const y0 of [120, 248]) { wall.box(0, y0, 255, y0 + 7, (x, y) => ((y & 7) === 0 || (y & 7) === 7 ? '.' : (y & 7) === 2 ? 'w' : 'k')); }

// ---- the three machines, 176 x 80 ----
const wheel = (s, cx, cy, r, rim, in1, in2, n) => { s.disc(cx, cy, r, (d, a) => { const t = Math.sin(a * n) > 0; return d > 0.9 ? (t ? 'W' : null) : d > 0.8 ? rim : d > 0.66 ? (t ? in1 : in2) : d > 0.58 ? rim : Math.abs(Math.sin(a * 3)) > 0.93 || d < 0.26 ? 's' : 'd'; }); s.disc(cx, cy, r * 0.13, 'r'); };
const eye = (s, cx, cy, r) => s.disc(cx, cy, r, (d, a, x, y) => (d > 0.88 ? 's' : d > 0.72 ? 'o' : Math.hypot(x - cx, y - cy - r * 0.15) < r * 0.3 ? (Math.hypot(x - cx + 1.5, y - cy + r * 0.05) < r * 0.1 ? 'W' : '.') : d < 0.5 ? 'r' : 'y'));
const plateOf = (s, x0, y0, x1, y1, c = 'd') => { s.box(x0, y0, x1, y1, (x, y) => (x === x0 || y === y0 ? 's' : x === x1 || y === y1 ? '.' : c)); for (let x = x0 + 4; x < x1; x += 8) { s.set(x, y0 + 2, 's'); s.set(x, y1 - 2, 's'); } };
const carding = new Sheet(176, 80);
plateOf(carding, 40, 8, 135, 63); plateOf(carding, 56, 0, 119, 15, 'w'); carding.box(48, 64, 127, 71, (x, y) => ((x & 7) < 6 ? 'k' : '.')).box(48, 72, 127, 79, (x, y) => (Math.abs((x & 7) - 3.5) < 4 - ((y & 7) >> 1) ? 's' : null));
for (const x of [48, 120]) carding.box(x, 24, x + 7, 55, (a, b) => ((b >> 2) & 1 ? 'o' : 'd'));
wheel(carding, 27.5, 43.5, 27.5, 's', 'p', 'r', 12); wheel(carding, 147.5, 43.5, 27.5, 's', 'p', 'r', 12); eye(carding, 87.5, 39.5, 19);
const mule = new Sheet(176, 80);
mule.box(0, 48, 175, 63, (x, y) => (y === 48 ? 't' : y === 63 ? '.' : (x & 31) === 0 ? 'k' : (y & 3) === 2 ? 'k' : 'w')).box(0, 44, 175, 47, 's');
for (const x of [15.5, 47.5, 127.5, 159.5]) wheel(mule, x, 67.5, 11.5, 's', 'o', 'k', 6);
for (const [x, a, b] of [[23.5, 'g', 'd'], [55.5, 'p', 'r'], [119.5, 'p', 'r'], [151.5, 'g', 'd']]) { mule.box(Math.floor(x), 0, Math.ceil(x), 47, 's'); for (let y = 6; y < 44; y++) { const w = y < 12 ? 4 + (y - 6) : y > 36 ? 14 - (y - 36) * 0.7 : 10 + (y - 12) * 0.17; for (let u = Math.ceil(x - w); u <= x + w; u++) mule.set(u, y, Math.abs(u - x) > w - 1.2 ? 'k' : (u + y * 2) % 7 < 2 ? b : a); } }
plateOf(mule, 72, 16, 103, 71); eye(mule, 87.5, 43.5, 15);
const loom = new Sheet(176, 80);
for (const x of [0, 152]) { loom.box(x, 0, x + 23, 79, (a, y) => { const u = a - x; return u === 0 || u === 23 ? 'k' : u === 1 ? 't' : (y & 15) === 15 ? 'k' : u % 6 === 3 ? 'k' : 'w'; }); }
loom.box(24, 0, 151, 7, (x, y) => (y === 0 ? 't' : y === 7 ? 'k' : 'w')); loom.box(24, 8, 151, 63, (x, y) => (x % 4 === 1 ? (y < 34 ? 's' : 't') : null));
for (const x of [51.5, 123.5]) { loom.disc(x, 19.5, 15.5, (d) => (d > 0.86 ? 's' : d > 0.7 ? 'k' : null)); wheel(loom, x, 19.5, 13, 's', 'c', 'n', 8); }
for (const x of [24, 128]) { plateOf(loom, x, 40, x + 23, 63, 'k'); loom.box(x + 4, 46, x + 19, 57, (a, y) => (y === 46 || y === 57 ? 'o' : (a + y) & 2 ? 'y' : 'o')); }
loom.box(48, 64, 127, 79, (x, y) => ((x >> 2) + (y >> 2) & 1 ? 'r' : (x + y) & 1 ? 't' : 'W')); plateOf(loom, 64, 16, 111, 63);
eye(loom, 76.5, 33, 9.5); eye(loom, 98.5, 33, 9.5); loom.box(70, 48, 105, 57, (x, y) => (y === 48 || y === 57 ? 's' : ((x - 70) >> 2 & 1) === (y < 53 ? 0 : 1) ? 'W' : '.'));

// ---- the name, woven: two lines of five letters on cloth ----
const LETTERS = { N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##'], I: ['.#####.', '...##..', '...##..', '...##..', '...##..', '...##..', '.#####.'].map((r) => r.replace('...##..', '..###..')), G: ['.#####.', '##...##', '##.....', '##.####', '##...##', '##...##', '.#####.'], H: ['##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##'], T: ['#######', '#######', '..###..', '..###..', '..###..', '..###..', '..###..'], S: ['.######', '##.....', '##.....', '.#####.', '.....##', '.....##', '######.'], F: ['#######', '##.....', '##.....', '#####..', '##.....', '##.....', '##.....'] };
const cloth = new Sheet(176, 80);
cloth.box(0, 0, 175, 79, (x, y) => (x < 4 || x > 171 ? (y % 4 < 2 ? 't' : '.') : (x >> 1) + (y >> 1) & 1 ? 'n' : 'd'));
['NIGHT', 'SHIFT'].forEach((word, r) => [...word].forEach((ch, i) => LETTERS[ch].forEach((row, j) => [...row].forEach((c, k) => { if (c === '#') cloth.box(10 + i * 32 + k * 4, 8 + r * 36 + j * 4, 13 + i * 32 + k * 4, 11 + r * 36 + j * 4, (x, y) => ((x >> 1) + (y >> 1) & 1 ? (r ? 'o' : 'W') : r ? 'y' : 's')); }))));

// ---- where they go in the video memory: 384-392 is for the bar and the sprite table ----
const T_WALL = tiles.length, back = cut(wall, (n) => T_WALL + n, []), T_BIG = T_WALL + back.out.length, ROOM = 384 - T_BIG;
if (ROOM < 1) throw new Error('the wall has too many tiles');
const big = [carding, mule, loom, cloth].map((s, i) => { const c = cut(s, (n) => (n < ROOM ? T_BIG + n : 393 + n - ROOM), []); if (c.out.length > ROOM + 55) throw new Error(`big picture ${i} has ${c.out.length} tiles, room for ${ROOM + 55}`); return c; });

// ---------------------------------------------------------------------------
//  Sound: per frame a period (+&8000 = noise) and a volume
// ---------------------------------------------------------------------------
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const notes = (list, len, vol, bend = 0) => list.flatMap((n) => tone(len, (i) => (n ? midi(n) * (1 + bend * i) : 20), (i) => (n ? Math.max(0, vol - Math.floor(i / 2)) : 0)));
const mix = (a, b) => a.map((x, i) => (i & 1 && b[i] ? b[i] : x));
const SFX = {
  SHOT: tone(5, (i) => 1500 * Math.pow(0.72, i), fade(8)), CLINK: tone(5, (i) => 2300 - (i & 1) * 700, fade(10)),
  HIT: mix(hiss(12, (i) => 4 + i * 2, fade(13)), tone(12, (i) => 700 - i * 45, fade(13))), SNIP: mix(tone(10, () => 2600, fade(12)), hiss(10, () => 3, fade(12))),
  DIVE: tone(26, (i) => 1300 * Math.pow(0.955, i), (i) => 5 + (i >> 2)), BOUNCE: tone(6, (i) => 130 + i * 40, fade(10)), DROP: tone(12, (i) => 900 - i * 50, fade(7)),
  STEAM: hiss(56, (i) => (i < 8 ? 12 - i : 2 + (i >> 2)), (i, n) => Math.round(15 * (1 - i / n) ** 0.6)), STEAM2: tone(50, (i) => 620 + (i & 3) * 22, (i, n) => Math.round(13 * (1 - i / n))),
  GIFT: notes([72, 76, 79, 84, 88], 3, 13), LIFE: notes([67, 72, 76, 79, 76, 79, 84, 84, 84], 5, 14), CATCH: notes([84, 91], 3, 12),
  DIE: tone(60, (i) => 700 * Math.pow(0.95, i) * (i & 2 ? 1 : 1.25), fade(14)), DIE2: hiss(56, (i) => Math.min(31, 5 + (i >> 1)), fade(15)),
  PART: hiss(44, (i) => Math.min(31, 3 + i), (i, n) => Math.round((i % 6 < 4 ? 15 : 9) * (1 - i / n))), PART2: tone(44, (i) => 200 * Math.pow(0.97, i) + (i & 1) * 30, fade(15)),
  ALARM: Array.from({ length: 4 }, () => tone(16, (i) => 380 + i * 14, () => 12)).flat(), LEVEL: notes([62, 65, 69, 74, 74], 5, 13), CLEAR: notes([74, 69, 74, 77, 81, 81, 86, 86, 86], 5, 14),
  OVER: notes([69, 69, 68, 68, 65, 65, 62, 62, 62, 62], 9, 14), OVER2: notes([53, 53, 52, 52, 50, 50, 38, 38, 38, 38], 9, 13), WHISTLE: tone(110, (i) => 700 + Math.min(i, 12) * 14 + (i & 1) * 9, (i) => (i > 100 ? 6 : 14)),
};
// The music. A loom goes clack - clack - click, so the drums and the bass do
// 3 + 3 + 2. One tune for the night, and one for the big machines.
const FIRST = 33, note = (m) => { if (m < FIRST || m > FIRST + 63) throw new Error('note ' + m); return m - FIRST + 2; };
function tune(chords, run, melody, drums, beat) {
  const lead = Array(128).fill(0), bass = [], r = []; for (const [s, m] of melody) lead[s] = note(m);
  for (let s = 0; s < 128; s++) { const ch = chords[s >> 4], k = run[s & 15], b = beat[s & 15]; r.push(note(ch[k & 3] + (k & 4 ? 24 : 12))); bass.push(b ? note(ch[0] - 12 + (b === 2 ? 12 : b === 3 ? 7 : 0)) : 0); }
  return [...lead, ...bass, ...drums, ...r];
}
const NIGHT = tune([[50, 53, 57, 60], [50, 53, 57, 62], [46, 50, 53, 57], [48, 52, 55, 58], [50, 53, 57, 60], [53, 57, 60, 64], [55, 58, 62, 65], [45, 49, 52, 55]], [0, 2, 4, 1, 3, 5, 2, 4, 0, 2, 4, 1, 3, 5, 6, 4],
  [[0, 74], [3, 77], [6, 76], [8, 74], [14, 72], [16, 69], [28, 72], [32, 74], [35, 77], [38, 81], [40, 79], [46, 77], [48, 76], [58, 72], [60, 76], [64, 77], [67, 81], [70, 84], [72, 81], [78, 79], [80, 77], [90, 72], [92, 74], [96, 82], [99, 81], [102, 79], [104, 77], [108, 74], [112, 73], [115, 76], [118, 79], [120, 81]],
  [1, 0, 3, 1, 0, 3, 2, 3, 1, 3, 0, 1, 3, 0, 2, 2], [1, 0, 0, 2, 0, 0, 3, 0, 1, 0, 0, 2, 0, 0, 3, 2]);
const MACHINE = tune([[52, 55, 59, 62], [53, 57, 60, 64], [52, 55, 59, 62], [50, 54, 57, 60], [52, 55, 59, 64], [55, 59, 62, 65], [53, 57, 60, 63], [47, 51, 54, 57]], [0, 4, 1, 4, 2, 4, 3, 4, 0, 5, 1, 5, 2, 6, 3, 7],
  [[0, 76], [12, 77], [16, 76], [22, 72], [32, 76], [44, 79], [48, 78], [54, 74], [64, 83], [70, 81], [72, 79], [80, 77], [88, 74], [96, 72], [102, 75], [108, 77], [112, 78], [118, 81], [124, 83]],
  [1, 3, 3, 1, 3, 3, 2, 3, 1, 3, 1, 1, 3, 3, 2, 2], [1, 1, 0, 1, 1, 0, 2, 0, 1, 1, 0, 1, 2, 0, 3, 0]);
const periods = Array.from({ length: 64 }, (_, i) => per(midi(FIRST + i)));

// ---------------------------------------------------------------------------
const dw = (a) => { let s = ''; for (let i = 0; i < a.length; i += 16) s += '        dw ' + a.slice(i, i + 16).join(',') + '\n'; return s; };
let inc = '; Made by tools/nightshift.js. Change the drawings, sounds and music there.\n';
names.forEach((n, i) => { inc += `S_${n} equ ${i}\n`; });
for (const [k, v] of Object.entries(first)) inc += `T_${k} equ ${v}\n`;
inc += `T_FONT equ ${T_FONT}\nT_BIG equ ${T_BIG}\nROOM equ ${ROOM}\nN_TILES equ ${T_BIG}\n`;
inc += 'pots:   db ' + POTS.join(',') + '\n';
inc += 'g_tiles:\n' + dbs([...tiles, ...back.out].flat()) + '\ng_wall:\n' + dw(back.map);
big.forEach((b, i) => { inc += `N_BIG${i} equ ${b.out.length}\ng_big${i}:\n` + dbs(b.out.flat()) + `\ng_map${i}:\n` + dw(b.map); });
for (const [n, fr] of Object.entries(SFX)) inc += `x_${n.toLowerCase()}:\n` + dbs(fr.flatMap(([p, v]) => [p & 255, p >> 8, v]).concat([0, 0, 255]), 18) + '\n';
inc += 'm_night:\n' + dbs(NIGHT) + '\nm_machine:\n' + dbs(MACHINE) + '\nm_notes:\n' + dw(periods);
const SINE = Array.from({ length: 256 }, (_, i) => Math.round(127 * Math.sin(i * Math.PI / 128)) & 255);

// ---------------------------------------------------------------------------
//  The loading screen: MODE 3, 128 x 192, the colours after power-on
// ---------------------------------------------------------------------------
function painting() {
  const W = 128, H = 192, px = new Uint8Array(W * H), set = (X, y, c) => { const x = X >> 1; y |= 0; if (x >= 0 && x < W && y >= 0 && y < 166) px[y * W + x] = c; };
  const T = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * 70;
  for (let y = 0; y < 166; y++) for (let x = 0; x < W; x++) { const t = T(x, y), k = y / 150; px[y * W + x] = near(50 * k * k + t * 0.7, t * 0.4, 60 + 110 * k + t); }
  for (let i = 0; i < 60; i++) { const x = rnd(W), y = rnd(80); px[y * W + x] = [8, 7, 15][rnd(3)]; }
  for (let y = -24; y <= 24; y++) for (let x = -24; x <= 24; x += 2) if (x * x + y * y < 560) set(204 + x, 62 + y, Math.hypot(x + 8, y + 6) < 5 || Math.hypot(x - 8, y - 9) < 6 ? 7 : x + y + T(x, y) / 9 > 20 ? 7 : 15);
  // the mill: five floors of lit windows, a tower and a chimney
  const box = (x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x += 2) { const c = typeof f === 'function' ? f(x, y) : f; if (c >= 0) set(x, y, c); } };
  box(28, 34, 43, 165, (x, y) => (y < 40 ? 6 : x < 32 ? 6 : (y & 3) === 3 ? 0 : 2)); for (let i = 0; i < 260; i++) { const a = rnd(100) / 100, x = 36 + a * 74 + rnd(20) * a - 6, y = 30 - a * 22 + (rnd(18) - 9) * (0.4 + a); set(x, y, [7, 8, 7][rnd(3)]); }
  box(56, 88, 255, 165, (x, y) => (y < 90 ? 6 : (y & 3) === 3 ? 0 : (x + (y >> 2 & 1) * 4) % 12 < 2 ? 0 : 2)); box(56, 72, 87, 165, (x, y) => (y < 75 ? 6 : (y & 3) === 3 ? 0 : 2));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { const x = 98 + c * 20, y = 96 + r * 23, lit = (r * 5 + c * 3) % 7 !== 2; box(x, y, x + 11, y + 14, (a, b) => (a === x + 4 || b === y + 7 ? 0 : lit ? (b < y + 7 ? 14 : 6) : 1)); }
  box(64, 82, 79, 97, (x, y) => (Math.hypot(x - 71, y - 89) < 8 ? (Math.abs(x - 71) < 2 && y < 90 || Math.abs(y - 89) < 1 && x > 70 ? 0 : 15) : -1));
  // what comes out of it, and what is waiting for it
  const stamp = (rows, X, Y, s, flip) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; const c = { W: 15, s: 7, t: 14, w: 6, k: 0, d: 8, r: 10, p: 11, o: 10, y: 14, g: 12, c: 13, n: 9, f: 14 }[ch], u = flip ? r.length - 1 - i : i; for (let v = 0; v < s; v++) for (let q = 0; q < s; q++) set(X + u * s + q, Y + j * s + v, c); }));
  const ring = (rows) => { const w = Math.max(...rows.map((r) => r.length)); return Array.from({ length: rows.length + 2 }, (_, y) => Array.from({ length: w + 2 }, (_, x) => { const at = (a, b) => ((rows[b - 1] || '')[a - 1] || '.') !== '.'; return at(x, y) ? rows[y - 1][x - 1] : at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? 'k' : '.'; }).join('')); };
  stamp(ring(SPR.BOBBIN), 150, 68, 4); stamp(ring(SPR.MOTH), 74, 62, 3); stamp(ring(SPR.SCISS), 10, 78, 3); stamp(ring(SPR.BUTTON), 206, 112, 3);
  for (let y = 40; y < 118; y++) if (y % 9 < 6) { set(126, y, y & 1 ? 15 : 11); set(128, y, y & 1 ? 11 : 15); }
  stamp(ring(SHIP), 98, 112, 4);
  // the name, embroidered
  const word = (w, X, Y, cw, chh, c1, c2) => { for (let p = 0; p < 2; p++) [...w].forEach((ch, i) => LETTERS[ch].forEach((row, j) => [...row].forEach((q, k) => { if (q !== '#') return; const x0 = X + i * (cw * 8) + k * cw, y0 = Y + j * chh; if (!p) box(x0 - 2, y0 - 2, x0 + cw + 3, y0 + chh + 2, 0); else box(x0, y0, x0 + cw - 1, y0 + chh - 1, (x, y) => ((x >> 1) + y & 1 ? c1 : c2)); }))); };
  word('NIGHT', 8, 4, 3, 4, 15, 13); word('SHIFT', 132, 4, 3, 4, 14, 10);
  // the label of the house, sewn in at the corner, with a thread hanging out
  box(4, 142, 91, 163, (x, y) => (y === 142 || y === 163 || x < 6 || x > 89 ? ((x >> 1) + y & 2 ? 10 : 15) : 15));
  ['LOOSE', 'ENDS'].forEach((w, r) => [...w].forEach((ch, i) => glyph(ch).forEach((bits, y) => { for (let b = 0; b < 8; b++) if (bits >> (7 - b) & 1) set(8 + i * 16 + b * 2, 144 + r * 9 + y, 2); })));
  for (let i = 0; i < 26; i++) set(74 + Math.round(5 * Math.sin(i / 4)) + (i >> 1), 157 + (i >> 2), 10);
  return px;
}

function main() {
  fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc); fs.writeFileSync(path.join(DIR, 'sine.inc'), dbs(SINE) + '\n');
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) {
    const dir = process.argv[pic + 1], p = painting(); png(path.join(dir, 'ns-loading.png'), 512, 384, (x, y) => PAL[p[(y >> 1) * 128 + (x >> 2)]]);
    const cast = new Sheet(16 * 10, 16 * Math.ceil(names.length / 10)); names.forEach((n, i) => centre(SPR[n]).forEach((r, y) => [...r].forEach((c, x) => cast.set((i % 10) * 16 + x, Math.floor(i / 10) * 16 + y, c === '.' ? null : c))));
    const show = (s, f, k) => png(path.join(dir, f), s.w * k, s.h * k, (x, y) => RGB[ink(s.get(Math.floor(x / k), Math.floor(y / k)))]); show(cast, 'ns-cast.png', 4); show(wall, 'ns-wall.png', 2);
    const all = new Sheet(352, 160); [carding, mule, loom, cloth].forEach((s, i) => s.p.forEach((r, y) => r.forEach((c, x) => all.set((i & 1) * 176 + x, (i >> 1) * 80 + y, c)))); show(all, 'ns-big.png', 3);
  }
  console.log(`tiles: ${tiles.length} + wall ${back.out.length}, room for ${ROOM + 55}, big ${big.map((b) => b.out.length)}`);
  if (process.argv.includes('--draw')) return;
  const { image, written, symbols } = assemble(fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8'), { baseDir: DIR, fileName: 'game.asm', fill: 0 });
  let end = 0xe800; while (!written[end - 1]) end--; if (written[0xe800]) throw new Error('the game runs into its variables');
  const code = image.slice(ORG, end); fs.writeFileSync(path.join(DIR, 'game.bin'), code);
  fs.writeFileSync(path.join(DIR, 'game.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  if (process.argv.includes('--no-tape')) { console.log(`machine code ${code.length} bytes, up to &${end.toString(16)}`); return; }
  const p = painting(), vram = new Uint8Array(12288); for (let i = 0; i < p.length; i += 2) vram[i >> 1] = p[i] << 4 | p[i + 1];
  const t = writeTape(OUT, DIR, 'NIGHT SHIFT', vram, code, ORG); console.log(`machine code ${code.length} bytes; tape ${t.toFixed(0)} s`);
}
module.exports = { SPR, SHIP };
if (require.main === module) main();
