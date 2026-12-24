// Builds The Last One Out: packs the story and the pictures, writes the music,
// paints the loading screen and makes the tape (tapes/lastone.atb and .wav).
// The story is tools/lastone-story.js, the pictures are tools/lastone-art.js,
// and the machine code is tapes/lastone/game.asm.
// Usage: node tools/lastone.js [--pictures folder]
'use strict';
const fs = require('fs');
const path = require('path');
const { assemble } = require('./asm.js');
const K = require('./spaceattack.js');
const { Pic, ROOMS, NAMES, PALS, INK, bricks } = require('./lastone-art.js');
const S = require('./lastone-story.js');
const DIR = path.join(__dirname, '..', 'tapes', 'lastone'), { dbs, near, BAYER, PAL, png } = K;
const LETTERS = Object.assign({}, K.BIG, { H: ['##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##'], O: ['.#####.', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'], N: ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##'], L: ['##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '#######'], U: ['##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '.#####.'], T: ['#######', '..###..', '..###..', '..###..', '..###..', '..###..', '..###..'], E: ['#######', '##.....', '##.....', '#####..', '##.....', '##.....', '#######'], A: ['..###..', '.##.##.', '##...##', '##...##', '#######', '##...##', '##...##'], S: ['.#####.', '##...##', '##.....', '.#####.', '.....##', '##...##', '.#####.'] });

// ---- the name of the game, in the windows of a dark mill ----
function windowsOf(p, rows, x0, y0, w, h, dx, dy, colour) {
  rows.forEach((row, r) => [...row].forEach((ch, i) => {
    if (ch === ' ') return; const x = x0 + i * dx + ((rows[0].length - row.length) * dx) / 2, y = y0 + r * dy, l = LETTERS[ch], sx = (w - 4) / 7, sy = (h - 4) / 7;
    p.box(x - 2, y - 1, w + 4, h + 3, 'k'); p.fill(x, y, x + w, y + h, colour(r, i)); p.fill(x - 4, y + h + 2, x + w + 4, y + h + 3, 'm');
    p.fill(x + 2, y + 2, x + w - 2, y + h - 2, 'k', (a, b) => (l[Math.floor((b - y - 2) / sy)] || '')[Math.floor((a - x - 2) / sx)] === '#');
  }));
}
function titlePicture() {
  const p = new Pic(); p.fill(0, 0, 256, 72, 's'); p.fill(14, 6, 242, 66, bricks('w', 'd')); p.fill(8, 3, 248, 7, 'l'); p.poly([[204, 4], [208, 0], [226, 0], [230, 4]], 'd');
  windowsOf(p, ['THE LAST', 'ONE OUT'], 22, 12, 22, 19, 27, 27, (r, i) => 'ABC'[(r * 2 + i) % 3]); p.fill(0, 66, 256, 72, (x, y) => ((x + y * 3) % 24 < 2 ? 'k' : 'g')); return p;
}
// ---- packing: 1-127 bytes as they are, 128+n: n+2 bytes from so far back, 0 the end ----
function pack(bytes) {
  const out = []; let lit = -1, i = 0;
  while (i < bytes.length) {
    let best = 0, from = 0; for (let d = 1; d <= i; d++) { let l = 0; while (l < 129 && i + l < bytes.length && bytes[i + l] === bytes[i + l - d]) l++; if (l > best) { best = l; from = d; if (l === 129) break; } }
    if (best > 3) { out.push(128 + best - 2, from & 255, from >> 8); i += best; lit = -1; } else { if (lit < 0 || out[lit] === 127) { lit = out.length; out.push(0); } out[lit]++; out.push(bytes[i++]); }
  } return [...out, 0];
}
const half = (p) => { const b = []; for (let i = 0; i < p.p.length; i += 2) b.push(p.p[i] << 4 | p.p[i + 1]); return b; };
// ---- texts: the pair of letters that comes most often gets a number of its own ----
function squeeze(list) {
  let t = list.map((s) => [...Buffer.from(s, 'latin1')]); const pairs = [];
  while (pairs.length < 128) { const n = new Map(); for (const s of t) for (let i = 0; i + 1 < s.length; i++) { const k = s[i] << 8 | s[i + 1]; n.set(k, (n.get(k) || 0) + 1); } const top = [...n].sort((a, b) => b[1] - a[1])[0]; if (!top || top[1] < 4) break; const c = 128 + pairs.length, [a, b] = [top[0] >> 8, top[0] & 255]; pairs.push([a, b]);
    t = t.map((s) => { const o = []; for (let i = 0; i < s.length; i++) if (s[i] === a && s[i + 1] === b) { o.push(c); i++; } else o.push(s[i]); return o; }); }
  return { t, pairs };
}
// ---- the music: slow, in D minor, and in D major on the way home ----
const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const period = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return Math.round(109375 / (440 * 2 ** ((NOTE[m[1]] - 9 + (+m[2] - 4) * 12) / 12))); };
const BEAT = 32;
const MINOR = 'D4 2 F4 1 A4 1|G4 3 E4 1|F4 2 D4 1 C4 1|A3 4|D4 2 F4 1 A4 1|C5 2 A#4 1 A4 1|G4 2 E4 1 C#4 1|D4 4|A4 2 G4 1 F4 1|E4 2 C4 2|F4 2 E4 1 D4 1|C#4 3 - 1|D4 2 F4 1 A4 1|A#4 2 A4 1 F4 1|G4 1 E4 1 F4 1 C#4 1|D4 4';
const MINOR_CH = 'Dm C A# A Dm F A Dm F C A# A Dm A# A Dm'.split(' ');
const MAJOR = 'D4 2 F#4 1 A4 1|G4 3 E4 1|F#4 2 D4 1 C#4 1|B3 4|D4 2 F#4 1 A4 1|B4 2 A4 1 F#4 1|G4 2 E4 1 C#4 1|D4 4|A4 2 G4 1 F#4 1|E4 2 A3 2|B4 2 A4 1 F#4 1|E4 4|D4 2 F#4 1 A4 1|D5 2 B4 1 G4 1|F#4 2 E4 2|D4 4';
const MAJOR_CH = 'D A D Bm D G A D D A G A D G A D'.split(' ');
const CH = { Dm: 'D F A', C: 'C E G', 'A#': 'A# D F', A: 'A C# E', F: 'F A C', D: 'D F# A', Bm: 'B D F#', G: 'G B D' };
const melody = (t) => t.split('|').flatMap((b) => { const w = b.split(' '), o = []; for (let i = 0; i < w.length; i += 2) o.push([w[i + 1] * BEAT, w[i] === '-' ? 0 : period(w[i])]); if (o.reduce((a, x) => a + x[0], 0) !== 4 * BEAT) throw new Error('bar: ' + b); return o; });
const up = (names, oct) => { let last = -1, o = oct; return names.map((n) => { if (NOTE[n] < last) o++; last = NOTE[n]; return n + o; }); };
const arps = (ch) => ch.flatMap((c) => { const [a, b, d] = up(CH[c].split(' '), 3); return [a, b, d, b, a.replace(/\d/, (x) => +x + 1), d, b, d].map((n) => [BEAT / 2, period(n)]); });
const bass = (ch) => ch.flatMap((c) => { const [a, , d] = up(CH[c].split(' '), 2); return [[BEAT * 3, period(a)], [BEAT, period(d)]]; });
const TUNES = [[melody(MINOR), arps(MINOR_CH), bass(MINOR_CH), true], [melody(MAJOR), arps(MAJOR_CH), bass(MAJOR_CH), false]];
// ---- noises: [pitch, how loud, hiss] a frame ----
const f = (n, g) => Array.from({ length: n }, (_, i) => g(i));
const NOISES = [
  f(8, (i) => [i < 2 ? 900 : 1900 + i * 60, 14 - i, i < 2 ? 12 : 0]), f(70, (i) => [i < 5 ? 0 : 2184 - (i & 1) * 20, i < 5 ? 13 - i : Math.max(2, 11 - (i >> 3)), i < 5 ? 20 : 0]),
  f(120, (i) => [i < 6 || i > 112 ? 0 : 1500 - i * 4 + (i % 8 < 4 ? 90 : 0), i > 112 ? 13 : 9 - (i % 16 === 0 ? 3 : 0), i < 6 || i > 112 || i % 20 === 0 ? 24 : 0]), f(44, (i) => { const q = i % 22; return [620 - (q > 5 && q < 14 ? 60 : 0) + (i & 1) * 12, q > 17 ? 0 : 9 - Math.abs(q - 8) / 2 | 0, 0]; }),
  f(30, (i) => [period(['D5', 'A5', 'D6'][Math.min(2, i >> 2)]), Math.max(0, 12 - (i >> 1)), 0]), f(34, (i) => (i < 22 ? [900 - i * 9 + (i % 5) * 40, i % 3 ? 5 : 0, 0] : [0, 13 - (i - 22), 26])), f(3, (i) => [0, 9 - i * 3, 5]), f(16, (i) => [500 - i * 22, 11 - (i >> 1), 0])];

function build() {
  const pics = [...NAMES.map((n) => ROOMS[n]()), titlePicture()], P = pics.map((p) => pack(half(p))), T = squeeze(S.texts); let inc = '; Made by tools/lastone.js from lastone-story.js and lastone-art.js. Do not edit.\n';
  const equ = (n, v) => { inc += `${n} equ ${v}\n`; }, sect = (n, b, w = 16) => { inc += `${n}:\n${dbs(b, w)}\n`; }, dw = (n, list) => { inc += `${n}:\n${list.map((x) => '        dw ' + x).join('\n')}\n`; };
  const sym = fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.sym'), 'utf8'), rom = (n) => { const m = new RegExp('^([0-9A-F]{4}) ' + n + '$', 'm').exec(sym); if (!m) throw new Error('not in the ROM: ' + n); return '&' + m[1]; };
  equ('KB_SCAN', rom('kb_scan')); equ('FONT_R', rom('font')); equ('FONT_ROW', rom('font_row'));
  for (const v of ['GO', 'LOOK', 'EXAM', 'TAKE', 'DROP', 'INV', 'OPEN', 'PUT', 'TURN', 'ON', 'OFF', 'CONNECT', 'PULL', 'SCORE', 'SAVE', 'RESTORE', 'OOPS', 'QUIT', 'QUIET', 'DESC']) equ('V_' + v, S.vb(v)); equ('V_META', S.vb('HELP')); equ('V_META2', S.vb('QUIET'));
  for (const [n, o] of [['TORCH', 'TORCH'], ['BATT', 'BATTERIES'], ['MAGNET', 'MAGNET'], ['STRING', 'STRING'], ['LINE', 'LINE'], ['LIGHTS', 'LIGHTS']]) equ('O_' + n, S.no(o)); for (const x of ['torch', 'power', 'up', 'down', 'tied', 'aurora', 'bag']) equ('F_' + x.toUpperCase(), S.fl(x)); for (const r of ['yard', 'roof', 'benches']) equ('R_' + r.toUpperCase(), S.at(r));
  for (const [k, v] of Object.entries(S.T)) equ(k, v); equ('N_OBJ', S.NOBJ); equ('N_PICS', pics.length); equ('N_INDARK', S.INDARK.length);
  const nR = S.ROOMS.length, nF = S.FLAGS.length, first = [...S.THINGS.map((t) => (typeof t[1] === 'number' ? t[1] : S.at(t[1]))), ...S.FLAGS.map((x) => (x === 'up' || x === 'down' ? 1 : 0)), ...Array(nR).fill(0), ...Array(10).fill(0), S.at('office'), 0, 23, 30];
  if (first.length > 128) throw new Error('the state is too long'); equ('N_STATE', first.length); let a = 0; for (const [n, l] of [['locs', S.NOBJ], ['flags', nF], ['visited', nR], ['earned', 10], ['room', 1], ['score', 1], ['hour', 1], ['minute', 1]]) { equ(n, 'state+' + a); a += l; }
  sect('first', first); sect('indark', S.INDARK.map(S.vb)); sect('rooms', S.ROOMS.flatMap((r) => [r[1], r[2], ...r[3]]), 8); sect('canhold', S.THINGS.map((t) => t[2]));
  dw('titles', S.titles.map((i) => 'm_' + i)); dw('longs', S.longs.map((i) => 'm_' + i)); dw('names', S.names.map((i) => 'm_' + i)); dw('exams', S.exams.map((i) => 'm_' + i)); dw('defaults', S.defaults.map((i) => 'm_' + i)); dw('dirnames', S.DIRS.map((i) => 'm_' + i));
  for (const [k, i] of Object.entries(S.SYS)) equ('s_' + k, 'm_' + i); equ('m_intro', 'm_' + S.INTRO);
  sect('wordlist', [...Object.entries(S.WORDS).sort().flatMap(([w, [v, n]]) => [...Buffer.from(w), v, n]), 0], 7);
  inc += 'rules:\n' + S.rules.map((r) => dbs([r[0], r[1], r[2], r.length - 3, ...r.slice(3)], 40)).join('\n') + '\n        db 0\n';
  sect('pairs', T.pairs.flat()); dw('texts', T.t.map((_, i) => 'm_' + i)); T.t.forEach((t, i) => sect('m_' + i, [...t, 0], 24));
  for (const n of ['lit', 'night', 'torch', 'black']) sect(n + 'pal', PALS[n]);
  dw('pics', P.map((_, i) => 'pic' + i)); P.forEach((b, i) => sect('pic' + i, b, 32));
  inc += 'tunes:\n' + TUNES.map((_, i) => `        dw t${i}a,t${i}b,t${i}c`).join('\n') + '\n'; TUNES.forEach((t, i) => 'abc'.split('').forEach((c, j) => { sect(`t${i}${c}`, [...t[j].flatMap(([d, p]) => [d, p & 255, p >> 8]), 0], 24); inc += `        dw ${t[3] ? `t${i}${c}` : 0}\n`; }));
  dw('noises', NOISES.map((_, i) => 'x' + i)); NOISES.forEach((n, i) => sect('x' + i, [...n.flatMap(([p, v, h]) => [p >> 8, p & 255, v, h]), 255], 24));
  fs.writeFileSync(path.join(DIR, 'story.inc'), inc);
  const { image, symbols } = assemble(fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8'), { baseDir: DIR, fileName: 'game.asm', fill: 0 }), end = symbols.get('codeend');
  return { code: image.slice(0x5000, end), end, symbols, sizes: { pictures: P.reduce((n, b) => n + b.length, 0), texts: T.t.reduce((n, t) => n + t.length + 1, 0), letters: S.texts.join('').length, rules: S.rules.reduce((n, r) => n + r.length + 1, 0) } };
}
// ---- the loading screen: the mill in the rain, and one window that is awake ----
function painting() {
  const RGB = { k: [0, 0, 0], d: [70, 25, 20], w: [120, 55, 35], l: [170, 120, 90], m: [150, 160, 175], g: [70, 75, 90], s: [20, 25, 75], y: [255, 210, 90], r: [190, 30, 30], W: [255, 255, 255] };
  const rainbow = (x, y) => { const h = [[40, 230, 120], [40, 210, 230], [60, 110, 255], [170, 80, 255], [250, 80, 190]]; const t = ((y / 7 + Math.sin(x / 9)) % 5 + 5) % 5, i = Math.floor(t), a = h[i], b = h[(i + 1) % 5], q = t - i; return a.map((v, j) => v + (b[j] - v) * q); };
  const px = new Uint8Array(128 * 192), set = (a, y, c, k = 1) => { const t = (BAYER[(y & 3) * 4 + (a & 3)] / 16 - 0.47) * 70; px[y * 128 + a] = near(c[0] * k + t, c[1] * k + t, c[2] * k + t); };
  const p = new Pic(128, 192); p.fill(0, 0, 256, 192, 's'); p.fill(22, 12, 234, 128, bricks('w', 'd')); p.fill(14, 8, 242, 13, 'l'); p.poly([[196, 9], [200, 0], [216, 0], [220, 9]], 'd');
  const awake = [2, 1], glow = []; windowsOf(p, ['THE', 'LAST', 'ONE', 'OUT'], 34, 18, 34, 22, 44, 27, () => 'g');
  const wx = 34 + 44 * 1 + 22, wy = 18 + 27 * 2; p.fill(0, 128, 256, 140, (x, y) => ((x + (y & 4 ? 8 : 0)) % 16 < 2 || y % 4 === 3 ? 'k' : 'g')); p.fill(0, 140, 256, 143, 'l'); p.fill(0, 143, 256, 168, 'k');
  for (let y = 0; y < 168; y++) for (let a = 0; a < 128; a++) {
    const x = a * 2 + 1, i = p.p[y * 128 + a], ch = INK[i]; let c = RGB[ch] || [0, 0, 0], d = Math.hypot((x - wx - 17) / 1.2, y - wy - 11), k = ch === 's' ? 0.5 + y / 220 : 0.55 + 1.1 * Math.max(0, 1 - d / 75);
    if (x > wx && x < wx + 34 && y > wy && y < wy + 22) { c = ch === 'k' ? [0, 0, 0] : rainbow(x, y); k = 1; } else if (ch === 'g' && y < 128) { set(a, y, y % 2 ? [85, 85, 255] : [90, 90, 250]); px[y * 128 + a] = near(85, 85, 255); continue; }
    if (y >= 143) { const w = Math.abs(x - wx - 17 - 5 * Math.sin(y)) < 24 - (y - 143) * 0.3, r = (x * 3 + y * 7) % 11 < 7; c = w && r ? rainbow(x, 168 - y) : y % 5 === 0 && (x + y * 9) % 50 < 20 ? [50, 60, 110] : [8, 10, 30]; k = w ? 0.8 : 1; }
    set(a, y, c, k); if (ch === 's' && ((x * 7 + y * 3) % 211 < 3)) set(a, y, [120, 140, 190]);
  } return px;
}
function main() {
  const b = build(); if (b.end > 0xf000) throw new Error('too long: up to &' + b.end.toString(16));
  fs.writeFileSync(path.join(DIR, 'game.bin'), b.code); fs.writeFileSync(path.join(DIR, 'game.sym'), [...b.symbols].filter(([, v]) => typeof v === 'number').sort((x, y) => x[1] - y[1]).map(([k, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  const px = painting(), vram = new Uint8Array(12288); for (let i = 0; i < px.length; i += 2) vram[i >> 1] = px[i] << 4 | px[i + 1];
  const pic = process.argv.indexOf('--pictures'); if (pic > 0) png(path.join(process.argv[pic + 1], 'lo-loading.png'), 512, 384, (x, y) => PAL[px[(y >> 1) * 128 + (x >> 2)]]);
  const t = K.writeTape(path.join(DIR, '..', 'lastone'), DIR, 'LAST ONE', vram, b.code, 0x5000);
  console.log(b.code.length + ' bytes, up to &' + b.end.toString(16).toUpperCase() + '; ' + JSON.stringify(b.sizes) + '; tape ' + t.toFixed(0) + ' s');
}
module.exports = { build, TUNES };
if (require.main === module) main();
