// Builds Ship Canal: the world, the music, the loading screen and the tape
// (tapes/shipcanal.atb and .wav). The game is tapes/shipcanal/game.asm, the
// drawings and the five reaches are in tools/shipcanal-art.js.
// Usage: node tools/shipcanal.js [--pictures folder]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const K = require('./spaceattack.js');
const { tileOf, glyph, dbs, tone, hiss, fade, png, PAL, BAYER, near, noteNo } = K;
const A = require('./shipcanal-art.js');
const N = require('./shipcanal-harbour.js');
const DIR = path.join(__dirname, '..', 'tapes', 'shipcanal');
const { I, PALETTE, PICS, AT, TILE, pieces, reaches, ROWS, LAND, LOW, LOCKW } = A;

// ---- little tiles for the figures under and over the picture ----
const t8 = (f) => tileOf((x, y) => { const v = f(x, y); return v ? I(v) : 0; });
const bar = (w, c) => t8((x, y) => (y > 0 && y < 7 ? (x < w ? (y === 1 ? 'W' : c) : 'D') : ''));
const LITTLE = [['NONE', t8(() => '')], ['BAR', ...[0, 2, 4, 6, 8].map((w) => bar(w, 'y'))], ['RED', ...[0, 2, 4, 6, 8].map((w) => bar(w, 'R'))],
  ['HULL', t8((x, y) => (y > 3 && y < 7 && x >= y - 4 && x < 12 - y ? 'b' : y === 3 ? 'W' : y < 3 && x > 2 && x < 5 ? 'R' : ''))], ['HAND', t8((x, y) => (Math.abs(x - 3.5) <= y * 0.6 && y < 6 ? 'y' : ''))], ['LINE', t8((x, y) => (y === 2 ? 'y' : y === 3 ? 'n' : ''))]];
const misc = [], LT = {}; for (const [n, ...t] of LITTLE) { LT[n] = misc.length; misc.push(...t); }

