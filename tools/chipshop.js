// Builds Chip Shop Panic: the people, the shop, the music, the loading screen
// and the tape (tapes/chipshop.atb and .wav). The game is
// tapes/chipshop/game.asm.
// Usage: node tools/chipshop.js [--pictures folder]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const K = require('./spaceattack.js');
const { tileOf, glyph, dbs, tone, hiss, fade, png, PAL, BAYER, near } = K;
const { bars, makeBand } = require('./band.js');
const DIR = path.join(__dirname, '..', 'tapes', 'chipshop');

// ---------------------------------------------------------------------------
//  Colours. A letter is a palette register: W white, y yellow, O gold, g green,
//  r red, n brown, s skin, H the floor of the shop, D dark grey, L light grey,
//  b blue, p pink, K black, c cyan, o orange
// ---------------------------------------------------------------------------
const INK = '.WyOgrnsHDLbpKco', PALETTE = [0, 0x3f, 0x3c, 0x38, 0x08, 0x30, 0x24, 0x39, 0x01, 0x15, 0x2a, 0x07, 0x37, 0, 0x1f, 0x34];
const I = (c) => INK.indexOf(c);
const grid = (w, h, f) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => { const v = f(x, y); return typeof v === 'string' ? Math.max(0, I(v)) : v || 0; }));
const paint = (f) => grid(16, 16, f);
const outline = (g) => g.map((r, y) => r.map((c, x) => (c || ![[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => (g[y + b] || [])[x + a])) ? c : I('K')));
const art = (rows) => outline(paint((x, y) => (rows[y] || '')[x]));
const disc = (x, y, cx, cy, rx, ry = rx) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

// ---- people, looking to the left ----
const face = (x, y, cross, skin = 's') => {
  if (y > 14) return x > 5 && x < 11 ? skin : 0;
  if (cross && y >= 5 && y <= 6 && x >= 2 && x <= 5 && x - y === -2) return 'K';
  if (x >= 3 && x <= 4 && y >= 7 && y <= 8) return x === 3 ? 'K' : 'W';
  if (cross && disc(x, y, 5, 12, 1.8, 1.4)) return 'K';
  if (!cross && y === 12 && x >= 3 && x <= 6) return 'n';
  if (x >= 9 && x <= 10 && y >= 8 && y <= 9) return 'O';
  if (disc(x, y, 7, 9, 5.2, 5.4) || (x === 1 && y >= 9 && y <= 10)) return cross ? 'r' : skin;
  return 0;
};
const HATS = [
  (x, y) => (y >= 2 && y <= 5 && disc(x, y, 7.5, 5, 6.2, 3.4) ? ((x + y) & 3 ? 'D' : 'L') : y === 6 && x <= 6 ? 'D' : 0),                                             // flat cap
  (x, y) => { for (const [a, b] of [[4, 3], [8, 2], [12, 4], [13, 8], [12, 12]]) if (disc(x, y, a, b, 2.3)) return disc(x, y, a, b, 1) ? 'W' : 'p'; return x > 9 && y > 3 && y < 12 && disc(x, y, 8, 8, 5.5) ? 'n' : 0; }, // curlers
  (x, y) => (y <= 6 && Math.abs(x - 8) < 1.6 + (y < 3 ? 1.5 : 0.8) ? (y < 3 ? 'p' : 'g') : x === 10 && y === 11 ? 'W' : 0),                                               // punk
  (x, y) => (y >= 1 && y <= 6 && disc(x, y, 8, 6, 5.4, 5) ? (y === 5 ? 'W' : 'b') : y === 6 && x >= 5 && x <= 12 ? 'b' : disc(x, y, 8, 0.6, 1.4) ? 'W' : 0),              // bobble hat
  (x, y) => (y <= 6 && disc(x, y, 8, 6, 5.6, 6.2) ? (x < 6 && x > 3 && y > 2 && y < 6 ? 'c' : 'D') : y === 7 && x > 1 && x < 14 && x !== 3 && x !== 4 ? 'K' : 0),          // the constable
  (x, y) => (disc(x, y, 12, 4, 2.6) ? 'L' : y < 7 && disc(x, y, 8, 7, 5.6, 5) ? 'L' : x > 9 && y < 13 && disc(x, y, 8, 8, 5.6) ? 'L' : y >= 7 && y <= 8 && x === 5 ? 'y' : 0),  // granny
];
const head = (h, cross) => outline(paint((x, y) => h(x, y) || face(x, y, cross)));
const legs = (x, y, st, c, shoe = 'K') => { if (y < 10) return 0; for (const [cx, up] of st ? [[4.5, 0], [10.5, 1]] : [[6, 0], [9, 0]]) { if (y < 14 - up && Math.abs(x - cx) < 1.6) return c; if (y >= 14 - up && y <= 15 - up && x > cx - 3.2 && x < cx + 1.6) return shoe; } return 0; };
const coat = (c, d, l) => (st) => outline(paint((x, y) => {
  if (y >= 3 && y <= 8 && Math.abs(x - (st ? 5 : 8) + (y > 6 ? 1 : 0)) < 1.6) return y > 7 ? 's' : d;
  if (y < 11 && x >= 4 - (y > 6 ? 1 : 0) && x <= 12) return x === 4 || y === 0 ? d : (x === 5 && (y === 3 || y === 6)) ? 'y' : c;
  return legs(x, y, st, l);
}));
const BODIES = [coat('r', 'n', 'D'), coat('b', 'c', 'L'), coat('g', 'y', 'n'), coat('p', 'W', 'b')];

// ---- the cook ----
const HAT = (x, y) => (y < 6 && y >= 0 && (disc(x, y, 5, 2.6, 2.7) || disc(x, y, 8, 1.8, 2.6) || disc(x, y, 11, 2.6, 2.7) || (y > 2 && x > 3 && x < 13)) ? 'W' : y === 6 && x > 2 && x < 13 ? 'L' : 0);
const cookHead = [
  outline(paint((x, y) => HAT(x, y) || (x > 9 && y > 6 && y < 12 && disc(x, y, 7.5, 9, 5.6) ? 'o' : face(x, y, false)))),
  outline(paint((x, y) => HAT(x, y) || (y > 14 ? (x > 5 && x < 11 ? 's' : 0) : (x === 5 || x === 10) && y > 7 && y < 10 ? 'K' : y === 12 && x > 5 && x < 10 ? 'r' : disc(x, y, 7.5, 9, 5.4) ? (x < 4 || x > 11 ? 'o' : 's') : 0))),
  outline(paint((x, y) => HAT(x, y) || (y > 14 ? (x > 5 && x < 11 ? 's' : 0) : disc(x, y, 7.5, 9, 5.4) ? 'o' : 0)))];
const cookSide = (st, tray) => outline(paint((x, y) => {
  if (tray && y >= 3 && y <= 4 && x < 6) return y === 3 ? 'L' : 'D'; if (tray && y >= 0 && y < 3 && x > 0 && x < 5) return x & 1 ? 'O' : 'y';
  if (y >= 4 && y <= 5 && x >= 3 && x <= 8) return 's';
  if (y < 11 && x >= 4 && x <= 12) return x < 9 ? 'W' : y === 5 ? 'W' : 'c'; return legs(x, y, st, 'b');
}));
const cookFront = (st) => outline(paint((x, y) => { if (y > 1 && y < 8 && (x === 2 || x === 13 || x === 3 || x === 12)) return y > 6 ? 's' : 'c'; if (y < 11 && x > 3 && x < 12) return x > 4 && x < 11 && y > 1 ? 'W' : 'c'; if (y >= 10) { const l = Math.abs(x - 5.5) < 1.6, r = Math.abs(x - 9.5) < 1.6; if ((l && y < (st ? 15 : 13)) || (r && y < (st ? 13 : 15))) return 'b'; if ((l && y === (st ? 15 : 13)) || (r && y === (st ? 13 : 15))) return 'K'; } return 0; }));
const cookBack = (st) => cookFront(st).map((r, y) => r.map((c, x) => (c === 1 ? (y === 4 || (x === 7 && y > 4 && y < 9) ? 1 : 14) : c)));
const PICS = [], AT = {};
const add = (n, ...g) => { AT[n] = PICS.length; PICS.push(...g); };
for (const c of [false, true]) add(c ? 'CROSS' : 'HEAD', ...HATS.map((h) => head(h, c)));
add('BODY', ...BODIES.flatMap((b) => [b(0), b(1)]));
add('CHEAD', ...cookHead);
add('CBODY', cookSide(0, false), cookSide(1, false), cookSide(0, true), cookSide(1, true), cookFront(0), cookFront(1), cookBack(0), cookBack(1));

// ---- the shop: things of 16 x 16 on the board over the counter ----
const BOARD = 'K';
const board = (rows) => paint((x, y) => (rows[y] || '')[x] && rows[y][x] !== '.' ? rows[y][x] : BOARD);
const FISH = ['', '', '', '..........OO....', '....OOOOOO.OO...', '..OOyyyyyyOOOOO.', '.OOKyyOyyyyOOyO.', '.OyyyyyyOyyyOOO.', '.OOyyOyyyyyOOyO.', '..OOyyyyOyOOOOO.', '....OOOOOO.OO...', '..........OO....'];
const CHIPS = ['', '....y..O..y.....', '...yy.OO.yy.O...', '...yyOOyyyOOO...', '...yyOOyyOOyy...', '..WyyOOyyOOyyW..', '..WWWWWWWWWWWW..', '..WrWWrWWrWWrW..', '...WrWWrWWrWW...', '...WrWWrWWrWW...', '....WrWWrWWW....', '....WrWWrWWW....', '....WWWWWWWW....', '.....WWWWWW.....'];
const PEAS = ['', '', '', '....ggg.gg......', '...gyggggygg....', '..ggggygggggg...', '.WWWWWWWWWWWWW..', '.WLWWWWWWWWWLW..', '..WWWgWWWgWWW...', '..WLWWWgWWWLW...', '...WWWWWWWWW....', '...WLWWWWWLW....', '....WWWWWWW.....'];
const PIE = ['', '', '......y..y......', '.......yy.......', '....OOOOOOOO....', '..OOyOOOOOOyOO..', '.OOOOOnOOnOOOOO.', '.OOyOOnOOnOOyOO.', 'nOnOnOnOnOnOnOnO', '.nnnnnnnnnnnnnn.', '..LLLLLLLLLLLL..', '..LWLWLWLWLWLL..', '...LLLLLLLLLL...'];
const COIN = paint((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); if (d > 7) return BOARD; if (d > 5.8) return 'O'; const P = ['..##.', '.#..#', '.#...', '###..', '.#...', '#####'][y - 5]; return P && P[x - 5] === '#' ? 'n' : 'y'; });
const HUFF = paint((x, y) => { const d = disc(x, y, 7.5, 7, 7, 5.8); if (d) return (x === 7 || x === 8) && ((y > 2 && y < 8) || y === 9 || y === 10) ? 'W' : 'r'; return y > 11 && y < 15 && x > 9 && x < 13 && x - 9 < 16 - y ? 'r' : BOARD; });
const ICONS = [...[FISH, CHIPS, PEAS, PIE].map(board), COIN, HUFF];
const gull = (f) => paint((x, y) => (disc(x, y, 4, 5, 2.6) ? (x === 3 && y === 4 ? 'K' : 'W') : y >= 5 && y <= 6 + f && x < 2 ? 'O' : disc(x, y, 8.5, 9, 5.4, 3.4) ? (y < 9 && x > 5 ? (f ? 'D' : 'L') : 'W') : f && y > 2 && y < 7 && x > 7 && x - y > 3 && x < 14 ? 'L' : x > 12 && y > 7 && y < 10 ? 'K' : y > 11 && y < 15 && (x === 7 || x === 10) ? 'O' : BOARD));
const cut = (g) => [[0, 0], [8, 0], [0, 8], [8, 8]].map(([x, y]) => tileOf((i, j) => g[y + j][x + i]));
const wide = (g) => Array.from({ length: (g.length / 8) * (g[0].length / 8) }, (_, n) => { const w = g[0].length / 8, x = (n % w) * 8, y = Math.floor(n / w) * 8; return tileOf((i, j) => g[y + j][x + i]); });

