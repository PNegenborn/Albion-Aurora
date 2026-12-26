// The world of Ship Canal: the steamer and what floats, the banks, and the
// five reaches of the canal, as tiles. Used by tools/shipcanal.js.
// Usage: node tools/shipcanal-art.js folder   (makes pictures to look at)
'use strict';
const path = require('path');
const { tileOf, png } = require('./spaceattack.js');

// A letter is a palette register: W white, y yellow, S sky (its colour changes
// down the screen), w light water, d deep water, r brick, n brown, D dark grey,
// L light grey, g grass, G dark green, s skin, b blue, c cream, R bright red
const INK = '.WySwdrnDLgGsbcR';
const PALETTE = [0, 0x3f, 0x3c, 0x1b, 0x1b, 0x06, 0x24, 0x14, 0x15, 0x2a, 0x1c, 0x04, 0x39, 0x07, 0x3e, 0x30];
const I = (c) => { const i = INK.indexOf(c); if (i < 0) throw new Error('ink ' + c); return i; };
const grid = (w, h, f) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => { const v = f(x, y); return v ? I(v) : 0; }));
const cutTile = (g, x, y) => tileOf((i, j) => g[y + j][x + i]);
const box = (x, y, a, b, c, d) => x >= a && x <= c && y >= b && y <= d;
const oval = (x, y, cx, cy, rx, ry = rx) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

