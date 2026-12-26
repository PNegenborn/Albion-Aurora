// Builds Invader Overdrive: tiles from tools/overdrive-art.js, a skyline, the
// layered music, the noises; compiles the rules (overdrive.pen, with penny.js),
// assembles tapes/overdrive/engine.asm and makes the tape.
// Usage: node tools/overdrive.js [--pictures folder]
'use strict';
const fs = require('fs'), path = require('path');
const { assemble } = require('./asm.js'), { compile } = require('./penny.js'), K = require('./spaceattack.js'), { pack } = require('./ninetables.js');
const { INK, POTS, RGB, Sheet, CAST, BOSSES, shade } = require('./overdrive-art.js');
const DIR = path.join(__dirname, '..', 'tapes', 'overdrive'), { png, glyph, dbs, near, BAYER, PAL, tone, hiss, fade } = K;
const ix = (c) => { const n = INK.indexOf(c); if (n < 0) throw new Error('ink ' + c); return n; };
const tileAt = (s, x, y) => { const t = []; for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u += 2) t.push(ix(s.get(x + u, y + v)) << 4 | ix(s.get(x + u + 1, y + v))); return t; };
const flipX = (t) => { const o = []; for (let y = 0; y < 8; y++) for (let x = 3; x >= 0; x--) { const b = t[y * 4 + x]; o.push((b & 15) << 4 | b >> 4); } return o; };
// ---- sky and city: still, dark, and a few people who are up late ----
function background() {
  const s = new Sheet(256, 192); let q = 1987; const rnd = (n) => { q = (q * 1103515245 + 12345) & 0x7fffffff; return (q >> 12) % n; };
  for (let i = 0; i < 46; i++) { const x = rnd(32) * 8 + 3, y = (2 + rnd(18)) * 8 + [2, 5][rnd(2)]; s.set(x, y, 'dndsn'[i % 5]); }
  const H = [1, 2, 2, 1, 2, 2, 1, 1, 2, 1, 1, 2, 2, 2, 1, 2, 2, 2, 1, 1, 2, 2, 1, 1, 2, 2, 2, 1, 1, 2, 1, 1];
  H.forEach((h, c) => { for (let r = 0; r < h; r++) { const y = (22 - r) * 8, x = c * 8, top = r === h - 1; s.box(x, y + (top ? 2 : 0), x + 7, y + 7, 'n'); if (top) s.box(x, y + 2, x + 7, y + 2, 'd'); const k = rnd(5); for (const [u, v] of [[1, 4], [5, 4]]) s.box(x + u, y + v, x + u + 1, y + v + 1, (k === 0 && u === 1) || (k === 1 && u === 5) ? 'y' : 'k'); } });
  return s;
}
// ---- the title: two words, one of them in a hurry ----
function logo() {
  const s = new Sheet(240, 64), word = (t, x0, y0, w, h, lean, col) => { [...t].forEach((c, i) => glyph(c).slice(0, 7).forEach((b, j) => { for (let k = 0; k < 8; k++) if (b >> (7 - k) & 1) for (let e = 0; e < h; e++) for (let f = 0; f < w; f++) { const y = y0 + j * h + e, x = x0 + i * 8 * w + k * w + f + Math.round((7 * h - j * h - e) * lean); s.set(x, y, col(y - y0)); } })); };
  const out = (n) => { const o = new Sheet(240, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 240; x++) { if (s.get(x, y) !== '.') o.set(x, y, s.get(x, y)); else if ([[1, 1], [2, 2], [2, 1], [1, 2]].some(([a, b]) => s.get(x - a, y - b) !== '.')) o.set(x, y, n); } return o; };
  word('INVADER', 22, 2, 3, 3, 0, (y) => (y < 6 ? 'W' : y < 12 ? 'g' : 'G')); word('OVERDRIVE', 6, 32, 3, 4, 0.35, (y) => (y < 6 ? 'W' : y < 13 ? 'y' : y < 21 ? 'o' : 'r')); return out('n');
}
// ---- music of our own. A step is a sixteenth; note 2 is C1. Four bars a line ----
const NN = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }, no = (t) => { const m = /^([A-G]#?)(\d)$/.exec(t); if (!m) throw new Error('note ' + t); return NN[m[1]] + (+m[2] - 1) * 12 + 2; };
const lead = (t) => { const o = []; for (const w of t.trim().split(/\s+/)) { const [n, l] = w.split(':'); o.push(n === '-' ? 1 : no(n)); for (let i = 1; i < +l; i++) o.push(0); } if (o.length !== 256) throw new Error('the tune has ' + o.length + ' steps'); return o; };
const CH = { Dm: ['D4', 'F4', 'A4', 'D2'], Bb: ['D4', 'F4', 'A#4', 'A#1'], C: ['E4', 'G4', 'C5', 'C2'], Gm: ['D4', 'G4', 'A#4', 'G1'], A: ['C#4', 'E4', 'A4', 'A1'], F: ['C4', 'F4', 'A4', 'F1'], Em: ['E4', 'G4', 'B4', 'E2'], Fm: ['F4', 'G#4', 'C5', 'F2'], Eb: ['D#4', 'G4', 'A#4', 'D#2'], Cm: ['C4', 'D#4', 'G4', 'C2'], G: ['D4', 'G4', 'B4', 'G1'], Ab: ['D#4', 'G#4', 'C5', 'G#1'] };
const TUNES = [
  { chords: 'Dm Dm Bb C Dm Dm Gm A F C Gm Dm Bb C A A', bass: [1, 0, 13, 1, 0, 1, 13, 0, 1, 0, 13, 1, 0, 13, 8, 13], drum: '1.3.2.311.3.2.3.1.3.2.311.312.32',
    lead: 'D5:3 A4:3 D5:2 F5:3 E5:3 D5:2 A5:6 G5:2 F5:4 E5:4 D5:3 F5:3 A#5:2 A5:3 F5:3 D5:2 E5:6 G5:2 C5:8 D5:3 A4:3 D5:2 F5:3 G5:3 A5:2 D6:6 C6:2 A5:8 A#5:3 A5:3 G5:2 D5:3 G5:3 A#5:2 A5:4 E5:4 C#5:6 -:2 '
      + 'C6:3 A5:3 F5:2 C5:3 F5:3 A5:2 G5:6 E5:2 C5:8 A#5:3 G5:3 D5:2 G5:3 A5:3 A#5:2 A5:6 F5:2 D5:8 F5:2 G5:2 A#5:2 D6:2 C6:3 A#5:3 F5:2 E5:2 G5:2 C6:2 E6:2 D6:3 C6:3 G5:2 A5:3 C#6:3 E6:2 A5:3 C#6:3 E6:2 A6:6 G6:2 E6:4 C#6:2 -:2' },
  { chords: 'Cm Cm Ab G Cm Cm Fm G Ab Eb Fm Cm Ab Fm G G', bass: [1, 1, 13, 1, 1, 13, 1, 13, 1, 1, 13, 1, 2, 1, 13, 8], drum: '1.1.2.311.1.2.3.1.1.2.3112122222',
    lead: 'C5:1 -:1 C5:2 D#5:2 C5:2 G5:4 F#5:2 G5:2 C5:1 -:1 C5:2 D#5:2 C5:2 G#5:4 G5:2 F#5:2 D#5:3 G#5:3 C6:2 G#5:4 D#5:4 D5:3 G5:3 B5:2 D6:6 -:2 C5:1 -:1 C5:2 D#5:2 C5:2 G5:4 F#5:2 G5:2 C6:3 B5:3 G5:2 G#5:4 G5:4 F5:3 G#5:3 C6:2 F6:4 D#6:2 C6:2 B5:4 D6:4 G5:6 -:2 '
      + 'C6:4 G#5:2 D#5:2 C6:3 D#6:3 C6:2 A#5:4 G5:2 D#5:2 A#5:3 D#6:3 A#5:2 G#5:4 F5:2 C5:2 G#5:3 C6:3 G#5:2 G5:4 D#5:4 C5:8 D#6:2 C6:2 G#5:2 D#5:2 C6:4 G#5:4 F6:2 C6:2 G#5:2 F5:2 C6:4 G#5:4 G5:2 B5:2 D6:2 B5:2 D6:2 F6:2 D6:2 F6:2 G6:8 F6:4 D6:4' }];
const tune = (t) => { const c = t.chords.split(' '); if (c.length !== 16 || t.drum.length !== 32) throw new Error('sixteen bars, please'); return [...lead(t.lead), ...c.flatMap((k) => CH[k].map(no)), ...t.bass, ...[...t.drum].map((d) => (d === '.' ? 0 : +d))]; };
const periods = Array.from({ length: 84 }, (_, i) => Math.min(4095, Math.round(109375 / (440 * 2 ** ((i + 24 - 69) / 12)))));
const seq = (ns, l, v = 13) => ns.flatMap((h) => tone(l, () => h, (i, n) => v - Math.floor(i / n * 4)));
const NOISE = {
  SHOT: tone(6, (i) => 2100 * 0.72 ** i, fade(10)), ORB: [...tone(10, (i) => 180 * 1.35 ** i, () => 14), ...tone(8, (i) => 2400 * 0.8 ** i, fade(13))], CLINK: tone(4, (i) => (i & 1 ? 2600 : 3300), fade(11)), THUD: tone(4, (i) => 260 - i * 40, fade(12)),
  BOOM: hiss(11, (i) => 4 + i * 2, fade(13)), DIE: [...hiss(12, (i) => 6 + i, () => 15), ...tone(30, (i) => 700 * 0.92 ** i + (i & 2) * 30, fade(15))], GIFT: seq([1047, 1319, 1568, 2093], 3), DIVE: tone(20, (i) => 1500 - i * 48 + (i & 1) * 60, fade(9)), GRAZE: tone(3, () => 3900, fade(8)),
  ALARM: seq([880, 622, 880, 622, 880, 622], 7, 14), OVER: seq([523, 659, 784, 1047, 1319, 1568, 2093, 2637], 3, 15), BLAST: [...hiss(8, (i) => 1 + i, () => 15), ...hiss(34, (i) => 9 + i * 0.6, fade(15))], SAUCER: tone(60, (i) => 900 + 260 * Math.sin(i * 0.9), fade(11)), TICK: tone(4, () => 1400, fade(13)),
  LOCK: seq([1760, 0.1, 1760], 3, 11).map(([p, v]) => [p, p > 4000 ? 0 : v]), ROAR: [...tone(26, (i) => 90 + (i % 5) * 26 + i, (i, n) => 15 - Math.floor(i / n * 5))], CLEAR: seq([784, 1047, 1319, 1047, 1319, 1568, 2093], 4, 14), END: seq([392, 370, 349, 330, 311, 294, 277, 262, 131], 9, 14) };
// ---- all tiles in their places ----
function tiles() {
  const T = [Array(32).fill(0)], names = {}, spr = (n, s) => { if (!(n in names)) names['S_' + n] = T.length / 4; for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]]) T.push(tileAt(s, x, y)); };
  while (T.length < 4) T.push(Array(32).fill(0)); for (const n of ['SNAP', 'SNAP1', 'BLOAT', 'BLOAT1', 'OGLE', 'OGLE1', 'BRICK', 'BRICK1', 'SAUCER']) spr(n, CAST[n]);
  { const s = new Sheet(16, 16); s.oval(7.5, 9, 4, 5, shade('g', 'd', 'k')).box(6, 2, 9, 4, 'r').box(7, 6, 7, 12, 'y'); spr('BOMB', s); } for (const n of ['P', 'R', 'M', 'B', 'S', 'L', 'X']) spr('G_' + n, CAST['G_' + n]);
  for (let f = 0; f < 4; f++) { const s = new Sheet(16, 16), r = [3, 6, 7.5, 7.5][f]; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5) + ((x * 7 + y * 11) % 5 - 2) * 0.55; if (d < r && d > [-9, -9, 2.5, 5.5][f] && !(f === 3 && (x + y) & 1)) s.set(x, y, d < r * 0.4 ? 'W' : d < r * 0.7 ? 'y' : f > 1 ? 'r' : 'o'); } spr('BANG' + (f || ''), s); }
  spr('SHIP', CAST.SHIP); spr('SHIP1', CAST.SHIP1); for (const f of [0, 1]) { const s = new Sheet(16, 16); s.oval(7.5, 7.5, 7.4 - f, 7.4 - f, (d) => (d < 0.45 ? 'W' : d < 0.75 ? 'c' : 'b')); spr('ORB' + (f || ''), s); }
  names.T_FONT = T.length; for (let c = 32; c < 96; c++) { const s = new Sheet(8, 8); glyph(String.fromCharCode(c)).forEach((b, y) => { for (let x = 0; x < 8; x++) if (b >> (7 - x) & 1) s.set(x, y, y < 3 ? 'W' : y < 5 ? 'c' : 'c'); }); T.push(tileAt(s, 0, 0)); }
  const one = (n, rows) => { names['T_' + n] = T.length; const s = new Sheet(8, 8); rows.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && s.set(x, y, c))); T.push(tileAt(s, 0, 0)); };
  one('LIFE', ['...WW...', '...WW...', '..cWWc..', '..cbbc..', '.cWbbWc.', '.cWWWWc.', '.c.oo.c.']); one('BOMB', ['....y...', '...s....', '..dddd..', '.dWddddd', '.ddddddd', '.ddddddd', '..dddd..']); one('POWER', ['o..oo..o', 'o..oo..o', '.o.oo.o.', '.o.oo.o.', '..oooo..', '..oooo..', '...oo...']); one('RAPID', ['...GG...', '..GGGG..', '.GG..GG.', '...GG...', '..GGGG..', '.GG..GG.']); one('MISSILE', ['...WW...', '..bbbb..', '..bWWb..', '..bbbb..', '..bbbb..', '.rbbbbr.', '.r.yy.r.']); one('SHIELD', ['mmmmmmm.', 'mWmmmmm.', 'mWmmmmm.', 'mmmmmmm.', '.mmmmm..', '..mmm...', '...m....']); one('BAR', ['', 'rrrrrrrr', 'pppppppp', 'pppppppp', 'rrrrrrrr', 'rrrrrrrr', '']);
  names.T_BULLET = T.length; for (let p = 0; p < 4; p++) { const s = new Sheet(8, 8); s.box(p * 2, 0, p * 2 + 1, 2, 'W').box(p * 2, 3, p * 2 + 1, 5, 'y').box(p * 2, 6, p * 2 + 1, 7, 'o'); T.push(tileAt(s, 0, 0)); }
  names.T_SHOT = T.length; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const s = new Sheet(8, 8), a = [0, 1, 3, 4][x], b = [0, 1, 3, 4][y]; s.box(a + 1, b, a + 2, b + 3, 'r').box(a, b + 1, a + 3, b + 2, 'r').box(a + 1, b + 1, a + 2, b + 2, 'W'); T.push(tileAt(s, 0, 0)); }
  const bg = background(), back = [], seen = new Map(); seen.set(T[0].join(), 0); for (let r = 0; r < 24; r++) for (let c = 0; c < 32; c++) { const t = tileAt(bg, c * 8, r * 8), k = t.join(); if (!seen.has(k)) { seen.set(k, T.length); T.push(t); } back.push(seen.get(k)); }
  if (T.length > 256) throw new Error('too many first tiles: ' + T.length); names.T_DOWN = 256; names.T_SIDE = 352; names.T_BOSS = 256; return { T, names, back };
}
function bigPicture(s, row, col) { // different tiles once, also when they are mirrored
  const w = s.w / 8, h = s.h / 8, T = [], M = [], seen = new Map([[Array(32).fill(0).join(), 0]]);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { const t = tileAt(s, c * 8, r * 8), k = t.join(); if (!seen.has(k)) { const n = 256 + T.length; T.push(t); seen.set(k, n); const m = flipX(t).join(); if (!seen.has(m)) seen.set(m, n | 512); } M.push(seen.get(k)); }
  if (T.length > 192) throw new Error('picture has ' + T.length + ' tiles'); const b = T.flat(), at = 0xe800 + row * 64 + col * 2; return { n: T.length, bytes: [b.length & 255, b.length >> 8, ...pack(b), at & 255, at >> 8, w * 2, h, ...M.flatMap((x) => [x & 255, x >> 8])] };
}
function build() {
  const d = tiles(), N = d.names, col = (c) => POTS[ix(c)]; Object.assign(N, { K_SAUCER: 5, K_BOMB: 6, K_GIFT: 7, K_BANG: 14 }); const X = Object.keys(NOISE); X.forEach((n, i) => { N['X_' + n] = i; });
  const consts = { ...N, KEY_X_R: 5, KEY_X_B: 4, COL_NIGHT: col('n'), COL_RED: col('r'), COL_YELLOW: col('y'), GRID: 0xf150, ROWY: 0xf080 + 30, DROP: 0xf3a0, FOE: 0xf200, LASTX: 0xf080 + 22 };
  const src = fs.readFileSync(path.join(DIR, 'overdrive.pen'), 'utf8'), R = compile(src, { consts, vars: 0xf450 }); for (const s of R.strings) if (s.length > 32) throw new Error('too long: ' + s); if (R.end > 0xfd00) throw new Error('too many variables');
  fs.writeFileSync(path.join(DIR, 'rules.inc'), '; Made by tools/penny.js from overdrive.pen. Do not edit.\n' + R.asm);
  let inc = '; Made by tools/overdrive.js. Do not edit.\n' + Object.entries(N).map(([k, v]) => `${k} equ ${v}\n`).join(''); const sizes = {}, sect = (n, b, w = 32) => { inc += `${n}:\n${dbs(b, w)}\n`; sizes[n] = b.length; };
  const flat = d.T.flat(); sect('g_tiles', [flat.length & 255, flat.length >> 8, ...pack(flat)]); sect('pots', POTS); sect('g_back', d.back.flatMap((x) => [x & 255, x >> 8]));
  const kinds = []; for (const n of ['SNAP', 'BLOAT', 'OGLE', 'BRICK']) for (const f of ['', '1']) for (const c of [0, 8]) for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x += 2) kinds.push(ix(CAST[n + f].get(c + x, y)) << 4 | ix(CAST[n + f].get(c + x + 1, y))); sect('p_kinds', kinds);
  const big = [...Object.values(BOSSES).map((s) => bigPicture(s, 3, 10)), bigPicture(logo(), 3, 1)]; inc += 'bosses: dw ' + big.map((_, i) => 'big' + i).join(',') + '\n'; big.forEach((b, i) => { sect('big' + i, b.bytes); });
  inc += 'tunes:  dw ' + TUNES.map((_, i) => 'tune' + i).join(',') + '\n'; TUNES.forEach((t, i) => sect('tune' + i, tune(t))); inc += 'm_notes:\n        dw ' + periods.join(',') + '\n';
  inc += 'effects: dw ' + X.map((n) => 'x_' + n).join(',') + '\n'; X.forEach((n) => sect('x_' + n, [...NOISE[n].flatMap(([p, v]) => [p & 255, p >> 8, Math.max(0, Math.min(15, v))]), 0, 0, 255]));
  inc += '        ds -$ & 255\n'; sect('g_sine', Array.from({ length: 256 }, (_, i) => Math.round(127 * Math.sin(i / 128 * Math.PI)) & 255)); fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc);
  const { image, symbols } = assemble(fs.readFileSync(path.join(DIR, 'engine.asm'), 'utf8'), { baseDir: DIR, fileName: 'engine.asm', fill: 0 }), end = symbols.get('codeend'); return { code: image.slice(0x5000, end), end, symbols, sizes, big: big.map((b) => b.n), first: d.T.length };
}
// ---- the loading screen: they are over the rooftops, and one ship goes up ----
function painting() {
  const px = new Uint8Array(128 * 192), set = (a, y, c) => { a = Math.round(a); y = Math.round(y); if (a < 0 || y < 0 || a > 127 || y > 167) return; const t = (BAYER[(y & 3) * 4 + (a & 3)] / 16 - 0.47) * 60; px[y * 128 + a] = near(c[0] + t, c[1] + t, c[2] + t); };
  for (let y = 0; y < 168; y++) for (let a = 0; a < 128; a++) { const g = y / 168, r = Math.max(0, 1 - Math.hypot((a - 64) * 1.7, y - 158) / 120); set(a, y, [20 + 190 * r + 60 * g, 6 + 70 * r * r, 50 + 90 * g - 40 * r]); }
  for (let i = 0; i < 40; i++) set(i * 53 % 128, i * 37 % 70 + 34, [255, 255, 255]); const put = (s, x0, y0, z, dim = 1) => { for (let y = 0; y < s.h * z; y++) for (let a = 0; a < s.w * z / 2; a++) { const c = s.get(Math.floor(a * 2 / z), Math.floor(y / z)); if (c !== '.') set(x0 + a, y0 + y, RGB[ix(c)].map((v) => v * dim)); } };
  const C = [CAST.SNAP, CAST.OGLE, CAST.BLOAT, CAST.BRICK, CAST.SNAP1, CAST.OGLE1]; for (let i = 0; i < 12; i++) put(C[i % 6], 3 + (i % 6) * 21, 74 + (i / 6 | 0) * 17, 1, 0.65); put(CAST.SNAP, 4, 92, 3); put(CAST.OGLE, 94, 88, 3); put(BOSSES.GERALD, 33, 68, 1.3);
  const b = background(); for (let y = 0; y < 34; y++) for (let a = 0; a < 128; a++) { const c = b.get(a * 2, 150 + y); if (c !== '.') set(a, 134 + y, c === 'y' ? [255, 220, 80] : c === 'k' ? [10, 5, 20] : [40, 20, 60]); }
  for (let y = 140; y < 168; y++) for (let a = 60; a < 68; a++) if (Math.abs(a - 63.5) < 4 - (y - 140) / 9) set(a, y, y < 150 ? [255, 255, 200] : [255, 150, 40]); put(CAST.SHIP, 56, 118, 2); for (let y = 100; y < 118; y++) if (y % 7 < 4) { set(63, y, [255, 255, 160]); set(64, y, [255, 255, 160]); } put(logo(), 4, 4, 1); return px;
}
function main() {
  const b = build(); console.log(`${b.code.length} bytes, up to &${b.end.toString(16).toUpperCase()}; first tiles ${b.first}, pictures ${b.big}`); if (process.argv.includes('--sizes')) console.log(JSON.stringify(b.sizes), 'rules', b.symbols.get('oldsp')); if (b.end > 0xe800) throw new Error('too long');
  fs.writeFileSync(path.join(DIR, 'game.bin'), b.code); fs.writeFileSync(path.join(DIR, 'game.sym'), [...b.symbols].filter(([, v]) => typeof v === 'number').sort((x, y) => x[1] - y[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const px = painting(), vram = new Uint8Array(12288); for (let i = 0; i < px.length; i += 2) vram[i >> 1] = px[i] << 4 | px[i + 1]; const pic = process.argv.indexOf('--pictures'); if (pic > 0) png(path.join(process.argv[pic + 1], 'od-loading.png'), 512, 384, (x, y) => PAL[px[(y >> 1) * 128 + (x >> 2)]]);
  if (process.argv.includes('--no-tape')) return; const t = K.writeTape(path.join(DIR, '..', 'overdrive'), DIR, 'OVERDRIVE', vram, b.code, 0x5000); console.log(`tape ${t.toFixed(0)} s`);
}
module.exports = { build, logo, background, TUNES, NOISE };
if (require.main === module) main();