// ---------------------------------------------------------------------------
//  The title: ten letters that are ten little ships. Cream above, a blue hull
//  with lit portholes, a red foot, and every one of them rides the water at its
//  own height. Below them a canal that goes round for ever.
// ---------------------------------------------------------------------------
const LETTERS = Object.assign({}, K.BIG, { H: ['##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##'], I: ['#######', '..###..', '..###..', '..###..', '..###..', '..###..', '#######'], L: ['##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '#######'], N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##'] });
const NAME = 'SHIP CANAL', BOB = [2, 0, 3, 1, 0, 3, 1, 0, 1, 3], SEA = 58;          // how high each letter rides, and where the water is
function logo(x, y) {
  const n = Math.floor((x - 8) / 24), X = (x - 8) - n * 24, ch = NAME[n], top = 8 + (BOB[n] || 0);
  const wave = SEA + [1, 0, 0, 1, 2, 2, 2, 1][x & 7]; if (y >= wave) return y === wave ? 'W' : y > SEA + 11 ? 'd' : (x + y) & 1 && y < SEA + 8 ? 'w' : y < SEA + 4 ? 'w' : 'd';
  const g = LETTERS[ch], on = (a, b) => !!g && a >= 0 && b >= 0 && g[Math.floor(b / 7)] !== undefined && g[Math.floor(b / 7)][Math.floor(a / 3)] === '#', Y = y - top;
  if (ch === 'I') { if (X > 6 && X < 14 && Y < 0 && Y > -9) return Y === -8 ? 'D' : Y > -6 && Y < -3 ? 'W' : 'R'; const c = [[15, -8, 2.4], [19, -9, 2]].some(([a, b, r]) => (X - a) ** 2 + (Y - b) ** 2 < r * r); if (c) return 'W'; }
  if (n === 9) { if (X === 2 && Y < 0 && Y > -11) return 'n'; if (X > 2 && X < 10 && Y < -4 && Y > -11) return Y === -8 || Y === -7 ? 'W' : 'R'; }
  if (on(X, Y)) { if (Y < 2 || !on(X, Y - 2)) return 'W'; if (Y < 17) return 'c'; if (Y < 19) return 'y'; if (Y > 36) return 'R'; const e = X % 21, hole = (e === 2 || e === 3 || e === 17 || e === 18) && (Y === 25 || Y === 26 || Y === 32 || Y === 33); return hole ? 'y' : 'b'; }
  return on(X + 1, Y) || on(X - 1, Y) || on(X, Y - 1) || on(X, Y + 1) || on(X - 2, Y - 1) || on(X - 2, Y - 2) ? '' : 'S';
}
const TITLE_ROWS = 8, titleMap = Array(24 * 32).fill(255), titleNew = [], titleOld = new Set();
{ // the canal under it, 32 columns that fit end to end
  const at = (r, c, t) => { titleMap[r * 32 + c] = t; titleOld.add(t); }, SKY = TILE.SKY;
  for (let c = 0; c < 32; c++) { for (let r = 8; r < 14; r++) at(r, c, SKY); at(18, c, TILE.CREST + (c & 3)); at(19, c, TILE.DEEP + (c % 5 === 0 ? 1 : 0)); }
  for (let c = 0; c < 32; c++) for (let r = 0; r < 4; r++) at(14 + r, c, pieces[c < 13 ? 'quay' : 'bank'].t[r]);
  const put = (n, x) => { const p = pieces[n]; for (let r = 0; r < p.h; r++) for (let c = 0; c < p.w; c++) if (p.t[r * p.w + c] !== SKY) at(14 - p.h + r, (x + c) & 31, p.t[r * p.w + c]); };
  put('hillA', 14); put('hillA', 24); put('ware', 1); put('ware', 7); put('tree', 14); put('pub', 17); put('tree', 23); put('house', 26);
  // the letters go where tiles of the world are that this page does not use
  const free = []; for (let i = 0; i < A.tiles.length; i++) if (!titleOld.has(i)) free.push(i);
  const seen = new Map([[A.tiles[SKY].join(), SKY]]);
  for (let r = 0; r < TITLE_ROWS; r++) for (let c = 0; c < 32; c++) { const t = tileOf((x, y) => { const v = logo(c * 8 + x, r * 8 + y); return v ? I(v) : 0; }), k = t.join(); if (!seen.has(k)) { if (!free.length) throw new Error('title: too many tiles'); const slot = free.shift(); seen.set(k, slot); titleNew.push([slot, t]); } titleMap[r * 32 + c] = seen.get(k); }
}
const T_FONT = misc.length, T_WORLD = T_FONT + 58, T_SPR = T_WORLD + A.tiles.length, TOTAL = T_SPR + PICS.length * 4;
if (TOTAL > 448 || A.tiles.length > 255) throw new Error('too many tiles: ' + TOTAL);

// ---------------------------------------------------------------------------
//  The music: a sailor's tune of our own with the band of a 1985 disco under
//  it. A pattern is four bars of eight steps: tune, chord, bass, drum
// ---------------------------------------------------------------------------
const nn = (s) => noteNo(s) - 2;
const THEME = {
  A: ['B5 . B5 C6 D6 . B5 G5 A5 . F#5 A5 B5 - A5 . G5 . E5 G5 A5 G5 E5 D5 E5 F#5 G5 A5 F#5 - D5 .', 'G D Em D'],
  A2: ['B5 . B5 C6 D6 . E6 D6 C6 . A5 C6 B5 - G5 . E5 G5 A5 B5 C6 . B5 A5 G5 . F#5 A5 G5 - - .', 'G Am C G'],
  B: ['G6 - F#6 E6 D6 . B5 . C6 . E6 . D6 - B5 . G6 - F#6 E6 D6 B5 G5 B5 A5 . B5 . A5 - . .', 'G C G D'],
  B2: ['E6 - D6 C6 B5 . C6 . D6 . B5 . G5 - D5 . E5 F#5 G5 A5 B5 C6 D6 E6 F#6 . D6 . G6 - - .', 'C G Am G'],
  C: ['E6 . E6 . D#6 E6 . B5 C6 . C6 . B5 C6 . G5 A5 B5 C6 D6 E6 . D6 . B5 - F#5 . B5 - - .', 'Em C Am Bm'],
  C2: ['E6 . E6 . D#6 E6 . G6 F#6 . D6 . A5 - . . C6 B5 A5 G5 A5 B5 C6 E6 D6 - - - D6 C6 A5 F#5', 'Em D C D'],
  SLOW: ['D5 - - G5 B5 - - - A5 - - G5 E5 - - - G5 - - A5 B5 - G5 - A5 - - - - - . .', 'G Em C D'],
  SLOW2: ['B5 - - A5 G5 - - - E5 - - G5 D5 - - - E5 - F#5 - G5 - A5 - G5 - - - - - . .', 'Em C D G'],
  OVER: ['D6 - C6 - B5 - A5 - G5 - - E5 - - D5 - C5 - D5 - E5 - F#5 - G4 - - - - - . .', 'G Em Am G'],
  // the Sailor's Hornpipe, eighteenth century, for Nell in the harbour
  HA: ['D5 - D4 - D4 - A4 G4 F#4 A4 D5 C#5 D5 E5 F#5 D5 E5 - E4 - E4 - E5 D5 C#5 E5 A5 G#5 A5 - F#5 -', 'D D A A'],
  HA2: ['G5 F#5 G5 A5 B5 A5 G5 F#5 G5 F#5 E5 C#5 D5 C#5 B4 A4 B4 D5 C#5 E5 D5 F#5 E5 G5 F#5 - D5 - D5 - - .', 'G A Em D'],
  HB: ['F#4 A4 D5 A4 F#4 A4 D5 A4 B4 - G4 - G4 - G4 F#4 G4 B4 E5 C#5 G#4 B4 E5 D5 C#5 - A4 - A4 - E5 F#5', 'D G E A'],
};
const ROOT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, chordTable = [], chordNo = new Map(), patterns = [], patNo = new Map();
const chordId = (root, minor) => { const k = (root + 24) % 12 + (minor ? 'm' : ''); if (!chordNo.has(k)) { chordNo.set(k, chordTable.length); chordTable.push([0, minor ? 3 : 4, 7].map((i) => { let n = 36 + (root + 24) % 12 + i; while (n > 50) n -= 12; return n; }).sort((a, b) => a - b)); } return chordNo.get(k); };
// how: sail (light, on the way out), pop (octaves in the bass, chords in threes,
// claps), drive (the same with everybody on deck), air (slow, a held bass). An
// open place in the tune is filled with its echo, an octave down
const HOW = {
  sail: { chord: [2, 6], bass: [0, null, 12, null, 7, null, 12, null], drum: [1, 3, 0, 3, 2, 0, 3, 0], fill: [2, 0, 2, 0] },
  pop: { chord: [0, 3, 6], bass: [0, 12, 0, 12, 0, 12, 0, 12], drum: [1, 3, 3, 3, 2, 3, 1, 3], fill: [2, 3, 2, 2] },
  drive: { chord: [0, 3, 6], bass: [0, 0, 12, 0, 0, 12, 0, 12], drum: [1, 3, 1, 3, 2, 3, 3, 1], fill: [2, 1, 2, 2] },
  air: { chord: [0, 4], bass: [0, null, null, null, null, null, null, null], drum: [1, 0, 0, 0, 0, 0, 0, 0], fill: null },
};
function pattern(name, up, how) {
  const key = [name, up, how].join(); if (patNo.has(key)) return patNo.get(key);
  const [tune, ch] = THEME[name], notes = tune.split(' '), cs = ch.split(' '), H = HOW[how]; if (notes.length !== 32 || cs.length !== 4) throw new Error('pattern ' + name + ' ' + notes.length);
  const out = [[], [], [], []]; let last = null;
  notes.forEach((n, i) => {
    const c = cs[i >> 3], root = ROOT[c[0]] + up, minor = c.endsWith('m'), b = i & 7; let r = 12 + (root + 24) % 12; if (r > 21) r -= 12;
    let t = n === '-' ? 0 : n === '.' ? 1 : Math.min(71, nn(n) + up) + 2; if (t > 1) last = t; else if (t === 1 && how !== 'air' && last !== null) t = last - 12;
    out[0].push(t); out[1].push(H.chord.includes(b) ? chordId(root, minor) + 2 : 0); out[2].push(H.bass[b] === null ? 0 : r + H.bass[b] + 2); out[3].push(H.fill && i >= 28 ? H.fill[i & 3] : H.drum[b]);
  });
  patNo.set(key, patterns.length); patterns.push(out.flat()); return patNo.get(key);
}
const run = (names, up, how) => names.split(' ').map((n) => pattern(n, up, how)), TUNE = 'A A2 B B2 C C2', LOOP = 255, STOP = 254, SONGS = {};
SONGS.TITLE = [6, ...run('A A2', 0, 'sail'), ...run('A A2 B B2 C C2 B B2', 0, 'pop'), ...run('A A2 B B2', 2, 'drive'), LOOP];
[[0, 'pop', 'A A2 B B2 A A2 C C2'], [-2, 'sail', 'B B2 A A2 C C2'], [3, 'pop', 'A A2 C C2 B B2'], [-4, 'drive', 'C C2 A A2 B B2'], [2, 'drive', 'B B2 A A2 C C2']].forEach(([up, how, t], i) => { SONGS['REACH' + i] = [[6, 6, 6, 5, 5][i], ...run(t, up, how), LOOP]; });
SONGS.LOCK = [7, ...run('SLOW SLOW2', 0, 'air'), LOOP]; SONGS.WON = [5, ...run('B B2', 2, 'drive'), STOP]; SONGS.HARBOUR = [6, ...run('HA HA2 HA HA2 HB HA2 HB HA2', 5, 'pop'), ...run('HA HA2 HB HA2', 7, 'drive'), LOOP]; SONGS.OVER = [8, ...run('OVER', 0, 'air'), STOP];
const songNames = Object.keys(SONGS);
const saw = (i, n) => (i < 3 ? 6 + i * 3 : i > n - 8 ? Math.max(0, (n - i) * 2) : 15);
const SFX = {
  WHISTLE: tone(40, (i) => 311 * (i < 4 ? 0.9 + i * 0.025 : 1) + (i & 1) * 3, saw), WHISTLE2: tone(40, (i) => 466 * (i < 4 ? 0.9 + i * 0.025 : 1) + (i & 1) * 4, saw), STEAM: hiss(26, (i) => 3 + (i & 1), (i, n) => Math.round(10 * (1 - i / n))),
  BELL: tone(14, (i) => (i < 5 ? 1760 : 1397), (i) => 14 - (i % 5) * 2 - (i >> 1)), CRUNCH: hiss(30, (i) => 14 + (i % 5) * 3, fade(15)), CLANG: tone(26, (i) => 98 + 60 * ((i >> 1) & 1), fade(14)),
  HOOK: tone(6, (i) => 300 + i * 90, (i) => 11 - i), CATCH: tone(18, (i) => [659, 784, 988, 1319, 1568][Math.min(4, i >> 2)], (i) => 14 - (i >> 1)), SPLASH: hiss(20, (i) => 6 + i, fade(12)),
  COAL: hiss(6, (i) => 20 + (i & 1) * 8, (i) => 12 - i), HONK: tone(16, (i) => (i & 4 ? 392 : 523), fade(13)), GEAR: hiss(4, () => 26, (i) => 9 - 2 * i), GATE: tone(24, (i) => 70 + (i & 3) * 9, () => 9),
  WATER: hiss(8, (i) => 9 + (i & 3), () => 6), SNAP: tone(20, (i) => 1400 * Math.pow(0.86, i), fade(15)), COUNT: tone(3, () => 1760, (i) => 11 - 3 * i), HURRY: tone(12, (i) => (i < 6 ? 988 : 784), () => 12), DRY: tone(8, (i) => (i < 4 ? 1047 : 1319), (i) => 12 - i),
};

// ---------------------------------------------------------------------------
//  The include file
// ---------------------------------------------------------------------------
const equ = (n, v) => `${n.padEnd(9)} equ ${v}\n`, sect = (n, a, w) => `${n}:\n${dbs(a, w)}\n`, dws = (a) => { const o = []; for (let i = 0; i < a.length; i += 12) o.push('        dw ' + a.slice(i, i + 12).join(',')); return o.join('\n'); };
const cut = (g) => [[0, 0], [8, 0], [0, 8], [8, 8]].map(([x, y]) => tileOf((i, j) => g[y + j][x + i]));
let inc = '; Made by tools/shipcanal.js. Change the drawings, the reaches and the music there.\n';
for (const [n, v] of Object.entries({ T_FONT, T_WORLD, T_SPR, N_TITLE: titleNew.length, N_MISC: misc.length, N_WORLD: A.tiles.length, N_SPR: PICS.length * 4, ROWS, LAND, LOW, LOCKW })) inc += equ(n, v);
for (const [n, v] of Object.entries(LT)) inc += equ('T_' + n, v);
for (const [n, v] of Object.entries(TILE)) inc += equ('W_' + n, v);
for (const [n, v] of Object.entries(AT)) inc += equ('P_' + n, v);
const H0 = 40; if (T_WORLD + H0 + N.tiles.length > T_SPR || N.PICS.length * 4 > PICS.length * 4) throw new Error('harbour: too many tiles');
for (const [n, v] of Object.entries({ H0, N_HT: N.tiles.length, N_HP: N.PICS.length })) inc += equ(n, v);
for (const [n, v] of Object.entries(N.H)) inc += equ('H_' + n, v);
for (const [n, v] of Object.entries(N.P)) inc += equ('HP_' + n, v);
songNames.forEach((n, i) => { inc += equ('S_' + n, i); });
inc += 'palette:\n' + dbs(PALETTE) + '\n' + sect('g_misc', misc.flat()) + sect('g_world', A.tiles.flat()) + sect('g_spr', PICS.flatMap(cut).flat()) + sect('g_title', titleNew.flatMap(([slot, t]) => [slot, ...t]), 33) + sect('g_titlemap', titleMap.slice(0, 20 * 32), 32);
inc += sect('g_htiles', N.tiles.flat()) + sect('g_hbelt', N.belts.flat()) + sect('g_hpics', N.PICS.flatMap(cut).flat()) + sect('g_hmap', N.packed) + sect('g_hitems', N.items, 12) + sect('g_hfolk', N.folk, 8) + sect('g_hquads', N.quads, 4);
inc += sect('g_font', Array.from({ length: 58 }, (_, i) => glyph(String.fromCharCode(33 + i))).flat());
// what is drawn over the land, because it changes: [wide][high] and the tiles, column by column
for (const n of ['shut', 'half', 'open', 'red', 'green', 'angler0', 'angler1', 'bus']) { const p = pieces[n]; inc += sect('o_' + n, [p.w, p.h, ...Array.from({ length: p.w }, (_, c) => Array.from({ length: p.h }, (_, r) => p.t[r * p.w + c])).flat()], 18); }
// the land: every column is a top half (10 tiles) and a bottom half (8)
const tops = new Map(), bottoms = new Map(), half = (m, a) => { const k = a.join(); if (!m.has(k)) m.set(k, [m.size, a]); return m.get(k)[0]; };
const columns = reaches.map((r) => r.m.map((c) => [half(tops, c.slice(0, LAND)), half(bottoms, c.slice(LAND))]));
if (bottoms.size > 127 || tops.size > 511) throw new Error('land');
inc += sect('tops', [...tops.values()].flatMap((v) => v[1]), 20) + sect('bottoms', [...bottoms.values()].flatMap((v) => v[1]));
inc += '; a column in 2 bytes: which top (9 bits), which bottom (7 bits)\n' + columns.map((c, i) => `land${i}:\n${dws(c.map(([t, b]) => t | b << 9))}\n`).join('');
// a reach: land, width, lock, seconds, name, sky, then three lists of columns that end with 255
const SKIES = [[0x07, 0x1b, 0x1b, 0x2f, 0x2f], [0x06, 0x1b, 0x2f, 0x2f, 0x3f], [0x15, 0x2a, 0x2a, 0x2f, 0x2f], [0x22, 0x33, 0x38, 0x39, 0x3d], [0x01, 0x02, 0x12, 0x22, 0x33]];
const FLOAT = { BARREL: 0, CRATE: 1, SWAN: 2, ROWER: 3 };
inc += 'reaches:\n' + reaches.map((_, i) => `        dw reach${i}`).join('\n') + '\n' + reaches.map((r, i) => `reach${i}: dw land${i}\n        db ${r.W},${r.lock},${r.spec.time},${SKIES[i].join(',')}\n        db ${[...r.spec.bridge, 255, 255, 255, 255].slice(0, 4).join(',')}, ${[...r.spec.angler, 255, 255, 255, 255].slice(0, 4).join(',')}, ${r.spec.coal[0]}\n        db ${r.spec.float.map(([n, c]) => FLOAT[n] + ',' + c).join(', ')}, 255\nname${i}: db "${r.name}",0\n`).join('') + 'names:  dw ' + reaches.map((_, i) => 'name' + i).join(',') + '\n';
for (const [n, fr] of Object.entries(SFX)) inc += sect('x_' + n.toLowerCase(), fr.flatMap(([p, v]) => [p & 255, p >> 8, v]).concat([0, 0, 255]), 18);
inc += 'songs:\n' + songNames.map((n) => `        dw s_${n.toLowerCase()}`).join('\n') + '\n' + songNames.map((n) => sect('s_' + n.toLowerCase(), SONGS[n])).join('');
inc += '; patterns: 32 steps of lead, chord, bass and drum (0 = go on, 1 = rest)\n' + sect('patterns', patterns.flat());
inc += 'm_chords:\n' + chordTable.map((c) => '        dw ' + c.map((n) => K.periods[n]).join(',')).join('\n') + '\nm_notes:\n' + dws(K.periods) + '\n';

// ---------------------------------------------------------------------------
//  The loading screen (MODE 3, 128 x 192): the steamer comes at you out of an
//  open lock, in the evening
// ---------------------------------------------------------------------------
function painting() {
  const pw = 128, ph = 192, px = new Uint8Array(pw * ph);
  const shade = (a, y, rgb, k = 1) => { const t = (BAYER[(y & 3) * 4 + (a & 3)] / 16 - 0.47) * 80; return near(rgb[0] * k + t, rgb[1] * k + t, rgb[2] * k + t); };
  const fill = (test, col) => { for (let y = 0; y < 168; y++) for (let a = 0; a < 128; a++) { const x = a * 2 + 1; if (test(x, y)) px[y * pw + a] = typeof col === 'function' ? col(x, y, a) : col; } };
  const el = (cx, cy, rx, ry = rx) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1, sh = (rgb, k = 1) => (x, y, a) => shade(a, y, rgb, k);
  fill(() => true, (x, y, a) => shade(a, y, [90 + y * 1.5, 50 + y * 1.1, 150 - y * 0.5])); fill(el(196, 84, 24, 22), sh([255, 235, 120]));
  // mills on the horizon, with lit windows
  for (const [x0, w, h] of [[0, 40, 30], [44, 26, 22], [182, 30, 24], [216, 40, 34]]) { fill((x, y) => x >= x0 && x < x0 + w && y > 104 - h && y < 108, (x, y, a) => ((x >> 2) % 3 === 1 && (y >> 2) % 3 === 1 ? 14 : shade(a, y, [70, 30, 60]))); fill((x, y) => Math.abs(x - x0 - w * 0.7) < 4 && y > 104 - h - 22 && y < 104, sh([60, 25, 50])); }
  // the walls of the lock and its gates, thrown open
  fill((x, y) => y > 100 && Math.abs(x - 128) > 50 + (y - 100) * 0.9, (x, y, a) => { const row = Math.floor((y - 100) / 9), o = row & 1 ? 10 : 0; return (y - 100) % 9 === 0 || (x + o) % 22 < 2 ? 0 : shade(a, y, [150, 130, 120], 0.55 + (y - 100) / 140); });
  for (const d of [-1, 1]) fill((x, y) => { const u = (x - 128) * d; return u > 50 && u < 68 && y > 84 + (u - 50) * 0.3 && y < 112 + (u - 50) * 1.2; }, (x, y, a) => (y % 8 < 2 ? 0 : shade(a, y, [150, 90, 30])));
  // the water
  fill((x, y) => y > 112 && Math.abs(x - 128) < 50 + (y - 100) * 0.9, (x, y, a) => ((x * 3 + y * 7) % 29 < 3 ? 14 : shade(a, y, [40, 90, 200], 0.6 + (y - 112) / 90)));
  // smoke, then the ship
  for (const [x, y, r] of [[134, 34, 9], [146, 26, 12], [164, 20, 14], [186, 16, 15], [212, 14, 17], [240, 14, 18]]) fill(el(x, y, r + 2, r), (X, Y, a) => shade(a, Y, [200, 190, 200], 1.15 - (Y - y + r) / (r * 4)));
  fill((x, y) => Math.abs(x - 128) < 12 && y > 38 && y < 78, 0); fill((x, y) => Math.abs(x - 128) < 9 && y > 40 && y < 78, (x, y, a) => (y < 46 ? 8 : y > 54 && y < 61 ? 15 : shade(a, y, [230, 30, 30], 1.2 - Math.abs(x - 122) / 24)));
  fill((x, y) => Math.abs(x - 128) < 38 && y > 72 && y < 104, 0); fill((x, y) => Math.abs(x - 128) < 35 && y > 74 && y < 104, (x, y, a) => (y < 78 ? 7 : y > 82 && y < 92 && Math.abs(x - 128) % 14 > 3 ? (y < 85 ? 15 : 14) : shade(a, y, [250, 245, 220])));
  const hull = (g) => (x, y) => y > 98 - g && y < 158 + g && Math.abs(x - 128) < 44 + g - Math.max(0, y - 108) ** 1.5 * 0.115;
  fill(hull(3), 0); fill(hull(0), (x, y, a) => (y < 102 ? 15 : Math.abs(x - 128) < 2 ? 7 : y > 140 ? shade(a, y, [200, 40, 30]) : shade(a, y, [40, 70, 190], x < 128 ? 1.1 : 0.7)));
  for (const d of [-1, 1]) { fill(el(128 + d * 20, 116, 6, 5), 0); fill(el(128 + d * 20, 115, 3.4, 3), 7); fill((x, y) => Math.abs((x - 128) * d - 20) < 1.6 && y > 119 && y < 134, 0); fill((x, y) => { const u = (x - 128) * d; return y > 138 && u > 8 && Math.abs(y - 146 - u * 0.28) < 6 - u * 0.05; }, (x, y) => ((x + y) % 5 ? 15 : 7)); }
  fill((x, y) => x === 129 && y > 56 && y < 74, 0);
  // the name: the same letters, on the smoke
  const G = PALETTE.map((c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85]);
  for (let y = 0; y < SEA; y++) for (let a = 0; a < 128; a++) { const c = logo(a * 2 + (a & 1), y); if (c !== 'S') px[y * pw + a] = c ? near(...G[I(c)]) : 0; }
  return px;
}
function main() {
  fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc);
  const px = painting(), vram = new Uint8Array(12288); for (let i = 0; i < px.length; i += 2) vram[i >> 1] = px[i] << 4 | px[i + 1];
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) png(path.join(process.argv[pic + 1], 'sc-loading.png'), 512, 384, (x, y) => PAL[px[(y >> 1) * 128 + (x >> 2)]]);
  console.log(`${TOTAL} of 448 tiles; ${tops.size} tops, ${bottoms.size} bottoms; ${patterns.length} patterns, ${chordTable.length} chords; title ${titleNew.length}`);
  if (!fs.existsSync(path.join(DIR, 'game.asm'))) return;
  const { image, written, symbols } = assemble(fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8'), { baseDir: DIR, fileName: 'game.asm', fill: 0 });
  let end = 65536; while (!written[end - 1]) end--; if (end > 0xf800) throw new Error('too long: &' + end.toString(16));
  const code = image.slice(0x5400, end);
  fs.writeFileSync(path.join(DIR, 'game.bin'), code);
  fs.writeFileSync(path.join(DIR, 'game.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const t = K.writeTape(path.join(DIR, '..', 'shipcanal'), DIR, 'SHIP CANAL', vram, code, 0x5400);
  console.log(`machine code ${code.length} bytes, up to &${end.toString(16).toUpperCase()}; tape ${t.toFixed(0)} s`);
}
module.exports = { SONGS, patterns, AT, TILE, T_WORLD, T_SPR, reaches, SFX };
if (require.main === module) main();