// ---------------------------------------------------------------------------
//  Sprites. The steamer is 48 x 32: three wide, and the fourth sprite of a line
//  is for whatever comes to meet her
// ---------------------------------------------------------------------------
const steamer = (f) => grid(48, 32, (x, y) => {
  // black hull with a red foot; the bow is on the right
  const stem = 47 - Math.max(0, y - 17) * 0.45, stern = 1 + Math.max(0, y - 20) * 0.6;
  if (y >= 17 && y <= 31 && x >= stern && x <= stem) { if (y === 17) return 'W'; if (y > 25) return 'r'; if (y === 21 && x % 6 === 2 && x > 5 && x < 42) return 'y'; return y === 18 ? 'D' : (x + y) % 9 === 0 ? 'D' : '.' === '.' ? 'b' : ''; }
  if (y >= 13 && y < 17 && x > 40 && x < 48 && x - 40 > 17 - y) return 'b';                       // the raised bow
  if (x === 44 && y > 5 && y < 14) return 'n'; if (f && x > 38 && x < 44 && y > 5 && y < 10) return y & 1 ? 'R' : 'W'; if (!f && x > 39 && x < 44 && y > 6 && y < 10) return y & 1 ? 'R' : 'W';
  if (box(x, y, 14, 0, 20, 9)) return y < 2 ? 'D' : y < 5 ? 'R' : y < 7 ? 'W' : x === 14 ? 'n' : 'R';  // the funnel
  if (box(x, y, 8, 10, 31, 16)) { if (y === 10) return 'L'; if (y > 11 && y < 15 && x % 5 > 1 && x > 9 && x < 30) return y === 12 ? 'W' : 'b'; return 'c'; }
  if (box(x, y, 24, 3, 32, 9)) { if (y === 3) return 'n'; if (y > 4 && y < 8 && x > 25 && x < 32) return x === 29 ? 'c' : 'W'; return 'c'; }
  if (box(x, y, 33, 14, 38, 16)) return y === 14 ? 'y' : 'n';                                      // the hatch
  if (x > 1 && x < 8 && (y === 14 || (x % 3 === 0 && y > 14 && y < 17))) return 'L';
  return '';
});
const rows = (a) => grid(16, 16, (x, y) => { const c = (a[y] || '')[x]; return c && c !== '.' ? c : ''; });
const puff = (r) => grid(16, 16, (x, y) => (oval(x, y, 7.5, 7.5, r) && !(r > 4 && (x + y) % 2 && !oval(x, y, 7, 7, r - 2)) ? (oval(x, y, 6, 6, r - 1.6) ? 'W' : 'L') : ''));
const barrel = (f) => grid(16, 16, (x, y) => { const Y = y - f; return Y >= 5 && Y <= 14 && x > 1 && x < 14 && !((x < 3 || x > 12) && (Y < 7 || Y > 12)) ? (x === 4 || x === 11 ? 'D' : Y === 6 ? 'c' : Y % 3 === 0 ? 'n' : 'r') : ''; });
const crate = (f) => grid(16, 16, (x, y) => { const Y = y - f; return box(x, Y, 2, 3, 13, 14) ? (x === 2 || x === 13 || Y === 3 || Y === 14 ? 'n' : Math.abs(x - 2 - (Y - 3)) < 1.2 ? 'n' : Y % 4 === 2 ? 'n' : 'c') : ''; });
const swan = (f) => rows(['', '.....WW.........', '....WWWW........', '..RRWWWW........', '......WW........', '......WW........', '.....WW.........', f ? '.....WW...WWW...' : '.....WW.........', f ? '.....WW.WWWWWW..' : '.....WW..WWWWW..', '.....WWWWWWWWWW.', '.....WWWWWWWLWW.', '......WWWWLLWW..', '.......WWWWWW...']);
const fly = (f) => rows(f ? ['', '', '.......W........', '......WWW.......', '......WWWW......', '.R...WWWWWW.....', 'RRWWWWWWWWWWWW..', '...WWWWWWWWWLL..', '......WWWWW.....'] : ['', '', '', '', '', '.R..............', 'RRWWWWWWWWWWWW..', '...WWWWWWWWWLL..', '......WWWWW.....', '......WWWW......', '......WWW.......', '.......W........']);
const rower = (f) => rows(['', '', '.....WWW........', '.....sss........', '.....sss........', f ? '....RRRRs.......' : '.....RRRss......', f ? '....RRRR.ss.....' : '.....RRR..ss....', f ? '....RRRR...n....' : '.....RRR...n....', '....bbbbbb..n...', 'cccccccccccccncc', '.nnnnnnnnnnnnnn.', '..nnnnnnnnnnnn..', f ? '.............nn.' : '............n...']);
const gull = (f) => rows(f ? ['', '', '', '', '', '..WW......WW....', '...LWW..WWL.....', '.....WWWW.......', '......WW........'] : ['', '', '', '', '', '', '......WW........', '....WWWWWW......', '..WWL.WW.LWW....', '.WW........WW...']);
const splash = (f) => grid(16, 16, (x, y) => { const h = Math.hypot(x - 7.5, (y - 15) * 0.9); return h > 5 + f * 3 && h < 8 + f * 3 && (x * 3 + y) % 4 < 2 ? 'W' : ''; });
const coal = () => grid(16, 16, (x, y) => ((x * 7 + y * 5) % 11 < 4 && x > 3 && x < 12 ? 'D' : ''));
const PICS = [], AT = {};
const add = (n, ...g) => { AT[n] = PICS.length; PICS.push(...g); };
const cut6 = (g) => [0, 16].flatMap((y) => [0, 16, 32].map((x) => Array.from({ length: 16 }, (_, j) => g[y + j].slice(x, x + 16))));
add('SHIP', ...cut6(steamer(0)), ...cut6(steamer(1)).slice(2, 3));
add('PUFF', puff(2.6), puff(4), puff(5.6), puff(7)); add('BARREL', barrel(0), barrel(1)); add('CRATE', crate(0), crate(1)); add('SWAN', swan(0), swan(1)); add('FLY', fly(0), fly(1));
add('ROWER', rower(0), rower(1)); add('GULL', gull(0), gull(1)); add('SPLASH', splash(0), splash(1)); add('COAL', coal());

