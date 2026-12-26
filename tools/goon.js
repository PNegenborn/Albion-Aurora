// Builds OH, GO ON THEN, the third demo of Roarrr!! (2025): makes the valley,
// the sky and the tables, and assembles tapes/goon/demo.asm.
// Usage: node tools/goon.js
'use strict';
const fs = require('fs'), path = require('path');
const { assemble } = require('./asm.js');
const DIR = path.join(__dirname, '..', 'tapes', 'goon');
const dbs = (a) => { const o = []; for (let i = 0; i < a.length; i += 32) o.push('        db ' + Array.from(a.slice(i, i + 32)).join(',')); return o.join('\n') + '\n'; };
const mod = (a, n) => ((a % n) + n) % n;

// ---- the valley: 256 wide, 128 long. At the end you are 64 to the side, so
// it takes four rounds before anything comes back ----
const river = (y) => 40 + y / 2 + 6 * Math.sin(y / 128 * 4 * Math.PI) + 2 * Math.sin(y / 128 * 10 * Math.PI + 1);
const seed = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263, 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, n, m) => { // n by m knots over the whole valley, without a seam
  const u = x / 256 * n, v = y / 128 * m, i = Math.floor(u), j = Math.floor(v), s = (t) => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j);
  const k = (p, q) => seed(mod(p, n) + n * 7, mod(q, m) + 50);
  return (k(i, j) * (1 - a) + k(i + 1, j) * a) * (1 - b) + (k(i, j + 1) * (1 - a) + k(i + 1, j + 1) * a) * b;
};
const height = (x, y) => {
  let d = 999; for (const o of [-256, -192, -128, -64, 0, 64, 128, 192, 256]) d = Math.min(d, Math.abs(x - river(y) - o));
  const loch = 2.2 + 5 * Math.max(0, Math.sin(y / 128 * 4 * Math.PI + 2)), up = Math.max(0, d - loch);
  const hills = noise(x, y, 16, 8) * 0.55 + noise(x, y, 32, 16) * 0.3 + noise(x, y, 64, 32) * 0.15;
  return up <= 0 ? 0 : Math.min(31, 1 + up * 0.08 + Math.min(1, up / 24) * hills * 46);
};
function valley() {
  const m = new Uint8Array(32768);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) {
    const h = Math.round(height(x, y)), light = height(x, y) - height(mod(x + 2, 256), mod(y - 1, 128)), r = seed(x, y + 900);
    // 0 water 1 sand 2 dark grass 3 grass 4 heather 5 rock 6 snow 7 lamp
    const k = !h ? 0 : h === 1 ? (r > 0.965 ? 7 : 1) : h > 23 ? (light > -0.6 ? 6 : 5) : h > 16 ? (light > 0.4 ? 5 : 4) : r > 0.95 ? 5 : light < -0.8 ? (r < 0.5 ? 4 : 2) : noise(x, y, 64, 32) + r * 0.5 + light * 0.12 > 0.78 ? 3 : r < 0.1 ? 4 : 2;
    m[y * 256 + x] = h << 3 | k;
  }
  return m;
}
// ---- how it looks from here ----
const N = 16, HOR = 13, F = 11, CAM = 5.6, SCALE = 1.15, WIDE = 1.25, NEAR = 3, FAR = 62;
const zs = Array.from({ length: N }, (_, i) => Math.round(NEAR * (FAR / NEAR) ** (i / (N - 1)) + i * 0.35));
const zoneOf = (i) => i < 7 ? 0 : i < 11 ? 2 : 4;
// near, further, far: colours 1 to 14
const KINDS = [[0, 1, 2, 3, 4, 5, 6, 7], [0, 8, 9, 10, 9, 13, 12, 7], [0, 13, 13, 13, 13, 13, 14, 7]];
const PAL = { 1: 0x39, 2: 0x04, 3: 0x18, 4: 0x11, 5: 0x15, 6: 0x3f, 7: 0x3d, 8: 0x25, 9: 0x05, 10: 0x19, 11: 0x00, 12: 0x2f, 13: 0x16, 14: 0x2b };

