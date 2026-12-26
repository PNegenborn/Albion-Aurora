// The cast of Invader Overdrive for the Aurora, all drawn here: four kinds of
// invader, five bosses, the ship and what falls out of the sky.
// Usage: node tools/overdrive-art.js picture.png     (a look at everything)
'use strict';
// . nothing, k black, W white, s grey, d dark grey, y yellow, o orange, r red,
// p pink, m purple, b blue, c cyan, g green, G dark green, n night, u brown
const INK = '.kWsdyorpmbcgGnu';
const POTS = [0x00, 0x00, 0x3f, 0x2a, 0x15, 0x3c, 0x38, 0x30, 0x37, 0x22, 0x07, 0x1f, 0x1c, 0x08, 0x01, 0x24];
const RGB = POTS.map((c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85]);
class Sheet {
  constructor(w, h) { this.w = w; this.h = h; this.p = Array.from({ length: h }, () => Array(w).fill('.')); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y][x] = c; return this; }
  get(x, y) { return (this.p[y] || '')[x] || '.'; }
  box(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, typeof c === 'function' ? c(x, y) : c); return this; }
  oval(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / rx, v = (y - cy) / ry, d = Math.hypot(u, v); if (d <= 1) this.set(x, y, typeof c === 'function' ? c(d, u, v, x, y) : c); } return this; }
  line(x0, y0, x1, y1, c, w = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) * 2 || 1; for (let i = 0; i <= n; i++) for (let k = 0; k < w; k++) this.set(x0 + (x1 - x0) * i / n + k, y0 + (y1 - y0) * i / n, c); return this; }
  tri(a, b, c, col) { const e = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const s = [e(a, b, x, y), e(b, c, x, y), e(c, a, x, y)]; if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) this.set(x, y, typeof col === 'function' ? col(x, y) : col); } return this; }
  mirror() { for (const r of this.p) for (let x = 0; x < this.w >> 1; x++) r[this.w - 1 - x] = r[x]; return this; }
}
const shade = (hi, mid, lo) => (d, u, v) => (u + v < -0.75 ? hi : u + v > 0.7 || d > 0.9 ? lo : mid);
const eye = (s, x, y, r, iris, dx = 0, dy = 0) => s.oval(x, y, r, r, 'W').oval(x + dx, y + dy, r * 0.62, r * 0.62, iris).oval(x + dx, y + dy, r * 0.3, r * 0.3, 'k');