// ---------------------------------------------------------------------------
//  Tiles. The land is 18 rows high (rows 2-19 of the screen): sky, hills and
//  houses in rows 0-9, the bank from row 10 on. High water starts at row 10,
//  low water at row 14: a lock is 32 lines deep
// ---------------------------------------------------------------------------
const ROWS = 18, LAND = 10, LOW = 14;
const tiles = [], seen = new Map();
const tile = (t) => { const k = t.join(); if (!seen.has(k)) { seen.set(k, tiles.length); tiles.push(t); } return seen.get(k); };
const T = (f) => tile(tileOf((x, y) => { const v = f(x, y); return v ? I(v) : 0; }));
const SKY = T(() => 'S'), TILE = { SKY };
// water: the line where air and water meet (in front of the ships), and below it
const crest = (p) => (x, y) => { const h = [1, 0, 0, 1, 2, 2, 2, 1][(x + p) & 7]; return y < h ? '' : y === h ? 'W' : (x + y * 3) % 7 === 0 ? 'w' : y < 5 ? 'w' : (x + y) & 1 ? 'w' : 'd'; };
TILE.CREST = T(crest(0)); T(crest(2)); T(crest(4)); T(crest(6));
TILE.DEEP = T((x, y) => (y === 2 && x > 1 && x < 6 ? 'w' : 'd')); T((x, y) => (y === 6 && x > 3 ? 'w' : 'd')); TILE.BED = T((x, y) => (y < 2 + ((x >> 1) & 1) ? 'd' : (x * 5 + y * 3) % 7 === 0 ? 'D' : 'n'));
// a lock: dark stone, and water that comes up through it line by line
TILE.STONE = T((x, y) => (y === 7 || x === ((y >> 3) & 1 ? 3 : 7) ? 'D' : '')); TILE.LADDER = T((x, y) => (x === 1 || x === 6 ? 'L' : y % 4 === 1 && x > 1 && x < 6 ? 'L' : ''));
TILE.FILL = T((x, y) => (y === 7 ? 'W' : '')); for (let h = 2; h <= 8; h++) T((x, y) => (y === 8 - h ? 'W' : y > 8 - h ? ((x + y) & 1 && y < 11 - h ? 'w' : 'd') : ''));
TILE.GATE = T((x, y) => (x === 0 || x === 7 ? '' : y % 8 === 0 ? 'D' : x === 1 ? 'c' : 'n')); TILE.GATETOP = T((x, y) => (y < 3 ? 'W' : x === 0 || x === 7 ? '' : 'n')); TILE.GATEOPEN = T((x, y) => (x > 5 ? (y % 8 === 0 ? 'D' : 'n') : ''));

