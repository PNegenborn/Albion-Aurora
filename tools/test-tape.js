// Tests for the cassette: SAVE onto the emulated recorder, then LOAD, VERIFY
// and CAT from it, at both speeds, and from tapes made by the emulator.
// Usage: node tools/test-tape.js [name filter]
'use strict';
const fs = require('fs');
const path = require('path');
const Aurora = require('../emu/js/aurora.js');
const Tape = require('../emu/js/tape.js');

const rom = new Uint8Array(fs.readFileSync(path.join(__dirname, '..', 'rom', 'aurora.rom')));
const KEYBUF = 0x4003, KBHEAD = 0x4013, KBTAIL = 0x4014;

function boot(tape = new Tape()) {
  const m = new Aurora(rom, { tape });
  for (let f = 0; f < 200; f++) m.runFrame();
  return m;
}
function type(m, text) {
  for (const ch of text.replace(/\n/g, '\r')) {
    if (ch === '\x1b') { m.ram[0x4036] = 1; m.runFrame(); continue; }
    while (((m.ram[KBHEAD] + 1) & 15) === m.ram[KBTAIL]) m.runFrame();
    m.ram[KEYBUF + m.ram[KBHEAD]] = ch.charCodeAt(0);
    m.ram[KBHEAD] = (m.ram[KBHEAD] + 1) & 15;
    if (ch === '\r') { m.runFrame(); m.runFrame(); }
  }
  m.runFrame();
}
function screen(m) {
  const rows = [];
  for (let r = 0; r < 24; r++) {
    let l = '';
    for (let c = 0; c < 40; c++) l += String.fromCharCode(m.iris.vram[0x3800 + (r * 40 + c) * 2]);
    rows.push(l.trimEnd());
  }
  return rows;
}
const text = (m) => screen(m).filter(Boolean).join('\n');
// run until "Ready" is the last line (and the tape has stopped), or give up
function until(m, what = 'Ready', max = 30000) {
  for (let f = 0; f < max; f++) {
    m.runFrame();
    const rows = screen(m).filter(Boolean);
    if (rows[rows.length - 1] === what && !m.tape.motor) return f;
  }
  throw new Error('no "' + what + '" after ' + max + ' frames:\n' + text(m));
}
function enter(m, lines) { type(m, 'NEW\n'); for (const l of lines) type(m, l + '\n'); type(m, 'CLS\n'); }
function save(m, cmd) {
  m.tape.record();
  type(m, cmd + '\n');
  type(m, ' ');                    // "then any key"
  until(m);
  m.tape.stop();
}
function load(m, cmd) {
  m.tape.rewind();
  m.tape.play();
  type(m, 'CLS\n');
  type(m, cmd + '\n');
  return until(m);
}

const PROG = ['10 REM The Albion Aurora', '20 FOR i=1 TO 3:PRINT "Aurora ";i:NEXT', '30 PRINT "done"'];
const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); };
const has = (m, s) => { if (!text(m).includes(s)) throw new Error(`no "${s}" on the screen:\n${text(m)}`); };

test('SAVE writes a header and blocks', () => {
  const m = boot();
  enter(m, PROG);
  save(m, 'SAVE "AURORA"');
  const recs = Tape.decode(m.tape.pulses);
  eq(recs.length, 2, 'records');
  const h = recs[0].bytes;
  eq(h[0], 0xa5, 'header marker');
  eq(String.fromCharCode(...h.slice(2, 14)), 'AURORA      ', 'name');
  eq(h[1], 0, 'type');
  eq(h.reduce((a, b) => a ^ b, 0), 0, 'header checksum');
  const len = h[14] | (h[15] << 8);
  eq(Array.from(m.ram.slice(0x4500, 0x4500 + len)), recs[1].bytes.slice(2, 2 + len), 'block = the program');
  eq(recs[1].bytes.reduce((a, b) => a ^ b, 0), 0, 'block checksum');
  has(m, 'Saving 1 of 1');
});

test('LOAD brings the program back', () => {
  const m = boot();
  enter(m, PROG);
  save(m, 'SAVE "AURORA"');
  type(m, 'NEW\n');
  load(m, 'LOAD "AURORA"');
  has(m, 'Found BASIC "AURORA"');
  has(m, 'Loading 1 of 1');
  type(m, 'CLS\nRUN\n');
  until(m);
  const rows = screen(m).filter(Boolean);
  eq(rows.slice(rows.indexOf('RUN') + 1), ['Aurora 1', 'Aurora 2', 'Aurora 3', 'done', 'Ready'], 'RUN');
});