// ---- what is cooking: 32 x 16, nothing / cooking (2) / ready / burnt ----
const chip = (x, y, off) => ((x * 3 + y * 2 + off) % 11 < 4) !== ((x - y * 2 + off + 64) % 9 < 3);
const smoke = (x, y) => y < 6 && Math.abs(((x * 5 + 3) % 32) / 3 - 5 - Math.sin(y)) < 2.4 && (x + y) & 1;
const cooking = (s, st) => grid(32, 16, (x, y) => {
  if (x < 1 || x > 30 || y < 1) return 'K'; if (s !== 3 && (x < 3 || x > 28 || y < 3 || y > 14)) return x < 2 || y < 2 ? 'W' : 'L';
  const bub = (st === 1 || st === 2) && ((x * 7 + y * 5 + st * 9) % 23 === 0 || (x * 3 + y * 11 + st * 5) % 29 === 0); if (st === 4 && smoke(x, y)) return 'L';
  if (s === 0) { const f = [[9, 7], [21, 10]].some(([cx, cy]) => disc(x, y, cx, cy, 5.4, 2.4) || (x > cx + 4 && x < cx + 8 && Math.abs(y - cy) < x - cx - 3)); if (bub) return 'W'; if (st && f) return st < 3 ? 's' : st === 3 ? ((x * 3 + y) % 7 === 0 ? 'y' : 'O') : 'K'; return st === 4 ? 'D' : 'n'; }
  if (s === 1) { if (bub) return 'W'; if (st && chip(x, y, 0) && y > 3) return st < 3 ? 's' : st === 3 ? ((x + y) % 5 ? 'y' : 'O') : 'K'; return st === 4 ? 'D' : st === 3 ? 'O' : 'n'; }
  if (s === 2) { const p = (x % 4 === 1 && y % 4 === 1) || (x % 4 === 3 && y % 4 === 3); if (!st) return 'D'; if (bub) return 'W'; if (st === 4) return p ? 'K' : 'n'; return st < 3 ? (p ? 'D' : y > 7 ? 'g' : 'D') : p ? 'y' : 'g'; }
  if (y < 3 || y > 14 || x < 3 || x > 28) return y < 2 ? 'W' : 'D'; const pie = (cx) => (y > 6 && y < 11 && disc(x, y, cx, 11, 5.4, 4.6)) || (y >= 11 && y < 14 && Math.abs(x - cx) < 5.2 - (y - 11) * 0.7), on = pie(9.5) || pie(22);
  if (st && on) return st < 3 ? (y >= 11 ? 'L' : 's') : st === 3 ? (y >= 11 ? 'n' : (x + y) % 6 ? 'O' : 'y') : 'K'; if (st === 1 || st === 2) return (x + y * 3 + st * 2) % 5 < 2 ? 'o' : 'r'; return st === 3 ? 'n' : 'K';
});
const NAMES = ['FISH', 'CHIP', 'PEAS', 'PIES'];
const front = (n) => { const g = [...n].map((c) => glyph(c)); return grid(32, 16, (x, y) => { if (y === 0) return 'W'; if (y > 13) return 'D'; const gy = y - 4; if (gy >= 0 && gy < 8 && g[x >> 3][gy] >> (7 - (x & 7)) & 1) return 'W'; if (y > 2 && y < 12) return 'b'; return 'L'; }); };
const COOK = [0, 1, 2, 3].map((s) => [0, 1, 2, 3, 4].map((st) => cooking(s, st)));