const paint = (w, h, f) => grid(w * 8, h * 8, f);
const pieces = {};                              // name -> { w, h, t: tiles row by row }
const piece = (name, w, h, f) => { const g = paint(w, h, f); pieces[name] = { w, h, t: Array.from({ length: h * w }, (_, i) => tile(cutTile(g, (i % w) * 8, Math.floor(i / w) * 8))) }; };
// the bank: grass on top, then the wall of the cutting
piece('bank', 1, 4, (x, y) => (y < 3 ? 'g' : y < 5 ? ((x + y) & 1 ? 'g' : 'G') : y < 16 ? ((x * 3 + y * 5) % 11 < 2 ? 'g' : 'G') : y % 8 === 7 || x === (y & 8 ? 3 : 7) ? 'D' : 'n'));
piece('quay', 1, 4, (x, y) => (y < 2 ? 'W' : y < 4 ? 'L' : y % 8 === 7 || x === (y & 8 ? 3 : 7) ? '' : 'D'));
piece('hillA', 4, 2, (x, y) => (y > 14 - 11 * Math.sin((x + 0.5) / 32 * Math.PI) ? ((x + y * 2) % 9 === 0 ? 'g' : 'G') : 'S'));
piece('hillB', 1, 1, (x, y) => ((x + y * 2) % 9 === 0 ? 'g' : 'G'));
piece('cloud', 4, 2, (x, y) => (oval(x, y, 9, 10, 8, 4) || oval(x, y, 17, 7, 8, 6) || oval(x, y, 24, 11, 7, 3) ? (y > 11 ? 'L' : 'W') : 'S'));
piece('tree', 2, 4, (x, y) => (oval(x, y, 7.5, 10, 7.4, 10) ? ((x * 5 + y * 3) % 7 < 2 ? 'g' : 'G') : y > 19 && x > 5 && x < 10 ? 'n' : 'S'));
piece('house', 4, 4, (x, y) => { if (y < 4 && x > 22 && x < 27) return 'r'; if (y >= 3 && y < 12) return x >= 11 - y && x <= 20 + y ? (y % 3 === 2 ? 'D' : 'L') : 'S'; if (y < 12 || x < 2 || x > 29) return 'S'; if (box(x, y, 5, 16, 11, 22) || box(x, y, 20, 16, 26, 22)) return x === 8 || x === 23 || y === 19 ? 'c' : 'b'; if (box(x, y, 13, 20, 18, 31)) return 'R'; return y % 4 === 3 || (x + (y & 4 ? 2 : 0)) % 6 === 0 ? 'n' : 'r'; });
piece('mill', 8, 7, (x, y) => { if (x > 49 && x < 58 && y < 24) return y < 3 ? 'D' : x === 50 ? 'n' : 'r'; if (y < 16) return 'S'; if (y === 16) return 'L'; if (x > 61) return 'S'; const wx = x % 8, wy = (y - 18) % 10; if (y > 18 && y < 48 && wx > 1 && wx < 6 && wy > 1 && wy < 8) return (Math.floor(x / 8) * 3 + Math.floor((y - 18) / 10) * 5) % 4 ? 'b' : 'y'; if (box(x, y, 24, 46, 39, 55)) return 'D'; return y % 4 === 3 ? 'n' : 'r'; });
piece('ware', 6, 5, (x, y) => { if (y < 8) return (x % 16) > 15 - y * 2 ? (x % 16 > 13 ? 'D' : 'L') : 'S'; if (y < 10) return 'D'; if (box(x, y, 16, 18, 31, 39)) return x % 4 === 0 ? '' : 'n'; if (y > 12 && y < 16) return x % 6 < 4 ? 'b' : 'c'; return y % 8 === 7 ? 'L' : 'c'; });
piece('crane', 4, 8, (x, y) => { if (y > 6 && y < 10 && x > 2) return (x + y) % 3 ? 'y' : 'n'; if (x === 4 && y >= 10 && y < 30) return 'D'; if (box(x, y, 2, 30, 7, 33)) return 'L'; if (x > 19 && x < 27) return x === 20 || x === 26 || (x + y) % 6 === 0 ? 'y' : 'S'; if (y < 7 && Math.abs(x - 23) < y * 0.7) return 'y'; if (y > 54 && x > 14) return 'D'; return 'S'; });
piece('pub', 5, 4, (x, y) => { if (y < 9) return x > 3 + (8 - y) && x < 36 - (8 - y) ? (y % 3 === 2 ? 'n' : 'r') : 'S'; if (x < 2 || x > 37) return 'S'; if (y > 10 && y < 16) return box(x, y, 6, 12, 33, 14) && (x * 3 + y * 5) % 7 < 3 ? 'y' : 'G'; if (box(x, y, 5, 18, 14, 26) || box(x, y, 25, 18, 34, 26)) return x % 5 === 4 || y === 22 ? 'W' : 'y'; if (box(x, y, 17, 18, 22, 31)) return 'G'; return (x + y) % 13 === 0 ? 'L' : 'W'; });
piece('town', 6, 7, (x, y) => { if (Math.abs(x - 24) < 7 && y < 40) { if (y < 14) return Math.abs(x - 24) < y / 2 ? 'D' : 'S'; if (oval(x, y, 24, 22, 5)) return (x === 24 && y < 23) || (y === 22 && x > 23 && x < 28) ? '' : 'W'; return y % 5 === 4 ? 'n' : 'c'; } if (y < 30) return 'S'; if (y === 30) return 'L'; const wx = x % 6, wy = (y - 32) % 9; if (wy > 1 && wy < 7 && wx > 1 && wx < 5) return wy === 2 ? 'c' : 'b'; return y % 4 === 3 ? 'n' : 'c'; });
piece('lamp', 1, 4, (x, y) => (y < 6 && x > 1 && x < 6 ? (y === 0 || y === 5 ? 'D' : 'y') : x === 3 && y > 5 ? 'D' : 'S'));
piece('gable', 1, 4, (x, y) => (y < 1 ? 'S' : x === 0 || x === 7 || (x + y) % 8 === 0 ? 'D' : 'S'));
// somebody fishing on the edge, dry and wet
for (const wet of [0, 1]) piece('angler' + wet, 2, 2, (x, y) => { if (!wet && Math.abs(y - (12 - x) * 0.6) < 0.7 && x < 9) return 'n'; if (box(x, y, 9, 1, 13, 2)) return 'G'; if (box(x, y, 9, 3, 13, 6)) return x === 9 && y === 4 ? '' : 's'; if (box(x, y, 8, 7, 13, 12)) return wet ? 'w' : 'y'; if (box(x, y, 5, 12, 13, 14)) return wet ? 'd' : 'b'; if (wet && (x * 5 + y * 3) % 11 === 0) return 'W'; return 'S'; });
// the coal stage: a hopper on legs, with a chute over the water
piece('coal', 6, 7, (x, y) => { if (y < 4) return x > 6 && x < 41 && (x * 7 + y * 3) % 5 ? '' : 'S'; if (y < 22 && x > 4 + (y > 14 ? (y - 14) * 2 : 0) && x < 43 - (y > 14 ? (y - 14) * 2 : 0)) return y < 6 ? 'L' : (x + y) % 8 === 0 ? 'D' : 'n'; if (box(x, y, 20, 22, 27, 34)) return x === 20 || x === 27 ? 'L' : 'D'; if (y > 21 && (box(x, y, 8, 22, 10, 55) || box(x, y, 37, 22, 39, 55))) return 'n'; if (y > 40 && y < 43 && x > 7 && x < 40) return 'n'; return 'S'; });
// a swing bridge end on (shut: the road crosses the canal) and on its side
piece('shut', 3, 8, (x, y) => { if (y < 2) return x > 1 && x < 22 ? 'L' : 'S'; if (y < 26) return x === 2 || x === 21 ? 'R' : x === 3 || x === 20 ? 'n' : (y === 4 || y === 5) ? 'R' : 'S'; if (y < 30) return 'L'; if (y < 34) return 'R'; if (y > 33 && y < 62 && x > 4 && x < 19) return Math.abs(x - 4 - (y - 34) / 2) < 1.4 || Math.abs(19 - x - (y - 34) / 2) < 1.4 ? 'R' : 'n'; return y > 31 && y < 62 ? 'n' : 'D'; });
const lattice = (w) => (x, y) => { const W = w * 8, m = Math.abs(x - W / 2 + 0.5) / (W / 2), top = 3 + 9 * m; if (y < top) return 'S'; if (y < top + 2) return 'R'; if (y > 21 && y < 25) return y === 22 ? 'L' : 'R'; if (y > 24) return Math.abs(x - W / 2 + 0.5) < 6 ? 'D' : 'S'; const p = (x + 64) % 16; return p < 2 || Math.abs(p - (y - top) * 16 / (21 - top)) < 1.3 ? 'R' : 'S'; };
piece('half', 5, 4, lattice(5)); piece('open', 9, 4, lattice(9));
// the lights of a bridge or a lock: red and green
for (const [n, c] of [['red', 'R'], ['green', 'g']]) piece(n, 1, 2, (x, y) => (y < 8 && box(x, y, 1, 0, 6, 7) ? (oval(x, y, 3.5, 3.5, 2.4) ? c : '') : x === 3 || x === 4 ? 'L' : 'S'));
// what drives over a closed bridge
piece('bus', 1, 1, (x, y) => (y === 7 ? (x === 1 || x === 6 ? '' : 'S') : y === 2 || y === 3 ? (x % 3 ? 'b' : 'y') : 'y'));

