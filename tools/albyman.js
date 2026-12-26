// Builds Albyman: the maze, the pictures, the sounds, the loading screen and
// the tape (tapes/albyman.atb and .wav). The game is tapes/albyman/game.asm.
// Usage: node tools/albyman.js [--pictures folder]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const K = require('./spaceattack.js');
const { tileOf, glyph, dbs, hex, tone, hiss, fade, noteNo, png, PAL, BAYER, near } = K;
const DIR = path.join(__dirname, '..', 'tapes', 'albyman');

// ---------------------------------------------------------------------------
//  The maze: 26 x 24 tiles, the right half a mirror of the left. Corridors
//  are three tiles or more apart. [from x, from y, to x, to y], left half.
// ---------------------------------------------------------------------------
const W = 26, H = 24;
const WAYS = [[1, 1, 11, 1], [1, 4, 12, 4], [1, 7, 5, 7], [8, 7, 12, 7], [0, 10, 8, 10], [8, 13, 12, 13], [1, 16, 11, 16], [1, 19, 12, 19], [1, 22, 12, 22],
  [1, 1, 1, 7], [5, 1, 5, 19], [11, 1, 11, 4], [8, 4, 8, 16], [1, 16, 1, 22], [11, 16, 11, 19], [8, 19, 8, 22]];
const maze = Array.from({ length: H }, () => Array(W).fill(0));   // 0 wall, 1 way, 2 dot, 3 power dot
for (const [x0, y0, x1, y1] of WAYS) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
  const bare = (y === 10 && x !== 5) || (x >= 8 && y >= 7 && y <= 13) || (y === 19 && x === 12);
  maze[y][x] = maze[y][W - 1 - x] = bare ? 1 : 2;
}
const POWER = [[1, 3], [24, 3], [1, 20], [24, 20]];
for (const [x, y] of POWER) maze[y][x] = 3;
const DOTS = maze.flat().filter((v) => v > 1).length;

// The walls as pixels: what is more than 3 pixels away from every way, with
// round corners, a bright edge (15) and a darker inside (14).
function walls() {
  const w = W * 8, h = H * 8, P = 24, ww = w + 2 * P, hh = h + 2 * P;
  const way = (x, y) => { const c = x >> 3, r = y >> 3; if (r === 10 && (c < 0 || c >= W)) return true; return !!(maze[r] && maze[r][c]); };
  let s = new Uint8Array(ww * hh);
  const near2 = (set, x, y, rad) => { const n = Math.ceil(rad); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (i * i + j * j <= rad * rad) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < ww && b < hh && set(a, b)) return true; } return false; };
  for (let y = 0; y < hh; y++) for (let x = 0; x < ww; x++) s[y * ww + x] = near2((a, b) => way(a - P, b - P), x, y, 3.2) ? 0 : 1;
  const morph = (src, rad, v) => { const o = new Uint8Array(src.length); for (let y = 0; y < hh; y++) for (let x = 0; x < ww; x++) { const hit = near2((a, b) => src[b * ww + a] === v, x, y, rad); o[y * ww + x] = hit ? v : 1 - v; } return o; };
  s = morph(morph(s, 3.2, 0), 3.2, 1);            // take 3 off, put 3 on: round corners
  const inner = morph(s, 1.5, 0), px = Array.from({ length: h }, () => new Uint8Array(w));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y + P) * ww + x + P; px[y][x] = inner[i] ? 14 : s[i] ? 15 : 0; }
  // the boggarts' house, with its door
  for (let y = 64; y < 104; y++) for (let x = 72; x < 136; x++) {
    const d = Math.min(x - 75, 132 - x, y - 67, 100 - y); let c = d === 0 || d === 1 ? 15 : 0;
    if (d === 0 && (x === 75 || x === 132) && (y === 67 || y === 100)) c = 0;
    if (y < 72 && x >= 96 && x < 112) c = y === 67 || y === 68 ? 5 : 0;
    px[y][x] = c;
  }
  return px;
}
const wallPx = walls();
const mazeTiles = [], mazeMap = [], seen = new Map();
for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) {
  const t = tileOf((i, j) => wallPx[y * 8 + j][x * 8 + i]), k = t.join();
  if (!t.some(Boolean)) { mazeMap.push(0); continue; }
  if (!seen.has(k)) { seen.set(k, mazeTiles.length); mazeTiles.push(t); }
  mazeMap.push(seen.get(k) + 1);
}