// ---- the sky. A pair of colours that are equally bright, on lines in turn, is
// one colour on a television: that is the third bit ----
const part3 = (c) => [c >> 4 & 3, c >> 2 & 3, c & 3], bright = (c) => { const [r, g, b] = part3(c); return 0.299 * r + 0.587 * g + 0.114 * b; };
const PAIRS = []; for (let a = 0; a < 64; a++) for (let b = a; b < 64; b++) if (Math.abs(bright(a) - bright(b)) < 0.17) PAIRS.push([a, b]);
const nearest = (list, want) => { let best = null, least = 1e9; for (const p of list) { const m = part3(p[0]).map((v, i) => (v + part3(p[1])[i]) / 2), d = m.reduce((t, v, i) => t + [2, 4, 1.5][i] * (v - want[i]) ** 2, 0) + 1.2 * Math.abs(bright(p[0]) - bright(p[1])); if (d < least - 1e-9) { least = d; best = p; } } return best; };
const SUNSET = [[0, 0, 0, 1], [0.3, 0.3, 0.1, 1.7], [0.52, 1.5, 0.4, 2], [0.7, 2.7, 0.9, 1.4], [0.86, 3, 1.8, 0.7], [1, 3, 2.8, 1.2]];
// Tom's: what he saw from the skylight
const GREEN = [[0, 0, 0, 0.6], [0.25, 0.4, 0, 1.4], [0.42, 0.7, 0.5, 1.8], [0.58, 0.2, 1.5, 1.6], [0.74, 0, 2.5, 1], [0.88, 0.8, 2.9, 0.6], [1, 0.3, 2, 1]];
const along = (g, t) => { let k = 1; while (k < g.length - 1 && g[k][0] < t) k++; const a = g[k - 1], b = g[k], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * u); };
const PLAIN = PAIRS.filter(([a, b]) => a === b), STEPS = 16, HORLINE = 16 + 13;
const skyOf = (list, f) => Array.from({ length: 48 }, (_, r) => nearest(list, f(r < HORLINE ? r / (HORLINE - 1) : Math.max(0, 1 - (r - HORLINE) / (HORLINE - 1) * 1.15)))).flat();
const mixed = (u) => (t) => { const a = along(SUNSET, t), b = along(GREEN, t); return a.map((v, i) => v + (b[i] - v) * u); };
const SKIES = [skyOf(PLAIN, mixed(0)), ...Array.from({ length: STEPS + 1 }, (_, k) => skyOf(PAIRS, mixed(k / STEPS)))];
// ---- the gull: 32 by 16 dots in all, one half is drawn ----
const GULL = 400;
const wing = (y0, y1) => { const o = Array.from({ length: 16 }, () => Array(16).fill(0)); // from the body (right) to the tip (left)
  for (let x = 0; x < 15; x++) { const u = (15 - x) / 15, y = 8 + (u < 0.45 ? y0 * u / 0.45 : y0 + (y1 - y0) * (u - 0.45) / 0.55), w = 1.9 - u * 1.5; for (let q = 0; q < 16; q++) if (Math.abs(q - y) <= w / 2 + 0.25) o[q][x] = x < 3 ? 5 : q > y ? 12 : 6; }
  for (let q = 7; q < 11; q++) { o[q][15] = 6; if (q > 7) o[q][14] = q === 10 ? 12 : 6; } o[10][15] = 1; return o; };
const tilesOf = (o) => [[0, 0], [8, 0], [0, 8], [8, 8]].flatMap(([x, y]) => Array.from({ length: 32 }, (_, i) => o[y + (i >> 2)][x + (i & 3) * 2] << 4 | o[y + (i >> 2)][x + (i & 3) * 2 + 1]));