// ---------------------------------------------------------------------------
//  The five reaches: columns of 18 tiles. A lock is 14 wide: a gate, twelve
//  columns of water, and a gate
// ---------------------------------------------------------------------------
const LOCKW = 14;
function reach(spec) {
  const W = spec.width, m = Array.from({ length: W }, () => Array(ROWS).fill(SKY)), lock = W - 48;
  const put = (name, x, y) => { const p = pieces[name]; if (!p) throw new Error(name); for (let r = 0; r < p.h; r++) for (let c = 0; c < p.w; c++) { const q = m[x + c]; if (q) { const t = p.t[r * p.w + c]; if (t !== SKY) q[y + r] = t; } } };
  for (let x = 0; x < W; x += 13) put('cloud', x + (x * 7) % 5, (x * 3) % 4 & 3);
  for (let x = 0; x + 4 <= W; x += 4) if ((x / 4) % 5 < 3 || spec.hills) put('hillA', x, LAND - 2);
  for (let x = 0; x < W; x++) { const town = spec.quays && spec.quays.some(([a, b]) => x >= a && x < b); put(town || x >= lock - 2 ? 'quay' : 'bank', x, LAND); }
  for (const [n, x] of spec.things) put(n, x, LAND - pieces[n].h);
  for (let x = 0; x < W; x++) { const up = x >= lock + LOCKW, s = up ? LAND : LOW; if (x >= lock && x < lock + LOCKW) continue; m[x][s] = TILE.CREST + (x & 3); for (let y = s + 1; y < ROWS - 1; y++) m[x][y] = TILE.DEEP + ((x * 3 + y) % 5 === 0 ? 1 : 0); m[x][ROWS - 1] = TILE.BED; }
  for (let x = lock; x < lock + LOCKW; x++) { for (let y = LAND; y < ROWS - 1; y++) m[x][y] = x === lock + 3 || x === lock + 10 ? TILE.LADDER : TILE.STONE; m[x][ROWS - 1] = TILE.BED; }
  return { name: spec.name, m, W, lock };
}
// bridge: its first column (three wide when shut; it needs three free on both
// sides). coal: the stage. angler: his first column. float: [what, column]
const REACHES = [
  { name: 'EASTHAM', width: 176, sky: 0, time: 75, quays: [[0, 22], [96, 112]], things: [['ware', 1], ['crane', 8], ['ware', 13], ['tree', 24], ['house', 30], ['tree', 35], ['tree', 60], ['house', 64], ['pub', 84], ['coal', 100], ['tree', 114], ['house', 118], ['house', 122], ['lamp', 126]], bridge: [48], coal: [100], angler: [40, 90], float: [['BARREL', 36], ['SWAN', 62], ['BARREL', 80], ['BARREL', 94], ['ROWER', 116]] },
  { name: 'LATCHFORD', width: 208, sky: 1, time: 80, hills: 1, quays: [[124, 142]], things: [['tree', 2], ['tree', 6], ['house', 12], ['tree', 28], ['pub', 34], ['tree', 41], ['house', 66], ['tree', 72], ['tree', 76], ['mill', 100], ['coal', 130], ['tree', 144], ['house', 148], ['lamp', 158]], bridge: [52, 114], coal: [130], angler: [22, 82, 94], float: [['SWAN', 30], ['BARREL', 44], ['CRATE', 58], ['ROWER', 70], ['BARREL', 90], ['SWAN', 104], ['CRATE', 122], ['BARREL', 146]] },
  { name: 'IRLAM', width: 224, sky: 2, time: 85, quays: [[60, 92]], things: [['tree', 4], ['house', 10], ['house', 14], ['tree', 22], ['mill', 60], ['mill', 69], ['coal', 80], ['tree', 96], ['pub', 118], ['tree', 126], ['house', 154], ['tree', 160], ['lamp', 172]], bridge: [40, 104, 140], coal: [80], angler: [26, 52, 130, 164], float: [['BARREL', 32], ['CRATE', 36], ['SWAN', 50], ['ROWER', 66], ['BARREL', 88], ['CRATE', 98], ['SWAN', 114], ['BARREL', 124], ['BARREL', 134], ['CRATE', 152], ['ROWER', 160]] },
  { name: 'BARTON', width: 240, sky: 3, time: 88, quays: [[20, 44], [112, 150]], things: [['tree', 2], ['ware', 20], ['mill', 32], ['tree', 70], ['pub', 76], ['ware', 112], ['crane', 120], ['coal', 126], ['ware', 142], ['house', 178], ['tree', 184], ['lamp', 190]], bridge: [54, 62, 98, 164], coal: [126], angler: [12, 84, 154, 172], float: [['CRATE', 26], ['BARREL', 34], ['CRATE', 42], ['ROWER', 58], ['BARREL', 76], ['SWAN', 86], ['BARREL', 94], ['CRATE', 110], ['BARREL', 120], ['ROWER', 140], ['CRATE', 156], ['SWAN', 172], ['BARREL', 182]] },
  { name: 'MODE WHEEL', width: 255, sky: 4, time: 92, quays: [[60, 100], [130, 255]], things: [['tree', 4], ['mill', 60], ['mill', 69], ['coal', 80], ['ware', 90], ['pub', 120], ['mill', 132], ['ware', 142], ['mill', 166], ['crane', 176], ['ware', 184], ['lamp', 200], ['town', 224], ['ware', 232], ['town', 240], ['mill', 247]], bridge: [30, 46, 106, 154], coal: [80], angler: [18, 40, 124], float: [['BARREL', 24], ['CRATE', 28], ['ROWER', 42], ['CRATE', 56], ['SWAN', 66], ['BARREL', 74], ['CRATE', 98], ['ROWER', 114], ['BARREL', 124], ['CRATE', 134], ['BARREL', 140], ['SWAN', 150], ['CRATE', 166], ['BARREL', 176], ['ROWER', 188], ['CRATE', 198]] },
];
const reaches = REACHES.map((r) => Object.assign(reach(r), { spec: r }));
module.exports = { INK, PALETTE, I, PICS, AT, tiles, TILE, pieces, reaches, ROWS, LAND, LOW, LOCKW, steamer };