// ---------------------------------------------------------------------------
//  The cast. Pictures are functions of x, y (0-16) or drawings; colours:
//  1 white, 2 yellow, 3 dark yellow, 4-7 the four boggarts, 8 blue, 9 violet,
//  10 dots, 11 green, 12 dark red, 13 black that hides, 14 and 15 the walls
// ---------------------------------------------------------------------------
const blank = () => Array.from({ length: 16 }, () => Array(16).fill(0));
const paint = (f) => { const g = blank(); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) g[y][x] = f(x, y) || 0; return g; };
const hat = (x, y, oy = 0) => { y -= oy; if (y === 4 && x >= 2 && x <= 13) return 9; if (y === 3 && x >= 4 && x <= 11) return 1; if ((y === 1 || y === 2) && x >= 4 && x <= 11) return 9; if (y === 0 && x >= 5 && x <= 10) return 9; return 0; };
const pie = (x, y, half, dir, cy = 8.6) => {   // a disc with a mouth of 2 x half degrees
  const dx = x + 0.5 - 8, dy = y + 0.5 - cy, d = Math.hypot(dx, dy); if (d > 6.7) return 0;
  let a = Math.abs(Math.atan2(dy, dx) * 180 / Math.PI - dir); if (a > 180) a = 360 - a;
  if (a < half && d > 0.8) return 0;
  return d > 5.6 && dy > 1.5 ? 3 : 2;
};
const heroR = (half) => paint((x, y) => hat(x, y) || (x === 9 && (y === 6 || y === 7) && half < 50 ? 13 : pie(x, y, half, 0)));
const turn = (g, cw) => paint((x, y) => (cw ? g[15 - x][y] : g[x][15 - y]));
const PICS = [], AT = {};
const add = (name, ...gs) => { if (name) AT[name] = PICS.length; PICS.push(...gs); };
const [h0, h1, h2] = [heroR(0), heroR(26), heroR(52)];
add('HERO', h0, h1, h2, turn(h0, false), turn(h1, false), turn(h2, false), turn(h0, true), turn(h1, true), turn(h2, true));
const HEM = [[1, 1, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1], [1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1]];
const body = (x, y, step) => { if (x < 1 || x > 14) return false; if ((y === 0 || y === 1) && (x === 2 + y || x === 13 - y)) return true; if (y < 1 || y > 14) return false; if (y < 8) return Math.hypot(x + 0.5 - 8, y + 0.5 - 8) <= 7.1; if (y === 14) return !!HEM[step][x - 1]; if (y === 13) return !!(HEM[step][x - 1] || HEM[step][x - 2] || HEM[step][x]); return true; };
const LOOK = [[2, 0], [0, -2], [0, 2]];   // right, up, down
const eyes = (x, y, l) => { const [lx, ly] = LOOK[l]; for (const ex of [3, 9]) { const i = x - ex - (lx ? 1 : 0), j = y - 4 - ly / 2; if (i >= 0 && i < 4 && j >= 0 && j < 5 && !((i === 0 || i === 3) && (j === 0 || j === 4))) { const pi = i - (lx ? 2 : 1), pj = j - (ly < 0 ? 0 : ly > 0 ? 3 : 2); return pi >= 0 && pi < 2 && pj >= 0 && pj < 2 ? 8 : 1; } } return 0; };
add('BOG'); for (let n = 0; n < 4; n++) for (let l = 0; l < 3; l++) for (const st of [0, 1]) add(null, paint((x, y) => eyes(x, y, l) || (body(x, y, st) ? 4 + n : 0)));
const FACE = (x, y) => ((x === 5 || x === 6 || x === 9 || x === 10) && (y === 5 || y === 6)) || (y === 10 && [3, 6, 9, 12].includes(x)) || (y === 9 && [4, 5, 7, 8, 10, 11].includes(x));
add('SCARED'); for (const [b, f] of [[8, 10], [1, 4]]) for (const st of [0, 1]) add(null, paint((x, y) => (body(x, y, st) ? (FACE(x, y) ? f : b) : 0)));
add('EYES'); for (let l = 0; l < 3; l++) add(null, paint((x, y) => eyes(x, y, l)));
const number = (s, c) => { const w = s.length * 4 - 1, l = (16 - w) >> 1; return paint((x, y) => { const i = x - l, j = y - 5; if (i < 0 || j < 0 || j > 4 || i >= w) return 0; return (DIG[s[i >> 2]][j] || '')[i & 3] === '#' ? c : 0; }); };
const DIG = Object.assign({ 2: ['###', '..#', '###', '#..', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'], 6: ['###', '#..', '###', '#.#', '###'], 7: ['###', '..#', '..#', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'] }, K.SMALL);
add('PTS', ...['200', '400', '800', '1600'].map((s) => number(s, 6)));
add('PRIZE', blank(), blank());               // put there at the start of a level
// The end of Albyman: he opens up all the way and only the hat is left
add('DIE', ...[[40, 0], [65, 0], [90, 1], [115, 3], [140, 6], [165, 9], [180, 11], [180, 11]].map(([a, o], n) => paint((x, y) => hat(x, y, o) || (n < 6 ? pie(x, y, a, -90) : n === 6 && (x * 5 + y * 3) % 13 === 0 && Math.hypot(x - 7.5, y - 8) < 7 && y < 10 ? 10 : 0))));
const I2 = { '.': 0, W: 1, y: 2, d: 3, r: 4, p: 5, c: 6, o: 7, b: 8, v: 9, t: 10, g: 11, R: 12 };
const art = (rows) => { const w = rows[0].length, l = (16 - w) >> 1, t = (16 - rows.length) >> 1; return paint((x, y) => I2[(rows[y - t] || '')[x - l]] || 0); };
const FRUIT = [
  ['....W..W....', '...W..W.....', '....W..W....', '............', 'WWWWWWWWWW..', 'WbWWbWWbWWWW', 'WWbWWbWWbW.W', 'WbWWbWWbWWWW', 'WWWWWWWWWW..', '.WWWWWWWW...', '..WWWWWW....', 'tttttttttttt'],
  ['....g.g.....', '..ggggggg...', '.rrgrgrgrr..', 'rrrrrrrrrrr.', 'rrWrrrWrrrr.', 'rrrrrrrrWrr.', '.rrrWrrrrr..', '.rrrrrrWrr..', '..rrWrrrr...', '...rrrrr....', '....rrr.....', '.....r......'],
  ['......gg....', '.....dg.....', '.rrr.d.rrr..', 'rrrrrdrrrrr.', 'rWWrrrrrrrr.', 'rWrrrrrrrrr.', 'rrrrrrrrrrr.', 'rrrrrrrrrrR.', '.rrrrrrrrR..', '.rrrrrrrRR..', '..rrR.rRR...'],
  ['......d.....', '.....dgg....', '....ggg.....', '....gWgg....', '...ggWggg...', '..gWgggggg..', '.gggggggggg.', '.gWgggggggg.', '.gggggggggg.', '.gggggggggg.', '..gggggggg..', '....gggg....'],
  ['.....ww.....', '....vvvv....', '..vvvvvvvv..', 'c.vWvvvvvvcc', 'ccvWvvvvvv.c', '.cvvvvvvvv.c', '.cvvyvvyvvcc', '..vvvyyvvv..', '..vvvvvvvv..', '...vvvvvv...', '..cccccccc..'],
  ['r...y..r...y', 'yy.yy.yy.yy.', 'yyyyyyyyyyy.', 'yyWyyyyyyyy.', 'yyyyyyyyyyy.', 'yrryybbyyrry', 'yyyyyyyyyyy.', 'ddddddddddd.', 'tttttttttttt'],
  ['.....WW.....', '.....WW.....', '....WccW....', '....cccc....', 'WWccccccccWW', '.WccccccccW.', '..cvccccvc..', '..vvccccvv..', '.vvvcvvcvvv.', '.vvv....vvv.', 'vv........vv'],
  ['...yyyy.....', '..yy..yy....', '..y....y....', '..yy..yy....', '...yyyy.....', '....yd......', '....yd......', '....ydyy....', '....yd......', '....ydyyy...', '....yddd....', '....yd......'],
].map((r) => art(r.map((q) => q.replace(/w/g, 'v'))));
const prizes = ['100', '300', '500', '700', '1000', '2000', '3000', '5000'].map((s) => number(s, 5));
const cut = (g) => [[0, 0], [8, 0], [0, 8], [8, 8]].map(([x, y]) => tileOf((i, j) => g[y + j][x + i]));

// the logo
const L = Object.assign({ L: ['##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '#######'], B: ['######.', '##...##', '##...##', '######.', '##...##', '##...##', '######.'], Y: ['##...##', '##...##', '.##.##.', '..###..', '..###..', '..###..', '..###..'], M: ['##...##', '###.###', '#######', '#######', '##.#.##', '##...##', '##...##'], N: ['##...##', '###..##', '####.##', '#######', '##.####', '##..###', '##...##'] }, K.BIG);
const NAME = 'ALBYMAN';
const logoTiles = [], logoMap = [], lSeen = new Map();
{
  const on = (x, y) => { if (x < 0 || y < 0 || y > 20) return false; const c = Math.floor(x / 24), k = L[NAME[c]]; return !!k && k[Math.floor(y / 3)][Math.floor((x - c * 24) / 3)] === '#'; };
  const at = (x, y) => (on(x, y) ? (!on(x, y - 1) || !on(x - 1, y) ? 1 : 15) : on(x - 2, y - 2) || on(x - 1, y - 1) ? 9 : 0);
  for (let y = 0; y < 24; y += 8) for (let x = 0; x < NAME.length * 24; x += 8) { const t = tileOf((i, j) => at(x + i, y + j)), k = t.join(); if (!lSeen.has(k)) { lSeen.set(k, logoTiles.length); logoTiles.push(t); } logoMap.push(lSeen.get(k)); }
}
const D8 = (f) => tileOf((x, y) => f(x, y) || 0);
const misc = [D8(() => 0), D8((x, y) => (x >= 3 && x < 5 && y >= 3 && y < 5 ? 10 : 0)), D8((x, y) => (Math.hypot(x - 3.5, y - 3.5) < 4.1 ? 10 : 0)), D8(() => 13)];
const T_WHITE = 4, T_AURORA = T_WHITE + 58, T_MAZE = T_AURORA + 58, T_SPR = T_MAZE + Math.max(mazeTiles.length, logoTiles.length), TOTAL = T_SPR + PICS.length * 4;
if (TOTAL > 448) throw new Error('too many tiles: ' + TOTAL);

// ---------------------------------------------------------------------------
//  Sound (see tools/spaceattack.js for how an effect is written down)
// ---------------------------------------------------------------------------
const wob = (lo, hi, n, vol) => tone(n, (i) => lo + (hi - lo) * (0.5 - 0.5 * Math.cos(i / n * 2 * Math.PI)), () => vol);
const SFX = {
  SIREN0: wob(300, 470, 26, 7), SIREN1: wob(340, 540, 23, 7), SIREN2: wob(390, 620, 20, 7), SIREN3: wob(450, 720, 17, 8),
  FRIGHT: tone(8, (i) => 130 + 32 * i, (i) => 10 - (i >> 2)), RUN: tone(10, (i) => 1700 - 90 * i, (i) => 8 - (i >> 2)),
  WA: tone(5, (i) => 270 + 130 * i, (i) => 12 - i), KA: tone(5, (i) => 790 - 130 * i, (i) => 12 - i),
  POWER: tone(12, (i) => 220 * Math.pow(1.13, i), (i) => 13 - (i >> 1)),
  GOBBLE: tone(40, (i) => 180 * Math.pow(1.055, i) * (i & 2 ? 1.3 : 1), (i, n) => Math.round(14 - 6 * i / n)), CRUNCH: hiss(12, (i) => 4 + i * 2, fade(12)),
  FRUIT: tone(24, (i) => (i < 8 ? 660 - 40 * i : 340 + 60 * (i - 8)), fade(14)),
  EXTRA: tone(48, (i) => [784, 1047, 1319, 1568][(i >> 2) & 3], (i) => 13 - (i & 3) * 2),
  FALL: tone(76, (i) => (760 - 8 * i) * (1 + 0.22 * Math.sin(i / 1.6)), (i, n) => Math.round(14 - 5 * i / n)),
  FALL2: tone(76, (i) => (380 - 4 * i) * (1 + 0.22 * Math.sin(i / 1.6 + 1)), (i, n) => Math.round(12 - 5 * i / n)),
  POP: [...hiss(68, () => 1, () => 0), ...hiss(8, (i) => 6 + 3 * i, fade(14)), ...hiss(6, () => 1, () => 0), ...hiss(8, (i) => 6 + 3 * i, fade(14))],
  WON1: tone(96, (i) => [523, 659, 784, 1047, 784, 1047, 1319, 1568][Math.min(7, i >> 3)] * (i < 64 ? 1 : 1 + 0.01 * Math.sin(i)), (i) => (i < 56 ? 13 - (i & 7) : Math.max(0, 14 - ((i - 56) / 3 | 0)))),
  WON2: tone(96, (i) => [330, 392, 523, 659, 523, 659, 784, 1047][Math.min(7, i >> 3)], (i) => (i < 56 ? 11 - (i & 7) : Math.max(0, 12 - ((i - 56) / 3 | 0)))),
  WON3: tone(96, (i) => [131, 196, 131, 196, 175, 196, 98, 131][Math.min(7, i >> 3)], (i) => (i < 56 ? 13 - (i & 7) : Math.max(0, 14 - ((i - 56) / 3 | 0)))),
};
const LOOPS = new Set(['SIREN0', 'SIREN1', 'SIREN2', 'SIREN3', 'FRIGHT', 'RUN']);

const CH = { C: ['C3', 'G2', 'E4 G4'], Am: ['A2', 'E2', 'E4 A4'], F: ['F2', 'C3', 'F4 A4'], G: ['G2', 'D3', 'D4 G4'], D: ['D3', 'A2', 'F#4 A4'], Em: ['E2', 'B2', 'E4 G4'] };
function band(chords) {                       // oom-pah: 8 steps a bar
  const bass = [], arp = [];
  for (const c of chords) { const [r, f, t] = CH[c], [a, b] = t.split(' '); bass.push(r, '-', '.', '.', f, '-', '.', '.'); arp.push('.', '.', a, b, '.', '.', b, a); }
  return [arp, bass];
}
const TUNES = {
  T: ['C5 . E5 G5 . E5 C6 - A5 . G5 E5 . D5 E5 - F5 . A5 C6 . A5 F5 - E5 . D5 C5 . B4 D5 - ' +
      'C5 . E5 G5 . E5 C6 - B5 . A5 F#5 . A5 D6 - C6 . B5 G5 . A5 B5 - C6 - G5 - C5 - . . ' +
      'A5 . A5 C6 . A5 E5 - G5 . G5 B5 . G5 D5 - F5 . F5 A5 . F5 C5 - E5 . F5 G5 - - - - ' +
      'A5 . A5 C6 . D6 E6 - D6 . C6 B5 . A5 G5 - F5 A5 C6 . B5 . D6 . C6 - - - C5 - . .', 'C Am F G C D G C Am Em F C Am G F C'],
  J: ['G4 C5 E5 . G5 . E5 - A5 . F5 D5 . B4 D5 - G5 F5 E5 D5 C5 . E5 . C5 - G5 - C6 - - -', 'C F G C'],
};
const tunes = Object.entries(TUNES).map(([n, [lead, ch]]) => { const l = lead.split(' '), [a, b] = band(ch.split(' ')); if (l.length !== a.length) throw new Error('tune ' + n + ' ' + l.length + ' ' + a.length); return [n, [l, a, b].map((c) => c.map((x) => (x === '-' ? 0 : x === '.' ? 1 : noteNo(x))))]; });

// ---- the include file ----
const equ = (n, v) => `${n.padEnd(8)} equ ${v}\n`;
let inc = '; Made by tools/albyman.js. Change the drawings, the maze and the sounds there.\n';
inc += equ('T_WHITE', T_WHITE) + equ('T_AURORA', T_AURORA) + equ('T_MAZE', T_MAZE) + equ('T_SPR', T_SPR) + equ('N_MAZE', mazeTiles.length) + equ('N_LOGO', logoTiles.length) + equ('N_SPR', PICS.length * 4) + equ('DOTS', DOTS);
for (const [n, v] of Object.entries(AT)) inc += equ('P_' + n, v);
const sect = (n, a, w) => `${n}:\n${dbs(a, w)}\n`;
inc += sect('g_misc', misc.flat()) + sect('g_maze', mazeTiles.flat()) + sect('g_logo', logoTiles.flat()) + sect('g_spr', PICS.flatMap(cut).flat());
inc += sect('g_prizes', FRUIT.flatMap((f, i) => [...cut(f), ...cut(prizes[i])]).flat());
inc += sect('g_font', Array.from({ length: 58 }, (_, i) => glyph(String.fromCharCode(33 + i))).flat());
inc += '; left half of the maze: 0 = empty, else tile T_MAZE + n - 1\n' + sect('g_walls', mazeMap, 13) + '; and what is in it: 0 wall, 1 way, 2 dot, 3 power dot\n' + sect('g_ways', maze.flatMap((r) => r.slice(0, 13)), 13) + sect('g_word', logoMap, 21);
for (const [n, fr] of Object.entries(SFX)) inc += sect('x_' + n.toLowerCase(), fr.flatMap(([p, v]) => [p & 255, p >> 8, v]).concat(LOOPS.has(n) ? [0, 0, 254] : [0, 0, 255]), 18);
for (const [n, t] of tunes) { inc += equ('M_' + n, t[0].length); inc += t.map((c, i) => sect(`m_${n.toLowerCase()}${i}`, c)).join(''); }
inc += 'm_notes:\n' + K.periods.map((p) => '        dw ' + p).join('\n') + '\nsquares:\n' + Array.from({ length: 64 }, (_, i) => '        dw ' + i * i).join('\n') + '\n';

// ---------------------------------------------------------------------------
//  The loading screen (MODE 3, 128 x 192)
// ---------------------------------------------------------------------------
function painting() {
  const pw = 128, ph = 192, px = new Uint8Array(pw * ph);
  const put = (x, y, c) => { if (x >= 0 && x < pw && y >= 0 && y < ph) px[y * pw + x] = c; };
  const shade = (x, y, rgb, k) => { const t = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * 80; return near(rgb[0] * k + t, rgb[1] * k + t, rgb[2] * k + t); };
  // the night, and under it the maze as a street of light that runs to the horizon
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    let c = y < 112 && (x * 37 + y * 91 + (x * y) % 53) % 211 === 0 ? (x & 1 ? 15 : 9) : 0;   // a few stars
    if (y > 112 && y < 166) {                  // the floor: walls with a bright edge
      const z = 60 / (y - 104), u = (x * 2 - 127) * z / 14, v = z * 16; c = 0;
      const lane = Math.abs(((u + 40) % 8) - 4), row = Math.abs(((v + 1.4) % 5) - 2.5), d = Math.min(4 - lane, 2.5 - row);
      const wall = lane < 2.6 && row < 1.5, edge = wall && (lane > 2.6 - 0.45 * Math.max(1, z / 2) || row > 1.5 - 0.3 * Math.max(1, z / 2));
      c = edge ? (y < 124 ? 9 : y < 142 ? 13 : 12) : wall ? shade(x, y, [0, 60, 130], 0.8) : 0; void d;
    }
    put(x, y, c);
  }
  const blob = (test, col, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0 >> 1; x <= x1 >> 1; x++) { const c = [0, 0, 0, 0]; let n = 0, best = 0; for (const [i, j] of [[0.5, 0.25], [1.5, 0.25], [0.5, 0.75], [1.5, 0.75]]) { if (test(x * 2 + i, y + j)) { n++; best = 1; } } void c; void best; if (n >= 2) put(x, y, typeof col === 'function' ? col(x * 2 + 1, y + 0.5, x, y) : col); } };
  const boggart = (cx, cy, r, rgb, lx, ly) => {
    const inside = (g) => (x, y) => { const dx = x - cx, dy = y - cy; if (Math.abs(dx) > r + g) return false; const tuft = Math.abs(Math.abs(dx) - r * 0.72) < r * 0.13 + g && dy < 0 && dy > -r * 1.12 - g; if (dy < 0) return tuft || Math.hypot(dx, dy) < r + g; return dy < r * 0.95 + g + r * 0.16 * Math.sin((dx / r) * 3 * Math.PI + 1.5); };
    const B = [cx - r - 6, Math.floor(cy - r * 1.3), cx + r + 6, Math.ceil(cy + r * 1.3)];
    blob(inside(3), 0, ...B);
    blob(inside(0), (x, y, a, b) => shade(a, b, rgb, 1.15 - 0.55 * ((x - cx) / r * 0.5 + 0.5) - 0.12 * (y - cy) / r), ...B);
    for (const s of [-1, 1]) { const ex = cx + s * r * 0.42 + lx * r * 0.1, ey = cy - r * 0.18 + ly * r * 0.1; blob((x, y) => ((x - ex) / (r * 0.27)) ** 2 + ((y - ey) / (r * 0.36)) ** 2 < 1, 15, ...B); blob((x, y) => ((x - ex - lx * r * 0.12) / (r * 0.14)) ** 2 + ((y - ey - ly * r * 0.16) / (r * 0.18)) ** 2 < 1, 1, ...B); }
  };
  boggart(206, 72, 21, [255, 130, 240], -1, 1); boggart(228, 104, 20, [255, 150, 20], -1, 0); boggart(190, 112, 28, [255, 45, 45], -1, 0); boggart(27, 80, 19, [60, 235, 255], 1, 1);
  // Albyman himself, running to the left with his mouth open for the dots... and looking back
  const hx = 104, hy = 101, R = 42;
  const disc = (g) => (x, y) => { const dx = x - hx, dy = y - hy, d = Math.hypot(dx, dy); if (d > R + g) return false; const a = Math.abs(Math.atan2(dy, -dx)); return !(a < 0.62 && d > 5 - g && Math.abs(dy) > -99 && a * d < 0.62 * d - g); };
  blob(disc(4), 0, 50, 50, 160, 152);
  blob(disc(0), (x, y, a, b) => { const l = Math.hypot(x - hx + 14, y - hy + 16) / R; return shade(a, b, l < 0.3 ? [255, 255, 170] : [255, 250 - 90 * Math.max(0, l - 0.75), 40], 1.12 - 0.3 * Math.max(0, l - 0.7)); }, 50, 50, 160, 152);
  blob((x, y) => ((x - 101) / 5) ** 2 + ((y - 78) / 8) ** 2 < 1, 0, 90, 66, 112, 90); blob((x, y) => (x - 99) ** 2 + (y - 75) ** 2 < 6, 15, 90, 66, 112, 90);
  // the bowler, a little to one side
  const tilt = 0.16, H = (x, y) => { const a = x - 112, b = y - 62; return [a * Math.cos(tilt) + b * Math.sin(tilt), -a * Math.sin(tilt) + b * Math.cos(tilt)]; };
  const brim = (g) => (x, y) => { const [a, b] = H(x, y); return (a / (39 + g)) ** 2 + (b / (5 + g)) ** 2 < 1; }, dome = (g) => (x, y) => { const [a, b] = H(x, y); return b < 1 && (Math.abs(a) / (25 + g)) ** 2.4 + (Math.abs(b) / (25 + g)) ** 2.4 < 1; };
  const hatc = (x, y, a, b) => { const [u, v] = H(x, y); return v < -1 && v > -7 && dome(0)(x, y) ? 14 : shade(a, b, [120, 50, 225], 1.2 - 0.6 * ((u + 25) / 50)); };
  blob((x, y) => brim(3)(x, y) || dome(3)(x, y), 0, 66, 28, 160, 80); blob((x, y) => brim(0)(x, y) || dome(0)(x, y), hatc, 66, 28, 160, 80);
  for (const [x, r] of [[62, 5], [42, 5], [22, 5], [4, 5]]) blob((a, b) => (a - x) ** 2 + (b - 103) ** 2 < r * r + 6, 14, x - 8, 94, x + 8, 112);
  // the title
  const sx = 4, sy = 4, w = NAME.length * 8 * sx - sx, x0 = (256 - w) >> 1, y0 = 3, on = (x, y) => { const c = Math.floor(x / (8 * sx)), k = L[NAME[c]], r = k && k[Math.floor(y / sy)]; return x >= 0 && y >= 0 && !!r && r[Math.floor((x - c * 8 * sx) / sx)] === '#'; };
  for (let pass = 0; pass < 2; pass++) for (let y = -2; y < 7 * sy + 5; y++) for (let x = -4; x < w + 8; x += 2) {
    const X = (x0 + x) >> 1, Y = y0 + y;
    if (!pass) { if (on(x - 4, y - 3) || on(x - 2, y - 2)) put(X, Y, 1); else if (on(x + 2, y) || on(x - 2, y) || on(x, y + 2) || on(x, y - 2)) put(X, Y, 0); } else if (on(x, y)) { const k = y / (7 * sy); put(X, Y, !on(x, y - 1) ? 15 : k < 0.3 ? 13 : k < 0.42 ? (X + Y & 1 ? 13 : 12) : k < 0.65 ? 12 : k < 0.8 ? (X + Y & 1 ? 12 : 4) : 4); }
  }
  return px;
}

function main() {
  fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc);
  const px = painting(), vram = new Uint8Array(12288);
  for (let i = 0; i < px.length; i += 2) vram[i >> 1] = px[i] << 4 | px[i + 1];
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) {
    const out = process.argv[pic + 1], G = [0, 0x3f, 0x3c, 0x34, 0x30, 0x3b, 0x0f, 0x38, 0x03, 0x13, 0x3e, 0x0c, 0x20, 0, 0x01, 0x1f].map((c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85]);
    png(path.join(out, 'al-loading.png'), 512, 384, (x, y) => PAL[px[(y >> 1) * 128 + (x >> 2)]]);
    png(path.join(out, 'al-maze.png'), 416, 384, (x, y) => { const X = x >> 1, Y = y >> 1; const v = maze[Y >> 3][X >> 3]; const d = v === 2 ? misc[1] : v === 3 ? misc[2] : null; const c = wallPx[Y][X] || (d ? (d[(Y & 7) * 4 + ((X & 7) >> 1)] >> (X & 1 ? 0 : 4)) & 15 : 0); return G[c]; });
    const all = [...PICS, ...FRUIT, ...prizes];
    png(path.join(out, 'al-cast.png'), 12 * 48, Math.ceil(all.length / 12) * 48, (x, y) => { const g = all[Math.floor(y / 48) * 12 + Math.floor(x / 48)]; return g ? G[g[Math.floor(y % 48 / 3)][Math.floor(x % 48 / 3)]] : [40, 40, 40]; });
  }
  console.log(`maze ${mazeTiles.length} tiles, ${DOTS} dots; logo ${logoTiles.length}; ${TOTAL} of 448 tiles`);
  if (!fs.existsSync(path.join(DIR, 'game.asm'))) return;
  const { image, written, symbols } = assemble(fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8'), { baseDir: DIR, fileName: 'game.asm', fill: 0 });
  let end = 65536; while (!written[end - 1]) end--;
  const code = image.slice(0x8000, end);
  fs.writeFileSync(path.join(DIR, 'game.bin'), code);
  fs.writeFileSync(path.join(DIR, 'game.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const t = K.writeTape(path.join(DIR, '..', 'albyman'), DIR, 'ALBYMAN', vram, code);
  console.log(`machine code ${code.length} bytes, up to &${end.toString(16).toUpperCase()}; tape ${t.toFixed(0)} s`);
}
module.exports = { maze, W, H, DOTS };
if (require.main === module) main();
