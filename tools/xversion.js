// Builds X-Version: draws the graphics, the levels and the loading screen,
// works out the sounds, assembles tapes/xversion/game.asm and puts it all on
// one tape (tapes/xversion.atb and .wav).
// Usage: node tools/xversion.js [--pictures folder]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const { png, writeTape, glyph, tileOf, BIG, PAL, BAYER, near, per, tone, hiss, fade, dbs } = require('./spaceattack.js');

const OUT = path.join(__dirname, '..', 'tapes', 'xversion'), DIR = OUT;

// ---------------------------------------------------------------------------
//  Drawings. A letter is a palette register of the game: W white, g grid,
//  c/C pod light and dark, 1-4 the running colours of the track, r p o e the
//  four enemies, y yellow, s grey, F the flashing one (and the logo)
// ---------------------------------------------------------------------------
const INK = '.WgcC1234rpoeysF';
const ink = (ch) => { const i = INK.indexOf(ch); if (i < 0) throw new Error('no such ink: ' + ch); return i; };
const fromRows = (rows, x0 = 0, y0 = 0) => tileOf((x, y) => ink((rows[y0 + y] || '')[x0 + x] || '.'));

// The middle of a cell is pixel 3. Everything lies on a crossing of the grid.
const over = (rows) => Array.from({ length: 8 }, (_, y) => Array.from({ length: 8 }, (_, x) => {
  const c = (rows[y] || '')[x] || '.';
  return c === '_' ? '.' : c !== '.' ? c : x === 3 || y === 3 ? 'g' : '.';
}).join(''));
const beam = (mode, up, pod) => over(Array.from({ length: 8 }, (_, y) => Array.from({ length: 8 }, (_, x) => {
  const across = Math.abs((up ? x : y) - 3), px = Math.abs(x - 3), py = Math.abs(y - 3);
  if (pod && px + py < 3 && !(mode && across < 1)) return 'c';
  return mode ? (across < 1 ? 'W' : across < 3 ? 'F' : '.') : (across < 1 && (up ? y : x) & 2 ? 'r' : '.');
}).join('')));
const LETTER = { S: ['WWW', 'W..', 'WWW', '..W', 'WWW'], T: ['WWW', '.W.', '.W.', '.W.', '.W.'], M: ['W.W', 'WWW', 'WWW', 'W.W', 'W.W'], B: ['WW.', 'W.W', 'WW.', 'W.W', 'WW.'] };
const item = (l, c) => over([0, 1, 2, 3, 4, 5, 6].map((y) => [0, 1, 2, 3, 4, 5, 6].map((x) => ((x % 6 === 0 && y % 6 === 0) ? '.' : (LETTER[l][y - 1] || '')[x - 2] === 'W' ? 'W' : c)).join('')));
const MISC = {
  EMPTY: over([]),
  STAR: over(['', '......W.']), STAR2: over(['', '', '', '', '', '.s']),
  POD: over(['', '..ccc', '.cWcCc'.slice(0, 6).replace('Cc', 'cC'), '.ccccC', '.cccCC', '..CCC']),
  SKULL: over(['.WWWWW.', 'WWWWWWW', 'WrrWrrW', 'WrrWrrW', '.WW_WW.', '_WWWWW_', '_W_W_W_', '']),
  MINE: over(['...s...', '.sssss.', '.srrrs.', 'ssrWrss', '.srrrs.', '.sssss.', '...s...']),
  NUKE: over(['..yyy..', '.yyyyy.', 'y__y__y', 'yy_y_yy', 'yyy_yyy', '.y___y.', '..yyy..']),
  I_S: item('S', 'C'), I_T: item('T', 'p'), I_M: item('M', 'r'), I_B: item('B', 'o'),
  WALL: ['ooooooo.', 'ooooooo.', 'rrrrrrr.', '........', 'ooo.oooo', 'ooo.oooo', 'rrr.rrrr', '........'],
  LAS_H: beam(0, 0, 0), LAS_HP: beam(0, 0, 1), LAS_V: beam(0, 1, 0), LAS_VP: beam(0, 1, 1),
  HOT_H: beam(1, 0, 0), HOT_HP: beam(1, 0, 1), HOT_V: beam(1, 1, 0), HOT_VP: beam(1, 1, 1),
  BLAST: ['yyyoyyyy', 'yWWyyWWy', 'yWWWWWyy', 'oyWWWWyo', 'yyWWWWyy', 'yWWWWWWy', 'yWyyyWWy', 'yyyoyyyy'],
  BLAST2: ['oyyooyyo', 'yyyyyyyy', 'yyWyyWyo', 'oyyWWyyo', 'oyyWWyyy', 'yyWyyWyy', 'oyyyyyyo', 'yooyyooy'],
  SMOKE: ['r...o...', '..s...r.', 'o...r...', '..o...s.', 'r...o...', '..r...o.', 's...r...', '..o...r.'],
  LIFE: ['...W....', '...W....', '..WcW...', '..WcW...', '.WcccW..', 'WWcCcWW.', 'W.WWW.W.', '........'],
};
const misc = Object.keys(MISC), tiles = [new Array(32).fill(0), ...misc.map((k) => fromRows(MISC[k]))];
// The track: across, up and a corner, each in the four running colours
const TRACK = tiles.length;
for (const c of '1234') {
  tiles.push(tileOf((x, y) => (y >= 2 && y <= 4 ? ink(c) : 0)));
  tiles.push(tileOf((x, y) => (x >= 2 && x <= 4 ? ink(c) : 0)));
  tiles.push(tileOf((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d > 2.9 && d < 6 ? ink(c) : 0; }));
}
const FONT_W = tiles.length, FONT_C = FONT_W + 64, LOGO = FONT_C + 64;