if (require.main === module) {
  const out = process.argv[2], G = PALETTE.map((c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85]);
  const px = (t, x, y) => { const b = t[y * 4 + (x >> 1)]; return x & 1 ? b & 15 : b >> 4; };
  const all = Object.values(pieces), big = []; let W = 0;
  // the reaches under each other, cut in strips of 128 columns, with a steamer in each
  const strips = reaches.flatMap((r) => [0, 128].map((o) => [r, o])), ship = steamer(0);
  png(path.join(out, 'sc-world.png'), 1024, strips.length * 152, (x, y) => {
    const n = Math.floor(y / 152), Y = y % 152, [r, o] = strips[n], c = r.m[o + (x >> 3)]; if (!c || Y >= 144) return [40, 40, 40];
    if (o === 0 && x >= 40 && x < 88 && Y >= 88 && Y < 114) { const s = ship[Y - 88][x - 40]; if (s) return G[s]; }
    return G[px(tiles[c[Y >> 3]], x & 7, Y & 7)];
  });
  png(path.join(out, 'sc-cast.png'), 12 * 48, Math.ceil(PICS.length / 12) * 48, (x, y) => { const g = PICS[Math.floor(y / 48) * 12 + Math.floor(x / 48)], c = g && g[Math.floor(y % 48 / 3)][Math.floor(x % 48 / 3)]; return g ? (c ? G[c] : [110, 150, 190]) : [40, 40, 40]; });
  const cols = new Set(reaches.flatMap((r) => r.m.map((c) => c.join())));
  console.log(`${tiles.length} tiles, ${PICS.length} sprite pictures, ${cols.size} different columns, ${reaches.reduce((a, r) => a + r.W, 0)} columns in all`);
}