test('LOAD "" takes the first file, and skips others', () => {
  const m = boot();
  enter(m, ['10 PRINT "one"']);
  save(m, 'SAVE "ONE"');
  enter(m, ['10 PRINT "two"']);
  save(m, 'SAVE "TWO"');
  type(m, 'NEW\n');
  load(m, 'LOAD "TWO"');
  has(m, 'Skipping BASIC "ONE"');
  type(m, 'CLS\nRUN\n'); until(m);
  has(m, 'two');
  load(m, 'LOAD ""');
  type(m, 'CLS\nRUN\n'); until(m);
  has(m, 'one');
});

test('VERIFY: right and wrong', () => {
  const m = boot();
  enter(m, PROG);
  save(m, 'SAVE "AURORA"');
  load(m, 'VERIFY "AURORA"');
  has(m, 'Verifying 1 of 1');
  if (text(m).includes('failed')) throw new Error(text(m));
  type(m, '30 PRINT "DONE"\n');
  load(m, 'VERIFY "AURORA"');
  has(m, 'Verify failed');
});

test('SAVE CODE and LOAD CODE elsewhere', () => {
  const m = boot();
  for (let i = 0; i < 600; i++) m.ram[0x9000 + i] = (i * 7) & 255;
  save(m, 'SAVE "BYTES" CODE &9000,600');
  const h = Tape.decode(m.tape.pulses)[0].bytes;
  eq([h[1], h[14] | (h[15] << 8), h[16] | (h[17] << 8), h[19]], [1, 600, 0x9000, 3], 'header');
  load(m, 'LOAD "BYTES" CODE &A000');
  eq(Array.from(m.ram.slice(0xa000, 0xa000 + 600)), Array.from(m.ram.slice(0x9000, 0x9000 + 600)), 'bytes');
  eq(m.ram[0xa000 + 600], 0, 'nothing after the end');
  for (let i = 0; i < 600; i++) m.ram[0x9000 + i] = 0;
  load(m, 'LOAD "BYTES" CODE');
  eq(m.ram[0x9000 + 599], (599 * 7) & 255, 'back where it came from');
});

test('SPEED 1 saves and loads twice as fast', () => {
  const m = boot();
  for (let i = 0; i < 2000; i++) m.ram[0x9000 + i] = (i * 13 + 5) & 255;
  type(m, 'SPEED 1\n');
  m.tape.record();
  type(m, 'SAVE "FAST" CODE &9000,2000\n'); type(m, ' ');
  const frames = until(m);
  m.tape.stop();
  const recs = Tape.decode(m.tape.pulses);
  eq([recs[0].speed, recs[1].speed, recs[0].bytes[18], recs.length], [0, 1, 1, 9], 'speeds');
  type(m, 'SPEED 0\n');
  load(m, 'LOAD "FAST" CODE &A000');
  eq(Array.from(m.ram.slice(0xa000, 0xa000 + 2000)), Array.from(m.ram.slice(0x9000, 0x9000 + 2000)), 'bytes');
  return `saved in ${(frames / 50).toFixed(1)} s`;
});

test('CAT lists the tape, ESC ends it', () => {
  const m = boot();
  enter(m, PROG);
  save(m, 'SAVE "AURORA"');
  save(m, 'SAVE "PICTURE" CODE 0,300');
  m.tape.rewind(); m.tape.play();
  type(m, 'CLS\nCAT\n');
  for (let f = 0; f < 1200 && m.tape.running; f++) m.runFrame();
  type(m, '\x1b');
  until(m);
  has(m, 'BASIC "AURORA" ');
  has(m, 'CODE "PICTURE" 300');
  has(m, 'Escape');
});

test('SCREEN goes into video RAM', () => {
  const m = boot();
  type(m, 'MODE 3:FOR i=1 TO 9:CIRCLE 64,96,i*9:NEXT\n');
  for (let f = 0; f < 150; f++) m.runFrame();
  m.tape.record();
  type(m, 'SAVE "PIC" SCREEN\n'); type(m, ' ');
  for (let f = 0; f < 20000 && (m.tape.motor || f < 10); f++) m.runFrame();
  m.tape.stop();
  const recs = Tape.decode(m.tape.pulses);
  eq(recs.length, 65, 'records');
  const saved = [];
  for (const r of recs.slice(1)) saved.push(...r.bytes.slice(2, 258));
  type(m, 'MODE 3\n');
  m.tape.rewind(); m.tape.play();
  type(m, 'LOAD "PIC" SCREEN\n');
  for (let f = 0; f < 20000 && (m.tape.running || f < 10); f++) m.runFrame();
  for (let f = 0; f < 50; f++) m.runFrame();
  // all of it, but the line where "Ready" was printed afterwards
  let diff = 0;
  for (let i = 0; i < 16384; i++) if (m.iris.vram[i] !== saved[i]) diff++;
  if (diff > 64 * 8) throw new Error(diff + ' bytes differ');
  return `${recs.length - 1} blocks`;
});

