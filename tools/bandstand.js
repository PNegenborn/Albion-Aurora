// Builds Bandstand, the music program of Manchester Magic: the pictures, the
// sounds, the title music of Hop It! as its first song, the loading screen
// and the tape.
// Usage: node tools/bandstand.js [--pictures folder]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const K = require('./spaceattack.js');
const H = require('./hopit.js');
const { hex, dbs, glyph, tileOf, png, BAYER, near, PAL, BIG } = K;
const DIR = path.join(__dirname, '..', 'tapes', 'bandstand');
const PALETTE = [0, 0x3f, 0x2a, 0x15, 0x01, 0x3c, 0x38, 0x0c, 0x08, 0x1f, 0x0b, 0x30, 0x37, 0x12, 0x10, 0x06];
const RGB = PALETTE.map((c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85]);

// ---- the font: only the letters there is room for ----
const OWN = { '&': [56, 108, 56, 118, 220, 204, 118, 0], '#': [36, 126, 36, 36, 126, 36, 0, 0], '>': [64, 96, 112, 120, 112, 96, 64, 0], ';': [0, 24, 24, 0, 24, 24, 48, 0], '*': [0, 36, 24, 126, 24, 36, 0, 0], '=': [0, 0, 126, 0, 126, 0, 0, 0], '[': [60, 48, 48, 48, 48, 60, 0, 0], ']': [60, 12, 12, 12, 12, 60, 0, 0], '"': [54, 54, 36, 0, 0, 0, 0, 0], "'": [24, 24, 48, 0, 0, 0, 0, 0], m: [0, 0, 108, 126, 106, 98, 0, 0], o: [0, 0, 60, 102, 102, 60, 0, 0] };
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&.,:/+-!()#>;*[]"\'mo';
const draw = (c) => OWN[c] || glyph(c);
for (const c of LETTERS) if (!draw(c).some(Boolean)) throw new Error('no letter ' + c);
const index = Array.from({ length: 96 }, (_, i) => LETTERS.indexOf(String.fromCharCode(32 + i)) + 1);

// ---- tiles ----
const T = { ROLL: 1, DRUM: 193, GRAPH: 209 };
const misc = [], addTile = (get) => { const t = tileOf(get), k = misc.findIndex((m) => m.join() === t.join()); if (k >= 0) return k; misc.push(t); return misc.length - 1; };
const push = (get) => { misc.push(tileOf(get)); return misc.length - 1; };
const sprite = (get) => { const at = misc.length; for (const [x0, y0] of [[0, 0], [8, 0], [0, 8], [8, 8]]) push((x, y) => get(x + x0, y + y0)); return at; };
const S = {};
S.CURSOR = sprite((x, y) => (x < 6 && y < 6 && (x === 0 || y === 0 || x === 5 || y === 5) ? 5 : 0));
S.LINE = sprite((x) => (x === 0 ? 5 : 0));
S.LIGHT = sprite((x, y) => (x < 6 && y < 3 ? 7 : 0)); sprite((x, y) => (x < 6 && y < 3 ? 12 : 0)); sprite((x, y) => (x < 6 && y < 3 ? 10 : 0));
S.BALL = sprite((x, y) => (Math.hypot(x - 7, y - 4) < 4 ? (Math.hypot(x - 6, y - 3) < 1.6 ? 1 : 7) : 0));
S.METER = misc.length;
push((x, y) => (y > 0 && y < 7 && x % 4 < 3 ? 3 : 0));
for (const c of [7, 5, 11]) for (const n of [1, 2]) push((x, y) => (y > 0 && y < 7 && x % 4 < 3 ? ((x >> 2) < n ? c : 3) : 0));
// one octave of keys on its side, a semitone is 4 lines, B on top
const left = [];
const black = (n) => [1, 3, 6, 8, 10].includes(n);
const side = (x, y) => { const n = 11 - (y >> 2); if (x > 21) return 0; if (black(n)) return x < 14 ? 0 : (y & 3) === 1 ? 2 : 1; return (n === 0 || n === 5) && (y & 3) === 3 ? 2 : 1; };
for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) left.push(addTile((x, y) => side(c * 8 + x, r * 8 + y)));
// the piano at the bottom: ten white keys of 16 pixels, with their letters
const W = 'ZXCVBNM,./', B = [['S', 0], ['D', 1], ['G', 3], ['H', 4], ['J', 5], ['L', 7], [';', 8]];
const px = Array.from({ length: 24 }, () => new Uint8Array(160)), put = (c, x0, y0, col) => draw(c).forEach((b, y) => { for (let x = 0; x < 8; x++) if (b >> (7 - x) & 1) px[y0 + y][x0 + x] = col; });
for (let i = 0; i < 10; i++) { for (let y = 0; y < 23; y++) for (let x = 0; x < 15; x++) px[y][i * 16 + x] = y > 21 ? 2 : 1; put(W[i], i * 16 + 4, 15, 14); }
for (const [l, i] of B) { for (let y = 0; y < 14; y++) for (let x = 0; x < 10; x++) px[y][i * 16 + 11 + x] = 0; put(l, i * 16 + 12, 3, 1); }
const piano = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 20; c++) piano.push(addTile((x, y) => px[r * 8 + y][c * 8 + x]));

