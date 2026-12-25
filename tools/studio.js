// Builds Aurora Studio, the drawing program that came in the box: the small
// letters, the pictures on the buttons, the tables, the example pictures, and
// the program itself (tapes/studio/game.asm and studio.pen).
// Run: node tools/studio.js [--pictures folder]   -> tapes/studio.atb, .wav
'use strict';
const fs = require('fs'), path = require('path');
const { assemble } = require('./asm.js'), { compile } = require('./penny.js'), K = require('./spaceattack.js');
const DIR = path.join(__dirname, '..', 'tapes', 'studio'), FILE = 0x8f80, SIZE = 12416;
// sixteen pots; 9 to 14 are the rainbow that can go round
const PAL = [0x00, 0x15, 0x2a, 0x02, 0x08, 0x1b, 0x24, 0x3a, 0x20, 0x30, 0x38, 0x3c, 0x0c, 0x0f, 0x23, 0x3f];
const RGB = (c) => [(c >> 4 & 3) * 85, (c >> 2 & 3) * 85, (c & 3) * 85];
// letters of three by five, one string of five rows each
const TINY = { ' ': '000 000 000 000 000', '!': '010 010 010 000 010', '"': '101 101 000 000 000', '#': '101 111 101 111 101', $: '011 110 011 110 010', '%': '101 001 010 100 101', '&': '010 101 010 101 011', "'": '010 010 000 000 000', '(': '001 010 010 010 001', ')': '100 010 010 010 100', '*': '000 101 010 101 000', '+': '000 010 111 010 000', ',': '000 000 000 010 100', '-': '000 000 111 000 000', '.': '000 000 000 000 010', '/': '001 001 010 100 100',
  0: '111 101 101 101 111', 1: '010 110 010 010 111', 2: '111 001 111 100 111', 3: '111 001 011 001 111', 4: '101 101 111 001 001', 5: '111 100 111 001 111', 6: '111 100 111 101 111', 7: '111 001 001 010 010', 8: '111 101 111 101 111', 9: '111 101 111 001 111', ':': '000 010 000 010 000', ';': '000 010 000 010 100', '<': '001 010 100 010 001', '=': '000 111 000 111 000', '>': '100 010 001 010 100', '?': '111 001 011 000 010', '@': '111 101 101 100 111',
  A: '010 101 111 101 101', B: '110 101 110 101 110', C: '011 100 100 100 011', D: '110 101 101 101 110', E: '111 100 110 100 111', F: '111 100 110 100 100', G: '011 100 101 101 011', H: '101 101 111 101 101', I: '111 010 010 010 111', J: '001 001 001 101 010', K: '101 101 110 101 101', L: '100 100 100 100 111', M: '101 111 111 101 101', N: '110 101 101 101 101', O: '010 101 101 101 010', P: '110 101 110 100 100', Q: '010 101 101 110 011', R: '110 101 110 101 101', S: '011 100 010 001 110', T: '111 010 010 010 010', U: '101 101 101 101 111', V: '101 101 101 101 010', W: '101 101 111 111 101', X: '101 101 010 101 101', Y: '101 101 010 010 010', Z: '111 001 010 100 111', '[': '011 010 010 010 011', '\\': '100 100 010 001 001', ']': '110 010 010 010 110', '^': '010 101 000 000 000', _: '000 000 000 000 111' };
// the buttons: twelve wide, ten high; a dot is twice as wide as it is high
const ICONS = [
  '........##..|.......####.|......####..|.....####...|....####....|...####.....|..####......|..###.......|.##.........|............',
  '.#...#......|...#....##..|.#...#.####.|...#...####.|.#...#.####.|.......####.|.......####.|.......####.|.......####.|............',
  '..........#.|.........#..|........#...|.......#....|......#.....|.....#......|....#.......|...#........|..#.........|.#..........',
  '............|.##########.|.#........#.|.#........#.|.#........#.|.#........#.|.#........#.|.#........#.|.##########.|............',
  '............|.##########.|.##########.|.##########.|.##########.|.##########.|.##########.|.##########.|.##########.|............',
  '....####....|..##....##..|.#........#.|#..........#|#..........#|#..........#|#..........#|.#........#.|..##....##..|....####....',
  '....####....|..########..|.##########.|############|############|############|############|.##########.|..########..|....####....',
  '...#........|..#.#.......|.#...##.....|#......##...|##......###.|.##....#.##.|..##..#...#.|...###....#.|....#.....#.|..........#.',
  '............|.....##.....|....####....|....#..#....|...##..##...|...######...|..##....##..|..##....##..|.###....###.|............',
  '.#......#...|..#....#....|...#..#.....|....##......|....##......|...#..#.....|.##....##...|#..#..#..#..|#..#..#..#..|.##....##...'];