// ---- the invaders, 16 x 16, two pictures each ----
function snapper(f) { // the common one: a mouth on two feet
  const s = new Sheet(16, 16), gap = f ? 1 : 4;
  s.oval(7.5, 7.5, 7, 6.6, shade('W', 'g', 'G')).box(1, 8 - (gap >> 1), 14, 8 + (gap >> 1), 'k');
  for (let x = 2; x < 14; x += 3) { s.box(x, 8 - (gap >> 1), x + 1, 8 - (gap >> 1), 'W'); s.box(x + 1, 8 + (gap >> 1), x + 2, 8 + (gap >> 1), 'W'); }
  s.box(4, 2, 6, 4, 'W').box(9, 2, 11, 4, 'W').set(5 + f, 3, 'k').set(9 + f, 3, 'k');
  s.box(f ? 2 : 4, 14, f ? 5 : 6, 15, 'y').box(f ? 9 : 10, 14, f ? 11 : 13, 15, 'y'); return s;
}
function bloat(f) { // the one with the bomb: a swollen fish on a string
  const s = new Sheet(16, 16), r = f ? 5.6 : 5; s.oval(7.5, 6, r + 1.2, r, shade('y', 'o', 'r'));
  for (const [x, y] of [[0, 6], [15, 6], [2, 1], [13, 1], [7, 0], [8, 0]]) s.set(x, y, 'y');
  s.box(4, 4, 6, 6, 'W').box(9, 4, 11, 6, 'W').set(5, 6, 'k').set(10, 6, 'k').box(6, 9, 9, 9, 'k');
  s.oval(7.5, 13.5, 2.2, 2.2, 'd').set(7, 12, 's').set(8 + f, 11, f ? 'W' : 'y'); return s;
}
function ogler(f) { // the one with the ray: an eye with wings
  const s = new Sheet(16, 16), y = f ? 3 : 9;
  s.tri([4, 6], [0, y], [4, 11], 'm').line(4, 6, 0, y, 'p').mirror(); s.oval(7.5, 8, 5, 5, shade('W', 'W', 's')).oval(7.5, 9, 2.7, 2.7, 'p').oval(7.5, 9, 1.3, 1.3, 'k').set(6, 8, 'W');
  for (const x of [5, 7, 8, 10]) s.set(x, 14 - (x === 5 || x === 10 ? 1 : 0), 'm'); s.box(5, 3, 10, 3, 'm'); return s;
}
function brick(f) { // the heavy one: a safe with a temper
  const s = new Sheet(16, 16); s.box(0, 1, 15, 12, (x, y) => (y === 1 || x === 0 ? 'W' : y === 12 || x === 15 ? 'n' : (x + y) % 8 === 0 ? 'c' : 'b'));
  s.box(2, 4, 6, 6, 'k').box(9, 4, 13, 6, 'k').box(4 - f, 5, 5 - f, 6, 'r').box(10 + f, 5, 11 + f, 6, 'r').line(2, 2, 6, 4, 'W').line(13, 2, 9, 4, 'W');
  s.box(4, 9, 11, 10, 'k'); for (const x of [4, 7, 10]) s.set(x, 9, 'W'); s.box(1 + f, 13, 4 + f, 15, 's').box(11 - f, 13, 14 - f, 15, 's'); return s;
}
function saucer() { const s = new Sheet(16, 16); s.oval(7.5, 5, 4, 3.6, shade('W', 'c', 'b')).oval(7.5, 8.5, 7.6, 3, shade('W', 's', 'd')); for (const x of [2, 5, 10, 13]) s.set(x, 9, 'y'); s.box(7, 9, 8, 9, 'r'); return s; }

// ---- you: an old racing craft, and the pieces round it ----
function ship(f) { const s = new Sheet(16, 16); s.tri([7, 0], [3, 12], [7, 12], 'W').tri([3, 7], [0, 14], [4, 13], 'c').box(6, 4, 7, 7, 'b').box(5, 8, 7, 12, 's').box(0, 11, 0, 14, 'y').set(4, 12, 'o').mirror(); s.box(6, 13, 9, 13, 'o').box(7, 14, 8, f ? 15 : 14, 'y'); return s; }
const LET = { O: ['.##.', '#..#', '#..#', '#..#', '.##.'], 1: ['.##.', '..#.', '..#.', '..#.', '.###'], P: ['###.', '#..#', '###.', '#...', '#...'], R: ['###.', '#..#', '###.', '#.#.', '#..#'], M: ['#..#', '####', '####', '#..#', '#..#'], B: ['###.', '#..#', '###.', '#..#', '###.'], S: ['.###', '#...', '.##.', '...#', '###.'], L: ['#...', '#...', '#...', '#...', '####'], X: ['.##.', '#..#', '.##.', '#..#', '.##.'] };
function gift(l, c) { const s = new Sheet(16, 16); s.oval(7.5, 7.5, 7, 7, (d) => (d > 0.84 ? 'W' : d > 0.7 ? 'k' : c)); LET[l].forEach((r, y) => [...r].forEach((q, x) => q === '#' && s.set(6 + x, 5 + y, 'W'))); return s; }