const T_MISC = 241, T_WHITE = T_MISC + misc.length, T_COLOUR = T_WHITE + LETTERS.length, TOTAL = T_COLOUR + LETTERS.length;
if (TOTAL > 448) throw new Error('too many tiles: ' + TOTAL);

// ---- the sounds: everything the chip can do ----
const curve = (n, f) => Array.from({ length: n }, (_, i) => Math.max(0, Math.min(15, Math.round(f(i, n)))));
const fade = (n, a, b = 0) => curve(n, (i) => a + (b - a) * i / (n - 1));
const leadenv = [14, 14, 14, 13, 13, 13, 12, 12, 12, 12, 11, 11, 11, 11, 11, 10, 10, 10, 10, 10, 10, 9, 9, 9, 9, 9, 9, 9, 8, 8, 8, 8, 8, 8, 7, 7, 7, 7, 7, 7, 6, 6, 6, 6, 6, 6, 5, 5];
const bassenv = [13, 13, 13, 13, 12, 12, 12, 12, 11, 11, 11, 10, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6];
const n = (s) => K.noteNo(s) - 2;
const SOUNDS = [
  { name: 'KICK', col: 11, own: n('G#3'), slide: 9, vol: [15, 15, 15, 15] },
  { name: 'SNARE', col: 5, own: n('C5'), tone: 0, noise: 1, np: 8, ns: 1, vol: [14, 12, 10, 8, 6] },
  { name: 'HI-HAT', col: 2, own: n('C5'), tone: 0, noise: 2, np: 2, vol: [10, 7] },
  { name: 'TOM', col: 6, own: n('C4'), slide: 5, vol: fade(12, 15, 4) },
  { name: 'CLAP', col: 12, own: n('C5'), tone: 0, noise: 1, np: 12, vol: [14, 3, 13, 3, 13, 10, 7, 4, 2] },
  { name: 'CRASH', col: 9, own: n('C5'), tone: 0, noise: 1, np: 3, vol: fade(32, 14), pace: 2 },
  { name: 'CORNET', col: 7, vol: Array.from({ length: 24 }, (_, i) => leadenv[i * 2]), pace: 2, end: 1, trem: [1, 4, 9] },
  { name: 'BANJO', col: 12, vol: [11, 11, 10, 10, 9, 8, 7, 6, 5, 4, 3, 2], pace: 2, end: 1, arp: 1 },
  { name: 'TUBA', col: 10, vol: bassenv, end: 1 },
  { name: 'BUZZ', col: 10, tone: 0, wave: 1, rate: 0, vol: fade(24, 13), pace: 2 },
  { name: 'ORGAN', col: 12, vol: [8, 12, 11, 10, 11], end: 2, loop: 3, pace: 4, trem: [1, 3, 0], arp: 1 },
  { name: 'PUB', col: 7, vol: [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 4, 3, 3, 2], pace: 2, crush: 2 },
  { name: 'FLUTE', col: 9, vol: [6, 9, 11, 12, 12, 11, 11, 12], end: 2, loop: 4, pace: 3, trem: [2, 5, 14] },
  { name: 'LASER', col: 11, slide: 6, vol: fade(16, 13) },
  { name: 'BELL', col: 1, wave: 2, rate: 13, vol: fade(32, 15), pace: 3 },
  { name: 'WIND', col: 15, tone: 0, noise: 1, np: 10, ns: 1, vol: curve(32, (i) => 6 + 4 * Math.sin(i / 32 * Math.PI * 2)), end: 2, loop: 0, pace: 6 },
];
const NO = Object.fromEntries(SOUNDS.map((s, i) => [s.name, i]));
const soundBytes = (s) => {
  const b = new Uint8Array(48), t = s.trem || [0, 4, 0];
  b.set([s.tone === undefined ? 1 : s.tone, s.noise || 0, s.np || 0, s.ns || 0, s.slide || 0, t[0], t[1], t[2], s.crush || 0, s.arp || 1, s.wave || 0, s.rate || 0, s.vol.length, s.pace || 1, s.end || 0, s.loop || 0, s.own === undefined ? n('C4') : s.own, s.col * 17]);
  [...s.name].forEach((c, i) => { b[24 + i] = c.charCodeAt(0); }); s.vol.forEach((v, i) => { b[32 + (i >> 1)] |= i & 1 ? v : v << 4; }); return b;
};