// ---- little tiles ----
const t8 = (f) => tileOf((x, y) => { const v = f(x, y); return typeof v === 'string' ? Math.max(0, I(v)) : v; });
const bar = (w, c) => t8((x, y) => (y > 1 && y < 7 ? (x < w ? c : 'D') : 'n'));
const LITTLE = [
  ['NONE', t8(() => 0)], ['AWNING', t8((x, y) => (y === 7 ? (x > 0 && x < 7 ? 'r' : 0) : 'r')), t8((x, y) => (y === 7 ? (x > 0 && x < 7 ? 'W' : 0) : 'W'))],
  ['FLOOR', t8((x, y) => (x === 7 || y === 7 ? 'K' : 'D')), t8((x, y) => (x === 7 || y === 7 ? 'K' : 'L'))],
  ['HALL', t8((x, y) => (y === 7 && x % 8 < 7 ? 'H' : x === 7 ? 'H' : 'H'))], ['RAIL', t8((x, y) => (y === 3 ? 'O' : y === 4 ? 'n' : y === 5 ? 'K' : 'H'))], ['POST', t8((x, y) => (x > 2 && x < 5 ? (x === 3 ? 'y' : 'O') : y === 3 ? 'O' : y === 4 ? 'n' : y === 5 ? 'K' : 'H'))],
  ['WALL', t8((x, y) => (x === 7 || y === 7 ? 'L' : 'W'))], ['PIP', t8((x, y) => (x > 1 && x < 6 && y > 0 && y < 6 ? (y === 1 || x === 2 ? 'W' : 'g') : x === 7 || y === 7 ? 'L' : 'W'))],
  ['BOARD', t8(() => BOARD)], ['BAR', ...[0, 2, 4, 6, 8].map((w) => bar(w, 'g')), ...[0, 2, 4, 6, 8].map((w) => bar(w, 'r'))],
  ['STAR', t8((x, y) => (['...##...', '...##...', '########', '.######.', '..####..', '.######.', '.##..##.', '.#....#.'][y][x] === '#' ? 'y' : 0))],
  ['SCRAP', t8((x, y) => (['........', '.#.##.#.', '.######.', 'WWWWWWWW', 'WrWWrWWW', '.WWrWWr.', '.WWWWWW.', '........'][y][x].replace('#', 'O')))],
];
const misc = [], TILE = {}; for (const [n, ...t] of LITTLE) { TILE[n] = misc.length; misc.push(...t); }