// what the needles do for each colour: the darker, the more dots. And 32 for the sky and the water
function letters() {
  const at = parseInt(/([0-9A-F]{4}) font\b/.exec(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.sym'), 'utf8'))[1], 16);
  return Array.from(require('../emu/js/printer.js').unpack(new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom'))).subarray(at, at + 672)));
}
function inks() {
  const M = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  const DARK = [0, 0.1, 0.85, 0.48, 1, 0.62, 0, 0.9, 0.3, 0.66, 0.42, 0, 0.05, 0.5, 0.1, 0], o = [];
  const sky = Array.from({ length: 32 }, (_, r) => r < 13 ? 0.3 * (1 - r / 13) ** 1.3 : 0.08 + 0.42 * ((r - 13) / 18) ** 1.2);
  for (const d of [...DARK, ...sky]) for (let x = 0; x < 8; x++) { let b = 0; for (let y = 0; y < 8; y++) if (M[y * 8 + x] < d * 64) b |= 0x80 >> y; o.push(b); }
  return o;
}
// ---- the words in the sky: from which bar, 64 = without a printer, 128 = without a drive ----
const WORDS = [[0, 'ROARRR!!', 'OH, GO ON THEN'], [2, 'Nothing here is played back.', 'She works it out as you fly.'], [5, 'Steer: cursor left and right', ''],
  [8, 'BASS: the disc drive', 'The heads hum it, step by step'], [8 + 128, 'BASS: a disc drive', '(if you had one)'], [12, 'Nothing has been added.', 'You can look.'],
  [16, 'DRUMS: the printer', 'Leave the paper in.'], [16 + 64, 'DRUMS: a printer', '(if you had one)'], [18, 'COLOURS: your television', 'Two lines make a third one.'], [21, 'On a monitor: only stripes.', 'Sorry.'],
  [24, 'T.A., 8.9.17:', ''], [25, 'T.A., 8.9.17:', '"Green: nearly.'], [26, '"Green: nearly.', 'It wants a third bit."'], [28, 'OH, GO ON THEN.', ''], [30, '', ''], [34, 'One more line. Tear it off!', ''], [34 + 64, 'For Tom. And for Ray.', '']];
const LETTER = 412;
function texts() { const line = (t) => !t ? '0' : `${Math.max(1, 16 - Math.ceil(t.length / 2))},${[...t].map((c) => c.charCodeAt(0)).join(',')},0`; for (const w of WORDS) for (const t of w.slice(1)) if (t.length > 31) throw new Error(t);
  return `; Made by tools/goon.js\nLETTER  equ ${LETTER}\ntexts:\n` + WORDS.map((w) => `        db ${w[0]}, ${line(w[1])}, ${line(w[2])}   ; ${w[1]} / ${w[2]}\n`).join('') + '        db 255\n'; }
function build(tape) {
  const map = valley(); fs.writeFileSync(path.join(DIR, 'valley.bin'), map);
  let inc = '; Made by tools/goon.js. Do not change by hand.\n';
  // below &4000, behind the ROM: the music and the tables. An NMI (RESET) finds a way back
  inc += 'SPEED   equ 150\nPRINT1  equ 16\nCALM    equ 24\nGREEN   equ 28\nBARS    equ 40\nINTRO   equ 36\n        org 0\n        ds &66\n        db &ED,&45\n';
  const tune = require('./goon-music.js');
  inc += 'm_song:\n' + dbs(tune.song) + 'm_hum:\n' + dbs(tune.drive.flat()) + '        ds (16-$&15)&15\nm_bars:\n' + dbs(tune.bars) + 'm_a:\n' + dbs(tune.voices[0]) + 'm_b:\n' + dbs(tune.voices[1]) + 'm_c:\n' + dbs(tune.voices[2]);
  inc += 'inks:\n' + dbs(inks()) + 'skies:\n' + dbs(SKIES.flat()) + `GULL    equ ${GULL}\ngulls:\n` + dbs([wing(-4, -6), wing(-2, 0), wing(1, 5)].flatMap(tilesOf)) + 'font:\n' + dbs(letters()) + '        ds (256-$&255)&255\n';
  inc += 'riv:\n' + dbs(Array.from({ length: 128 }, (_, y) => Math.round(river(y)) & 255));
  inc += '        ds (256-$&255)&255\nrowlo:  db ' + Array.from({ length: 33 }, (_, r) => `BUF+${r * 32}&255`).join(',') + '\n        ds 223\n        db ' + Array.from({ length: 33 }, (_, r) => `(BUF+${r * 32})/256`).join(',') + '\n        ds (256-$&255)&255\n';
  KINDS.forEach((k, z) => { inc += `kind${z}:\n` + dbs(Array.from({ length: 256 }, (_, v) => k[v & 7] << 4)) + dbs(Array.from({ length: 256 }, (_, v) => k[v & 7])); });
  const base = zs.map((z) => Math.min(63, Math.round(HOR + CAM * F / z)));
  zs.forEach((z, i) => { inc += `high${i}:\n` + dbs(Array.from({ length: 256 }, (_, v) => Math.min(base[i], Math.round((v >> 3) * SCALE * F / z)))); });
  inc += 'LOWEND:\n';
  let top = '; Made by tools/goon.js: what changes, or is read all the time\n';
  // the intro: twice the sunset, so that it can run round, and three letters of 8 by 12 cells
  top += 'ribbon:\n' + dbs([...SKIES[0], ...SKIES[0]]) + 'shapes:\n' + dbs([0xfc, 0xfe, 0xce, 0xce, 0xce, 0xfe, 0xfc, 0xf8, 0xfc, 0xdc, 0xce, 0xce, 0x7c, 0xfe, 0xee, 0xce, 0xce, 0xce, 0xce, 0xce, 0xce, 0xee, 0xfe, 0x7c,
    0x38, 0x7c, 0x7c, 0xee, 0xce, 0xce, 0xfe, 0xfe, 0xce, 0xce, 0xce, 0xce, 0x38, 0x38, 0x38, 0x38, 0x38, 0x38, 0x38, 0x38, 0, 0x38, 0x38, 0x38]);
  top += 'gullcells:\n' + dbs([[17, 13], [17, 18], [18, 14], [18, 17], [19, 15], [19, 16]].flatMap(([y, x]) => [y * 32 + x & 255, 0x70 + (y * 32 + x >> 8)]).concat(255));
  top += 'depths:\n' + zs.map((z, i) => { const dx = Math.round(z * WIDE / 64 * 256), left = -32 * dx + z * 128; return `        db ${z},kind0/256+${zoneOf(i)},${base[i]},high${i}/256,${dx & 255},${dx >> 8},${left & 255},${left >> 8 & 255}\n`; }).join('') + '        db 0\n';
  // the television: after which line, names, scroll, two colours
  const ev = [];
  for (let r = 0; r < 48; r++) { const l = r * 4, next = r === 47 ? 255 : l + 2, sky = r < 16; ev.push(next, sky ? 0x3000 >> 8 : 0x20, sky ? 0 : (8 * (r - 16) - l) & 255, SKIES[0][r * 2], SKIES[0][r * 2 + 1]); }
  top += 'ev:\n' + dbs(ev) + 'EVLAND  equ 80\n';
  top += 'regs:   db 2,&30, 4,&7F, 6,0, 7,0, 8,255' + Object.entries(PAL).map(([k, v]) => `, ${16 + +k},${v}`).join('') + ', 1,11, 0,&75, 255\n';
  fs.writeFileSync(path.join(DIR, 'data.inc'), inc); fs.writeFileSync(path.join(DIR, 'top.inc'), top); fs.writeFileSync(path.join(DIR, 'texts.inc'), texts());
  // the columns, all 64 written out
  let c = '; Made by tools/goon.js: one step into the distance\nbottoms:\n' + Array.from({ length: 64 }, (_, k) => `        ld (c${k}+1),a\n`).join('') + '        ret\ncolumns:\n', s = '';
  for (let k = 0; k < 64; k++) {
    c += `        exx\n        add hl,de\n        ld a,h\n        exx\n        ld e,a\n        ld a,(de)\n        ld l,a\n        ld a,c\n        sub (hl)\nc${k}:    cp 0\n        call c,v${k}\n`;
    s += `v${k}:    ld hl,c${k}+1\n        ld iyl,${k >> 1}\n        jp seen_${k & 1 ? 'r' : 'l'}\n`;
  }
  fs.writeFileSync(path.join(DIR, 'columns.inc'), c + '        ret\n' + s);
  const rep = (t, n) => (t + '\n').repeat(n);
  const src = fs.readFileSync(path.join(DIR, 'demo.asm'), 'utf8').replace('REPT_LADDER', '\n' + rep('        ld a,(hl)\n        or e\n        ld (hl),a\n        add hl,bc', 32)).replace('REPT_SEND', '\n' + rep('        outi\n        out (c),d', 32));
  const { image, written, symbols } = assemble(src, { baseDir: DIR, fileName: 'demo.asm', fill: 0 });
  const sym = Object.fromEntries([...symbols.entries()].map(([k, v]) => [k, v & 0xffff]));
  let end = 0x7fff; while (!written[end - 1]) end--;
  console.log(`code &5000 to &${end.toString(16)}, tables up to &${sym.LOWEND.toString(16)}`);
  if (end > 0x7000 || sym.LOWEND > 0x4000) throw new Error('too long');
  const low = Buffer.from(image.slice(0, sym.LOWEND)), code = Buffer.from(image.slice(0x5000, end));
  fs.writeFileSync(path.join(DIR, 'demo.bin'), code); fs.writeFileSync(path.join(DIR, 'tables.bin'), low);
  fs.writeFileSync(path.join(DIR, 'demo.sym'), Object.entries(sym).sort((a, b) => a[1] - b[1]).map(([k, v]) => v.toString(16).toUpperCase().padStart(4, '0') + ' ' + k).join('\n') + '\n');
  if (tape) { // below &1E00 the drive works: that part of the tables waits in the video RAM
    const AT = 0x8000 + low.length, m = assemble(`        org ${AT}
        ld hl,${0x8000 + 0x1e00}
        ld de,&1E00
        ld bc,${low.length - 0x1e00}
        ldir
        di
        xor a
        out (&11),a
        ld a,&40
        out (&11),a
        ld hl,&8000
        ld bc,&0010
        ld d,&1E
wait:   otir
        dec d
        jr nz,wait
        ei
        ret
`); let e = AT; while (m.written[e]) e++;
    const all = Buffer.concat([low, Buffer.from(m.image.slice(AT, e))]);
    if (!fs.readFileSync(path.join(DIR, 'loader.bas'), 'utf8').includes('CALL &' + AT.toString(16).toUpperCase())) throw new Error('the loader must CALL &' + AT.toString(16));
    console.log(`tape ${require('./spaceattack.js').writeTape(DIR, DIR, 'GO ON', null, all, 0x8000, [['VALLEY', Buffer.from(map), 0x8000], ['DEMO', code, 0x5000]], 'TABLES').toFixed(0)} s`);
  }
  return { sym, low, code, map };
}
module.exports = { build };
if (require.main === module) build(true);