// ---- the title music of Hop It!, all five variations ----
const M = [...new Set(H.SONGS.TITLE.slice(1, -1))];
const kinds = { '0,4,7': 1, '0,3,8': 2, '0,5,9': 3, '0,3,7': 4, '0,4,9': 5, '0,5,8': 6, '0,4,10': 7, '0,3,10': 8 };
function songBytes() {
  const list = H.SONGS.TITLE.slice(1, -1).map((p) => M.indexOf(p)), b = new Uint8Array(0x400 + M.length * 256);
  b.set([...'BAND'].map((c) => c.charCodeAt(0))); b.set([H.SONGS.TITLE[0], 0, list.length, 0, M.length], 4); b.set([...'HOP IT!'].map((c) => c.charCodeAt(0)), 16); b.set(list, 0x20);
  SOUNDS.forEach((s, i) => b.set(soundBytes(s), 0x80 + i * 48));
  M.forEach((p, k) => { const P = H.patterns[p]; for (let s = 0; s < 32; s++) {
    const cell = (t, note, chord, snd) => b.set([note, chord << 4 | snd], 0x400 + k * 256 + s * 8 + t * 2);
    if (P[s]) cell(0, P[s], 0, NO.CORNET);
    if (P[32 + s]) { const c = H.chordTable[P[32 + s] - 2], kind = kinds[c.map((x) => x - c[0]).join()]; if (!kind) throw new Error('chord ' + c); cell(1, c[0] + 2, kind, NO.BANJO); }
    if (P[64 + s]) cell(2, P[64 + s], 0, NO.TUBA);
    if (P[96 + s]) { const d = P[96 + s] - 1; cell(3, SOUNDS[d].own + 2, 0, d); }
  } });
  return b;
}