test('a block that fails: rewind and it carries on', () => {
  const m = boot();
  for (let i = 0; i < 1000; i++) m.ram[0x9000 + i] = (i * 3) & 255;
  save(m, 'SAVE "LONG" CODE &9000,1000');
  // spoil block 2 (the third): squash a stretch of its bits
  const p = m.tape.pulses, good = p.slice();
  let pilots = 0, at = -1;
  for (let i = 1; i < p.length; i++) if (p[i] < 500 && p[i - 1] > 1100) { if (++pilots === 4) { at = i + 400; break; } }
  for (let i = at; i < at + 40; i++) p[i] = 875;
  m.tape.rewind(); m.tape.play();
  type(m, 'CLS\nLOAD "LONG" CODE &A000\n');
  for (let f = 0; f < 3000 && m.tape.running; f++) m.runFrame();
  has(m, 'Block 3 failed. Rewind and PLAY');
  m.tape.pulses = good;          // the second time it plays well
  m.tape.rewind(); m.tape.play();
  until(m);
  eq(Array.from(m.ram.slice(0xa000, 0xa000 + 1000)), Array.from(m.ram.slice(0x9000, 0x9000 + 1000)), 'bytes');
});

test('a tape made by the emulator (exact timings) loads', () => {
  const name = 'MADE IN JS  ';
  const data = Array.from({ length: 700 }, (_, i) => (i * 31) & 255);
  const hdr = [0xa5, 1, ...Array.from(name, (c) => c.charCodeAt(0)), 700 & 255, 700 >> 8, 0x00, 0x90, 1, 3, 0, 0, 0];
  hdr.push(hdr.reduce((a, b) => a ^ b, 0));
  const recs = [{ speed: 0, bytes: hdr }];
  for (let k = 0; k < 3; k++) {
    const b = [0x5a, k, ...data.slice(k * 256, k * 256 + 256)];
    while (b.length < 258) b.push(0);
    b.push(b.reduce((a, c) => a ^ c, 0));
    recs.push({ speed: 1, bytes: b, last: k === 2 });
  }
  const tape = new Tape();
  tape.pulses = Tape.encode(recs);
  const atb = tape.toATB();
  const again = new Tape();
  again.loadATB(atb);
  const m = boot(again);
  load(m, 'LOAD "" CODE');
  has(m, 'Found CODE "MADE IN JS"');
  eq(Array.from(m.ram.slice(0x9000, 0x9000 + 700)), data, 'bytes');
});

test('the tape survives Power, and .WAV goes round', () => {
  const tape = new Tape();
  let m = boot(tape);
  enter(m, PROG);
  save(m, 'SAVE "AURORA"');
  const wav = tape.toWAV();
  const t2 = new Tape();
  t2.loadWAV(wav);
  m = boot(t2);
  load(m, 'LOAD "AURORA"');
  type(m, 'CLS\nRUN\n'); until(m);
  has(m, 'Aurora 3');
});

test('ESC while searching', () => {
  const m = boot();
  type(m, 'LOAD "NOTHING"\n');
  for (let f = 0; f < 50; f++) m.runFrame();
  if (!m.tape.motor) throw new Error('motor should be on');
  type(m, '\x1b');
  until(m);
  has(m, 'Escape');
  if (m.iris.regs[1] !== 1) throw new Error('border not put back: ' + m.iris.regs[1]);
});

const filter = process.argv[2];
let passed = 0, failed = 0;
for (const t of tests) {
  if (filter && !t.name.includes(filter)) continue;
  try {
    const note = t.fn();
    passed++;
    console.log('ok   ' + t.name + (note ? '  (' + note + ')' : ''));
  } catch (e) {
    failed++;
    console.log('FAIL ' + t.name + '\n     ' + e.message.split('\n').join('\n     '));
  }
}
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