// ---- the bosses, 96 x 56 ----
const B = () => new Sheet(96, 56);
function teeth(s, x0, x1, y, n, h, up) { for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, w = (x1 - x0) / n; s.tri([a, y], [a + w, y], [a + w / 2, y + (up ? -h : h)], 'W'); } }
function gerald() { // grumpy: a red onion in a dressing gown cord
  const s = B(); s.oval(47.5, 27, 38, 25, shade('p', 'r', 'u')); for (const k of [-24, -12, 0, 12, 24]) for (let y = 4; y < 50; y++) { const w = Math.sqrt(Math.max(0, 1 - ((y - 27) / 25) ** 2)); if ((y & 1) === 0) s.set(47.5 + k * w * 1.4, y, 'u'); }
  s.line(47, 0, 44, 6, 'g', 2).line(49, 0, 54, 5, 'g', 2); eye(s, 31, 22, 8, 'o', 2, 2); eye(s, 64, 22, 8, 'o', -2, 2); s.line(20, 9, 42, 18, 'k', 4).line(75, 9, 53, 18, 'k', 4);
  s.oval(47.5, 42, 14, 6, 'k').box(33, 43, 62, 50, (x, y) => (s.get(x, y) === 'k' ? 'r' : null)); teeth(s, 37, 58, 37, 5, 4); for (const x of [14, 26, 66, 78]) s.box(x, 50, x + 5, 55, 'u'); return s;
}
function barbara() { // a handbag that bites, with two claws on chains
  const s = B(); s.oval(47.5, 12, 18, 12, (d) => (d > 0.78 ? 'y' : null)); s.box(20, 13, 75, 52, (x, y) => (x < 23 || y < 15 ? 'y' : x > 72 || y > 49 ? 'u' : ((x + y) % 10 === 0 || (x - y + 60) % 10 === 0) ? 'u' : 'o')); s.box(20, 30, 75, 40, 'k'); teeth(s, 21, 75, 30, 9, 5); teeth(s, 21, 75, 40, 9, 5, true);
  s.box(43, 25, 52, 31, 'W').box(45, 27, 50, 29, 'y'); eye(s, 32, 22, 6, 'g', 1, 1); eye(s, 63, 22, 6, 'g', -1, 1); for (const m of [0, 1]) { const X = (x) => (m ? 95 - x : x); for (let i = 0; i < 5; i++) s.set(X(18 - i), 26 + i, 's').set(X(18 - i), 27 + i, 'd'); s.oval(X(8), 38, 8, 9, (d, u, v) => (v > 0.1 && Math.abs(u) < 0.35 ? null : u + v < 0 ? 'p' : 'r')); } return s;
}
function kevin() { // unpleasant: a purple slug behind a very small tie
  const s = B(); s.oval(47.5, 18, 26, 17, shade('p', 'm', 'n')).oval(47.5, 40, 44, 14, shade('p', 'm', 'n')); for (const [x, y] of [[14, 38], [24, 45], [36, 35], [62, 46], [74, 37], [83, 43], [30, 10], [66, 14]]) s.oval(x, y, 2.6, 2.2, 'g');
  s.line(36, 6, 32, 0, 'm', 2).line(58, 6, 62, 0, 'm', 2); eye(s, 37, 15, 7, 'r', 1, 3); eye(s, 58, 15, 7, 'r', -1, 3); s.box(29, 7, 45, 11, 'm').box(50, 7, 66, 11, 'm'); s.line(38, 29, 58, 26, 'k', 2).line(38, 30, 58, 27, 'k', 2);
  s.tri([44, 33], [51, 33], [47.5, 38], 'c').tri([47.5, 36], [43, 47], [52, 47], 'b').tri([43, 47], [52, 47], [47.5, 52], 'b'); for (let x = 6; x < 92; x += 9) s.box(x, 52, x + 3, 55 - (x % 2), 'p'); return s;
}
function mother() { // very disappointed: curlers, glasses, and a cup of something
  const s = B(); s.oval(47.5, 30, 30, 25, shade('W', 'g', 'G')); for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + i * 0.133), x = 47.5 + 31 * Math.cos(a), y = 27 + 22 * Math.sin(a); s.oval(x, y, 6, 4.5, (d, u) => (d > 0.8 ? 'm' : Math.floor((u + 1) * 5) % 2 ? 'p' : 'W')); }
  for (const x of [34, 61]) { s.oval(x, 26, 10, 8.500, (d) => (d > 0.8 ? 'r' : 'W')); s.oval(x + (x < 47 ? 2 : -2), 28, 4, 4, 'b').oval(x + (x < 47 ? 2 : -2), 28, 1.8, 1.8, 'k'); s.box(x - 9, 18, x + 9, 22, (a, b) => (s.get(a, b) === 'W' ? 'G' : null)); } s.box(44, 25, 51, 26, 'r');
  s.oval(47.5, 47, 10, 4, 'k').box(36, 47, 59, 52, (x, y) => (s.get(x, y) === 'k' ? 'g' : null)); for (const m of [0, 1]) { const X = (x) => (m ? 95 - x : x); s.oval(X(12), 42, 9, 7, shade('W', 'g', 'G')); } s.box(3, 32, 15, 40, (x, y) => (x === 3 || y === 32 ? 'W' : 'c')).box(5, 32, 13, 33, 'u'); return s;
}
function dave() { // fast: a rocket with sunglasses
  const s = B(); s.tri([47, 55], [22, 20], [72, 20], (x) => (x < 40 ? 'W' : x < 56 ? 'p' : 'm')).box(22, 10, 72, 22, (x, y) => (y < 12 ? 'W' : x < 40 ? 'p' : x < 60 ? 'p' : 'm')); s.tri([22, 10], [2, 0], [22, 30], 'c').tri([72, 10], [92, 0], [72, 30], 'b').line(2, 0, 22, 10, 'W').line(92, 0, 72, 10, 'W');
  s.box(26, 17, 45, 27, 'k').box(50, 17, 68, 27, 'k').box(26, 17, 68, 18, 'k').line(30, 25, 37, 19, 'c', 2).line(54, 25, 61, 19, 'c', 2); s.box(39, 34, 56, 39, 'k').box(40, 35, 55, 36, 'W'); for (const x of [30, 44, 58]) s.box(x, 4, x + 7, 9, 's').box(x + 1, 0, x + 6, 3, (a, y) => (y ? 'y' : 'W')); return s;
}
const CAST = { SNAP: snapper(0), SNAP1: snapper(1), BLOAT: bloat(0), BLOAT1: bloat(1), OGLE: ogler(0), OGLE1: ogler(1), BRICK: brick(0), BRICK1: brick(1), SAUCER: saucer(), SHIP: ship(0), SHIP1: ship(1), G_P: gift('P', 'o'), G_R: gift('R', 'G'), G_M: gift('M', 'b'), G_B: gift('B', 'r'), G_S: gift('S', 'm'), G_L: gift('O', 'u'), G_X: gift('1', 'd') };
const BOSSES = { GERALD: gerald(), BARBARA: barbara(), KEVIN: kevin(), MOTHER: mother(), DAVE: dave() };
module.exports = { INK, POTS, RGB, Sheet, CAST, BOSSES, shade, eye };
if (require.main === module) {
  const { png } = require('./spaceattack.js'), W = 330, H = 190, c = new Sheet(W, H); let x = 4;
  const put = (s, X, Y) => s.p.forEach((r, y) => r.forEach((q, i) => q !== '.' && c.set(X + i, Y + y, q)));
  Object.values(CAST).forEach((s, i) => put(s, 6 + (i % 16) * 20, 6 + (i >> 4) * 20)); Object.values(BOSSES).forEach((s, i) => { put(s, 6 + (i % 3) * 108, 54 + (i / 3 | 0) * 66); }); void x;
  for (const [i, r] of c.p.entries()) for (const ch of r) if (!INK.includes(ch)) throw new Error('ink ' + ch + ' line ' + i);
  png(process.argv[2], W * 4, H * 4, (a, b) => RGB[INK.indexOf(c.get(a >> 2, b >> 2))]); console.log('drawn');
}