// ---- the loading screen: a band in the park ----
function painting() {
  const pw = 128, q = new Uint8Array(pw * 192), shade = (a, y, c, k = 1) => { const t = (BAYER[(y & 3) * 4 + (a & 3)] / 16 - 0.47) * 80; return near(c[0] * k + t, c[1] * k + t, c[2] * k + t); };
  const fill = (test, col) => { for (let y = 0; y < 168; y++) for (let a = 0; a < 128; a++) { const x = a * 2 + 1; if (test(x, y)) q[y * pw + a] = typeof col === 'number' ? col : shade(a, y, typeof col === 'function' ? col(x, y) : col); } };
  const el = (cx, cy, rx, ry = rx) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1, box = (x0, y0, x1, y1) => (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1;
  fill(() => true, (x, y) => [90 + y, 150 + y * 0.6, 255]); fill(el(222, 50, 13), [255, 240, 90]);
  for (const [x, y, r] of [[30, 52, 12], [44, 47, 15], [60, 53, 11], [196, 64, 9], [208, 61, 11]]) fill(el(x, y, r, r * 0.7), [250, 250, 255]);
  for (const [x, y, r] of [[4, 104, 32], [34, 114, 20], [226, 108, 26], [254, 100, 30]]) fill(el(x, y, r, r), (X, Y) => [20, 130 - (Y - y) * 1.6, 30]);
  fill((x, y) => y > 122, (x, y) => [40, 170 - (y - 122) * 1.6, 40]);
  fill((x, y) => y > 64 && y < 146 && Math.abs(x - 128) < 80, [70, 40, 90]);
  fill((x, y) => y > 32 && y < 66 && Math.abs(x - 128) < 8 + (y - 32) * 2.7, (x, y) => (Math.floor((x - 128) / (4 + (y - 32) * 0.55) + 40) & 1 ? [215, 25, 45] : [250, 245, 235]));
  fill((x, y) => y >= 66 && y < 73 && Math.abs(x - 128) < 98 && (y < 70 || (x & 15) > 5), [255, 205, 30]); fill(box(126, 23, 130, 34), 15); fill((x, y) => x > 129 && x < 148 && y > 22 && y < 30 - (x - 130) / 4, [240, 30, 60]);
  for (const x of [38, 92, 160, 214]) fill(box(x, 73, x + 4, 146), [245, 245, 240]);
  fill(box(28, 142, 228, 160), (x, y) => (y < 145 ? [255, 205, 30] : (x >> 3) & 1 ? [170, 90, 40] : [130, 60, 25]));
  const skin = [255, 180, 130], brass = [255, 205, 40];
  const man = (cx, k) => { fill(el(cx, 130, 17, 22), 0); fill(el(cx, 130, 15, 20), [200, 25, 45]); for (const y of [118, 126, 134]) fill(el(cx, y, 2.4, 2), 14); fill(el(cx, 99, 13, 14), 0); fill(el(cx, 99, 11, 12), skin); fill((x, y) => y > 82 && y < 92 && Math.abs(x - cx) < 13, [25, 35, 120]); fill((x, y) => y > 90 && y < 93 && Math.abs(x - cx) < 14, 14); for (const d of [-4, 4]) fill(el(cx + d, 98, 1.6, 1.8), 0); if (k) fill(el(cx, 106, 7, 2.2), [100, 60, 30]); };
  fill(box(28, 142, 228, 145), [255, 205, 30]);
  man(66, 1); man(128, 0); man(190, 1);
  fill((x, y) => x > 66 && x < 106 && Math.abs(y - 108) < 3 + Math.max(0, x - 88) * 0.55, 0); fill((x, y) => x > 68 && x < 104 && Math.abs(y - 108) < 1.6 + Math.max(0, x - 88) * 0.5, brass); fill(el(82, 113, 8, 5), 0); fill(el(82, 113, 6, 3.4), brass);
  fill(el(128, 130, 23, 17), 0); fill(el(128, 130, 21, 15), [245, 240, 230]); fill((x, y) => el(128, 130, 21, 15)(x, y) && !el(128, 130, 17, 11.5)(x, y), [215, 25, 45]);
  for (const d of [-1, 1]) { fill((x, y) => Math.abs((x - 128) * d - 14 - (118 - y) * 0.5) < 2.4 && y > 100 && y < 126, [170, 90, 40]); fill(el(128 + d * 24, 100, 4, 3.4), 15); }
  fill(el(204, 88, 19, 14), 0); fill(el(204, 88, 17, 12), brass); fill(el(204, 88, 11, 7), [150, 90, 20]); fill((x, y) => Math.abs(x - 204 + (y - 100) * 0.1) < 6 && y > 98 && y < 132, brass); fill(el(196, 130, 14, 9), 0); fill(el(196, 130, 12, 7), brass);
  for (const [x, y] of [[112, 84], [152, 82], [236, 74], [16, 78]]) { fill(el(x, y, 4, 3), 0); fill(box(x + 1, y - 13, x + 4, y), 0); }
  const text = (s, x0, y0, w, h, c1, c2) => { const on = (X, y) => { const c = Math.floor(X / w), g = BIG[s[c]] || null, r = draw(s[c] || ' ')[Math.floor(y / h)]; return X >= 0 && c < s.length && y >= 0 && y < 7 * h && r >> (7 - Math.floor((X - c * w) / (w / 8))) & 1; }; for (let y = -2; y < 7 * h + 3; y++) for (let X = -4; X < s.length * w + 4; X += 2) { const a = (x0 + X) >> 1, Y = y0 + y; if (a < 0 || a > 127 || Y < 0) continue; if (on(X, y)) q[Y * pw + a] = y < 3.5 * h ? c1 : c2; else if (on(X - 2, y - 2) || on(X + 2, y) || on(X, y - 1)) q[Y * pw + a] = 0; } };
  text('BANDSTAND', 20, 4, 24, 2.6, 15, 14);
  return q;
}

// ---- everything together ----
const notes = Buffer.alloc(192); for (let i = 0; i < 96; i++) notes.writeUInt16LE(K.per(32.703 * Math.pow(2, i / 12)), i * 2);
const sect = (name, a) => `${name}:\n${dbs(a)}\n`;
const consts = '; Made by tools/bandstand.js. Do not edit.\n' + Object.entries({ T_ROLL: T.ROLL, T_DRUM: T.DRUM, T_GRAPH: T.GRAPH, T_MISC, N_MISC: misc.length, T_WHITE, T_COLOUR, N_FONT: LETTERS.length, SND_LEAD: NO.CORNET, SND_CHORD: NO.BANJO, SND_BASS: NO.TUBA, ...Object.fromEntries(Object.entries(S).map(([k, v]) => ['T_' + k, T_MISC + v])) }).map(([k, v]) => `${k.padEnd(10)}equ ${v}`).join('\n') + '\n';
const inc = '; Made by tools/bandstand.js. Do not edit.\n' +
  sect('palette', PALETTE) + sect('g_index', index) + sect('g_font', [...LETTERS].flatMap(draw)) + sect('g_misc', misc.flat()) + sect('m_left', left.flatMap((t) => [(T_MISC + t) & 255, (T_MISC + t) >> 8])) + sect('m_piano', piano.flatMap((t) => [(T_MISC + t) & 255, (T_MISC + t) >> 8]));

function build() {
  fs.writeFileSync(path.join(DIR, 'const.inc'), consts); fs.writeFileSync(path.join(DIR, 'gfx.inc'), inc); fs.writeFileSync(path.join(DIR, 'notes.bin'), notes);
  const { image, symbols } = assemble(fs.readFileSync(path.join(DIR, 'bandstand.asm'), 'utf8'), { baseDir: DIR, fileName: 'bandstand.asm', fill: 0 });
  if (symbols.get('codeend') > symbols.get('COLBUF')) throw new Error('the editor is too long: up to &' + symbols.get('codeend').toString(16));
  if (symbols.get('e_end') > 0xbeff) throw new Error('the player is too long');
  const song = songBytes(); image.set(song, 0xc000);
  return { code: image.slice(0x8000, 0xc000 + song.length), symbols };
}
function main() {
  const q = painting(), vram = new Uint8Array(12288); for (let i = 0; i < q.length; i += 2) vram[i >> 1] = q[i] << 4 | q[i + 1];
  const pic = process.argv.indexOf('--pictures');
  if (pic > 0) png(path.join(process.argv[pic + 1], 'bs-loading.png'), 512, 384, (x, y) => PAL[q[(y >> 1) * 128 + (x >> 2)]]);
  const { code, symbols } = build(), at = (k) => '&' + symbols.get(k).toString(16).toUpperCase();
  fs.writeFileSync(path.join(DIR, 'bandstand.bin'), code);
  fs.writeFileSync(path.join(DIR, 'bandstand.sym'), [...symbols.entries()].sort((a, b) => a[1] - b[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const t = K.writeTape(path.join(DIR, '..', 'bandstand'), DIR, 'BANDSTAND', vram, code);
  console.log(`${TOTAL} of 448 tiles; editor up to ${at('codeend')} (room to &B200), player up to ${at('e_end')} (room to &BEFF), ${M.length} patterns; ${code.length} bytes, tape ${t.toFixed(0)} s`);
}
module.exports = { SOUNDS, NO, LETTERS, PALETTE, T: { ...T, T_MISC, T_WHITE, T_COLOUR }, songBytes, soundBytes, kinds };
if (require.main === module) main();