const L = Object.assign({}, K.BIG, { H: ['##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##'], O: ['.#####.', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'], I: ['.#####.', '..###..', '..###..', '..###..', '..###..', '..###..', '.#####.'], N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##'] });
// ---- the title page: the shop from across the road, on a Friday night ----
// Tiles 0 and 1 are the bulbs, which change places. One letter of the neon is
// loose: its tiles are together (FLICK), and there is a dark copy of them.
const STAGE = (() => {
  const tiles = [], seen = new Map(), map = Array(768).fill(255), dark = []; let over = 1e9, flick = 0;
  const put = (r, c, f, share = true) => { const t = t8(f), k = (tiles.length >= over ? 'o' : '') + t.join(); if (share && seen.has(k)) { map[r * 32 + c] = seen.get(k); return; } if (share) seen.set(k, tiles.length); map[r * 32 + c] = tiles.length; tiles.push(t); };
  const area = (r0, c0, rows, cols, f) => { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) put(r0 + r, c0 + c, (x, y) => f(c * 8 + x, r * 8 + y)); };
  const bulb = (on) => (x, y) => { const d = Math.hypot(x - 3.5, y - 4); return y === 0 ? 'D' : d < 1.5 ? (on ? 'W' : 'O') : d < 2.6 ? (on ? 'y' : 'n') : 0; };
  for (let c = 2; c < 30; c++) put(8, c, bulb(c & 1));
  // neon: a white tube with a coloured edge
  const neon = (ch, W, H, k, lit, off) => { const on = (x, y) => { const l = L[ch][Math.floor((y - ((H - 7 * k) >> 1)) / k)]; return !!l && l[Math.floor((x - ((W - 7 * k) >> 1)) / k)] === '#'; };
    return (x, y) => (!on(x, y) ? 0 : [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => on(x + a, y + b)) ? (off ? 'K' : 'W') : off ? 'D' : lit); };
  [...'CHIP SHOP'].forEach((ch, i) => { if (ch !== ' ') area(2, 7 + i * 2, 2, 2, neon(ch, 16, 16, 2, 'c')); });
  [...'PANIC!'].forEach((ch, i) => { const f = neon(ch, 24, 24, 3, 'p'), g = neon(ch, 24, 24, 3, 'p', true); if (i === 3) flick = tiles.length;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { put(4 + r, 7 + i * 3 + c, (x, y) => f(c * 8 + x, r * 8 + y), i !== 3); if (i === 3) dark.push(t8((x, y) => g(c * 8 + x, r * 8 + y))); } });
  for (let c = 2; c < 30; c++) put(7, c, (x, y) => (y > 5 ? 'n' : (c === 9 || c === 22) && x > 2 && x < 5 ? 'D' : 0));            // the roof, and what the sign stands on
  for (let c = 2; c < 30; c++) put(9, c, (x, y) => { const k = c >> 1 & 1 ? 'W' : 'r', q = (c & 1) * 8 + x; return y > 4 && (q < y - 4 || q > 19 - y) ? 0 : y === 0 ? 'D' : k; });
  const brick = (x, y) => (y % 4 === 3 || (x + (y & 4 ? 4 : 0)) % 8 === 7 ? 'K' : 'n'), tiled = (x, y) => (x === 7 || y === 7 ? 'L' : (x + y) % 16 < 0 ? 0 : 'W');
  for (let r = 10; r < 21; r++) for (const c of [2, 3, 28]) put(r, c, brick);
  // the lit window where the cook looks out, and the wall of the shop beside it
  area(15, 4, 3, 10, (x, y) => (x < 2 || x > 77 || y < 2 ? 'W' : y > 18 && y < 21 && x > 50 && x < 74 ? 'n' : y > 10 && y < 19 && x > 52 && x < 72 && x % 7 < 4 ? (x % 14 < 7 ? 'g' : 'r') : 'y'));
  for (let r = 15; r < 18; r++) for (let c = 14; c < 18; c++) put(r, c, brick);
  // the door stands open, and it is warm inside
  area(15, 21, 6, 3, (x, y) => (x > 21 || y < 2 ? 'W' : y > 40 ? 'n' : 'O'));
  for (let r = 15; r < 21; r++) for (let c = 24; c < 28; c++) put(r, c, brick);
  area(16, 25, 2, 2, (x, y) => (x === 0 || x === 15 || y === 0 || y === 15 ? 'K' : FISH[y] && FISH[y][x] && FISH[y][x] !== '.' ? FISH[y][x] : 'b'));
  // what people pass behind: the front under the window, the door post, the house next door
  over = tiles.length;
  for (let r = 18; r < 21; r++) for (let c = 2; c < 18; c++) put(r, c, r === 18 ? (x, y) => (y < 3 ? 'L' : y === 3 ? 'K' : 'b') : r === 20 ? (x, y) => (y > 5 ? 'K' : 'b') : tiled);
  for (let r = 15; r < 21; r++) for (let c = 18; c < 21; c++) put(r, c, brick);
  for (let r = 6; r < 21; r++) for (let c = 29; c < 32; c++) if (r > 9) put(r, c, (x, y) => (y % 4 === 3 || (x + (y & 4 ? 4 : 0)) % 8 === 7 ? 'K' : 'D'));
  for (let c = 0; c < 32; c++) put(21, c, (x, y) => (y === 0 ? 'L' : y > 5 ? 'K' : x === 7 && c % 3 === 0 ? 'K' : 'D'));
  if (tiles.length > 254) throw new Error('title page: too many tiles');
  return { tiles, map, over, inc: `N_STAGE  equ ${tiles.length}\nSTAGE_OVER equ ${over}\nFLICK    equ ${flick}\nN_FLICK  equ ${dark.length}\ng_stage:\n${dbs(tiles.flat(), 16)}\ng_dark:\n${dbs(dark.flat(), 16)}\ng_stagemap:\n${dbs(map, 32)}\n` };
})();
const shop = [...NAMES.flatMap((n) => wide(front(n))), ...COOK.flatMap((c) => wide(c[0])), ...ICONS.flatMap(cut), ...[0, 1].flatMap((f) => cut(gull(f)))];
const T_WHITE = misc.length, T_COLOUR = T_WHITE + 58, T_FRONT = T_COLOUR + 58, T_COOK = T_FRONT + 32, T_ICON = T_COOK + 32, T_GULL = T_ICON + ICONS.length * 4, T_STAGE = T_FRONT, T_SPR = T_FRONT + Math.max(shop.length, STAGE.tiles.length), TOTAL = T_SPR + PICS.length * 4;
// the stage of the title page and the shop have the same place: only one of them is in video RAM
if (T_FRONT + shop.length > 256 || TOTAL > 448) throw new Error(`too many tiles: ${T_SPR} ${TOTAL}`);

// ---------------------------------------------------------------------------
//  The music: a boogie of our own. Twelve bars, three chords, and a swing:
//  game.asm makes every first half of a beat longer than the second
// ---------------------------------------------------------------------------
const THEME = {
  A: [bars('. D#5 E5 G5 . A5 G5 .', 'C6 . A5 G5 . . . .', '. D#5 E5 G5 . A5 C6 .', 'A#5 A5 G5 E5 C5 . . .'), 'C C C C'],
  B: [bars('. D#5 F5 A5 . C6 A5 .', 'D#6 . C6 A5 . . . .', '. D#5 E5 G5 . A5 G5 .', 'C6 . . A5 C6 . . .'), 'F F C C'],
  C: [bars('D6 . B5 G5 . F5 G5 .', 'C6 . A5 F5 . D#5 F5 .', 'E5 G5 A5 C6 . D#6 E6 C6', 'G5 . F5 D5 B4 . G4 .'), 'G F C G'],
  A2: [bars('C6 C6 . C6 . A5 C6 .', 'D#6 D6 C6 A5 G5 . . .', 'C6 C6 . C6 . A5 C6 .', 'E6 . D#6 . D6 . C6 .'), 'C C C C'],
  B2: [bars('C6 C6 . C6 . A5 C6 .', 'D#6 D6 C6 A5 F5 . . .', 'G5 G5 . A5 . C6 . A5', 'C6 - - - . . . .'), 'F F C C'],
  C2: [bars('G5 . B5 . D6 . F6 .', 'F6 D#6 C6 A5 F5 . . .', 'E6 . C6 A5 G5 E5 . G5', 'C6 . . G5 C6 . . .'), 'G F C C'],
  OVER: [bars('C6 - A#5 - A5 - G#5 -', 'G5 - - - . . . .', 'D#5 - D5 - C5 - B4 -', 'C5 - - - - - . .'), 'C C G C'],
};
const { pattern, patterns, chordTable } = makeBand(THEME);
// Monday strolls, Tuesday answers itself, Wednesday is the slow blues, Thursday is in minor (the gull), Friday runs
const V = [{ up: 0, beat: 'boogie' }, { up: 3, beat: 'boogie', echo: 1 }, { up: -2, beat: 'strut' }, { up: -3, beat: 'boogie', minor: 1, echo: 1 }, { up: 5, beat: 'boogie', run: 1 }], TEMPO = [8, 7, 9, 8, 6];
const whole = (v) => ['A', 'B', 'C', 'A2', 'B2', 'C2'].map((n) => pattern(n, V[v]));
const LOOP = 255, STOP = 254, SONGS = {};
for (let v = 0; v < 5; v++) SONGS['DAY' + v] = [TEMPO[v], ...whole(v), LOOP];
SONGS.TITLE = [8, ...whole(0), ...whole(1), ...whole(4), LOOP]; SONGS.WON = [7, pattern('A2', V[4]), pattern('C2', V[4]), STOP]; SONGS.OVER = [9, pattern('OVER', V[2]), STOP];
const songNames = Object.keys(SONGS);
const SFX = {
  DROP: hiss(22, (i) => 2 + (i % 3), (i) => (i < 3 ? 14 : 12 - (i >> 1))), DING: tone(26, (i) => (i & 1 ? 2637 : 2093), fade(14)), TAKE: tone(7, (i) => 500 + 160 * i, (i) => 13 - i),
  HAND: tone(8, (i) => (i < 4 ? 784 : 1175), (i) => 14 - i), TILL: tone(26, (i) => (i < 4 ? 1568 : i < 7 ? 1047 : [2093, 2637, 3136][i % 3]), (i) => (i < 7 ? 13 : 15 - (i >> 1))),
  BURNT: tone(36, (i) => ((i >> 3) & 1 ? 660 : 880), (i) => (i % 8 < 6 ? 13 : 4)), SCRAPE: hiss(5, (i) => 10 + 3 * (i & 1), (i) => 11 - i),
  HUFF: tone(30, (i) => 170 - 3 * i + 40 * ((i >> 1) & 1), fade(15)), GULL: tone(30, (i) => { const q = i % 10; return q < 7 ? 1500 - 90 * q : 900; }, (i) => (i % 10 < 7 ? 13 : 0)),
  SHOO: hiss(20, (i) => 4 + (i % 4) * 3, fade(14)), SCRAPS: tone(32, (i) => [523, 659, 784, 1047, 1319, 1047, 1319, 1568][i >> 2], (i) => 14 - (i & 3) * 2), TICK: tone(3, () => 1760, (i) => 10 - 3 * i), EXTRA: tone(48, (i) => [784, 1047, 1319, 1568][(i >> 2) & 3], (i) => 14 - (i & 3) * 2),
};

// ---- the days: customers, frames between them, frames for one step of patience (32), and what they ask for: 1 fish 2 chips 4 peas 8 pie ----
const DAYS = [[8, 165, 40, [2, 1, 2, 3, 2, 3, 1, 3]], [12, 135, 35, [2, 3, 6, 3, 4, 6, 5, 3]], [15, 115, 31, [2, 10, 3, 6, 8, 10, 12, 3]], [18, 100, 28, [3, 10, 6, 14, 2, 9, 3, 7]], [26, 84, 25, [3, 7, 10, 14, 11, 6, 3, 15]]];
const equ = (n, v) => `${n.padEnd(8)} equ ${v}\n`;
let inc = '; Made by tools/chipshop.js. Change the drawings, the days and the music there.\n';
inc += equ('T_WHITE', T_WHITE) + equ('T_COLOUR', T_COLOUR) + equ('T_FRONT', T_FRONT) + equ('T_COOK', T_COOK) + equ('T_ICON', T_ICON) + equ('T_GULL', T_GULL) + equ('T_SPR', T_SPR) + equ('T_STAGE', T_STAGE) + equ('N_MISC', misc.length) + equ('N_SHOP', shop.length) + equ('N_SPR', PICS.length * 4);
for (const [n, v] of Object.entries(TILE)) inc += equ('T_' + n, v);
for (const [n, v] of Object.entries(AT)) inc += equ('P_' + n, v);
songNames.forEach((n, i) => { inc += equ('S_' + n, i); });
const sect = (n, a, w) => `${n}:\n${dbs(a, w)}\n`;
inc += 'palette:\n' + dbs(PALETTE, 16) + '\n' + sect('g_misc', misc.flat()) + sect('g_shop', shop.flat()) + sect('g_spr', PICS.flatMap(cut).flat()) + STAGE.inc + sect('g_cook', COOK.flat().flatMap(wide).flat());
inc += sect('g_font', Array.from({ length: 58 }, (_, i) => glyph(String.fromCharCode(33 + i))).flat());
inc += '; five days: customers, frames between them, patience, 8 orders\n' + sect('g_days', DAYS.map(([a, b, c, o]) => [a, b, c, ...o]).flat(), 11);
for (const [n, fr] of Object.entries(SFX)) inc += sect('x_' + n.toLowerCase(), fr.flatMap(([p, v]) => [p & 255, p >> 8, v]).concat([0, 0, 255]), 18);
inc += 'songs:\n' + songNames.map((n) => `        dw s_${n.toLowerCase()}`).join('\n') + '\n' + songNames.map((n) => sect('s_' + n.toLowerCase(), SONGS[n])).join('');
inc += '; patterns: 32 steps of lead, chord, bass and drum (0 = go on, 1 = rest)\n' + sect('patterns', patterns.flat());
inc += 'm_chords:\n' + chordTable.map((c) => '        dw ' + c.map((n) => K.periods[n]).join(',')).join('\n') + '\nm_notes:\n' + K.periods.map((p) => '        dw ' + p).join('\n') + '\n';

// ---------------------------------------------------------------------------
//  The loading screen (MODE 3, 128 x 192): the cook has seen the queue
// ---------------------------------------------------------------------------
function painting() {
  const pw = 128, ph = 192, px = new Uint8Array(pw * ph);
  const shade = (a, y, rgb, k = 1) => { const t = (BAYER[(y & 3) * 4 + (a & 3)] / 16 - 0.47) * 80; return near(rgb[0] * k + t, rgb[1] * k + t, rgb[2] * k + t); };
  const fill = (test, col, x0 = 0, y0 = 0, x1 = 255, y1 = 167) => { for (let y = Math.max(0, y0 | 0); y <= Math.min(167, y1); y++) for (let a = Math.max(0, x0 >> 1); a <= Math.min(127, x1 >> 1); a++) { const x = a * 2 + 1; if (test(x, y)) px[y * pw + a] = typeof col === 'function' ? col(x, y, a) : col; } };
  const el = (cx, cy, rx, ry = rx) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1, sh = (rgb, k = 1) => (x, y, a) => shade(a, y, rgb, k);
  const ball = (cx, cy, rx, ry, rgb, o = 3) => { fill(el(cx, cy, rx + o + 1, ry + o), 0); fill(el(cx, cy, rx, ry), (x, y, a) => shade(a, y, rgb, 1.25 - 0.6 * Math.max(0, Math.hypot((x - cx) / rx + 0.4, (y - cy) / ry + 0.4) - 0.3))); };
  // the night outside, and the lit window full of faces
  fill(() => true, (x, y, a) => shade(a, y, [20, 20 + y * 0.2, 90 + y * 0.4])); fill((x, y) => y > 62 && y < 118, sh([255, 225, 130], 0.95));
  const crowd = [[14, 96, 0], [42, 90, 1], [214, 92, 2], [242, 98, 3], [70, 99, 4], [188, 100, 5]];
  for (const [cx, cy, k] of crowd) { ball(cx, cy, 14, 16, [235, 160, 110], 2); ball(cx, cy + 32, 22, 18, [[200, 30, 30], [40, 90, 220], [30, 150, 60], [220, 70, 200], [60, 60, 70], [150, 150, 160]][k], 2); const h = [[90, 90, 90], [240, 100, 220], [60, 220, 60], [40, 80, 230], [30, 30, 60], [210, 210, 220]][k]; fill((x, y) => y < cy - 7 && el(cx, cy - 6, 15, k === 2 ? 20 : 13)(x, y) && (k !== 2 || Math.abs(x - cx) < 5), sh(h)); for (const d of [-5, 5]) { fill(el(cx + d, cy - 1, 3.4, 3), 15); fill(el(cx + d, cy, 1.6, 1.8), 0); } fill(el(cx, cy + 8, 4, 2.6), 0); }
  // the counter
  fill((x, y) => y > 126, (x, y, a) => (y < 131 ? 15 : (Math.floor(x / 16) + Math.floor((y - 131) / 10)) & 1 ? shade(a, y, [40, 90, 230]) : shade(a, y, [230, 230, 240])));
  // the cook: eyes like saucers
  ball(128, 134, 46, 24, [235, 235, 245]); ball(128, 100, 34, 32, [255, 175, 125]);
  for (const d of [-1, 1]) { ball(128 + d * 36, 100, 6, 8, [255, 160, 110], 2); fill((x, y) => el(128 + d * 32, 84, 7, 12)(x, y), sh([230, 110, 20])); }
  for (const d of [-13, 13]) { fill(el(128 + d, 94, 13, 13), 0); fill(el(128 + d, 94, 11, 11), 15); fill(el(128 + d * 0.8, 96, 3.4, 3.6), 0); fill((x, y) => Math.abs(y - 75 - (d < 0 ? 128 - x - 4 : x - 128 - 4) * 0.28) < 1.6 && Math.abs(x - 128 - d) < 10, 0); }
  ball(128, 106, 6, 5, [255, 130, 100], 1); fill(el(128, 121, 15, 9), 0); fill(el(128, 124, 10, 5), sh([240, 80, 90])); fill((x, y) => el(128, 121, 13, 7)(x, y) && y < 116.5, 15);
  for (const [x, y] of [[86, 74], [172, 70], [80, 90], [178, 88]]) { fill(el(x, y, 4, 5), 0); fill(el(x, y, 2.6, 3.8), sh([90, 230, 255])); }
  for (const [x, y, r] of [[108, 56, 15], [128, 50, 17], [148, 56, 15]]) fill(el(x, y, r + 3, r + 2), 0); fill((x, y) => Math.abs(x - 128) < 31 && y > 56 && y < 74, 0); for (const [x, y, r] of [[108, 56, 15], [128, 50, 17], [148, 56, 15]]) fill(el(x, y, r, r), sh([250, 250, 255], 0.98)); fill((x, y) => Math.abs(x - 128) < 28 && y > 56 && y < 72, (x, y, a) => (y > 68 ? 7 : x % 14 < 2 ? 7 : shade(a, y, [250, 250, 255], 0.98)));
  // two parcels of chips in the air
  for (const [cx, cy, t] of [[62, 134, -0.25], [196, 134, 0.25]]) { const R = (x, y) => [(x - cx) * Math.cos(t) + (y - cy) * Math.sin(t), -(x - cx) * Math.sin(t) + (y - cy) * Math.cos(t)];
    for (let i = 0; i < 11; i++) { const bx = -20 + i * 4, tp = -34 - ((i * 7) % 5) * 3; fill((x, y) => { const [u, v] = R(x, y); return v < 0 && v > tp - 2 && Math.abs(u - bx - v * (5 - i) * 0.02) < 4; }, 0); fill((x, y) => { const [u, v] = R(x, y); return v < 0 && v > tp && Math.abs(u - bx - v * (5 - i) * 0.02) < 2.6; }, (x, y, a) => shade(a, y, [255, 205, 40], i & 1 ? 1.05 : 0.85)); }
    const cone = (g) => (x, y) => { const [u, v] = R(x, y); return v > -14 - g && v < 26 + g && Math.abs(u) < 25 - (v + 14) * 0.38 + g; }; fill(cone(3), 0); fill(cone(0), (x, y, a) => { const [u, v] = R(x, y); return Math.floor(v) % 6 === 0 && Math.abs(u) < 18 && Math.floor(u / 5) % 4 ? 8 : shade(a, y, [245, 245, 235], 1 - (u + 20) * 0.006); }); ball(cx + (cx < 128 ? 14 : -14), cy + 12, 9, 7, [255, 175, 125], 2); }
  // the sign
  fill((x, y) => y < 34, (x, y, a) => (y > 31 ? 15 : shade(a, y, [200, 20, 20], 1.1 - y / 90))); for (let i = 0; i < 16; i++) fill(el(8 + i * 16, 37, 4, 3), i & 1 ? 15 : 14);
  const T = 'CHIP SHOP PANIC!', w = 14, x0 = 16; const on = (X, y) => { const c = Math.floor(X / w), k = L[T[c]], r = k && k[Math.floor(y / 3.4)]; return X >= 0 && y >= 0 && !!r && r[Math.floor((X - c * w) / 2)] === '#'; };
  for (let y = -2; y < 28; y++) for (let X = -4; X < T.length * w + 4; X += 2) { const a = (x0 + X) >> 1, Y = y + 4; if (a < 0 || a > 127 || Y < 0) continue; if (on(X, y)) px[Y * pw + a] = y < 9 ? 15 : 14; else if (on(X - 2, y - 2) || on(X - 2, y)) px[Y * pw + a] = 0; }
  return px;
}
function main() {
  fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc);
  const px = painting(), vram = new Uint8Array(12288); for (let i = 0; i < px.length; i += 2) vram[i >> 1] = px[i] << 4 | px[i + 1];
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) {
    const out = process.argv[pic + 1], G = PALETTE.map((c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85]);
    png(path.join(out, 'cs-loading.png'), 512, 384, (x, y) => PAL[px[(y >> 1) * 128 + (x >> 2)]]);
    const half = COOK.flat().flatMap((g) => [0, 16].map((q) => paint((x, y) => g[y][x + q]))), all = [...PICS, ...ICONS, gull(0), gull(1), ...half];
    png(path.join(out, 'cs-cast.png'), 14 * 48, Math.ceil(all.length / 14) * 48, (x, y) => { const g = all[Math.floor(y / 48) * 14 + Math.floor(x / 48)], c = g && g[Math.floor(y % 48 / 3)][Math.floor(x % 48 / 3)]; return g ? (c ? G[c] : [70, 60, 90]) : [40, 40, 40]; });
  }
  console.log(`${TOTAL} of 448 tiles (sprites from ${T_SPR}); ${patterns.length} patterns, ${chordTable.length} chords`);
  if (!fs.existsSync(path.join(DIR, 'game.asm'))) return;
  const { image, written, symbols } = assemble(fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8'), { baseDir: DIR, fileName: 'game.asm', fill: 0 });
  let end = 65536; while (!written[end - 1]) end--; if (end > 0xf000) throw new Error('too long');
  const code = image.slice(0x8000, end);
  fs.writeFileSync(path.join(DIR, 'game.bin'), code);
  fs.writeFileSync(path.join(DIR, 'game.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const t = K.writeTape(path.join(DIR, '..', 'chipshop'), DIR, 'CHIP SHOP', vram, code);
  console.log(`machine code ${code.length} bytes, up to &${end.toString(16).toUpperCase()}; tape ${t.toFixed(0)} s`);
}
module.exports = { SONGS, patterns, DAYS, AT, TILE, T_SPR, T_ICON };
if (require.main === module) main();
