// Puts a BASIC program on tape, the way it was done in 1984: types it into
// an emulated Aurora, line by line, and saves it with SAVE onto the emulated
// recorder. Writes name.atb and name.wav next to the .bas file.
//
// Usage: node tools/make-tape.js tapes/demo.bas "NAME" [--speed 1]
//          [--check frame,frame,...]   load the tape into a fresh Aurora,
//                                      RUN it and save pictures at those frames
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const Aurora = require('../emu/js/aurora.js');
const Iris = require('../emu/js/iris.js');
const Tape = require('../emu/js/tape.js');

const args = process.argv.slice(2);
const file = args[0], name = args[1];
if (!file || !name) { console.error('usage: node tools/make-tape.js file.bas "NAME" [--speed 1] [--check f1,f2]'); process.exit(1); }
const opt = (k) => { const i = args.indexOf(k); return i > 0 ? args[i + 1] : null; };
const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
const KEYBUF = 0x4003, KBHEAD = 0x4013, KBTAIL = 0x4014;

function boot(tape) {
  const m = new Aurora(rom, { tape });
  for (let f = 0; f < 200; f++) m.runFrame();
  return m;
}
function type(m, text) {
  for (const ch of text.replace(/\n/g, '\r')) {
    while (((m.ram[KBHEAD] + 1) & 15) === m.ram[KBTAIL]) m.runFrame();
    m.ram[KEYBUF + m.ram[KBHEAD]] = ch.charCodeAt(0);
    m.ram[KBHEAD] = (m.ram[KBHEAD] + 1) & 15;
    if (ch === '\r') for (let i = 0; i < 3; i++) m.runFrame();
  }
  m.runFrame();
}
function rows(m) {
  const out = [];
  for (let r = 0; r < 24; r++) {
    let l = '';
    for (let c = 0; c < 40; c++) l += String.fromCharCode(m.iris.vram[0x3800 + (r * 40 + c) * 2]);
    out.push(l.trimEnd());
  }
  return out.filter(Boolean);
}
const ERRORS = /Mistake|No such|Out of memory|too big|Missing|Bad |Type mismatch|without|Too complex|Not in this ROM/;

// ---- type it in ----
const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).map((l) => l.trimEnd()).filter(Boolean);
const tape = new Tape();
const m = boot(tape);
type(m, 'NEW\n');
for (const l of lines) {
  if (l.length > 239) throw new Error('line too long for the Aurora (239 characters): ' + l.slice(0, 20));
  type(m, 'CLS\n' + l + '\n');
  const bad = rows(m).find((r) => ERRORS.test(r));
  if (bad) throw new Error(`"${bad}" after typing: ${l}`);
}
const progLen = m.ram[0x4043] | (m.ram[0x4044] << 8);
const bytes = progLen - 0x4500;

// ---- save it ----
if (opt('--speed') === '1') type(m, 'SPEED 1\n');
tape.record();
type(m, 'CLS\nSAVE "' + name + '"\n');
type(m, ' ');
let f = 0;
while (f < 10 || tape.motor) { m.runFrame(); if (++f > 100000) throw new Error('SAVE never ended'); }
tape.stop();
const base = file.replace(/\.bas$/i, '');
fs.writeFileSync(base + '.atb', tape.toATB());
fs.writeFileSync(base + '.wav', tape.toWAV());
console.log(`${lines.length} lines, ${bytes} bytes of program; on tape in ${(tape.seconds(tape.pulses.length)).toFixed(1)} s`);
console.log(`wrote ${base}.atb and ${base}.wav`);

// ---- check: load it into a fresh Aurora and run it ----
const check = opt('--check');
if (check) {
  const t2 = new Tape();
  t2.loadATB(fs.readFileSync(base + '.atb'));
  const m2 = boot(t2);
  t2.play();
  type(m2, 'LOAD "' + name + '"\n');
  f = 0;
  while (f < 10 || t2.motor) { m2.runFrame(); if (++f > 100000) throw new Error('LOAD never ended'); }
  m2.runFrame();
  const same = m.ram.slice(0x4500, progLen).every((b, i) => m2.ram[0x4500 + i] === b);
  console.log('loaded back: ' + (same ? 'the same program' : 'DIFFERENT') + ' (' + rows(m2).slice(-3).join(' / ') + ')');
  type(m2, 'RUN\n');
  const shots = check.split(',').map(Number);
  for (let fr = 0, k = 0; k < shots.length; fr++) {
    m2.runFrame();
    if (fr === shots[k]) { png(m2, `${base}-${shots[k]}.png`); k++; }
    const bad = rows(m2).find((r) => / in line \d+$/.test(r));
    if (bad && m2.ram[0x40F8] === 0) throw new Error(`"${bad}" while running`);
  }
}

function png(mm, out) {
  const W = Iris.WIDTH, H = Iris.HEIGHT;
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = mm.iris.frame[y * W + x], o = y * (W * 3 + 1) + 1 + x * 3;
    raw[o] = p & 255; raw[o + 1] = (p >> 8) & 255; raw[o + 2] = (p >> 16) & 255;
  }
  const table = [];
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  console.log('picture ' + out);
}