const CROSS = Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => { const h = y === 8 && Math.abs(x - 8) > 2, v = x === 8 && Math.abs(y - 8) > 2, by = (a, b) => (b === 8 && Math.abs(a - 8) > 2 && a > 0 && a < 16); return h || v ? 1 : by(x, y - 1) || by(x, y + 1) || by(y, x - 1) || by(y, x + 1) ? 2 : 0; }));
const nib = (r) => [0, 1, 2, 3].map((i) => r[i * 2] << 4 | r[i * 2 + 1]);

function build() {
  const list = (kind, n, v) => `${kind} ${n}[] = { ${v.join(', ')} };\n`;
  const tiny = Array.from({ length: 64 }, (_, i) => [...TINY[String.fromCharCode(32 + i)].split(' ').map((r) => parseInt(r, 2) << 5), 0]).flat();
  const tables = list('byte', 'tinyfont', tiny) + list('byte', 'PALV0', PAL) + list('word', 'sines', Array.from({ length: 32 }, (_, i) => Math.round(64 * Math.sin(i * Math.PI / 16)))) + list('byte', 'roots', Array.from({ length: 64 }, (_, i) => Math.round(64 * Math.sqrt(1 - (i / 64) ** 2))));
  const R = compile(tables + fs.readFileSync(path.join(DIR, 'studio.pen'), 'utf8'), { vars: 0xf100, consts: { PALV: 0x8fe0, GLOWV: 0x8ff0, STAMP: 0x100, LETTERS: 0xe000, ANSWER: 0xe400 } });
  if (R.end > 0xfd00) throw new Error('too many variables'); for (const s of R.strings) if (s.length > 32) throw new Error('too long: ' + s);
  fs.writeFileSync(path.join(DIR, 'rules.inc'), '; Made by tools/penny.js from studio.pen. Do not edit.\n' + R.asm);
  const rom = fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.sym'), 'utf8'), at = (n) => '&' + new RegExp(`^([0-9A-F]{4}) ${n}$`, 'm').exec(rom)[1];
  const icons = ICONS.flatMap((t) => t.split('|').flatMap((r) => { const v = parseInt(r.replace(/#/g, 1).replace(/\./g, 0), 2) << 4; return [v >> 8, v & 255]; }));
  const cross = [0, 8].flatMap((y) => [0, 8].flatMap((x) => Array.from({ length: 8 }, (_, j) => nib(CROSS[y + j].slice(x, x + 8))).flat()));
  fs.writeFileSync(path.join(DIR, 'gfx.inc'), `; Made by tools/studio.js. Do not edit.\nKB_SCAN equ ${at('kb_scan')}\nFONT equ ${at('font')}\nicons:\n${K.dbs(icons, 20)}\ncrossart:\n${K.dbs(cross, 32)}\n`);
  const asm = fs.readFileSync(path.join(DIR, 'game.asm'), 'utf8').replace(/^PALV: +PALETTE$/m, 'PALV:   db ' + PAL.join(','));
  const { image, symbols } = assemble(asm, { baseDir: DIR, fileName: 'game.asm', fill: 0 }), end = symbols.get('codeend');
  if (end > FILE) throw new Error('too long: up to &' + end.toString(16));
  return { code: image.slice(0x5000, 0x8ff4), end, symbols, show: image.slice(FILE, 0x9000) };
}
// ---- pictures to begin with; every one shows itself: LOAD "MILL" CODE, MODE 3, CALL &8F80 ----
const mix = (list) => (t, a, y) => { t = Math.max(0, Math.min(0.999, t)) * (list.length - 1); return list[Math.floor(t + (K.BAYER[(y & 3) * 4 + (a & 3)] + 0.5) / 16)]; };
const pictures = {
  MILL() { // Albion Works, a quarter past four in December, somebody still in
    const p = new Uint8Array(128 * 192), set = (a, y, c) => { a = Math.round(a); y = Math.round(y); if (a >= 0 && a < 128 && y >= 0 && y < 192) p[y * 128 + a] = c; }, box = (a, y, b, z, c) => { for (let j = y; j <= z; j++) for (let i = a; i <= b; i++) set(i, j, typeof c === 'function' ? c(i, j) : c); };
    const sky = mix([0, 3, 3, 14, 8, 9, 10, 11]); for (let y = 0; y < 132; y++) for (let a = 0; a < 128; a++) set(a, y, sky((y + 4 * Math.sin(a / 13)) / 134, a, y));
    for (const [a, y] of [[8, 10], [31, 24], [52, 7], [77, 18], [113, 9], [99, 30], [20, 41], [64, 33]]) set(a, y, 15);
    for (let y = -13; y < 14; y++) for (let a = -7; a < 8; a++) if ((a * 2) ** 2 + y * y < 170 && (a * 2 - 9) ** 2 + (y + 3) ** 2 > 150) set(106 + a, 24 + y, 15);
    const brick = (a, y) => (y % 4 === 3 || (a + (y >> 2) * 2) % 4 === 0 ? 8 : 0), lit = { '1,2': 11, '4,1': 11, '5,1': 10, '2,3': 11, '6,3': 10 };
    box(0, 104, 13, 134, 0); box(4, 98, 6, 104, 0); box(100, 96, 127, 134, 0); for (let i = 0; i < 4; i++) for (let k = 0; k < 6 - i; k++) box(100 + i * 7 + k, 90 + k, 100 + i * 7 + k, 96, 0);
    for (let y = 0; y < 90; y++) { const w = 2.6 + y / 45; box(80 - w, 24 + y, 80 + w, 24 + y, (a, j) => (y < 5 ? 1 : a > 81 ? 0 : brick(a, j) || 0)); }
    for (let i = 0; i < 260; i++) { const t = i / 260, a = 80 - t * 44 + Math.sin(i * 2.4) * (1 + t * 6), y = 22 - t * 15 + Math.cos(i * 1.7) * (2 + t * 7); set(a, y, i % 3 ? 1 : 2); }
    box(16, 62, 94, 134, brick); box(15, 58, 95, 61, 1); box(15, 60, 95, 61, 0);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { const a = 20 + c * 9, y = 67 + r * 17, on = lit[c + ',' + r]; box(a, y, a + 4, y + 9, on ? (i, j) => (i === a + 2 || j === y + 4 ? 6 : on) : (i, j) => (i === a + 2 || j === y + 4 ? 0 : 3)); set(a, y, 0); set(a + 4, y, 0); box(a, y + 10, a + 4, y + 10, on ? 6 : 1); }
    box(0, 132, 127, 137, (a, y) => (y < 134 ? 2 : (a + y) % 5 ? 1 : 0));
    for (let y = 138; y < 192; y++) for (let a = 0; a < 128; a++) { const w = Math.sin(y * 0.9 + a * 0.12) * (y - 136) / 22, b = p[Math.max(0, 137 - (y - 137) * 2.4 | 0) * 128 + Math.max(0, Math.min(127, a + w | 0))]; set(a, y, (y + Math.floor(3 * Math.sin(a / 9 + y))) % 7 === 0 ? 5 : (a + y) % 4 === 0 ? 3 : b); }
    box(118, 100, 118, 136, 1); box(113, 100, 118, 101, 1); box(112, 102, 114, 105, 11); for (let y = 106; y < 134; y++) for (let a = 113 - (y - 104) / 5; a < 114 + (y - 104) / 5; a++) if ((Math.round(a) + y) % 2 === 0) set(a, y, 10); return p;
  },
  POT() { // brown betty on a check cloth, with a rainbow in the steam: press G
    const p = new Uint8Array(128 * 192), set = (a, y, c) => { a = Math.round(a); y = Math.round(y); if (a >= 0 && a < 128 && y >= 0 && y < 192) p[y * 128 + a] = c; };
    const wall = mix([3, 5, 5, 2]), clay = mix([7, 10, 6, 6, 8, 0]), cup = mix([15, 15, 2, 1]);
    for (let y = 0; y < 192; y++) for (let a = 0; a < 128; a++) { if (y < 126) set(a, y, wall(y / 190 + a / 400, a, y)); else { const d = y - 112, u = Math.floor((a - 64) * 2 / d * 4 + 400), v = Math.floor(900 / d); set(a, y, (u & 1) + (v & 1) === 2 ? 9 : (u & 1) + (v & 1) ? ((a + y) & 1 ? 9 : 15) : 15); } }
    const ball = (cx, cy, rx, ry, f, top = -1, low = 1) => { for (let y = -ry; y <= ry; y++) for (let a = -rx; a <= rx; a++) { const u = a / rx, v = y / ry; if (u * u + v * v < 1 && v >= top && v <= low) set(cx + a, cy + y, f(0.35 + u * 0.35 + v * 0.38 - (Math.hypot(u + 0.42, v + 0.45) < 0.17 ? 0.6 : 0) + (u * u + v * v > 0.93 ? 0.3 : 0), Math.round(cx + a), Math.round(cy + y))); } };
    ball(52, 158, 40, 9, () => 1); ball(105, 171, 21, 7, () => 1);
    for (let t = 0; t < 1; t += 0.004) { const a = -1.4 + t * 2.9; for (let k = 0; k < 5; k++) set(76 + Math.cos(a) * (15 + k), 118 + Math.sin(a) * (26 + k * 2), clay(0.3 + k / 8, 0, k)); }
    for (let t = 0; t < 1; t += 0.003) { const x = 26 - t * 19, y = 132 - t * 44 + Math.sin(t * 3.1) * 8, w = 10 - t * 5; for (let k = -w; k <= w; k++) for (let i = -w / 2; i <= w / 2; i += 0.5) if (i * i * 4 + k * k <= w * w) set(x + i, y + k, clay(0.42 + (k + i * 2) / w * 0.3, Math.round(x + i), Math.round(y + k))); }
    ball(50, 122, 32, 36, clay); ball(50, 90, 15, 6, clay); ball(50, 82, 4, 6, clay); for (let a = -17; a < 18; a++) set(50 + a, 93 + Math.sqrt(1 - (a / 18) ** 2) * 5, 0);
    ball(105, 142, 15, 26, cup, 0); ball(105, 142, 15, 5, () => 15); ball(105, 143, 13, 3, () => 6); for (let t = 0; t < 1; t += 0.01) { const a = -1.3 + t * 2.7; for (let k = 0; k < 2; k++) set(118 + Math.cos(a) * (5 + k), 151 + Math.sin(a) * (8 + k * 2), 2); }
    ball(105, 168, 9, 3, cup);
    for (let y = 4; y < 88; y++) { const k = (88 - y) / 84, x = 8 + k * 20 + Math.sin(y / 11) * (3 + k * 7); for (let i = 0; i < 6; i++) for (let w = 0; w < 1 + k * 2.2; w++) set(x + i * (1 + k * 2.2) + w, y, 9 + i); }
    return p;
  },
};
const pack = (show, px) => { const f = new Uint8Array(SIZE); f.set(show); for (let i = 0; i < px.length; i += 2) f[128 + (i >> 1)] = px[i] << 4 | px[i + 1]; return f; };
function main() {
  const b = build(), k = process.argv.indexOf('--pictures');
  fs.writeFileSync(path.join(DIR, 'game.sym'), [...b.symbols].filter(([, v]) => typeof v === 'number').sort((x, y) => x[1] - y[1]).map(([n, v]) => (v & 0xffff).toString(16).toUpperCase().padStart(4, '0') + ' ' + n).join('\n') + '\n');
  // up to the end of the code only: the first picture is a clean sheet, and the file part comes along
  const code = b.code; fs.writeFileSync(path.join(DIR, 'game.bin'), code);
  const more = Object.entries(pictures).map(([n, f]) => { const px = f(); if (k > 0) K.png(path.join(process.argv[k + 1], 'st-' + n + '.png'), 512, 384, (x, y) => RGB(PAL[px[(y >> 1) * 128 + (x >> 2)]])); return [n, pack(b.show, px), FILE]; });
  const t = K.writeTape(path.join(DIR, '..', 'studio'), DIR, 'STUDIO', null, code, 0x5000, more, 'PROGRAM');
  console.log(`${b.end - 0x5000} bytes, up to &${b.end.toString(16).toUpperCase()}; the tape is ${t.toFixed(0)} s`);
}
module.exports = { build, PAL, RGB, pictures, FILE, SIZE };
if (require.main === module) main();
