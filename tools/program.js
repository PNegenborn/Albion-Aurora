// From one Z80 source file to a program on tape, and a look at it.
// Usage: node tools/program.js file.asm "NAME" [--picture out.png] [--frames 200]
//          [--keys "50+ArrowRight,90-ArrowRight"]   press (+) and release (-) at a frame
// Writes file.atb and file.wav next to the source. The tape has a BASIC loader
// in front, so in the emulator it is: Insert..., Play, LOAD "", RUN.
// The code must begin at its lowest address, between &6000 and &FFFF, and end
// with RET. It is loaded from its own new tape before the picture is taken.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { assemble } = require('./asm.js'), { writeTape, png } = require('./spaceattack.js');
const Aurora = require('../emu/js/aurora.js'), Iris = require('../emu/js/iris.js'), Tape = require('../emu/js/tape.js');

function code(file) {
  const { image, written, symbols } = assemble(fs.readFileSync(file, 'utf8'), { baseDir: path.dirname(file), fileName: path.basename(file) });
  let a = written.indexOf(1), b = written.lastIndexOf(1); if (a < 0) throw new Error('no code');
  if (a < 0x6000) throw new Error('begin at &6000 or higher: BASIC needs the room below for the loader'); return { at: a, bytes: image.slice(a, b + 1), symbols };
}
function make(file, name) {
  const c = code(file), hex = '&' + c.at.toString(16).toUpperCase(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-')), out = file.replace(/\.asm$/i, '');
  try { fs.writeFileSync(path.join(dir, 'loader.bas'), `10 HIMEM ${hex}\n20 LOAD "GAME" CODE\n30 CALL ${hex}\n40 MODE 0\n`); c.seconds = writeTape(out, dir, name, null, c.bytes, c.at); } finally { fs.rmSync(dir, { recursive: true }); }
  return Object.assign(c, { tape: out + '.atb' });
}
// An Aurora in which this tape has been loaded and run. m.ram, m.iris and
// m.keyboard are there for a test of your own.
function start(tape) {
  const t = new Tape(); t.loadATB(fs.readFileSync(tape)); const m = new Aurora(new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom'))), { tape: t });
  const run = (n) => { while (n--) m.runFrame(); }, type = (s) => { for (const ch of s) { m.ram[0x4003 + m.ram[0x4013]] = ch.charCodeAt(0); m.ram[0x4013] = (m.ram[0x4013] + 1) & 15; run(6); } };
  const wait = (f, what) => { for (let i = 0; !f(); i++) { if (i > 60000) throw new Error(what); m.runFrame(); } };
  run(200); t.play(); type('LOAD ""\r'); run(10); wait(() => !t.motor, 'LOAD does not end'); run(20); type('RUN\r'); run(10); wait(() => !t.motor, 'the code does not load'); run(5); return { m, run, type };
}
function picture(m, file) { png(file, Iris.WIDTH * 2, Iris.HEIGHT * 2, (x, y) => { const p = m.iris.frame[(y >> 1) * Iris.WIDTH + (x >> 1)]; return [p & 255, p >> 8 & 255, p >> 16 & 255]; }); }
module.exports = { code, make, start, picture };
if (require.main === module) {
  const [file, name, ...rest] = process.argv.slice(2), opt = (k) => { const i = rest.indexOf(k); return i < 0 ? null : rest[i + 1]; };
  if (!file || !name) { console.error('usage: node tools/program.js file.asm "NAME" [--picture out.png] [--frames 200] [--keys "50+ArrowRight,90-ArrowRight"]'); process.exit(1); }
  const c = make(file, name); console.log(`${c.bytes.length} bytes at &${c.at.toString(16).toUpperCase()}; ${c.tape}, ${c.seconds.toFixed(0)} seconds`);
  if (opt('--picture')) {
    const { m } = start(c.tape), keys = (opt('--keys') || '').split(',').filter(Boolean).map((k) => { const x = /^(\d+)([+-])(\w+)$/.exec(k); if (!x) throw new Error('--keys: ' + k); return { f: +x[1], down: x[2] === '+', key: x[3] }; });
    for (let f = 0; f < +(opt('--frames') || 200); f++) { for (const k of keys) if (k.f === f) m.keyboard[k.down ? 'press' : 'release'](k.key); m.runFrame(); }
    picture(m, opt('--picture')); console.log('picture ' + opt('--picture'));
  }
}