// ---- the logo ----
Object.assign(BIG, {
  X: ['##...##', '##...##', '.##.##.', '..###..', '.##.##.', '##...##', '##...##'], '-': ['....', '....', '....', '####', '....', '....', '....'],
  V: ['##...##', '##...##', '##...##', '##...##', '.##.##.', '..###..', '...#...'], R: ['######.', '##...##', '##...##', '######.', '##.##..', '##..##.', '##...##'],
  I: ['####', '.##.', '.##.', '.##.', '.##.', '.##.', '####'], O: ['.#####.', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'],
  N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##'] });
const bigRows = Array.from({ length: 7 }, (_, r) => [...'X-VERSION'].map((c) => BIG[c][r]).join('.'));
const logoW = Math.ceil(bigRows[0].length * 3 / 8), logoTiles = [], logoMap = [], seen = new Map();
{
  const on = (x, y) => x >= 0 && y >= 0 && y < 21 && bigRows[Math.floor(y / 3)][Math.floor(x / 3)] === '#';
  for (let r = 0; r < 3; r++) for (let c = 0; c < logoW; c++) {
    const t = tileOf((x, y) => { x += c * 8; y += r * 8; return on(x, y) ? (!on(x, y - 1) || !on(x - 1, y) ? 1 : 15) : on(x - 2, y - 2) || on(x - 1, y - 1) ? 14 : 0; }), k = t.join();
    if (!seen.has(k)) { seen.set(k, logoTiles.length); logoTiles.push(t); }
    logoMap.push(seen.get(k));
  }
}

// ---- sprites: 16 x 16 with the middle at 7, 7 ----
const centre = (rows) => { const w = Math.max(...rows.map((r) => r.length)), l = 7 - (w >> 1), t = 7 - (rows.length >> 1); return Array.from({ length: 16 }, (_, y) => ('.'.repeat(l) + (rows[y - t] || '')).padEnd(16, '.')); };
const turn = (rows) => rows[0].split('').map((_, x) => rows.map((r) => r[x]).reverse().join('')); // a quarter, clockwise
const slant = (rows) => Array.from({ length: 13 }, (_, y) => Array.from({ length: 13 }, (_, x) => { const u = x - 6, v = y - 6, q = Math.SQRT1_2; return (rows[Math.round((v - u) * q + 5)] || '')[Math.round((u + v) * q + 5)] || '.'; }).join('')); // an eighth
const flip = (rows) => rows.slice().reverse();
const SHIP = ['.....W.....', '.....W.....', '....WcW....', '....WcW....', '...WcccW...', '...WcCcW...', '..WccCccW..', '.WccCCCccW.', 'WWcCWWWCcWW', 'WWWW...WWWW', 'W....F....W'];
const FOE = ['.....s.....', '....sWs....', '#....s....#', '##.#####.##', '.#########.', '.###WWW###.', '.##WW.WW##.', '.###WWW###.', '..#######..', '.##.....##.', '#.........#'];
const ring = Array.from({ length: 15 }, (_, y) => Array.from({ length: 15 }, (_, x) => { const d = Math.hypot(x - 7, y - 7); return d > 6.3 && d < 7.6 && (x + y) % 3 ? 'c' : '.'; }).join(''));
let seed = 1985; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
const boom = (r0, r1, cols, n) => { const g = Array.from({ length: 15 }, () => Array(15).fill('.')); for (let i = 0; i < n; i++) { const a = rnd(628) / 100, r = r0 + rnd(100) / 100 * (r1 - r0); g[Math.round(7 + r * Math.sin(a))][Math.round(7 + r * Math.cos(a))] = cols[rnd(cols.length)]; } return g.map((r) => r.join('')); };
const SPR = { SHIP_U: SHIP, SHIP_D: flip(SHIP), SHIP_R: turn(SHIP), SHIP_UR: slant(SHIP), SHIP_DR: flip(slant(SHIP)), SHIELD: ring, SHARD: ['.o.', 'yWo', '.o.'], SPARK: ['c.c', '.W.', 'c.c'],
  BANG1: boom(0, 3, 'WWy', 60), BANG2: boom(1, 5, 'Wyyo', 90), BANG3: boom(3, 7, 'yoor', 80), BANG4: boom(5, 7, 'ors', 34) };
[...'rpoe'].forEach((c, i) => { const f = FOE.map((r) => r.replace(/#/g, c)); SPR['FOE' + i + 'U'] = f; SPR['FOE' + i + 'D'] = flip(f); SPR['FOE' + i + 'R'] = turn(f); });
[...'rpoe'].forEach((c, i) => { SPR['BOMB' + i] = ['.###.', '##W##', '#WWW#', '##W##', '.###.'].map((r) => r.replace(/#/g, c)); });
const names = Object.keys(SPR), sprTiles = [];
for (const n of names) { const r = centre(SPR[n]); for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]]) sprTiles.push(fromRows(r, x, y)); }
const T_SPR = LOGO + logoTiles.length;
if (T_SPR + sprTiles.length > 444) throw new Error('too many tiles');

// ---------------------------------------------------------------------------
//  The levels: 26 x 17 crossings. 1 pod, 2 skull, 3 mine, 4 nuke, 6 wall
// ---------------------------------------------------------------------------
const COLS = 26, ROWS = 17, START = [13, 8];
const rect = (x0, y0, x1, y1, f) => { for (let x = x0; x <= x1; x++) { f(x, y0); f(x, y1); } for (let y = y0 + 1; y < y1; y++) { f(x0, y); f(x1, y); } };
const circle = (r, f) => { for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (Math.abs(Math.hypot(x - 12.5, y - 8) - r) < 0.62) f(x, y); };
const LEVELS = [
  ['RECTANGLE', (s) => { rect(3, 3, 22, 13, (x, y) => s(x, y, 1)); for (const x of [3, 22]) for (const y of [3, 13]) s(x, y, 2); }],
  ['CIRCLE', (s) => { const c = []; circle(6.6, (x, y) => c.push([x, y])); c.sort((a, b) => Math.atan2(a[1] - 8, a[0] - 12.5) - Math.atan2(b[1] - 8, b[0] - 12.5)); c.forEach(([x, y], i) => s(x, y, i % 14 === 10 ? 3 : i % 7 === 3 ? 2 : 1)); }],
  ['SKULL CLUSTERS', (s) => { for (const cy of [2, 11]) for (const cx of [2, 11, 20]) for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) s(cx + x, cy + y, x % 3 && y % 3 ? 2 : 1); }],
  ['MINEFIELD', (s) => { for (const y of [1, 11]) for (const x of [1, 10, 19]) { rect(x, y, x + 5, y + 4, (a, b) => s(a, b, 1)); s(x + 2, y + 2, 3); s(x + 3, y + 2, 3); } }],
  ['LASER HELL', (s) => { const R = [[1, 0], [2, 0], [3, 1], [3, 2], [2, 3], [1, 3], [0, 2], [0, 1]]; for (const y of [1, 6, 12]) for (const x of [1, 6, 11, 16, 21]) R.forEach(([a, b], i) => s(x + a, y + b, i % 4 ? 1 : 3)); }],
  ['ATOMIC KITTEN', (s) => { const been = new Set(), p = []; for (let a = 2.5; a < 40; a += 0.01) { const r = 2.6 * a / 6.283; if (r > 8.4) break; const x = Math.round(12.5 + 1.45 * r * Math.cos(a)), y = Math.round(8 + r * Math.sin(a)); if (x < 0 || x >= COLS || y < 0 || y >= ROWS || been.has(y * 32 + x)) continue; been.add(y * 32 + x); p.push([x, y]); } p.forEach(([x, y], i) => s(x, y, i % 14 === 7 ? 4 : 1)); }],
  ['BIG ALBION', (s) => { const L = { A: ['.#.', '#.#', '###', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'], B: ['##.', '#.#', '##.', '#.#', '##.'], I: ['###', '.#.', '.#.', '.#.', '###'], O: ['###', '#.#', '#.#', '#.#', '###'], N: ['#.#', '###', '###', '#.#', '#.#'] }; [...'ALBION'].forEach((c, i) => L[c].forEach((r, y) => [...r].forEach((q, x) => { if (q === '#') s(1 + i * 4 + x + (i > 2 ? 1 : 0), 2 + y * 3, 4); }))); }],
  ['ATOMIC RECTANGLE', (s) => rect(3, 3, 22, 13, (x, y) => s(x, y, 4))],
  ['SKULLS AND NUKES', (s) => { rect(3, 2, 22, 14, (x, y) => s(x, y, 2)); circle(3.8, (x, y) => s(x, y, 4)); }],
  ['BRICKWORKS', (s) => { for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (y % 4 === 2 && x % 4 < 2) s(x, y, 6); else if (y % 4 === 0) s(x, y, y % 8 === 4 && x % 12 === (x < 13 ? 6 : 7) ? 3 : 1); }],
  ['DIAMONDS', (s) => { for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const dx = Math.abs(x - 12.5), dy = Math.abs(y - 8), d = Math.floor(dx + dy); if (d === 4 || d === 8 || d === 12) s(x, y, dy === 0 || dy === 8 ? 3 : dx < 1 ? 4 : d === 8 && dy === 4 ? 2 : 1); } }],
  ['THE LOT', (s) => { rect(0, 0, 25, 16, (x, y) => s(x, y, 1)); rect(3, 3, 22, 13, (x, y) => s(x, y, (x + y) % 4 === 0 ? 2 : 1)); for (const x of [6, 19]) for (const y of [6, 10]) { rect(x - 1, y - 1, x + 1, y + 1, (a, b) => s(a, b, a === x || b === y ? 0 : 6)); s(x, y, 4); } for (const x of [0, 25]) for (const y of [0, 16]) s(x, y, 3); for (let y = 5; y < 12; y++) for (const x of [10, 15]) s(x, y, 1); }],
];
const levels = LEVELS.map(([name, f]) => { const g = Array.from({ length: ROWS }, () => new Array(COLS).fill(0)); f((x, y, t) => { if (g[y] === undefined || g[y][x] === undefined) throw new Error(name + ': outside'); if (x !== START[0] || y !== START[1]) g[y][x] = t; }); return { name, g }; });

// ---------------------------------------------------------------------------
//  Sound: per frame a period (+&8000 = noise) and a volume
// ---------------------------------------------------------------------------
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const notes = (list, len, vol, bend = 0) => list.flatMap((n) => tone(len, (i) => (n ? midi(n) * (1 + bend * i) : 20), (i) => (n ? Math.max(0, vol - Math.floor(i / 2)) : 0)));
const PENTA = [69, 72, 74, 76, 79, 81, 84, 86], CLIMB = PENTA.concat(PENTA.map((n) => n + 12));
const SFX = {
  SKULL: notes([64, 63, 62, 61, 61], 4, 11), DEFUSE: notes([84, 0, 84, 91, 91], 3, 10), GEIGER: Array.from({ length: 18 }, () => [0x8002, rnd(2) ? 12 : 0]),
  FIRE: tone(10, (i) => 1600 * Math.pow(0.8, i), fade(10)),
  BOUNCE: tone(7, (i) => 160 + i * 50, fade(9)),
  CLINK: tone(4, (i) => 1500 - i * 150, fade(9)),
  EXPLODE: hiss(34, (i) => Math.min(31, 4 + i), (i, n) => Math.round((i % 5 < 4 ? 15 : 9) * (1 - i / n))),
  CHARGE: tone(18, (i) => 200 * Math.pow(1.13, i), (i) => 6 + (i >> 1)),
  LASER: tone(35, (i) => (i & 1 ? 1800 : 1200) * (1 - i / 70), (i) => 13 - (i >> 3)),
  NUKE: hiss(70, (i) => Math.min(31, 1 + i), (i, n) => Math.round(15 * (1 - i / n) ** 0.7)),
  NUKE2: tone(70, (i) => 110 * Math.pow(0.975, i) + (i & 1) * 12, (i, n) => Math.round(15 * (1 - i / n) ** 0.6)),
  COMBO: notes([84, 91, 91], 3, 11), SPAWN: tone(14, (i) => 1200 + i * 90, (i) => 4 + (i & 3) * 2),
  POWER: notes([72, 76, 79, 84, 88, 88], 3, 13), SHHIT: tone(7, (i) => 1800 - i * 190, fade(11)),
  SMART: tone(44, (i) => 2000 * Math.pow(0.92, i) * (i & 2 ? 1.5 : 1), fade(14)),
  DIE: tone(56, (i) => 880 * Math.pow(0.95, i) * (i & 2 ? 1 : 1.2), fade(14)), DIE2: hiss(50, (i) => Math.min(31, 6 + (i >> 1)), fade(15)),
  RESPAWN: notes([60, 64, 67, 72, 72], 4, 12), READY: notes([69, 72, 76, 81, 81, 81], 5, 13),
  CLEAR: notes([72, 76, 79, 84, 84, 79, 84, 84, 84], 6, 14), CLEAR2: notes([60, 60, 64, 67, 67, 64, 72, 72, 72], 6, 12),
  LIFE: notes([67, 67, 67, 72, 72, 67, 72, 76, 79, 79, 76, 79, 84, 84, 84], 5, 14),
  OVER: notes([69, 69, 68, 68, 67, 67, 66, 66, 66, 66], 9, 14), OVER2: notes([57, 57, 56, 56, 55, 55, 42, 42, 42, 42], 9, 14),
};
CLIMB.forEach((n, i) => { SFX['E' + i] = tone(4, (k) => midi(n) * (1 + k * 0.06), (k) => 11 - k * 2); });

// The tune: space disco in A minor. A slow melody high up, a run over the
// chord in sixteenths and a bass in octaves
const CHORDS = [[57, 60, 64, 71], [57, 60, 64, 67], [53, 57, 60, 64], [53, 57, 60, 67], [50, 53, 57, 64], [50, 53, 57, 60], [52, 55, 59, 62], [55, 59, 62, 69]];
const RUN = [0, 2, 5, 3, 4, 6, 5, 7, 4, 2, 5, 3, 6, 4, 3, 1]; // 4-7: the same notes an octave up
const MELODY = [[0, 76], [6, 79], [8, 81], [24, 83], [28, 84], [32, 81], [44, 79], [48, 77], [56, 76], [64, 74], [70, 77], [72, 81], [80, 84], [88, 81], [96, 83], [108, 79], [112, 74], [118, 79], [120, 83]];
const FIRST = 33, note = (m) => { if (m < FIRST || m > FIRST + 63) throw new Error('note ' + m); return m - FIRST + 2; };   // 0 = go on
const lead = new Array(128).fill(0), bass = [], run = [];
for (const [s, m] of MELODY) lead[s] = note(m);
for (let s = 0; s < 128; s++) {
  const ch = CHORDS[s >> 4], k = RUN[s & 15], root = ch[0] - 12;
  run.push(note(ch[k & 3] + (k & 4 ? 24 : 12)));
  bass.push([note(root), 0, note(root + 12), note(root)][s & 3]);
}
const DRUMS = [1, 0, 3, 0, 2, 0, 3, 3, 1, 0, 3, 1, 2, 0, 3, 0];
const periods = Array.from({ length: 64 }, (_, i) => per(midi(FIRST + i)));

// ---------------------------------------------------------------------------
const dw = (a) => '        dw ' + a.join(',') + '\n';
let inc = '; Made by tools/xversion.js. Change the drawings, levels and sounds there.\n';
misc.forEach((k, i) => { inc += `T_${k} equ ${i + 1}\n`; });
inc += `T_TRACK equ ${TRACK}\nT_WHITE equ ${FONT_W}\nT_CYAN equ ${FONT_C}\nT_LOGO equ ${LOGO}\nT_SPR equ ${T_SPR}\nLOGOW equ ${logoW}\n`;
names.forEach((n, i) => { inc += `S_${n} equ ${i}\n`; });
inc += `N_FIRST equ ${tiles.length}\nN_LOGO equ ${logoTiles.length}\nN_SPR equ ${sprTiles.length}\nN_LEVELS equ ${levels.length}\n`;
inc += 'g_first:\n' + dbs(tiles.flat()) + '\ng_logo:\n' + dbs(logoTiles.flat()) + '\n' + dbs(sprTiles.flat()) + '\n';
inc += 'g_font:\n' + dbs(Array.from({ length: 64 }, (_, i) => glyph(String.fromCharCode(32 + i))).flat()) + '\n';
inc += 'g_word:\n' + dbs(logoMap, logoW) + '\n';
levels.forEach(({ g }, i) => { const f = g.flat(), b = []; for (let k = 0; k < f.length; k += 2) b.push(f[k] << 4 | f[k + 1]); inc += `lev${i}:\n` + dbs(b, 13) + '\n'; });
inc += 'level_tab:\n' + levels.map((_, i) => `        dw lev${i},name${i}\n`).join('');
levels.forEach(({ name }, i) => { inc += `name${i}: db "${name}",0\n`; });
for (const [n, fr] of Object.entries(SFX)) inc += `x_${n.toLowerCase()}:\n` + dbs(fr.flatMap(([p, v]) => [p & 255, p >> 8, v]).concat([0, 0, 255]), 18) + '\n';
inc += 'eat_tab:\n' + dw(CLIMB.map((_, i) => 'x_e' + i));
inc += 'm_lead:\n' + dbs(lead) + '\nm_bass:\n' + dbs(bass) + '\nm_drums:\n' + dbs(DRUMS) + '\nm_run:\n' + dbs(run) + '\nm_notes:\n' + dw(periods);

// ---------------------------------------------------------------------------
//  The loading screen: MODE 3, 128 x 192, the colours after power-on
// ---------------------------------------------------------------------------
function painting() {
  const W = 128, H = 192, px = new Uint8Array(W * H);
  const set = (X, y, c) => { const x = X >> 1; y |= 0; if (x >= 0 && x < W && y >= 0 && y < 166) px[y * W + x] = c; };
  const horizon = 62;
  for (let y = 0; y < 166; y++) for (let x = 0; x < W; x++) {
    const X = x * 2 + 1, t = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * 80; let c = 0;
    if (y < horizon) { const k = Math.max(0, 1 - (horizon - y) / 34); c = k > 0 ? near(190 * k + t, 20 * k + t, 220 * k + t) : 0; if (k * 255 < 40 + t) c = 0; }
    else { // the grid runs away to the horizon
      const z = 1500 / (y - horizon + 5), u = (X - 128) * z / 90, w = Math.min(z, 170);
      const a = Math.abs(u / 17 - Math.round(u / 17)) * 17, lw = 0.55 + z / 130, b = Math.abs(w / 20 - Math.round(w / 20)) * 20;
      const lh = 0.18 + z * z / 2600;
      if (a < lw || b < lh) c = z > 120 ? 2 : z > 34 ? ((x + y) & 1 ? 10 : 2) : 10;
    }
    px[y * W + x] = c;
  }
  for (let i = 0; i < 80; i++) { const x = rnd(W), y = rnd(horizon - 8); if (!px[y * W + x]) px[y * W + x] = [8, 7, 15][rnd(3)]; }
  const ball = (cx, cy, r, f) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x += 2) if (x * x + y * y <= r * r) set(cx + x, cy + y, f(x / r, y / r)); };
  // pods along a line of the grid
  for (const [x, y, r] of [[128, 70, 2], [128, 77, 3], [128, 87, 4], [128, 101, 6], [196, 87, 4], [226, 101, 6], [60, 87, 4], [28, 101, 6]]) ball(x, y, r, (a, b) => (Math.hypot(a + 0.4, b + 0.4) < 0.35 ? 15 : a + b > 0.5 ? 5 : 13));
  // a skull in front, and the ship that flies at us
  const grow = (rows, X0, y0, s, col) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; const [m, d, l] = col[ch]; for (let v = 0; v < s; v++) for (let u = 0; u < s; u++) { const e = (a, b) => (rows[b] || '')[a] !== ch; let c = m; if ((v < 1 && e(i, j - 1)) || (u < 2 && e(i - 1, j))) c = l; else if ((v >= s - 1 && e(i, j + 1)) || (u >= s - 2 && e(i + 1, j))) c = d; set(X0 + i * s + u, y0 + j * s + v, c); } }));
  const skull = ['..WWWWWWW..', '.WWWWWWWWW.', 'WWWWWWWWWWW', 'WKKKWWWKKKW', 'WKRKWWWKRKW', 'WKKKWKWKKKW', '.WWWKKKWWW.', '..WWWWWWW..', '..WKWKWKW..', '..WKWKWKW..'];
  grow(skull, 14, 106, 5, { W: [15, 7, 15], K: [0, 0, 0], R: [10, 2, 14] });
  grow(skull, 188, 106, 5, { W: [15, 7, 15], K: [0, 0, 0], R: [10, 2, 14] });
  grow(['.....W.....', '....WcW....', '....WcW....', '...WcccW...', '..WccCccW..', '.WccCCCccW.', 'WWcCCWCCcWW', 'WWWWW.WWWWW', '...yy.yy...', '....y.y....'], 95, 104, 6, { W: [15, 7, 15], c: [13, 5, 15], C: [9, 1, 13], y: [14, 10, 15] });
  // the title
  const s = 4, sx = 3.6, w = Math.round(bigRows[0].length * sx), x0 = (256 - w) >> 1, y0 = 10, on = (x, y) => y >= 0 && x >= 0 && (bigRows[Math.floor(y / s)] || '')[Math.floor(x / sx)] === '#';
  for (let p = 0; p < 2; p++) for (let y = -2; y < 7 * s + 4; y++) for (let x = -4; x < w + 8; x++) {
    if (!p) { if (on(x - 4, y - 3) || on(x - 2, y - 2)) set(x0 + x, y0 + y, 1); else if (on(x + 2, y) || on(x - 2, y) || on(x, y + 2)) set(x0 + x, y0 + y, 0); } else if (on(x, y)) { const k = x / w * 3.2 + ((x >> 1) + y & 1) * 0.45; set(x0 + x, y0 + y, !on(x, y - 1) ? 15 : [11, 3, 9, 13][Math.min(3, Math.floor(k))]); }
  }
  return px;
}

function main() {
  fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc);
  const { image, written, symbols } = assemble(fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8'), { baseDir: DIR, fileName: 'game.asm', fill: 0 });
  let end = 65536; while (!written[end - 1]) end--;
  if (end > 0xf000) throw new Error('the game runs into its variables');
  const code = image.slice(0x8000, end);
  fs.writeFileSync(path.join(DIR, 'game.bin'), code);
  fs.writeFileSync(path.join(DIR, 'game.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const px = painting(), vram = new Uint8Array(12288);
  for (let i = 0; i < px.length; i += 2) vram[i >> 1] = px[i] << 4 | px[i + 1];
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) png(path.join(process.argv[pic + 1], 'loading.png'), 512, 384, (x, y) => PAL[px[(y >> 1) * 128 + (x >> 2)]]);
  const t = writeTape(OUT, DIR, 'X-VERSION', vram, code);
  console.log(`tiles ${T_SPR + sprTiles.length} of 444; machine code ${code.length} bytes; tape ${t.toFixed(0)} s`);
}
module.exports = { levels };
if (require.main === module) main();
